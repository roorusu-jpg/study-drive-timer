import test from 'node:test';
import assert from 'node:assert/strict';
import { decodePolyline5, extractCandidates } from './extract-osm-ferry-candidates.mjs';

function encode5(points) {
  let previousLat = 0;
  let previousLon = 0;
  let output = '';
  const write = value => {
    let encoded = value < 0 ? ~(value << 1) : (value << 1);
    while (encoded >= 0x20) {
      output += String.fromCharCode((0x20 | (encoded & 0x1f)) + 63);
      encoded >>= 5;
    }
    output += String.fromCharCode(encoded + 63);
  };
  for (const point of points) {
    const lat = Math.round(point.lat * 1e5);
    const lon = Math.round(point.lon * 1e5);
    write(lat - previousLat);
    write(lon - previousLon);
    previousLat = lat;
    previousLon = lon;
  }
  return output;
}

test('decodes polyline5 coordinates', () => {
  const encoded = encode5([
    { lat: 35.6812, lon: 139.7671 },
    { lat: 35.6820, lon: 139.7680 }
  ]);
  const decoded = decodePolyline5(encoded);
  assert.equal(decoded.length, 2);
  assert.ok(Math.abs(decoded[0].lat - 35.6812) < 0.000001);
  assert.ok(Math.abs(decoded[1].lon - 139.7680) < 0.000001);
});

test('keeps only active domestic sea passenger routes with OSM geometry', () => {
  const line = encode5([
    { lat: 35.6812, lon: 139.7671 },
    { lat: 35.6820, lon: 139.7680 }
  ]);
  const source = 'window.FERRY_DATA=' + JSON.stringify({
    updated: '2026-09-13',
    routes: [
      {
        id: 'valid', name: '港A〜港B', operator: '運航会社',
        service: 'passenger', water: 'sea', status: 'active',
        international: false, loop: false, seasonal: false,
        gsrc: 'osm', ports: [['港A',35.6812,139.7671],['港B',35.6820,139.7680]],
        lines: [line], sources: ['https://operator.example/route']
      },
      { id: 'approx', gsrc: 'approx', water: 'sea', service: 'ferry' },
      {
        id: 'sightseeing', gsrc: 'osm', water: 'sea', service: 'sightseeing',
        status: 'active', ports: [['A',35,139],['B',35.1,139.1]],
        lines: [line], sources: ['https://operator.example']
      },
      {
        id: 'foreign', gsrc: 'osm', water: 'sea', service: 'passenger',
        status: 'active', international: true, ports: [['JP',35,139],['X',35.1,139.1]],
        lines: [line], sources: ['https://operator.example']
      }
    ]
  }) + ';';

  const result = extractCandidates(source);
  assert.equal(result.candidateCount, 1);
  assert.equal(result.candidates[0].candidateId, 'valid');
  assert.equal(result.candidates[0].reviewStatus, 'candidate_only_not_verified');
  assert.equal(result.byService.passenger, 1);
  assert.equal(result.source.license, 'Open Database License (ODbL) 1.0');
});
