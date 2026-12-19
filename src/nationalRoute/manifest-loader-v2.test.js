import test from 'node:test';
import assert from 'node:assert/strict';
import { createNationalRouteManifestLoaderV2, DEFAULT_NATIONAL_MUNICIPALITY_COUNT, DEFAULT_EXCLUDED_NATIONAL_MUNICIPALITY_IDS } from './manifest-loader-v2.js';
import { encodePolyline6 } from './polyline6.js';
import { measurePolyline } from './engine.js';

const start = { lat: 35.6812, lon: 139.7671 };
const visit = { lat: 35.6820, lon: 139.7700 };

function readyManifest() {
  const outbound = [start, visit];
  const inbound = [visit, start];
  return {
    schemaVersion: 2,
    routeVersion: 'loader-test-v2',
    status: 'ready',
    startLocation: { id: 'TOKYO_STATION', ...start },
    municipalities: [{ id: 'A', name: 'A', visitNodeId: 'visit:A' }],
    visitOrder: ['A'],
    routeNodes: [
      { id: 'TOKYO_STATION', nodeType: 'start', ...start },
      { id: 'visit:A', nodeType: 'municipality_visit', municipalityId: 'A', ...visit }
    ],
    legs: [
      {
        id: 'road-out', fromNodeId: 'TOKYO_STATION', toNodeId: 'visit:A',
        transport: 'road', geometryPolyline6: encodePolyline6(outbound),
        distanceMeters: measurePolyline(outbound), estimatedDurationSeconds: 30,
        source: { provider: 'Test router', roadDatasetVersion: 'fixture', license: 'test-license', licenseUrl: 'https://example.test/license', attribution: 'Test fixture', sourceUrl: 'https://example.test/router', accessedOn: '2026-12-19' }
      },
      {
        id: 'road-back', fromNodeId: 'visit:A', toNodeId: 'TOKYO_STATION',
        transport: 'road', geometryPolyline6: encodePolyline6(inbound),
        distanceMeters: measurePolyline(inbound), estimatedDurationSeconds: 30,
        source: { provider: 'Test router', roadDatasetVersion: 'fixture', license: 'test-license', licenseUrl: 'https://example.test/license', attribution: 'Test fixture', sourceUrl: 'https://example.test/router', accessedOn: '2026-12-19' }
      }
    ]
  };
}

function response(body, ok = true) {
  return { ok, json: async () => body };
}

test('loads and validates a ready manifest once, then returns the cached result', async () => {
  const manifest = readyManifest();
  let calls = 0;
  const loader = createNationalRouteManifestLoaderV2({
    expectedMunicipalityCount: 1,
    fetchImpl: async () => { calls += 1; return response(manifest); }
  });
  const first = await loader.load();
  const second = await loader.load();
  assert.equal(calls, 1);
  assert.equal(first, second);
  assert.equal(first.summary.municipalityCount, 1);
});

test('rejects research-only drafts without making them playable', async () => {
  const manifest = readyManifest();
  manifest.status = 'research_only';
  const loader = createNationalRouteManifestLoaderV2({
    expectedMunicipalityCount: 1,
    fetchImpl: async () => response(manifest)
  });
  await assert.rejects(loader.load(), /未完成/);
});

test('rejects manifests that do not cover the expected national municipality count', async () => {
  const loader = createNationalRouteManifestLoaderV2({
    expectedMunicipalityCount: 1725,
    fetchImpl: async () => response(readyManifest())
  });
  await assert.rejects(loader.load(), /市区町村数が不足/);
});

test('custom-size fixtures do not apply the full nationwide exclusion gate', async () => {
  const manifest = readyManifest();
  manifest.excludedMunicipalityIds = ['01698'];
  const loader = createNationalRouteManifestLoaderV2({
    expectedMunicipalityCount: 1,
    fetchImpl: async () => response(manifest)
  });
  // Custom-sized fixtures do not apply the nationwide exclusion policy.
  const result = await loader.load();
  assert.equal(result.summary.municipalityCount, 1);
});

test('rejects failed requests and permits a retry after failure', async () => {
  let calls = 0;
  const loader = createNationalRouteManifestLoaderV2({
    expectedMunicipalityCount: 1,
    fetchImpl: async () => {
      calls += 1;
      return calls === 1 ? response(null, false) : response(readyManifest());
    }
  });
  await assert.rejects(loader.load(), /読み込めません/);
  const result = await loader.load();
  assert.equal(result.summary.municipalityCount, 1);
  assert.equal(calls, 2);
});

test('clearCache forces a fresh manifest fetch', async () => {
  let calls = 0;
  const loader = createNationalRouteManifestLoaderV2({
    expectedMunicipalityCount: 1,
    fetchImpl: async () => { calls += 1; return response(readyManifest()); }
  });
  await loader.load();
  loader.clearCache();
  await loader.load();
  assert.equal(calls, 2);
});

test('nationwide loader policy expects 1,724 visits and exactly the three excluded municipality IDs', () => {
  assert.equal(DEFAULT_NATIONAL_MUNICIPALITY_COUNT, 1724);
  assert.deepEqual(DEFAULT_EXCLUDED_NATIONAL_MUNICIPALITY_IDS, ['01698','01700','13362']);
});
