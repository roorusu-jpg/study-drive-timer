import test from 'node:test';
import assert from 'node:assert/strict';
import { encodePolyline6 } from './polyline6.js';
import { measurePolyline } from './engine.js';
import { validateNationalRouteManifestV2 } from './manifest-v2.js';

const roadA = [
  { lat: 35.6812, lon: 139.7671 },
  { lat: 35.6820, lon: 139.7700 }
];
const roadB = [
  { lat: 34.7000, lon: 135.3000 },
  { lat: 34.7010, lon: 135.3010 }
];
const roadVisitAToPortA = [
  { lat: 35.6820, lon: 139.7700 },
  { lat: 34.7000, lon: 135.3000 }
];
const roadPortBToVisitB = [
  { lat: 34.6000, lon: 135.5000 },
  { lat: 34.7010, lon: 135.3010 }
];
const roadVisitBToStart = [
  { lat: 34.7010, lon: 135.3010 },
  { lat: 35.6812, lon: 139.7671 }
];
const chord = [
  { lat: 34.7000, lon: 135.3000 },
  { lat: 34.6000, lon: 135.5000 }
];
const portEvidence = {
  sourceUrl: 'https://operator.example.test/port',
  accessedOn: '2026-12-18',
  license: 'Coordinates supplied for synthetic test only'
};

