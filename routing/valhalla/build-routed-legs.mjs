#!/usr/bin/env node
/**
 * Generate routed road legs from an ordered list of reviewed visit points.
 * Uses a private/local Valhalla instance only. No straight-line fallback.
 *
 * Usage:
 * node routing/valhalla/build-routed-legs.mjs <visit-points.json> <routed-legs.json>
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { encodePolyline6 } from '../../src/nationalRoute/polyline6.js';

const [inputPath, outputPath] = process.argv.slice(2);
if (!inputPath || !outputPath) {
  console.error('Usage: node routing/valhalla/build-routed-legs.mjs <visit-points.json> <routed-legs.json>');
  process.exit(2);
}

const input = JSON.parse(await readFile(resolve(inputPath), 'utf8'));
const start = input.startLocation;
const municipalities = input.municipalities;
if (!start || typeof start.id !== 'string' || !validPoint(start) ||
    !Array.isArray(municipalities) || municipalities.length === 0) {
  throw new Error('startLocation または municipalities が不正です');
}

const ids = new Set([start.id]);
for (const place of municipalities) {
  if (!place || typeof place.id !== 'string' || !place.id.trim() ||
      ids.has(place.id) || !validPoint(place)) {
    throw new Error('訪問地点に空・重複ID、または不正な座標があります');
  }
  ids.add(place.id);
}

const nodes = [start, ...municipalities, start];
const explicitShipLegs = input.explicitShipLegs ?? input.explicitFerryLegs ?? {};
const valhallaUrl = (process.env.VALHALLA_URL ?? 'http://127.0.0.1:8002').replace(/\/$/, '');
const maxSnapMeters = Number(process.env.MAX_SNAP_METERS ?? 1500);
const pauseMs = Number(process.env.ROUTE_PAUSE_MS ?? 100);
if (!Number.isFinite(maxSnapMeters) || maxSnapMeters <= 0 ||
    !Number.isFinite(pauseMs) || pauseMs < 0) {
  throw new Error('MAX_SNAP_METERS または ROUTE_PAUSE_MS が不正です');
}

const legs = [];
for (let i = 0; i < nodes.length - 1; i += 1) {
  const from = nodes[i];
  const to = nodes[i + 1];
  const key = `${from.id}->${to.id}`;
  const ship = explicitShipLegs[key];

  if (ship) {
    if (typeof ship.shipRouteId !== 'string' || !ship.shipRouteId.trim() ||
        typeof ship.evidence !== 'string' || !ship.evidence.trim() ||
        typeof ship.sourceUrl !== 'string' || !ship.sourceUrl.startsWith('https://')) {
      throw new Error(`明示船舶ルートが不完全です: ${key} (shipRouteId, evidence, sourceUrl が必要)`);
    }

    let shipGeometry = ship.geometry;
    if (ship.geometryType === 'schematic_port_chord') {
      if (!validPoint(ship.departurePort) || !validPoint(ship.arrivalPort) ||
          !Number.isFinite(ship.scheduledDurationSeconds) ||
          ship.scheduledDurationSeconds <= 0 ||
          typeof ship.departurePort.id !== 'string' || !ship.departurePort.id.trim() ||
          typeof ship.arrivalPort.id !== 'string' || !ship.arrivalPort.id.trim()) {
        throw new Error(`模式フェリー区間には確認済みの出発港・到着港座標と公式所要時間が必要です: ${key}`);
      }
      shipGeometry = [
        { lat: ship.departurePort.lat, lon: ship.departurePort.lon },
        { lat: ship.arrivalPort.lat, lon: ship.arrivalPort.lon }
      ];
    } else if (!Array.isArray(shipGeometry) || shipGeometry.length < 2) {
      throw new Error(`明示船舶ルートの航路形状がありません: ${key}`);
    }

    const shipDistanceMeters = measurePolyline(shipGeometry);
    if (ship.geometryType !== 'schematic_port_chord' &&
        Number.isFinite(ship.distanceMeters) &&
        Math.abs(ship.distanceMeters - shipDistanceMeters) > Math.max(500, shipDistanceMeters * 0.08)) {
      throw new Error(`船舶ルートの公表距離と形状距離が一致しません: ${key}`);
    }
    legs.push({
      fromMunicipalityId: from.id,
      toMunicipalityId: to.id,
      transport: 'ship',
      shipRouteId: ship.shipRouteId,
      distanceMeters: Math.round(shipDistanceMeters * 100) / 100,
      geometryPolyline6: encodePolyline6(shipGeometry),
      ...(ship.geometryType === 'schematic_port_chord' ? {
        geometryType: 'schematic_port_chord',
        scheduledDurationSeconds: ship.scheduledDurationSeconds
      } : {}),
      evidence: ship.evidence,
      sourceUrl: ship.sourceUrl
    });
    continue;
  }

  const response = await fetch(`${valhallaUrl}/route`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      locations: [
        { lat: from.lat, lon: from.lon, type: 'break' },
        { lat: to.lat, lon: to.lon, type: 'break' }
      ],
      costing: 'auto',
      units: 'kilometers',
      directions_options: { units: 'kilometers' }
    })
  });

  if (!response.ok) {
    throw new Error(`Valhalla HTTP ${response.status}: ${from.id} -> ${to.id}`);
  }
  const result = await response.json();
  const shape = result?.trip?.legs?.[0]?.shape;
  if (typeof shape !== 'string' || !shape) {
    throw new Error(`道路ルートが返されませんでした: ${from.id} -> ${to.id}; ferry is not inferred`);
  }

  const geometry = decodePolyline6(shape);
  if (geometry.length < 2) {
    throw new Error(`道路形状が短すぎます: ${from.id} -> ${to.id}`);
  }

  const startSnap = haversineMeters(from, geometry[0]);
  const endSnap = haversineMeters(to, geometry[geometry.length - 1]);
  if (startSnap > maxSnapMeters || endSnap > maxSnapMeters) {
    throw new Error(
      `道路への吸着距離が上限超過: ${from.id} -> ${to.id} ` +
      `(start=${Math.round(startSnap)}m, end=${Math.round(endSnap)}m, limit=${maxSnapMeters}m)`
    );
  }

  const distanceMeters = measurePolyline(geometry);
  legs.push({
    fromMunicipalityId: from.id,
    toMunicipalityId: to.id,
    transport: 'road',
    distanceMeters: Math.round(distanceMeters * 100) / 100,
    geometryPolyline6: encodePolyline6(geometry)
  });

  console.log(`[${i + 1}/${nodes.length - 1}] ${from.id} -> ${to.id}: ${(distanceMeters / 1000).toFixed(2)} km`);
  if (pauseMs) await new Promise(resolvePromise => setTimeout(resolvePromise, pauseMs));
}

const output = {
  routeVersion: input.routeVersion ?? `japan-road-${new Date().toISOString().slice(0, 10)}`,
  roadDatasetVersion: input.roadDatasetVersion ?? 'unspecified',
  startLocation: {
    id: start.id,
    name: start.name ?? start.id,
    lat: start.lat,
    lon: start.lon
  },
  orderedMunicipalityIds: municipalities.map(place => place.id),
  legs
};

await mkdir(dirname(resolve(outputPath)), { recursive: true });
await writeFile(resolve(outputPath), JSON.stringify(output), 'utf8');
console.log(`Wrote ${legs.length} legs to ${resolve(outputPath)}`);

function validPoint(point) {
  return point && Number.isFinite(point.lat) && Number.isFinite(point.lon) &&
    point.lat >= 20 && point.lat <= 50 && point.lon >= 120 && point.lon <= 155;
}

function decodePolyline6(encoded) {
  let index = 0;
  let lat = 0;
  let lon = 0;
  const points = [];
  const readValue = () => {
    let result = 0;
    let shift = 0;
    let byte;
    do {
      if (index >= encoded.length) throw new Error('Valhalla polyline6 が途中で終了しました');
      byte = encoded.charCodeAt(index++) - 63;
      if (byte < 0 || byte > 63) throw new Error('Valhalla polyline6 に不正な文字があります');
      result |= (byte & 0x1f) << shift;
      shift += 5;
      if (shift > 30) throw new Error('Valhalla polyline6 の値が大きすぎます');
    } while (byte >= 0x20);
    return (result & 1) ? ~(result >> 1) : (result >> 1);
  };

  while (index < encoded.length) {
    lat += readValue();
    lon += readValue();
    const point = { lat: lat / 1e6, lon: lon / 1e6 };
    if (!validPoint(point)) throw new Error('道路形状に日本国外または不正な座標があります');
    points.push(point);
  }
  return points;
}

function radians(value) {
  return value * Math.PI / 180;
}

function haversineMeters(a, b) {
  const dLat = radians(b.lat - a.lat);
  const dLon = radians(b.lon - a.lon);
  const lat1 = radians(a.lat);
  const lat2 = radians(b.lat);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371008.8 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

function measurePolyline(points) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += haversineMeters(points[i - 1], points[i]);
  }
  if (!Number.isFinite(total) || total <= 0) throw new Error('道路距離を計算できません');
  return total;
}
