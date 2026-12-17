#!/usr/bin/env node
/**
 * Extracts OSM-derived ferry-route candidates from an externally downloaded
 * japan-ferry-map data/routes.js file.
 *
 * IMPORTANT: output is a research candidate file only. It is ODbL-derived,
 * must remain outside the app's normal data bundle until licensing is reviewed,
 * and must never be treated as verified vessel-track geometry.
 *
 * Usage:
 * node scripts/extract-osm-ferry-candidates.mjs <routes.js> <output.json>
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { encodePolyline6 } from '../src/nationalRoute/polyline6.js';

const ALLOWED_SERVICES = new Set(['longferry', 'ferry', 'passenger']);
const SOURCE_REPOSITORY = 'https://github.com/kametaro7/japan-ferry-map';
const SOURCE_DATA = 'https://raw.githubusercontent.com/kametaro7/japan-ferry-map/main/data/routes.js';

function readDelta(encoded, cursor) {
  let result = 0;
  let shift = 0;
  let byte;
  do {
    if (cursor.index >= encoded.length) throw new Error('Polyline5が途中で終了しました');
    byte = encoded.charCodeAt(cursor.index++) - 63;
    if (byte < 0 || byte > 63) throw new Error('Polyline5に不正な文字があります');
    result |= (byte & 0x1f) << shift;
    shift += 5;
    if (shift > 30) throw new Error('Polyline5の値が大きすぎます');
  } while (byte >= 0x20);
  return (result & 1) ? ~(result >> 1) : (result >> 1);
}

export function decodePolyline5(encoded) {
  if (typeof encoded !== 'string' || !encoded) throw new Error('Polyline5が空です');
  const cursor = { index: 0 };
  let lat = 0;
  let lon = 0;
  const points = [];
  while (cursor.index < encoded.length) {
    lat += readDelta(encoded, cursor);
    lon += readDelta(encoded, cursor);
    points.push({ lat: lat / 1e5, lon: lon / 1e5 });
  }
  if (points.length < 2) throw new Error('Polyline5の点数が不足しています');
  return points;
}

function parseSource(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('FERRY_DATAのJSON部分を見つけられません');
  const data = JSON.parse(text.slice(start, end + 1));
  if (!data || !Array.isArray(data.routes)) throw new Error('航路データのroutes配列がありません');
  return data;
}

function validJapanPoint(point) {
  return Number.isFinite(point.lat) && Number.isFinite(point.lon) &&
    point.lat >= 20 && point.lat <= 50 && point.lon >= 120 && point.lon <= 155;
}

export function extractCandidates(sourceText) {
  const data = parseSource(sourceText);
  const candidates = [];
  const rejected = {
    nonOsm: 0,
    nonSeaOrNonPassenger: 0,
    inactiveOrLoop: 0,
    internationalOrOutsideJapan: 0,
    missingOfficialSource: 0,
    invalidGeometry: 0
  };

  for (const route of data.routes) {
    if (route.gsrc !== 'osm') {
      rejected.nonOsm += 1;
      continue;
    }
    if (route.water !== 'sea' || !ALLOWED_SERVICES.has(route.service)) {
      rejected.nonSeaOrNonPassenger += 1;
      continue;
    }
    if (route.status !== 'active' || route.loop === true) {
      rejected.inactiveOrLoop += 1;
      continue;
    }
    const ports = Array.isArray(route.ports) ? route.ports : [];
    if (route.international === true || ports.length < 2 ||
        ports.some(port => !Array.isArray(port) || port.length < 3 ||
          !Number.isFinite(port[1]) || !Number.isFinite(port[2]) ||
          port[1] < 20 || port[1] > 50 || port[2] < 120 || port[2] > 155)) {
      rejected.internationalOrOutsideJapan += 1;
      continue;
    }
    const sourceUrls = (Array.isArray(route.sources) ? route.sources : [])
      .filter(url => typeof url === 'string' && url.startsWith('https://'));
    if (sourceUrls.length === 0) {
      rejected.missingOfficialSource += 1;
      continue;
    }

    try {
      const encodedLines = Array.isArray(route.lines) ? route.lines : [];
      if (encodedLines.length === 0) throw new Error('航路線がありません');
      const geometryCandidatesPolyline6 = encodedLines.map(line => {
        const points = decodePolyline5(line);
        if (!points.every(validJapanPoint)) throw new Error('航路線が日本の範囲外です');
        return encodePolyline6(points);
      });
      candidates.push({
        candidateId: String(route.id),
        name: String(route.name || ''),
        operator: String(route.operator || ''),
        service: route.service,
        seasonal: route.seasonal === true,
        ports: ports.map(port => ({
          name: String(port[0] || ''),
          lat: Number(port[1]),
          lon: Number(port[2])
        })),
        geometryCandidatesPolyline6,
        operatorSourceUrls: sourceUrls,
        reviewStatus: 'candidate_only_not_verified',
        geometrySource: 'OpenStreetMap-derived route line',
        geometryNotice: 'Mapped ferry-route representation; not an AIS vessel track and not proof of the exact navigated path.'
      });
    } catch {
      rejected.invalidGeometry += 1;
    }
  }

  const byService = {};
  for (const item of candidates) byService[item.service] = (byService[item.service] || 0) + 1;
  return {
    schemaVersion: 1,
    candidateOnly: true,
    source: {
      repository: SOURCE_REPOSITORY,
      dataUrl: SOURCE_DATA,
      dataUpdated: String(data.updated || 'unknown'),
      attribution: '© OpenStreetMap contributors',
      license: 'Open Database License (ODbL) 1.0',
      licenseUrl: 'https://opendatacommons.org/licenses/odbl/1-0/',
      note: 'This extracted geometry is ODbL-derived. Keep this file outside the application bundle until attribution and share-alike obligations have been reviewed.'
    },
    filters: {
      gsrc: 'osm',
      water: 'sea',
      services: [...ALLOWED_SERVICES],
      status: 'active',
      international: false,
      loop: false,
      requiresOfficialHttpsSource: true,
      japanBounds: { minLat: 20, maxLat: 50, minLon: 120, maxLon: 155 }
    },
    candidateCount: candidates.length,
    byService,
    rejected,
    candidates
  };
}

async function main() {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) {
    console.error('Usage: node scripts/extract-osm-ferry-candidates.mjs <routes.js> <output.json>');
    process.exit(2);
  }
  const sourceText = await readFile(resolve(inputPath), 'utf8');
  const result = extractCandidates(sourceText);
  const destination = resolve(outputPath);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, JSON.stringify(result), 'utf8');
  console.log(JSON.stringify({
    output: destination,
    candidateCount: result.candidateCount,
    byService: result.byService,
    rejected: result.rejected,
    license: result.source.license
  }, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
