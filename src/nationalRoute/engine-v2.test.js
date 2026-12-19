import test from 'node:test';
import assert from 'node:assert/strict';
import { measurePolyline } from './engine.js';
import {
  advanceRouteDistanceV2,
  advanceSchematicShipTimeV2,
  createRoutePlaybackV2,
  getRoutePlaybackSnapshotV2
} from './engine-v2.js';

const p = (lat, lon) => ({ lat, lon });
const start = p(35.6812, 139.7671);
const visitA = p(35.6820, 139.7700);
const portA = p(34.7000, 135.3000);
const portB = p(34.6000, 135.5000);
const visitB = p(34.7010, 135.3010);
const road1 = [start, visitA];
const road2 = [visitA, portA];
const chord = [portA, portB];
const road3 = [portB, visitB];
const road4 = [visitB, start];
const distance = geometry => measurePolyline(geometry);
const portEvidence = {
  sourceUrl: 'https://example.test/port',
  accessedOn: '2026-12-18',
  license: 'Synthetic fixture only'
};

function manifest() {
  return {
    schemaVersion: 2,
    routeVersion: 'playback-v2-test',
    status: 'ready',
    startLocation: { id: 'TOKYO_STATION', name: 'Tokyo Station', ...start },
    municipalities: [
      { id: 'A', name: 'A', visitNodeId: 'visit:A' },
      { id: 'B', name: 'B', visitNodeId: 'visit:B' }
    ],
    visitOrder: ['A', 'B'],
    routeNodes: [
      { id: 'TOKYO_STATION', nodeType: 'start', ...start },
      { id: 'visit:A', nodeType: 'municipality_visit', municipalityId: 'A', ...visitA },
      { id: 'port:A', nodeType: 'port', name: 'Port A', municipalityId: 'A', ...portA, coordinateEvidence: portEvidence },
      { id: 'port:B', nodeType: 'port', name: 'Port B', municipalityId: 'B', ...portB, coordinateEvidence: portEvidence },
      { id: 'visit:B', nodeType: 'municipality_visit', municipalityId: 'B', ...visitB }
    ],
    legs: [
      { id: 'road-1', fromNodeId: 'TOKYO_STATION', toNodeId: 'visit:A', transport: 'road',
        geometry: road1, distanceMeters: distance(road1), estimatedDurationSeconds: 10, durationEstimate: {provider:'openrouteservice',profile:'driving-car',method:'route_duration_proportional_to_split_road_distance'}, source: { provider: 'test', roadDatasetVersion: 'fixture', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' } },
      { id: 'road-2', fromNodeId: 'visit:A', toNodeId: 'port:A', transport: 'road',
        geometry: road2, distanceMeters: distance(road2), estimatedDurationSeconds: 10, durationEstimate: {provider:'openrouteservice',profile:'driving-car',method:'route_duration_proportional_to_split_road_distance'}, source: { provider: 'test', roadDatasetVersion: 'fixture', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' } },
      { id: 'ship-1', fromNodeId: 'port:A', toNodeId: 'port:B', transport: 'ship',
        shipRouteId: 'synthetic-ferry', geometryType: 'schematic_port_chord', geometry: chord,
        distanceMeters: distance(chord), scheduledDurationSeconds: 1200,
        evidence: 'Synthetic test fixture; not an actual service',
        sourceUrl: 'https://example.test/timetable',
        service: { operator: 'Synthetic', direction: 'A to B', validFrom: '2026-01-01', validThrough: '2027-01-01' },
        geometrySource: { provider: 'Synthetic points', accessedOn: '2026-12-18', license: 'Test-only' }, gameVehicleMode: 'ship_mode_not_loaded_aboard', vehicleCarriageUsedByGame: false },
      { id: 'road-3', fromNodeId: 'port:B', toNodeId: 'visit:B', transport: 'road',
        geometry: road3, distanceMeters: distance(road3), estimatedDurationSeconds: 10, durationEstimate: {provider:'openrouteservice',profile:'driving-car',method:'route_duration_proportional_to_split_road_distance'}, source: { provider: 'test', roadDatasetVersion: 'fixture', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' } },
      { id: 'road-4', fromNodeId: 'visit:B', toNodeId: 'TOKYO_STATION', transport: 'road',
        geometry: road4, distanceMeters: distance(road4), estimatedDurationSeconds: 10, durationEstimate: {provider:'openrouteservice',profile:'driving-car',method:'route_duration_proportional_to_split_road_distance'}, source: { provider: 'test', roadDatasetVersion: 'fixture', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' } }
    ]
  };
}

test('starts at Tokyo Station in car mode and records a municipality only on arrival', () => {
  const route = manifest();
  let state = createRoutePlaybackV2(route);
  assert.equal(state.transportMode, 'car');
  assert.equal(state.position.lat, start.lat);
  assert.deepEqual(state.completedMunicipalityIds, []);

  state = advanceRouteDistanceV2(state, route, distance(road1));
  assert.deepEqual(state.completedMunicipalityIds, ['A']);
  assert.equal(state.transportMode, 'car');
  assert.equal(state.legIndex, 1);
});

test('switches car to ship at a departure port and back to car at arrival port', () => {
  const route = manifest();
  let state = createRoutePlaybackV2(route);
  state = advanceRouteDistanceV2(state, route, distance(road1) + distance(road2));
  assert.equal(state.transportMode, 'ship');
  assert.equal(state.legIndex, 2);
  assert.equal(state.completedMunicipalityIds.length, 1);

  state = advanceSchematicShipTimeV2(state, route, 1200);
  assert.equal(state.transportMode, 'car');
  assert.equal(state.legIndex, 3);
  assert.equal(state.completedMunicipalityIds.length, 1);
  assert.ok(Math.abs(state.position.lat - portB.lat) < 0.000001);
});

test('car distance stops at the departure port instead of advancing a ship leg', () => {
  const route = manifest();
  const state = createRoutePlaybackV2(route);
  const next = advanceRouteDistanceV2(state, route, distance(road1) + distance(road2) + 500);
  assert.equal(next.transportMode, 'ship');
  assert.equal(next.legIndex, 2);
  assert.equal(next.distanceAlongLegMeters, 0);
  assert.ok(Math.abs(next.totalDistanceMeters - distance(road1) - distance(road2)) < 0.01);
});

test('schematic ferry follows official elapsed duration and awards approximate chord distance', () => {
  const route = manifest();
  let state = createRoutePlaybackV2(route);
  state = advanceRouteDistanceV2(state, route, distance(road1) + distance(road2));
  const before = state.totalDistanceMeters;
  state = advanceSchematicShipTimeV2(state, route, 600);
  assert.equal(state.elapsedOnLegSeconds, 600);
  assert.ok(Math.abs(state.distanceAlongLegMeters - distance(chord) / 2) < 0.01);
  assert.equal(state.transportMode, 'ship');
  assert.ok(state.totalDistanceMeters > before);
  assert.throws(() => advanceRouteDistanceV2(
    { ...state, legIndex: 2, distanceAlongLegMeters: 0 }, route, 10
  ), /公式所要時間/);
});

test('carries kilometre remainders across legs and completes the full loop', () => {
  const route = manifest();
  let state = createRoutePlaybackV2(route);
  const allRoad = distance(road1) + distance(road2);
  state = advanceRouteDistanceV2(state, route, allRoad);
  state = advanceSchematicShipTimeV2(state, route, 1200);
  state = advanceRouteDistanceV2(state, route, distance(road3) + distance(road4));
  assert.equal(state.status, 'completed');
  assert.equal(state.points, Math.floor(state.totalDistanceMeters / 1000));
  assert.equal(state.completedMunicipalityIds.join(','), 'A,B');
  assert.equal(state.transportMode, 'car');
  const snapshot = getRoutePlaybackSnapshotV2(state, route);
  assert.equal(snapshot.completedMunicipalityCount, 2);
  assert.equal(snapshot.status, 'completed');
});

test('rejects negative movement and mismatched route versions', () => {
  const route = manifest();
  const state = createRoutePlaybackV2(route);
  assert.throws(() => advanceRouteDistanceV2(state, route, -1), /0以上/);
  assert.throws(() => advanceSchematicShipTimeV2(state, route, -1), /0以上/);
  assert.throws(() => advanceRouteDistanceV2({ ...state, routeVersion: 'other' }, route, 1), /一致しません/);
});


test('refuses to start playback from a research-only manifest', () => {
  const draft = manifest();
  draft.status = 'research_only';
  assert.throws(() => createRoutePlaybackV2(draft), /未完成/);
});
