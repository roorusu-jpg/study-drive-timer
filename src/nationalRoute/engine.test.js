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

test('validates deterministic municipality order and explicitly typed legs', () => {
  const manifest = {
    schemaVersion: 1,
    routeVersion: 'test-v1',
    municipalities: [{ id: 'A' }, { id: 'B' }],
    legs: [
      { fromMunicipalityId: 'A', toMunicipalityId: 'B', transport: 'road',
        geometry: road, distanceMeters: measurePolyline(road) },
      { fromMunicipalityId: 'B', toMunicipalityId: 'A', transport: 'ferry',
        ferryRouteId: 'test-ferry', distanceMeters: 10000 }
    ]
  };
  assert.equal(validateRouteManifest(manifest).municipalityCount, 2);
  assert.throws(() => validateRouteManifest({
    ...manifest,
    legs: [{ ...manifest.legs[0], geometry: undefined }]
  }));
});