function fixture() {
  return {
    schemaVersion: 2,
    routeVersion: 'synthetic-v2-test',
    status: 'research_only',
    startLocation: { id: 'TOKYO_STATION', name: 'Tokyo Station', lat: 35.6812, lon: 139.7671 },
    municipalities: [
      { id: 'A', name: 'A town', visitNodeId: 'visit:A' },
      { id: 'B', name: 'B town', visitNodeId: 'visit:B' }
    ],
    visitOrder: ['A', 'B'],
    routeNodes: [
      { id: 'TOKYO_STATION', nodeType: 'start', lat: 35.6812, lon: 139.7671 },
      { id: 'visit:A', nodeType: 'municipality_visit', municipalityId: 'A', lat: 35.6820, lon: 139.7700 },
      { id: 'port:A', nodeType: 'port', name: 'Port A', municipalityId: 'A', lat: 34.7000, lon: 135.3000, coordinateEvidence: portEvidence },
      { id: 'port:B', nodeType: 'port', name: 'Port B', municipalityId: 'B', lat: 34.6000, lon: 135.5000, coordinateEvidence: portEvidence },
      { id: 'visit:B', nodeType: 'municipality_visit', municipalityId: 'B', lat: 34.7010, lon: 135.3010 }
    ],
    legs: [
      {
        id: 'road-1', fromNodeId: 'TOKYO_STATION', toNodeId: 'visit:A',
        transport: 'road', geometryPolyline6: encodePolyline6(roadA), estimatedDurationSeconds: 10,
        distanceMeters: measurePolyline(roadA),
        source: { provider: 'Synthetic road graph', roadDatasetVersion: 'fixture-v1', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' }
      },
      {
        id: 'road-2', fromNodeId: 'visit:A', toNodeId: 'port:A',
        transport: 'road', geometry: roadVisitAToPortA, distanceMeters: measurePolyline(roadVisitAToPortA), estimatedDurationSeconds: 10,
        source: { provider: 'Synthetic road graph', roadDatasetVersion: 'fixture-v1', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' }
      },
      {
        id: 'ship-1', fromNodeId: 'port:A', toNodeId: 'port:B',
        transport: 'ship', shipRouteId: 'synthetic-service',
        geometryType: 'schematic_port_chord', geometry: chord,
        distanceMeters: measurePolyline(chord), scheduledDurationSeconds: 1800,
        evidence: 'Synthetic fixture; not a real ferry service',
        sourceUrl: 'https://operator.example.test/timetable',
        service: {
          operator: 'Synthetic Operator', direction: 'Port A to Port B',
          validFrom: '2026-12-01', validThrough: '2027-03-31'
        },
        geometrySource: { provider: 'Synthetic test coordinates', accessedOn: '2026-12-18', license: 'Test-only' },
        gameVehicleMode: 'ship_mode_not_loaded_aboard',
        vehicleCarriageUsedByGame: false
      },
      {
        id: 'road-3', fromNodeId: 'port:B', toNodeId: 'visit:B',
        transport: 'road', geometry: roadPortBToVisitB, distanceMeters: measurePolyline(roadPortBToVisitB), estimatedDurationSeconds: 10,
        source: { provider: 'Synthetic road graph', roadDatasetVersion: 'fixture-v1', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' }
      },
      {
        id: 'road-4', fromNodeId: 'visit:B', toNodeId: 'TOKYO_STATION',
        transport: 'road', geometry: roadVisitBToStart, distanceMeters: measurePolyline(roadVisitBToStart), estimatedDurationSeconds: 10,
        source: { provider: 'Synthetic road graph', roadDatasetVersion: 'fixture-v1', license: 'Synthetic test only', licenseUrl: 'https://example.test/license', attribution: 'Synthetic fixture attribution', sourceUrl: 'https://example.test/route', accessedOn: '2026-12-18' }
      }
    ]
  };
}

test('validates a continuous terminal-based route while counting only municipality visits', () => {
  const summary = validateNationalRouteManifestV2(fixture());
  assert.equal(summary.schemaVersion, 2);
  assert.equal(summary.municipalityCount, 2);
  assert.equal(summary.portNodeCount, 2);
  assert.equal(summary.legCount, 5);
  assert.ok(summary.totalRoadMeters > 0);
  assert.ok(summary.totalShipMeters > 0);
  assert.equal(summary.totalScheduledShipSeconds, 1800);
});

test('rejects a missing municipality in visitOrder', () => {
  const manifest = fixture();
  manifest.visitOrder = ['A'];
  assert.throws(() => validateNationalRouteManifestV2(manifest), /訪問順/);
});

test('rejects a route leg disconnected from the previous port or road leg', () => {
  const manifest = fixture();
  manifest.legs[3] = { ...manifest.legs[3], fromNodeId: 'visit:A' };
  assert.throws(() => validateNationalRouteManifestV2(manifest), /接続していません/);
});

test('rejects a ship leg whose endpoints are not both verified port nodes', () => {
  const manifest = fixture();
  const wrongDestinationGeometry = [chord[0], { lat: 34.7010, lon: 135.3010 }];
  manifest.legs[2] = {
    ...manifest.legs[2], toNodeId: 'visit:B', geometry: wrongDestinationGeometry,
    distanceMeters: measurePolyline(wrongDestinationGeometry)
  };
  manifest.legs.splice(3, 1);
  assert.throws(() => validateNationalRouteManifestV2(manifest), /港・運航・出典情報/);
});

test('rejects schematic chords without an official timetable duration', () => {
  const manifest = fixture();
  manifest.legs[2] = { ...manifest.legs[2], scheduledDurationSeconds: undefined };
  assert.throws(() => validateNationalRouteManifestV2(manifest), /公式所要時間/);
});

test('requires an official duration for navigated ship geometry', () => {
  const manifest = fixture();
  manifest.legs[2] = { ...manifest.legs[2], geometryType: 'navigated_route', scheduledDurationSeconds: undefined };
  assert.throws(() => validateNationalRouteManifestV2(manifest), /公式所要時間/);
});

test('rejects port coordinates without source and license provenance', () => {
  const manifest = fixture();
  manifest.routeNodes[2] = { ...manifest.routeNodes[2], coordinateEvidence: undefined };
  assert.throws(() => validateNationalRouteManifestV2(manifest), /港ノード/);
});

test('rejects road geometry whose recorded distance does not match its shape', () => {
  const manifest = fixture();
  manifest.legs[0] = { ...manifest.legs[0], distanceMeters: 1000000 };
  assert.throws(() => validateNationalRouteManifestV2(manifest), /距離と形状/);
});

test('rejects a route that does not return to the start node', () => {
  const manifest = fixture();
  const reversedLastRoad = [...roadPortBToVisitB].reverse();
  manifest.legs[4] = {
    ...manifest.legs[4], toNodeId: 'port:B', geometry: reversedLastRoad,
    distanceMeters: measurePolyline(reversedLastRoad)
  };
  assert.throws(() => validateNationalRouteManifestV2(manifest), /帰着/);
});

test('rejects a route that visits municipalities in a different order', () => {
  const manifest = fixture();
  manifest.visitOrder = ['B', 'A'];
  assert.throws(() => validateNationalRouteManifestV2(manifest), /訪問順/);
});


test('rejects route geometry that does not reach its declared graph nodes', () => {
  const manifest = fixture();
  manifest.legs[1] = {
    ...manifest.legs[1], geometry: [...roadVisitAToPortA].reverse(),
    distanceMeters: measurePolyline(roadVisitAToPortA)
  };
  assert.throws(() => validateNationalRouteManifestV2(manifest), /端点がノードから離れすぎています/);
});


test('rejects duplicate route leg IDs', () => {
  const manifest = fixture();
  manifest.legs[1] = { ...manifest.legs[1], id: manifest.legs[0].id };
  assert.throws(() => validateNationalRouteManifestV2(manifest), /IDが空または重複/);
});

test('rejects invalid port evidence dates', () => {
  const manifest = fixture();
  manifest.routeNodes[2] = {
    ...manifest.routeNodes[2],
    coordinateEvidence: { ...portEvidence, accessedOn: '2026-02-30' }
  };
  assert.throws(() => validateNationalRouteManifestV2(manifest), /港ノード/);
});

test('rejects ship geometry provenance without an access date', () => {
  const manifest = fixture();
  manifest.legs[2] = {
    ...manifest.legs[2],
    geometrySource: { provider: 'Synthetic test coordinates', license: 'Test-only' }
  };
  assert.throws(() => validateNationalRouteManifestV2(manifest), /港・運航・出典情報/);
});

test('rejects a service period whose end date precedes its start date', () => {
  const manifest = fixture();
  manifest.legs[2] = {
    ...manifest.legs[2],
    service: { ...manifest.legs[2].service, validFrom: '2027-04-01', validThrough: '2027-03-31' }
  };
  assert.throws(() => validateNationalRouteManifestV2(manifest), /港・運航・出典情報/);
});


test('rejects road legs without a positive estimated duration', () => {
  const manifest = fixture();
  delete manifest.legs[0].estimatedDurationSeconds;
  assert.throws(() => validateNationalRouteManifestV2(manifest), /推定所要時間/);
});

test('rejects road legs without API result license and attribution provenance', () => {
  const manifest = fixture();
  delete manifest.legs[0].source.license;
  assert.throws(() => validateNationalRouteManifestV2(manifest), /道路データ出典/);
});

test('rejects road legs with an unknown road graph version', () => {
  const manifest = fixture();
  manifest.legs[0] = {
    ...manifest.legs[0],
    source: { ...manifest.legs[0].source, roadDatasetVersion: 'unknown' }
  };
  assert.throws(() => validateNationalRouteManifestV2(manifest), /道路データ出典/);
});

test('rejects ship legs that do not explicitly keep the player car off the vessel',()=>{
  const manifest=fixture();
  delete manifest.legs[2].gameVehicleMode;
  assert.throws(()=>validateNationalRouteManifestV2(manifest),/船舶区間/);
});

test('rejects ship legs that mark the player car as carried aboard',()=>{
  const manifest=fixture();
  manifest.legs[2].vehicleCarriageUsedByGame=true;
  assert.throws(()=>validateNationalRouteManifestV2(manifest),/船舶区間/);
});
