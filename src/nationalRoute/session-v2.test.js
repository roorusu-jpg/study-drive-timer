import test from 'node:test';
import assert from 'node:assert/strict';
import { measurePolyline } from './engine.js';
import {
  advanceDriveSessionV2,
  createDriveSessionV2,
  getDriveSessionSnapshotV2,
  pauseDriveSessionV2,
  restDriveSessionV2,
  resumeDriveSessionV2
} from './session-v2.js';

const start = { lat: 35.6812, lon: 139.7671 };
const visit = { lat: 35.6912, lon: 139.7671 };
const back = [visit, start];
const outward = [start, visit];
const length = geometry => measurePolyline(geometry);

function startSession(manifest, options) {
  return resumeDriveSessionV2(createDriveSessionV2(manifest, options));
}

function roadManifest() {
  return {
    schemaVersion: 2,
    routeVersion: 'session-test-road',
    status: 'ready',
    startLocation: { id: 'TOKYO_STATION', name: 'Tokyo Station', ...start },
    municipalities: [{ id: 'A', name: 'A', visitNodeId: 'visit:A' }],
    visitOrder: ['A'],
    routeNodes: [
      { id: 'TOKYO_STATION', nodeType: 'start', ...start },
      { id: 'visit:A', nodeType: 'municipality_visit', municipalityId: 'A', ...visit }
    ],
    legs: [
      { id: 'out', fromNodeId: 'TOKYO_STATION', toNodeId: 'visit:A',
        transport: 'road', geometry: outward, distanceMeters: length(outward), estimatedDurationSeconds: 10,
        source: { provider: 'synthetic', roadDatasetVersion: 'test', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' } },
      { id: 'back', fromNodeId: 'visit:A', toNodeId: 'TOKYO_STATION',
        transport: 'road', geometry: back, distanceMeters: length(back), estimatedDurationSeconds: 10,
        source: { provider: 'synthetic', roadDatasetVersion: 'test', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' } }
    ]
  };
}

function ferryManifest() {
  const portA = { lat: 34.7000, lon: 135.3000 };
  const portB = { lat: 34.6000, lon: 135.5000 };
  const arrive = { lat: 34.6010, lon: 135.5010 };
  const returnLeg = [arrive, start];
  const toPort = [start, portA];
  const fromPort = [portB, arrive];
  const chord = [portA, portB];
  const portEvidence = { sourceUrl: 'https://example.test/port', accessedOn: '2026-12-18', license: 'Synthetic test only' };
  return {
    schemaVersion: 2,
    routeVersion: 'session-test-ferry',
    status: 'ready',
    startLocation: { id: 'TOKYO_STATION', name: 'Tokyo Station', ...start },
    municipalities: [{ id: 'A', name: 'A', visitNodeId: 'visit:A' }],
    visitOrder: ['A'],
    routeNodes: [
      { id: 'TOKYO_STATION', nodeType: 'start', ...start },
      { id: 'port:A', nodeType: 'port', name: 'Port A', municipalityId: 'A', ...portA, coordinateEvidence: portEvidence },
      { id: 'port:B', nodeType: 'port', name: 'Port B', municipalityId: 'A', ...portB, coordinateEvidence: portEvidence },
      { id: 'visit:A', nodeType: 'municipality_visit', municipalityId: 'A', ...arrive }
    ],
    legs: [
      { id: 'to-port', fromNodeId: 'TOKYO_STATION', toNodeId: 'port:A', transport: 'road',
        geometry: toPort, distanceMeters: length(toPort), estimatedDurationSeconds: 10, source: { provider: 'synthetic', roadDatasetVersion: 'test', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' } },
      { id: 'ferry', fromNodeId: 'port:A', toNodeId: 'port:B', transport: 'ship',
        shipRouteId: 'synthetic-route', geometryType: 'schematic_port_chord', geometry: chord,
        distanceMeters: length(chord), scheduledDurationSeconds: 100,
        evidence: 'Synthetic fixture only', sourceUrl: 'https://example.test/timetable',
        service: { operator: 'Synthetic', direction: 'A to B', validFrom: '2026-01-01', validThrough: '2027-01-01' },
        geometrySource: { provider: 'Synthetic', accessedOn: '2026-12-18', license: 'Test only' }, gameVehicleMode: 'ship_mode_not_loaded_aboard', vehicleCarriageUsedByGame: false },
      { id: 'to-visit', fromNodeId: 'port:B', toNodeId: 'visit:A', transport: 'road',
        geometry: fromPort, distanceMeters: length(fromPort), estimatedDurationSeconds: 10, source: { provider: 'synthetic', roadDatasetVersion: 'test', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' } },
      { id: 'return', fromNodeId: 'visit:A', toNodeId: 'TOKYO_STATION', transport: 'road',
        geometry: returnLeg, distanceMeters: length(returnLeg), estimatedDurationSeconds: 10, source: { provider: 'synthetic', roadDatasetVersion: 'test', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' } }
    ]
  };
}

test('new national route sessions wait at Tokyo Station until the player presses start', () => {
  const route = roadManifest();
  const waiting = createDriveSessionV2(route, { driveLimitSeconds: 10 });
  assert.equal(waiting.status, 'paused');
  assert.equal(waiting.routePlayback.totalDistanceMeters, 0);
  const unchanged = advanceDriveSessionV2(waiting, route, { elapsedSeconds: 5, travelledMeters: 500 });
  assert.equal(unchanged.drivingSeconds, 0);
  assert.equal(unchanged.routePlayback.totalDistanceMeters, 0);
  assert.equal(resumeDriveSessionV2(waiting).status, 'running');
});

test('pause freezes route progress and the continuous-driving timer', () => {
  const route = roadManifest();
  let session = startSession(route, { driveLimitSeconds: 10 });
  session = advanceDriveSessionV2(session, route, { elapsedSeconds: 4, travelledMeters: 400 });
  const beforePause = session.routePlayback.totalDistanceMeters;
  session = pauseDriveSessionV2(session);
  session = advanceDriveSessionV2(session, route, { elapsedSeconds: 30, travelledMeters: 3000 });
  assert.equal(session.drivingSeconds, 4);
  assert.equal(session.routePlayback.totalDistanceMeters, beforePause);
  assert.equal(session.status, 'paused');
});

test('resume continues from the saved route position and saved timer', () => {
  const route = roadManifest();
  let session = startSession(route, { driveLimitSeconds: 20 });
  session = advanceDriveSessionV2(session, route, { elapsedSeconds: 5, travelledMeters: 500 });
  const savedMeters = session.routePlayback.totalDistanceMeters;
  session = pauseDriveSessionV2(session);
  session = resumeDriveSessionV2(session);
  session = advanceDriveSessionV2(session, route, { elapsedSeconds: 2, travelledMeters: 200 });
  assert.equal(session.drivingSeconds, 7);
  assert.ok(session.routePlayback.totalDistanceMeters > savedMeters);
  assert.equal(session.status, 'running');
});

test('rest resets only the 180-minute clock and preserves route position and points', () => {
  const route = roadManifest();
  let session = startSession(route, { driveLimitSeconds: 20 });
  session = advanceDriveSessionV2(session, route, { elapsedSeconds: 8, travelledMeters: 1200 });
  const routeBeforeRest = session.routePlayback;
  session = restDriveSessionV2(session);
  assert.equal(session.drivingSeconds, 0);
  assert.equal(session.restCount, 1);
  assert.equal(session.routePlayback.totalDistanceMeters, routeBeforeRest.totalDistanceMeters);
  assert.equal(session.routePlayback.points, routeBeforeRest.points);
  assert.equal(session.routePlayback.legIndex, routeBeforeRest.legIndex);
  session = resumeDriveSessionV2(session);
  assert.equal(session.status, 'running');
});

test('automatically pauses exactly at the 180-minute limit and discards over-limit movement', () => {
  const route = roadManifest();
  let session = startSession(route, { driveLimitSeconds: 10 });
  session = advanceDriveSessionV2(session, route, { elapsedSeconds: 15, travelledMeters: 1500 });
  assert.equal(session.status, 'rest_required');
  assert.equal(session.drivingSeconds, 10);
  assert.ok(Math.abs(session.routePlayback.totalDistanceMeters - 1000) < 0.01);
  assert.equal(resumeDriveSessionV2(session).status, 'rest_required');
  session = restDriveSessionV2(session);
  assert.equal(session.status, 'paused');
  assert.equal(session.drivingSeconds, 0);
  assert.equal(resumeDriveSessionV2(session).status, 'running');
});

test('schematic ferry uses official timetable time while the same rest clock advances', () => {
  const route = ferryManifest();
  let session = startSession(route, { driveLimitSeconds: 200 });
  const toPortMeters = measurePolyline([start, { lat: 34.7000, lon: 135.3000 }]);
  session = advanceDriveSessionV2(session, route, { elapsedSeconds: 5, travelledMeters: toPortMeters });
  assert.equal(session.routePlayback.transportMode, 'ship');
  session = advanceDriveSessionV2(session, route, { elapsedSeconds: 50, travelledMeters: 0 });
  assert.equal(session.drivingSeconds, 55);
  assert.equal(session.routePlayback.elapsedOnLegSeconds, 50);
  assert.equal(session.routePlayback.transportMode, 'ship');
  const snapshot = getDriveSessionSnapshotV2(session, route);
  assert.equal(snapshot.remainingDrivingSeconds, 145);
});

test('navigated ship geometry advances by official scheduled time',()=>{
  const route = ferryManifest();
  const portA = route.legs[1].geometry[0];
  const portB = route.legs[1].geometry[1];
  const navigatedGeometry = [portA, {lat:34.65,lon:135.4}, portB];
  route.legs[1] = {
    ...route.legs[1], geometryType:'navigated_route',
    geometry:navigatedGeometry,
    distanceMeters:length(navigatedGeometry), scheduledDurationSeconds:1800
  };
  let session=startSession(route,{driveLimitSeconds:2000});
  const toPortMeters=measurePolyline([start,{lat:34.7,lon:135.3}]);
  session=advanceDriveSessionV2(session,route,{elapsedSeconds:5,travelledMeters:toPortMeters});
  assert.equal(session.routePlayback.transportMode,'ship');
  session=advanceDriveSessionV2(session,route,{elapsedSeconds:900,travelledMeters:0});
  assert.equal(session.routePlayback.elapsedOnLegSeconds,900);
  assert.ok(Math.abs(session.routePlayback.distanceAlongLegMeters-route.legs[1].distanceMeters/2)<1);
});

test('rejects negative elapsed time and mismatched route versions', () => {
  const route = roadManifest();
  const session = createDriveSessionV2(route);
  assert.throws(() => advanceDriveSessionV2(session, route, { elapsedSeconds: -1 }), /0以上/);
  const other = { ...route, routeVersion: 'different' };
  assert.throws(() => advanceDriveSessionV2(session, other, { elapsedSeconds: 1 }), /一致しません/);
});

test('uses ORS-derived road duration to move the car and keeps distance proportional to time', () => {
  const route = roadManifest();
  let session = startSession(route, { driveLimitSeconds: 20 });
  session = advanceDriveSessionV2(session, route, { elapsedSeconds: 4 });
  assert.equal(session.drivingSeconds, 4);
  assert.ok(Math.abs(session.routePlayback.distanceAlongLegMeters - route.legs[0].distanceMeters * 0.4) < 0.05);
  assert.equal(session.routePlayback.elapsedOnLegSeconds, 4);
  session = advanceDriveSessionV2(session, route, { elapsedSeconds: 6 });
  assert.equal(session.routePlayback.legIndex, 1);
  assert.equal(session.routePlayback.elapsedOnLegSeconds, 0);
});

test('accepts omitted distance for timed road movement', () => {
  const route = roadManifest();
  let session = startSession(route, { driveLimitSeconds: 20 });
  session = advanceDriveSessionV2(session, route, { elapsedSeconds: 4 });
  assert.equal(session.drivingSeconds, 4);
  assert.ok(session.routePlayback.distanceAlongLegMeters > 0);
});
