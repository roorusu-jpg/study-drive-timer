/**
 * MOTION nationwide road-route engine (isolated rebuild module).
 *
 * This module is intentionally not wired into the production UI yet.
 * It accepts validated road polylines, detailed ship-route polylines, and
 * explicitly labeled schematic ferry port chords with official durations.
 */
import { decodePolyline6 } from './polyline6.js';

const EARTH_RADIUS_M = 6371008.8;
const MIN_JAPAN_LAT = 20;
const MAX_JAPAN_LAT = 50;
const MIN_JAPAN_LON = 120;
const MAX_JAPAN_LON = 155;

function radians(value) {
  return value * Math.PI / 180;
}

export function haversineMeters(a, b) {
  const lat1 = radians(a.lat);
  const lat2 = radians(b.lat);
  const dLat = lat2 - lat1;
  const dLon = radians(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(Math.min(1, h)));
}

function validPoint(point) {
  return point &&
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lon) &&
    point.lat >= MIN_JAPAN_LAT && point.lat <= MAX_JAPAN_LAT &&
    point.lon >= MIN_JAPAN_LON && point.lon <= MAX_JAPAN_LON;
}

export function measurePolyline(input) {
  const points = typeof input === 'string' ? decodePolyline6(input) : input;
  if (!Array.isArray(points) || points.length < 2 || !points.every(validPoint)) {
    throw new Error('道路ルートの形状が不正です');
  }
  let meters = 0;
  for (let i = 1; i < points.length; i += 1) {
    meters += haversineMeters(points[i - 1], points[i]);
  }
  if (!Number.isFinite(meters) || meters <= 0) {
    throw new Error('道路ルートの距離を計算できません');
  }
  return meters;
}

export function validateRouteManifest(manifest) {
  if (!manifest || manifest.schemaVersion !== 1 ||
      typeof manifest.routeVersion !== 'string' ||
      !manifest.startLocation || typeof manifest.startLocation.id !== 'string' ||
      !manifest.startLocation.id.trim() ||
      !Array.isArray(manifest.municipalities) ||
      !Array.isArray(manifest.legs) ||
      manifest.municipalities.length === 0) {
    throw new Error('全国ルートマニフェストの形式が不正です');
  }

  const ids = new Set();
  for (const municipality of manifest.municipalities) {
    if (!municipality || typeof municipality.id !== 'string' ||
        !municipality.id.trim() || ids.has(municipality.id) ||
        municipality.id === manifest.startLocation.id) {
      throw new Error('市区町村IDが空、重複、または出発地点と競合しています');
    }
    ids.add(municipality.id);
  }

  // One leg from Tokyo Station to the first municipality, between each
  // municipality, and one final leg returning to Tokyo Station.
  if (manifest.legs.length !== manifest.municipalities.length + 1) {
    throw new Error('東京駅出発・帰着を含むルート区間数が一致しません');
  }

  const routeNodes = [
    manifest.startLocation.id,
    ...manifest.municipalities.map(item => item.id),
    manifest.startLocation.id
  ];

  for (let i = 0; i < manifest.legs.length; i += 1) {
    const leg = manifest.legs[i];
    if (leg.fromMunicipalityId !== routeNodes[i] ||
        leg.toMunicipalityId !== routeNodes[i + 1]) {
      throw new Error('ルート区間の訪問順または東京駅への帰着が一致しません');
    }

    if (leg.transport === 'road') {
      const encoded = leg.geometryPolyline6;
      const geometry = Array.isArray(leg.geometry) ? leg.geometry : encoded;
      const measured = measurePolyline(geometry);
      if (!Number.isFinite(leg.distanceMeters) ||
          Math.abs(measured - leg.distanceMeters) > Math.max(500, measured * 0.08)) {
        throw new Error('道路区間の距離と形状が一致しません');
      }
    } else if (leg.transport === 'ship' || leg.transport === 'ferry') {
      const routeId = leg.shipRouteId ?? leg.ferryRouteId;
      const encoded = leg.geometryPolyline6;
      const geometry = Array.isArray(leg.geometry) ? leg.geometry : encoded;
      const geometryPoints = typeof geometry === 'string' ? decodePolyline6(geometry) : geometry;
      if (typeof routeId !== 'string' || !routeId.trim() ||
          typeof leg.evidence !== 'string' || !leg.evidence.trim() ||
          typeof leg.sourceUrl !== 'string' || !leg.sourceUrl.startsWith('https://') ||
          !Number.isFinite(leg.distanceMeters) || leg.distanceMeters <= 0) {
        throw new Error('船舶区間には航路ID・根拠・距離が必要です');
      }
      const measured = measurePolyline(geometryPoints);
      if (Math.abs(measured - leg.distanceMeters) > Math.max(500, measured * 0.08)) {
        throw new Error('船舶区間の距離と航路形状が一致しません');
      }
      if (leg.geometryType === 'schematic_port_chord') {
        if (!Array.isArray(geometryPoints) || geometryPoints.length !== 2 ||
            !Number.isFinite(leg.scheduledDurationSeconds) ||
            leg.scheduledDurationSeconds <= 0) {
          throw new Error('模式フェリー区間には港間2点の直線形状と公式所要時間が必要です');
        }
      } else if (leg.geometryType != null || leg.scheduledDurationSeconds != null) {
        throw new Error('詳細航路に模式区間の属性は設定できません');
      }
    } else {
      throw new Error('道路または明示的な航路以外の区間は使用できません');
    }
  }

  return {
    municipalityCount: ids.size,
    legCount: manifest.legs.length,
    totalRoadMeters: manifest.legs
      .filter(leg => leg.transport === 'road')
      .reduce((sum, leg) => sum + leg.distanceMeters, 0),
    totalShipMeters: manifest.legs
      .filter(leg => leg.transport === 'ship' || leg.transport === 'ferry')
      .reduce((sum, leg) => sum + leg.distanceMeters, 0),
    totalScheduledShipSeconds: manifest.legs
      .filter(leg => leg.geometryType === 'schematic_port_chord')
      .reduce((sum, leg) => sum + leg.scheduledDurationSeconds, 0),
    // Backward-compatible summary field for older reports.
    totalFerryMeters: manifest.legs
      .filter(leg => leg.transport === 'ship' || leg.transport === 'ferry')
      .reduce((sum, leg) => sum + leg.distanceMeters, 0)
  };
}

