#!/usr/bin/env node
/**
 * Assemble a nationwide route manifest from:
 *  1) a canonical municipality catalog derived from MLIT N03, and
 *  2) road/ferry legs produced by a dedicated routing pipeline.
 *
 * This script does not invent routes. Every road leg must already contain
 * its routed geometry; every ferry leg must have an explicit ferryRouteId.
 *
 * Usage:
 * node scripts/build-national-route-manifest.js \
 *   data/municipalities.json data/routed-legs.json public/data/national-route.json
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { validateRouteManifest } from '../src/nationalRoute/engine.js';

const [municipalityPath, routePath, outputPath] = process.argv.slice(2);
if (!municipalityPath || !routePath || !outputPath) {
  console.error('Usage: node scripts/build-national-route-manifest.js <municipalities.json> <routed-legs.json> <output.json>');
  process.exit(2);
}

const [catalog, routed] = await Promise.all([
  readFile(resolve(municipalityPath), 'utf8').then(JSON.parse),
  readFile(resolve(routePath), 'utf8').then(JSON.parse)
]);

if (!Array.isArray(catalog.municipalities) || !Array.isArray(routed.orderedMunicipalityIds)) {
  throw new Error('入力ファイルに municipalities または orderedMunicipalityIds がありません');
}

const catalogById = new Map();
for (const item of catalog.municipalities) {
  if (!item || typeof item.id !== 'string' || !item.id.trim() || catalogById.has(item.id)) {
    throw new Error('行政区域カタログに空または重複した自治体コードがあります');
  }
  catalogById.set(item.id, item);
}

const orderedIds = routed.orderedMunicipalityIds;
if (orderedIds.length !== catalogById.size || new Set(orderedIds).size !== orderedIds.length) {
  throw new Error('訪問順に重複または未登録の市区町村があります');
}
for (const id of orderedIds) {
  if (!catalogById.has(id)) throw new Error(`行政区域カタログに存在しない市区町村コード: ${id}`);
}

const manifest = {
  schemaVersion: 1,
  routeVersion: routed.routeVersion,
  source: {
    municipalityDataset: catalog.sourceVersion ?? 'unspecified',
    roadDataset: routed.roadDatasetVersion ?? 'unspecified',
    generatedAt: new Date().toISOString()
  },
  startLocation: routed.startLocation,
  municipalities: orderedIds.map(id => catalogById.get(id)),
  legs: routed.legs
};

const summary = validateRouteManifest(manifest);
await mkdir(dirname(resolve(outputPath)), { recursive: true });
await writeFile(resolve(outputPath), JSON.stringify(manifest), 'utf8');
console.log(JSON.stringify({
  output: resolve(outputPath),
  municipalityCount: summary.municipalityCount,
  legCount: summary.legCount,
  totalRoadKm: Math.round(summary.totalRoadMeters / 10) / 100,
  totalFerryKm: Math.round(summary.totalFerryMeters / 10) / 100,
  routeVersion: manifest.routeVersion
}, null, 2));
