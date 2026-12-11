#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { encodePolyline6 } from '../src/nationalRoute/polyline6.js';
import { measurePolyline } from '../src/nationalRoute/engine.js';

const points = [{ lat: 35.6812, lon: 139.7671 }, { lat: 35.682, lon: 139.77 }];
const encoded = encodePolyline6(points);
const distance = measurePolyline(encoded);
const leg = (from, to) => ({
  fromMunicipalityId: from,
  toMunicipalityId: to,
  transport: 'road',
  distanceMeters: distance,
  geometryPolyline6: encoded
});
const manifest = {
  schemaVersion: 1,
  routeVersion: 'packer-test-v1',
  startLocation: { id: 'TOKYO_STATION', name: '東京駅', lat: 35.6812, lon: 139.7671 },
  municipalities: [{ id: 'A', name: 'A' }, { id: 'B', name: 'B' }],
  legs: [leg('TOKYO_STATION', 'A'), leg('A', 'B'), leg('B', 'TOKYO_STATION')]
};
const root = await mkdtemp(join(tmpdir(), 'motion-route-packer-'));
try {
  const input = join(root, 'manifest.json');
  const output = join(root, 'packed');
  await import('node:fs/promises').then(fs => fs.writeFile(input, JSON.stringify(manifest)));
  const run = spawnSync(process.execPath, [
    resolve('scripts/pack-national-route.js'), input, output, '2'
  ], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const index = JSON.parse(await readFile(join(output, 'index.json'), 'utf8'));
  assert.equal(index.legCount, 3);
  assert.equal(index.chunks.length, 2);
  const compressed = await readFile(join(output, index.chunks[0].gzipFile));
  const chunk = JSON.parse(gunzipSync(compressed).toString('utf8'));
  assert.equal(chunk.legs.length, 2);
  assert.equal(chunk.legs[0].geometryPolyline6, encoded);
  process.stdout.write('Route packer fixture passed.\\n');
} finally {
  await rm(root, { recursive: true, force: true });
}
