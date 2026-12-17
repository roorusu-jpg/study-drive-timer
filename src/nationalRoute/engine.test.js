import test from 'node:test';
import assert from 'node:assert/strict';
import { encodePolyline6, decodePolyline6 } from './polyline6.js';
import { createNationalRouteLoader } from './loader.js';
import {
  advanceDistance,
  getLegScheduledDurationSeconds,
  getSchematicFerryProgress,
  measurePolyline,
  pointAtDistance,
  validateRouteManifest
} from './engine.js';

const road = [
  { lat: 35.6812, lon: 139.7671 },
  { lat: 35.6820, lon: 139.7700 },
  { lat: 35.6840, lon: 139.7720 }
];

test('measures a road polyline and interpolates only on its geometry', () => {
  const distance = measurePolyline(road);
  assert.ok(distance > 0);
  const halfway = pointAtDistance(road, distance / 2);
  assert.ok(Number.isFinite(halfway.lat));
  assert.ok(Number.isFinite(halfway.lon));
});

test('rejects missing or invalid road geometry', () => {
  assert.throws(() => measurePolyline([{ lat: 35, lon: 139 }]));
  assert.throws(() => measurePolyline([{ lat: 35, lon: 139 }, { lat: 80, lon: 139 }]));
});

test('awards one point per completed kilometre and carries the remainder', () => {
  const first = advanceDistance({
    legDistanceMeters: 1600,
    travelledMeters: 1600,
    fractionalMeters: 0
  });
  assert.equal(first.pointsEarned, 1);
  assert.equal(first.fractionalMeters, 600);
  const second = advanceDistance({
    legDistanceMeters: 900,
    travelledMeters: 900,
    fractionalMeters: first.fractionalMeters
  });
  assert.equal(second.pointsEarned, 1);
  assert.equal(second.fractionalMeters, 500);
});

test('validates a complete Tokyo Station loop through every municipality', () => {
  const manifest = {
    schemaVersion: 1,
    routeVersion: 'test-v2',
    startLocation: { id: 'TOKYO_STATION' },
    municipalities: [{ id: 'A' }, { id: 'B' }],
    legs: [
      { fromMunicipalityId: 'TOKYO_STATION', toMunicipalityId: 'A',
        transport: 'road', geometry: road, distanceMeters: measurePolyline(road) },
      { fromMunicipalityId: 'A', toMunicipalityId: 'B',
        transport: 'road', geometry: road, distanceMeters: measurePolyline(road) },
      { fromMunicipalityId: 'B', toMunicipalityId: 'TOKYO_STATION',
        transport: 'ship', shipRouteId: 'test-return-ferry',
        geometry: road, distanceMeters: measurePolyline(road),
        evidence: 'Synthetic test fixture only',
        sourceUrl: 'https://example.invalid/test-fixture' }
    ]
  };
  const summary = validateRouteManifest(manifest);
  assert.equal(summary.municipalityCount, 2);
  assert.equal(summary.legCount, 3);
  assert.throws(() => validateRouteManifest({
    ...manifest,
    legs: manifest.legs.slice(0, 2)
  }));
  assert.throws(() => validateRouteManifest({
    ...manifest,
    legs: manifest.legs.map((leg, index) => index === 2
      ? { ...leg, toMunicipalityId: 'C' }
      : leg)
  }));
});

test('encodes and decodes compact polyline6 geometry without losing road shape', () => {
  const encoded = encodePolyline6(road);
  const decoded = decodePolyline6(encoded);
  assert.ok(encoded.length < JSON.stringify(road).length);
  assert.equal(decoded.length, road.length);
  decoded.forEach((point, index) => {
    assert.ok(Math.abs(point.lat - road[index].lat) <= 0.000001);
    assert.ok(Math.abs(point.lon - road[index].lon) <= 0.000001);
  });
  assert.ok(Math.abs(measurePolyline(encoded) - measurePolyline(road)) < 0.3);
});

test('validates compact encoded road geometry and interpolates on it', () => {
  const encoded = encodePolyline6(road);
  const manifest = {
    schemaVersion: 1,
    routeVersion: 'encoded-test-v1',
    startLocation: { id: 'TOKYO_STATION' },
    municipalities: [{ id: 'A' }],
    legs: [
      { fromMunicipalityId: 'TOKYO_STATION', toMunicipalityId: 'A',
        transport: 'road', geometryPolyline6: encoded, distanceMeters: measurePolyline(road) },
      { fromMunicipalityId: 'A', toMunicipalityId: 'TOKYO_STATION',
        transport: 'road', geometryPolyline6: encoded, distanceMeters: measurePolyline(road) }
    ]
  };
  assert.equal(validateRouteManifest(manifest).legCount, 2);
  const point = pointAtDistance(encoded, measurePolyline(road) / 2);
  assert.ok(Number.isFinite(point.lat));
});

