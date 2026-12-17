import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const script = resolve('routing/valhalla/build-visit-point-candidates.mjs');

test('joins catalog and component candidates without inventing a road route', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'motion-candidates-'));
  try {
    const catalog = {
      sourceVersion: 'fixture-v1',
      sourceAttribution: 'fixture source',
      license: 'CC BY 4.0',
      municipalities: [
        { id: '13101', name: '千代田区', prefecture: '東京都', prefectureCode: '13' },
        { id: '01202', name: '函館市', prefecture: '北海道', prefectureCode: '01' }
      ]
    };
    const candidates = {
      sourceVersion: 'fixture-v1',
      candidatePolicy: 'interior points',
      municipalities: [
        { id: '01202', candidates: [
          { rank: 1, lat: 41.8, lon: 140.7, componentAreaSquareDegrees: 0.1 },
          { rank: 2, lat: 41.7, lon: 141.0, componentAreaSquareDegrees: 0.01 }
        ] },
        { id: '13101', candidates: [
          { rank: 1, lat: 35.69, lon: 139.75, componentAreaSquareDegrees: 0.001 }
        ] }
      ]
    };
    await writeFile(join(dir, 'catalog.json'), JSON.stringify(catalog));
    await writeFile(join(dir, 'candidates.json'), JSON.stringify(candidates));
    const run = spawnSync(process.execPath, [
      script, join(dir, 'catalog.json'), join(dir, 'candidates.json'), join(dir, 'out.json')
    ], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    const output = JSON.parse(await readFile(join(dir, 'out.json'), 'utf8'));
    assert.equal(output.municipalityCount, 2);
    assert.equal(output.startLocation.id, 'TOKYO_STATION');
    assert.equal(output.startLocation.lat, 35.6812);
    assert.equal(output.municipalities[1].id, '01202');
    assert.equal(output.municipalities[1].candidates.length, 2);
    assert.equal(output.routingStatus, 'candidates_not_road_snapped');
    assert.match(output.warning, /道路への吸着/);
    assert.equal(output.municipalities[0].candidates[0].rank, 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('rejects a missing municipality candidate', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'motion-candidates-invalid-'));
  try {
    await writeFile(join(dir, 'catalog.json'), JSON.stringify({
      sourceVersion: 'v1', municipalities: [{ id: '13101', name: '千代田区' }]
    }));
    await writeFile(join(dir, 'candidates.json'), JSON.stringify({
      sourceVersion: 'v1', municipalities: []
    }));
    const run = spawnSync(process.execPath, [
      script, join(dir, 'catalog.json'), join(dir, 'candidates.json'), join(dir, 'out.json')
    ], { encoding: 'utf8' });
    assert.notEqual(run.status, 0);
    assert.match(run.stderr, /訪問候補がありません/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
