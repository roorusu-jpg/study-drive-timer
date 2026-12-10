import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceDistance,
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
        transport: 'ferry', ferryRouteId: 'test-return-ferry', distanceMeters: 10000 }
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
