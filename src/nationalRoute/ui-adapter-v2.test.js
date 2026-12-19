import test from 'node:test';
import assert from 'node:assert/strict';
import { encodePolyline6 } from './polyline6.js';
import { measurePolyline } from './engine.js';
import { createDriveSessionV2, advanceDriveSessionV2, restDriveSessionV2, resumeDriveSessionV2 } from './session-v2.js';
import { buildNationalRouteManifestV2 } from '../../scripts/build-national-route-manifest-v2.mjs';
import { getNationalRouteUiModelV2, isNationalRouteTimingReadyV2 } from './ui-adapter-v2.js';

const start = {id:'TOKYO_STATION',name:'東京駅',lat:35.6812,lon:139.7671};
const visit = {id:'13101',name:'千代田区',lat:35.682,lon:139.768};
const points = (a,b) => [{lat:a.lat,lon:a.lon},{lat:b.lat,lon:b.lon}];
function road(from,to,a,b) {
  const geometry=points(a,b);
  return {
    fromMunicipalityId:from,toMunicipalityId:to,transport:'road',
    distanceMeters:measurePolyline(geometry),
    geometryPolyline6:encodePolyline6(geometry),estimatedDurationSeconds: 10, durationEstimate: {provider:'openrouteservice',profile:'driving-car',method:'route_duration_proportional_to_split_road_distance'},
    source:{provider:'test-router',roadDatasetVersion:'test-2026',license:'Synthetic test only',licenseUrl:'https://example.test/license',attribution:'Synthetic fixture attribution',sourceUrl:'https://example.test/route',accessedOn:'2026-12-18'}
  };
}
function readyManifest() {
  return buildNationalRouteManifestV2({
    status:'ready',routeVersion:'ui-test-v1',startLocation:start,
    municipalities:[visit],visitOrder:['13101'],ports:[],roadConnectors:[],transfers:[],
    roadLegs:[
      road('TOKYO_STATION','13101',start,visit),
      road('13101','TOKYO_STATION',visit,start)
    ]
  },{expectedMunicipalityCount:1}).manifest;
}

test('UI adapter exposes a ready route as map coordinates and timer state', () => {
  const manifest=readyManifest();
  const session=createDriveSessionV2(manifest);
  const model=getNationalRouteUiModelV2(session,manifest);
  assert.equal(model.transportLabel,'車');
  assert.deepEqual(model.position,[start.lat,start.lon]);
  assert.equal(model.routeCoordinates.length,3);
  assert.equal(model.completedMunicipalityCount,0);
  assert.equal(model.remainingDrivingSeconds,10800);
  assert.equal(model.canStart,true);
  assert.equal(model.canResume,false);
});

test('UI adapter reflects progress and preserves route when resting', () => {
  const manifest=readyManifest();
  let session=resumeDriveSessionV2(createDriveSessionV2(manifest,{driveLimitSeconds:60}));
  session=advanceDriveSessionV2(session,manifest,{elapsedSeconds:60,travelledMeters:10});
  let model=getNationalRouteUiModelV2(session,manifest);
  assert.equal(model.restRequired,true);
  assert.equal(model.canRest,true);
  const before=session.routePlayback.totalDistanceMeters;
  session=restDriveSessionV2(session);
  model=getNationalRouteUiModelV2(session,manifest);
  assert.equal(model.restRequired,false);
  assert.equal(model.remainingDrivingSeconds,60);
  assert.equal(session.routePlayback.totalDistanceMeters,before);
  assert.equal(model.restCount,1);
});

test('UI adapter refuses research-only manifests', () => {
  const manifest=readyManifest();
  manifest.status='research_only';
  const session={routeVersion:manifest.routeVersion,routePlayback:{completedMunicipalityIds:[]}};
  assert.throws(()=>getNationalRouteUiModelV2(session,manifest),/未完成/);
});


test('timing readiness accepts road legs and both verified ferry geometry types', () => {
  const manifest=readyManifest();
  assert.equal(isNationalRouteTimingReadyV2(manifest),true);
  const ferry={transport:'ship',geometryType:'navigated_route',scheduledDurationSeconds:3600};
  assert.equal(isNationalRouteTimingReadyV2({...manifest,legs:[...manifest.legs,ferry]}),true);
  assert.equal(isNationalRouteTimingReadyV2({...manifest,legs:[...manifest.legs,{...ferry,geometryType:'schematic_port_chord'}]}),true);
  assert.equal(isNationalRouteTimingReadyV2({...manifest,legs:[...manifest.legs,{...ferry,scheduledDurationSeconds:0}]}),false);
  assert.equal(isNationalRouteTimingReadyV2({...manifest,legs:[...manifest.legs,{...ferry,geometryType:'invented_line'}]}),false);
});
