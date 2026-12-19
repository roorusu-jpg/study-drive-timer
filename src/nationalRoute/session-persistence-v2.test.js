import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDriveSessionV2, saveDriveSessionV2 } from './session-persistence-v2.js';
import { createDriveSessionV2, advanceDriveSessionV2, resumeDriveSessionV2 } from './session-v2.js';
import { measurePolyline } from './engine.js';

function fixture() {
  const start={lat:35.6812,lon:139.7671}, visit={lat:35.682,lon:139.768};
  const geometry=[start,visit], back=[visit,start];
  const manifest={
    schemaVersion:2,routeVersion:'persist-test',status:'ready',
    startLocation:{id:'TOKYO_STATION',name:'Tokyo Station',...start},
    municipalities:[{id:'A',name:'A',visitNodeId:'visit:A'}],visitOrder:['A'],
    routeNodes:[
      {id:'TOKYO_STATION',nodeType:'start',...start},
      {id:'visit:A',nodeType:'municipality_visit',municipalityId:'A',...visit}
    ],
    legs:[
      {id:'out',fromNodeId:'TOKYO_STATION',toNodeId:'visit:A',transport:'road',geometry,distanceMeters:measurePolyline(geometry),estimatedDurationSeconds:30,source:{provider:'test',roadDatasetVersion:'test',license:'test-license',licenseUrl:'https://example.test/license',attribution:'Test fixture',sourceUrl:'https://example.test/router',accessedOn:'2026-12-19'}},
      {id:'back',fromNodeId:'visit:A',toNodeId:'TOKYO_STATION',transport:'road',geometry:back,distanceMeters:measurePolyline(back),estimatedDurationSeconds:30,source:{provider:'test',roadDatasetVersion:'test',license:'test-license',licenseUrl:'https://example.test/license',attribution:'Test fixture',sourceUrl:'https://example.test/router',accessedOn:'2026-12-19'}}
    ]
  };
  const values=new Map();
  const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
  return {manifest,storage};
}

test('saves and restores progress for the same route version',()=>{
  const {manifest,storage}=fixture();
  let session=resumeDriveSessionV2(createDriveSessionV2(manifest));
  session=advanceDriveSessionV2(session,manifest,{elapsedSeconds:12,travelledMeters:100});
  assert.equal(saveDriveSessionV2(storage,session),true);
  const restored=loadDriveSessionV2(storage,manifest);
  assert.equal(restored.routePlayback.totalDistanceMeters,session.routePlayback.totalDistanceMeters);
  assert.equal(restored.drivingSeconds,12);
  assert.deepEqual(restored.routePlayback.completedMunicipalityIds,[]);
});

test('rejects a saved session for a different route version or malformed data',()=>{
  const {manifest,storage}=fixture();
  const session=createDriveSessionV2(manifest);
  saveDriveSessionV2(storage,session);
  assert.equal(loadDriveSessionV2(storage,{...manifest,routeVersion:'new-version'}),null);
  storage.setItem('sd_national_route_session_v2','{broken');
  assert.equal(loadDriveSessionV2(storage,manifest),null);
});

test('rejects impossible leg progress and safely handles unavailable storage',()=>{
  const {manifest,storage}=fixture();
  const session=createDriveSessionV2(manifest);
  session.routePlayback.distanceAlongLegMeters=manifest.legs[0].distanceMeters+1;
  saveDriveSessionV2(storage,session);
  assert.equal(loadDriveSessionV2(storage,manifest),null);
  assert.equal(saveDriveSessionV2(null,session),false);
  assert.equal(loadDriveSessionV2(null,manifest),null);
});
