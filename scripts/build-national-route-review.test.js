import test from 'node:test';
import assert from 'node:assert/strict';
import { encodePolyline6 } from '../src/nationalRoute/polyline6.js';
import { buildNationalRouteReviewBundle } from './build-national-route-review.js';

const p0 = { lat: 35.6812, lon: 139.7671 };
const p1 = { lat: 35.6820, lon: 139.7700 };
const p2 = { lat: 35.6830, lon: 139.7730 };
const p3 = { lat: 35.6840, lon: 139.7760 };
const source = {
  routeVersion: 'review-test',
  status: 'road_legs_retrieved_transfer_review_pending',
  startLocation: { id: 'TOKYO_STATION', name: '東京駅', ...p0 },
  orderedMunicipalityIds: ['A', 'B', 'C'],
  legs: [
    { fromMunicipalityId: 'TOKYO_STATION', toMunicipalityId: 'A', distanceMeters: 300, geometryPolyline6: encodePolyline6([p0,p1]) },
    { fromMunicipalityId: 'B', toMunicipalityId: 'C', distanceMeters: 300, geometryPolyline6: encodePolyline6([p2,p3]) },
    { fromMunicipalityId: 'C', toMunicipalityId: 'TOKYO_STATION', distanceMeters: 300, geometryPolyline6: encodePolyline6([p3,p0]) }
  ],
  unresolvedTransfers: [
    { fromMunicipalityId: 'A', toMunicipalityId: 'B', reason: 'Ferry evidence required' }
  ],
  unresolvedMunicipalities: [{ id: 'D', name: 'D' }]
};

test('creates a complete ordered audit bundle without inventing missing transfers', () => {
  const bundle = buildNationalRouteReviewBundle(source);
  assert.equal(bundle.status, 'research_only');
  assert.equal(bundle.playable, false);
  assert.equal(bundle.expectedMunicipalityCount, 3);
  assert.equal(bundle.edgeCount, 4);
  assert.equal(bundle.roadEdgeCount, 3);
  assert.equal(bundle.unresolvedTransferCount, 1);
  assert.equal(bundle.edges[1].transport, 'unresolved');
  assert.deepEqual(bundle.edges[1].fromCoordinate, p1);
  assert.deepEqual(bundle.edges[1].toCoordinate, p2);
  assert.equal(bundle.unresolvedMunicipalities.length, 1);
});

test('rejects missing edge coverage instead of silently skipping it', () => {
  const broken = { ...source, unresolvedTransfers: [] };
  assert.throws(() => buildNationalRouteReviewBundle(broken), /区間があります/);
});

test('rejects duplicate municipality IDs in the visit order', () => {
  const broken = { ...source, orderedMunicipalityIds: ['A', 'A'] };
  assert.throws(() => buildNationalRouteReviewBundle(broken), /重複/);
});