/**
 * Returns the official scheduled duration for a schematic ferry leg.
 * Detailed ship geometry and road legs keep their existing movement timing.
 */
export function getLegScheduledDurationSeconds(leg) {
  if (leg?.geometryType !== 'schematic_port_chord') return null;
  if (!Number.isFinite(leg.scheduledDurationSeconds) || leg.scheduledDurationSeconds <= 0) {
    throw new Error('模式フェリー区間の公式所要時間が不正です');
  }
  return leg.scheduledDurationSeconds;
}

/**
 * Converts elapsed playback time into progress on an explicitly schematic
 * ferry chord. The official timetable duration controls arrival; chord length
 * remains an approximate distance used by the existing distance-point rules.
 */
export function getSchematicFerryProgress(leg, elapsedSeconds) {
  const durationSeconds = getLegScheduledDurationSeconds(leg);
  if (durationSeconds === null) {
    throw new Error('公式所要時間を使う模式フェリー区間ではありません');
  }
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) {
    throw new Error('フェリー経過時間が不正です');
  }
  const fraction = Math.min(1, elapsedSeconds / durationSeconds);
  const distanceMeters = Number(leg.distanceMeters);
  if (!Number.isFinite(distanceMeters) || distanceMeters <= 0) {
    throw new Error('模式フェリー区間の距離が不正です');
  }
  const distanceAlongLegMeters = distanceMeters * fraction;
  return {
    fraction,
    distanceAlongLegMeters,
    completed: fraction >= 1,
    scheduledDurationSeconds: durationSeconds
  };
}

/** Returns a point on the road geometry at a distance from its first vertex. */
export function pointAtDistance(input, distanceMeters) {
  const points = typeof input === 'string' ? decodePolyline6(input) : input;
  const total = measurePolyline(points);
  const target = Math.max(0, Math.min(total, Number(distanceMeters) || 0));
  let travelled = 0;

  for (let i = 1; i < points.length; i += 1) {
    const start = points[i - 1];
    const end = points[i];
    const segment = haversineMeters(start, end);
    if (travelled + segment >= target) {
      const ratio = segment === 0 ? 0 : (target - travelled) / segment;
      return {
        lat: start.lat + (end.lat - start.lat) * ratio,
        lon: start.lon + (end.lon - start.lon) * ratio
      };
    }
    travelled += segment;
  }
  return { ...points[points.length - 1] };
}

export function pointAtLegDistance(leg, distanceMeters) {
  if (!['road', 'ship', 'ferry'].includes(leg?.transport)) {
    throw new Error('道路・船舶区間ではありません');
  }
  return pointAtDistance(leg.geometryPolyline6 ?? leg.geometry, distanceMeters);
}

/**
 * Applies travelled distance to a leg and awards one point per completed km.
 * fractionalMeters is carried across legs, pauses, and reloads by the caller.
 */
export function advanceDistance({ legDistanceMeters, travelledMeters, fractionalMeters = 0 }) {
  if (!Number.isFinite(legDistanceMeters) || legDistanceMeters < 0 ||
      !Number.isFinite(travelledMeters) || travelledMeters < 0 ||
      !Number.isFinite(fractionalMeters) || fractionalMeters < 0 ||
      fractionalMeters >= 1000) {
    throw new Error('走行距離または端数データが不正です');
  }

  const appliedMeters = Math.min(travelledMeters, legDistanceMeters);
  const combined = fractionalMeters + appliedMeters;
  const pointsEarned = Math.floor(combined / 1000);
  return {
    appliedMeters,
    pointsEarned,
    fractionalMeters: combined - pointsEarned * 1000,
    legCompleted: appliedMeters >= legDistanceMeters
  };
}

/** Progress is stored by route version, leg index, and distance along that leg. */
export function normalizeRouteProgress(progress, manifest) {
  if (!progress || progress.routeVersion !== manifest.routeVersion ||
      !Number.isInteger(progress.legIndex) ||
      progress.legIndex < 0 || progress.legIndex >= manifest.legs.length ||
      !Number.isFinite(progress.distanceAlongLegMeters) ||
      progress.distanceAlongLegMeters < 0 ||
      !Number.isFinite(progress.fractionalMeters) ||
      progress.fractionalMeters < 0 || progress.fractionalMeters >= 1000) {
    return {
      routeVersion: manifest.routeVersion,
      legIndex: 0,
      distanceAlongLegMeters: 0,
      fractionalMeters: 0
    };
  }
  const leg = manifest.legs[progress.legIndex];
  return {
    ...progress,
    distanceAlongLegMeters: Math.min(progress.distanceAlongLegMeters, leg.distanceMeters)
  };
}
