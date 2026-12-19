import test from 'node:test';
import assert from 'node:assert/strict';
import { excludeToshimaFromNationalRoute } from './exclude-national-route-municipalities.mjs';

function fixture() {
  return {
    routeVersion: 'test',
    orderedMunicipalityIds: ['01698','01700','13363','13362','13361'],
    legs: [],
    unresolvedTransfers: [
      {fromMunicipalityId:'13363',toMunicipalityId:'13362',reason:'island leg one'},
      {fromMunicipalityId:'13362',toMunicipalityId:'13361',reason:'island leg two'},
      {fromMunicipalityId:'01698',toMunicipalityId:'01700',reason:'excluded northern pair'}
    ],
    unresolvedMunicipalities: [
      {id:'01698',name:'留別村',reason:'excluded'},
      {id:'01700',name:'蘂取村',reason:'excluded'},
      {id:'13362',name:'利島村',reason:'no car snap'}
    ],
    status: 'road_legs_retrieved_transfer_review_pending'
  };
}

test('excludes all three municipalities and retains the Niijima-Oshima gap as unresolved', () => {
  const out = excludeToshimaFromNationalRoute(fixture(), {expectedMunicipalityCount:2});
  assert.deepEqual(out.orderedMunicipalityIds, ['13363','13361']);
  assert.deepEqual(out.excludedMunicipalityIds, ['01698','01700','13362']);
  assert.equal(out.expectedClosedLoopLegCount, 3);
  assert.equal(out.unresolvedMunicipalities.length, 0);
  assert.equal(out.unresolvedTransfers.length, 1);
  assert.equal(out.unresolvedTransfers[0].fromMunicipalityId, '13363');
  assert.equal(out.unresolvedTransfers[0].toMunicipalityId, '13361');
  assert.equal(out.unresolvedTransfers.some(edge => ['01698','01700','13362'].includes(edge.fromMunicipalityId) || ['01698','01700','13362'].includes(edge.toMunicipalityId)), false);
  assert.equal(out.routeExclusions.length, 3);
  assert.equal(out.status, 'road_legs_retrieved_transfer_review_pending');
});

test('keeps an existing Niijima-Oshima unresolved transfer and annotates the exclusion', () => {
  const input = fixture();
  input.orderedMunicipalityIds = ['13363','13361'];
  input.unresolvedTransfers = [{fromMunicipalityId:'13363',toMunicipalityId:'13361',reason:'pending'}];
  const out = excludeToshimaFromNationalRoute(input, {expectedMunicipalityCount:2});
  assert.equal(out.unresolvedTransfers.length, 1);
  assert.match(out.unresolvedTransfers[0].reason, /Toshima/);
});

test('removes any excluded municipality from road legs too', () => {
  const input = fixture();
  input.legs = [
    {fromMunicipalityId:'13363',toMunicipalityId:'13362'},
    {fromMunicipalityId:'13363',toMunicipalityId:'13361'}
  ];
  const out = excludeToshimaFromNationalRoute(input, {expectedMunicipalityCount:2});
  assert.equal(out.legs.length, 1);
  assert.equal(out.legs[0].toMunicipalityId, '13361');
});

test('rejects an unexpected municipality count instead of silently accepting it', () => {
  assert.throws(() => excludeToshimaFromNationalRoute(fixture()), /想定外/);
});
