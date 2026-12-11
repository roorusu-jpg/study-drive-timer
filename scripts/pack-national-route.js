#!/usr/bin/env node
/** Pack a validated nationwide manifest into small, on-demand gzip chunks. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { validateRouteManifest } from '../src/nationalRoute/engine.js';

const [inputPath, outputDirArg, chunkSizeArg] = process.argv.slice(2);
if (!inputPath || !outputDirArg) {
  console.error('Usage: node scripts/pack-national-route.js <manifest.json> <output-directory> [legs-per-chunk]');
  process.exit(2);
}
const chunkSize = Number(chunkSizeArg ?? 40);
if (!Number.isInteger(chunkSize) || chunkSize < 1 || chunkSize > 200) throw new Error('chunk size must be 1..200');
const manifest = JSON.parse(await readFile(resolve(inputPath), 'utf8'));
const summary = validateRouteManifest(manifest);
const outputDir = resolve(outputDirArg);
await mkdir(outputDir, { recursive: true });

const chunks = [];
let rawBytes = 0;
let gzipBytes = 0;
for (let start = 0; start < manifest.legs.length; start += chunkSize) {
  const end = Math.min(manifest.legs.length, start + chunkSize);
  const id = String(chunks.length).padStart(4, '0');
  const file = `chunk-${id}.json`;
  const payload = {
    schemaVersion: 1,
    routeVersion: manifest.routeVersion,
    fromLeg: start,
    toLegExclusive: end,
    legs: manifest.legs.slice(start, end)
  };
  const json = Buffer.from(JSON.stringify(payload));
  const compressed = gzipSync(json, { level: 9 });
  await writeFile(join(outputDir, file), json);
  await writeFile(join(outputDir, file + '.gz'), compressed);
  rawBytes += json.length;
  gzipBytes += compressed.length;
  chunks.push({ id, file, gzipFile: file + '.gz', fromLeg: start, toLegExclusive: end });
}

const index = {
  schemaVersion: 1,
  routeVersion: manifest.routeVersion,
  source: manifest.source ?? {},
  startLocation: manifest.startLocation,
  municipalityCount: summary.municipalityCount,
  legCount: summary.legCount,
  municipalities: manifest.municipalities,
  chunks
};
await writeFile(join(outputDir, 'index.json'), JSON.stringify(index));
console.log(JSON.stringify({
  output: outputDir,
  municipalityCount: summary.municipalityCount,
  legCount: summary.legCount,
  chunkCount: chunks.length,
  legsPerChunk: chunkSize,
  rawBytes,
  gzipBytes,
  compressionRatio: rawBytes ? Math.round((1 - gzipBytes / rawBytes) * 1000) / 10 : 0,
  note: '各チャンクはJSONとgzipを出力。ブラウザは必要な区間だけ取得する。'
}, null, 2));
