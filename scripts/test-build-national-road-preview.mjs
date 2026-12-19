import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNationalRoadPreview, REQUIRED_EXCLUDED_MUNICIPALITY_IDS } from './build-national-road-preview.mjs';
import { encodePolyline6 } from '../src/nationalRoute/polyline6.js';

const points = (a,b) => [{lat:35.0,lon:139.0},{lat:35.01,lon:139.01}];
function fixture() {
  const ids=['00001','00002'];
  return {
    routeVersion:'fixture-road-preview',
    startLocation:{id:'TOKYO_STATION',name:'東京駅',lat:35.6812,lon:139.7671},
    orderedMunicipalityIds:ids,
    excludedMunicipalityIds:[...REQUIRED_EXCLUDED_MUNICIPALITY_IDS],
    legs:[{
      fromMunicipalityId:'00001',toMunicipalityId:'00002',transport:'road',
      distanceMeters:1200,geometryPolyline6:encodePolyline6(points())
    }],
    unresolvedTransfers:[
      {fromMunicipalityId:'TOKYO_STATION',toMunicipalityId:'00001'},
      {fromMunicipalityId:'00002',toMunicipalityId:'TOKYO_STATION'}
    ],
    unresolvedMunicipalities:[]
  };
}

test('builds a non-playable preview without inventing missing links',()=>{
  const preview=buildNationalRoadPreview(fixture(),{expectedMunicipalityCount:2});
  assert.equal(preview.status,'road_preview_only');
  assert.equal(preview.playable,false);
  assert.equal(preview.municipalityCount,2);
  assert.equal(preview.roadLegCount,1);
  assert.equal(preview.roadSegmentCount,1);
  assert.equal(preview.unresolvedTransferCount,2);
  assert.deepEqual(preview.unresolvedTransfers.map(x=>[x.fromMunicipalityId,x.toMunicipalityId]),[
    ['TOKYO_STATION','00001'],['00002','TOKYO_STATION']
  ]);
});

test('rejects any excluded-municipality set other than the exact three',()=>{
  const input=fixture();
  input.excludedMunicipalityIds.pop();
  assert.throws(()=>buildNationalRoadPreview(input,{expectedMunicipalityCount:2}),/指定された3自治体/);
});

test('rejects a route edge that is neither road geometry nor a reviewed gap',()=>{
  const input=fixture();
  input.unresolvedTransfers.pop();
  assert.throws(()=>buildNationalRoadPreview(input,{expectedMunicipalityCount:2}),/登録されていない区間/);
});

test('rejects an excluded municipality reintroduced into the visit order',()=>{
  const input=fixture();
  input.orderedMunicipalityIds=['00001','13362'];
  assert.throws(()=>buildNationalRoadPreview(input,{expectedMunicipalityCount:2}),/除外自治体/);
});
