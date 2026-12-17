#!/usr/bin/env node
/**
 * Join the official MLIT municipality catalog with polygon-interior visit
 * candidates. This is a preparation artifact, NOT a road-snapped itinerary.
 *
 * Usage:
 * node routing/valhalla/build-visit-point-candidates.mjs \
 *   municipalities.json municipality-visit-candidates.json visit-point-candidates.json
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const [catalogPath, candidatesPath, outputPath] = process.argv.slice(2);
if (!catalogPath || !candidatesPath || !outputPath) {
  console.error('Usage: node routing/valhalla/build-visit-point-candidates.mjs <municipalities.json> <municipality-visit-candidates.json> <output.json>');
  process.exit(2);
}

const [catalog, source] = await Promise.all([
  readFile(resolve(catalogPath), 'utf8').then(JSON.parse),
  readFile(resolve(candidatesPath), 'utf8').then(JSON.parse)
]);
if (!Array.isArray(catalog.municipalities) ||
    !Array.isArray(source.municipalities) ||
    catalog.sourceVersion !== source.sourceVersion) {
  throw new Error('行政区域カタログと訪問候補データの形式またはデータ版が一致しません');
}

const sourceById = new Map();
for (const item of source.municipalities) {
  if (!item || typeof item.id !== 'string' || sourceById.has(item.id)) {
    throw new Error('訪問候補データに空または重複した自治体コードがあります');
  }
  sourceById.set(item.id, item);
}
const catalogIds = new Set();
const municipalities = catalog.municipalities.map(item => {
  if (!item || typeof item.id !== 'string' || catalogIds.has(item.id)) {
    throw new Error('行政区域カタログに空または重複した自治体コードがあります');
  }
  catalogIds.add(item.id);
  const candidateRecord = sourceById.get(item.id);
  if (!candidateRecord || !Array.isArray(candidateRecord.candidates) ||
      candidateRecord.candidates.length === 0) {
    throw new Error(`訪問候補がありません: ${item.id}`);
  }
  const seenRanks = new Set();
  const candidates = candidateRecord.candidates.map(candidate => {
    if (!Number.isInteger(candidate.rank) || candidate.rank < 1 ||
        seenRanks.has(candidate.rank) ||
        !Number.isFinite(candidate.lat) || !Number.isFinite(candidate.lon) ||
        candidate.lat < 20 || candidate.lat > 50 ||
        candidate.lon < 120 || candidate.lon > 155) {
      throw new Error(`訪問候補の順位または座標が不正です: ${item.id}`);
    }
    seenRanks.add(candidate.rank);
    return {
      rank: candidate.rank,
      lat: candidate.lat,
      lon: candidate.lon,
      componentAreaSquareDegrees: candidate.componentAreaSquareDegrees
    };
  }).sort((a, b) => a.rank - b.rank);
  return {
    id: item.id,
    name: item.name,
    prefecture: item.prefecture,
    prefectureCode: item.prefectureCode,
    candidates
  };
});
if (sourceById.size !== catalogIds.size ||
    [...sourceById.keys()].some(id => !catalogIds.has(id))) {
  throw new Error('行政区域カタログと訪問候補データの自治体コード集合が一致しません');
}

const output = {
  schemaVersion: 1,
  sourceVersion: catalog.sourceVersion,
  sourceAttribution: catalog.sourceAttribution,
  license: catalog.license,
  candidatePolicy: source.candidatePolicy,
  startLocation: {
    id: 'TOKYO_STATION',
    name: '東京駅',
    lat: 35.6812,
    lon: 139.7671
  },
  municipalityCount: municipalities.length,
  municipalities,
  routingStatus: 'candidates_not_road_snapped',
  warning: '候補座標は行政区域内の代表点です。道路への吸着、車両通行可能性、訪問順、フェリー区間は未検証です。'
};

await mkdir(dirname(resolve(outputPath)), { recursive: true });
await writeFile(resolve(outputPath), JSON.stringify(output), 'utf8');
console.log(`Prepared ${municipalities.length} municipalities and ${municipalities.reduce((n, m) => n + m.candidates.length, 0)} candidate points`);