test('loads only the requested route chunk and caches it', async () => {
  const calls = [];
  const index = {
    schemaVersion: 1,
    routeVersion: 'loader-test',
    legCount: 2,
    chunks: [{ id: '0000', file: 'chunk-0000.json', fromLeg: 0, toLegExclusive: 2 }]
  };
  const chunk = {
    routeVersion: 'loader-test',
    fromLeg: 0,
    toLegExclusive: 2,
    legs: [{ transport: 'road', geometryPolyline6: encodePolyline6(road) },
      { transport: 'ferry', ferryRouteId: 'test' }]
  };
  const fetchMock = async url => {
    calls.push(String(url));
    if (String(url).endsWith('/index.json')) return new Response(JSON.stringify(index));
    if (String(url).endsWith('/chunk-0000.json')) return new Response(JSON.stringify(chunk));
    return new Response('', { status: 404 });
  };
  const loader = createNationalRouteLoader({
    indexUrl: '/data/national-route/index.json',
    fetchImpl: fetchMock
  });
  const first = await loader.loadLeg(0);
  const second = await loader.loadLeg(1);
  assert.equal(first.transport, 'road');
  assert.equal(second.transport, 'ferry');
  assert.equal(loader.getCachedChunkCount(), 1);
  assert.equal(calls.filter(url => url.endsWith('/chunk-0000.json')).length, 1);
});

test('ship legs follow explicit sea geometry and earn the same distance points', () => {
  const shipGeometry = [
    { lat: 34.7000, lon: 135.3000 },
    { lat: 34.6500, lon: 135.4000 },
    { lat: 34.6000, lon: 135.5000 }
  ];
  const shipMeters = measurePolyline(shipGeometry);
  const manifest = {
    schemaVersion: 1,
    routeVersion: 'ship-distance-test-v1',
    startLocation: { id: 'PORT_A' },
    municipalities: [{ id: 'ISLAND_B' }],
    legs: [
      {
        fromMunicipalityId: 'PORT_A',
        toMunicipalityId: 'ISLAND_B',
        transport: 'ship',
        shipRouteId: 'reviewed-route-a-b',
        geometry: shipGeometry,
        distanceMeters: shipMeters,
        evidence: 'Test fixture only; not a real service route',
        sourceUrl: 'https://example.invalid/test-route'
      },
      {
        fromMunicipalityId: 'ISLAND_B',
        toMunicipalityId: 'PORT_A',
        transport: 'road',
        geometry: road,
        distanceMeters: measurePolyline(road)
      }
    ]
  };
  const summary = validateRouteManifest(manifest);
  assert.equal(summary.totalShipMeters, shipMeters);
  const middle = pointAtDistance(shipGeometry, shipMeters / 2);
  assert.ok(middle.lon > 135.3 && middle.lon < 135.5);
  const earned = advanceDistance({
    legDistanceMeters: shipMeters,
    travelledMeters: shipMeters,
    fractionalMeters: 0
  });
  assert.equal(earned.pointsEarned, Math.floor(shipMeters / 1000));
  assert.equal(earned.legCompleted, true);
});


test('accepts schematic ferry port chords only with official duration', () => {
  const chord = [
    { lat: 34.7000, lon: 135.3000 },
    { lat: 34.6000, lon: 135.5000 }
  ];
  const meters = measurePolyline(chord);
  const manifest = {
    schemaVersion: 1,
    routeVersion: 'schematic-ferry-test-v1',
    startLocation: { id: 'PORT_A' },
    municipalities: [{ id: 'ISLAND_B' }],
    legs: [
      {
        fromMunicipalityId: 'PORT_A',
        toMunicipalityId: 'ISLAND_B',
        transport: 'ship',
        shipRouteId: 'verified-test-service',
        geometry: chord,
        geometryType: 'schematic_port_chord',
        distanceMeters: meters,
        scheduledDurationSeconds: 1200,
        evidence: 'Test fixture only; official timetable duration represented',
        sourceUrl: 'https://example.invalid/test-timetable'
      },
      {
        fromMunicipalityId: 'ISLAND_B',
        toMunicipalityId: 'PORT_A',
        transport: 'road',
        geometry: road,
        distanceMeters: measurePolyline(road)
      }
    ]
  };
  const summary = validateRouteManifest(manifest);
  assert.equal(summary.totalScheduledShipSeconds, 1200);
  assert.equal(getLegScheduledDurationSeconds(manifest.legs[0]), 1200);
  assert.equal(getLegScheduledDurationSeconds(manifest.legs[1]), null);
  assert.deepEqual(getSchematicFerryProgress(manifest.legs[0], 0), {
    fraction: 0,
    distanceAlongLegMeters: 0,
    completed: false,
    scheduledDurationSeconds: 1200
  });
  const halfway = getSchematicFerryProgress(manifest.legs[0], 600);
  assert.equal(halfway.fraction, 0.5);
  assert.ok(Math.abs(halfway.distanceAlongLegMeters - meters / 2) < 0.001);
  assert.equal(getSchematicFerryProgress(manifest.legs[0], 1200).completed, true);
  assert.equal(getSchematicFerryProgress(manifest.legs[0], 1600).fraction, 1);
  assert.throws(() => getSchematicFerryProgress(manifest.legs[0], -1));
  assert.throws(() => getSchematicFerryProgress(manifest.legs[1], 30));
  assert.throws(() => validateRouteManifest({
    ...manifest,
    legs: manifest.legs.map((leg, index) => index === 0
      ? { ...leg, scheduledDurationSeconds: undefined }
      : leg)
  }));
  assert.throws(() => validateRouteManifest({
    ...manifest,
    legs: manifest.legs.map((leg, index) => index === 0
      ? { ...leg, geometry: [chord[0], chord[1], chord[0]] }
      : leg)
  }));
});
