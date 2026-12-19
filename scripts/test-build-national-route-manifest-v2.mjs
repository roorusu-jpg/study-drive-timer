import test from 'node:test';
import assert from 'node:assert/strict';
import { encodePolyline6 } from '../src/nationalRoute/polyline6.js';
import { measurePolyline } from '../src/nationalRoute/engine.js';
import { buildNationalRouteManifestV2 } from './build-national-route-manifest-v2.mjs';

const pt = (lat, lon) => ({lat, lon});
const start = {id:'TOKYO_STATION',name:'東京駅',lat:35.6812,lon:139.7671};
const a = {id:'13101',name:'千代田区',lat:35.682,lon:139.768};
const b = {id:'13102',name:'中央区',lat:35.683,lon:139.769};
const pA = {id:'port:a',nodeType:'port',name:'出発港',municipalityId:'13101',lat:35.684,lon:139.770,coordinateEvidence:{sourceUrl:'https://ports.example.jp/a',accessedOn:'2026-12-18',license:'CC BY 4.0'}};
const pB = {id:'port:b',nodeType:'port',name:'到着港',municipalityId:'13102',lat:35.685,lon:139.771,coordinateEvidence:{sourceUrl:'https://ports.example.jp/b',accessedOn:'2026-12-18',license:'CC BY 4.0'}};
function road(id, from, to, points) {
  return {id,fromMunicipalityId:from,toMunicipalityId:to,transport:'road',
    distanceMeters:measurePolyline(points),geometryPolyline6:encodePolyline6(points),estimatedDurationSeconds:30,
    source:{provider:'test-router',roadDatasetVersion:'test-2026',license:'Synthetic test only',licenseUrl:'https://example.test/license',attribution:'Synthetic fixture attribution',sourceUrl:'https://example.test/route',accessedOn:'2026-12-18'}};
}
function connector(id, fromNodeId, toNodeId, points) {
  return {id,fromNodeId,toNodeId,transport:'road',distanceMeters:measurePolyline(points),estimatedDurationSeconds:30,
    geometryPolyline6:encodePolyline6(points),source:{provider:'test-router',roadDatasetVersion:'test-2026',license:'Synthetic test only',licenseUrl:'https://example.test/license',attribution:'Synthetic fixture attribution',sourceUrl:'https://example.test/route',accessedOn:'2026-12-18'}};
}
function fixture() {
  const shipPoints=[pt(35.684,139.770),pt(35.685,139.771)];
  return {
    status:'research_only',routeVersion:'test-v2',startLocation:start,
    municipalities:[a,b],visitOrder:['13101','13102'],ports:[pA,pB],
    roadLegs:[
      road('start-a','TOKYO_STATION','13101',[pt(start.lat,start.lon),pt(a.lat,a.lon)]),
      road('b-start','13102','TOKYO_STATION',[pt(b.lat,b.lon),pt(start.lat,start.lon)])
    ],
    roadConnectors:[
      connector('a-port','visit:13101','port:a',[pt(a.lat,a.lon),pt(pA.lat,pA.lon)]),
      connector('port-b','port:b','visit:13102',[pt(pB.lat,pB.lon),pt(b.lat,b.lon)])
    ],
    transfers:[{fromMunicipalityId:'13101',toMunicipalityId:'13102',
      departurePortNodeId:'port:a',arrivalPortNodeId:'port:b',
      toDepartureConnectorId:'a-port',fromArrivalConnectorId:'port-b',
      shipLeg:{transport:'ship',fromNodeId:'port:a',toNodeId:'port:b',
        shipRouteId:'test-ferry',geometryType:'navigated_route',scheduledDurationSeconds:30,
        distanceMeters:measurePolyline(shipPoints),geometry:shipPoints,
        evidence:'Official operator route reviewed for test fixture.',
        sourceUrl:'https://operator.example.jp/route',
        service:{operator:'Test Ferry',direction:'A to B',validFrom:'2026-01-01',validThrough:'2027-12-31'},
        geometrySource:{provider:'operator',license:'CC BY 4.0',accessedOn:'2026-12-18'},
        gameVehicleMode:'ship_mode_not_loaded_aboard',vehicleCarriageUsedByGame:false}}
    ]
  };
}

test('assembles continuous road-ship-road route and keeps port nodes out of visit order', () => {
  const {manifest,summary}=buildNationalRouteManifestV2(fixture());
  assert.deepEqual(manifest.legs.map(x=>x.transport),['road','road','ship','road','road']);
  assert.equal(manifest.legs.find(x=>x.transport==='ship').scheduledDurationSeconds,30);
  assert.deepEqual(manifest.visitOrder,['13101','13102']);
  assert.equal(summary.municipalityCount,2);
  assert.deepEqual(manifest.excludedMunicipalityIds,['01698','01700','13362']);
  assert.equal(summary.excludedMunicipalityCount,3);
  assert.equal(summary.portNodeCount,2);
  assert.equal(manifest.status,'research_only');
});

test('rejects a ferry leg whose direction does not match the terminal plan', () => {
  const input=fixture();
  input.transfers[0].shipLeg.toNodeId='port:a';
  assert.throws(()=>buildNationalRouteManifestV2(input),/最終到着港/);
});

test('ready status cannot pass with fewer than the national municipality count', () => {
  const input=fixture();
  input.status='ready';
  assert.throws(()=>buildNationalRouteManifestV2(input),/自治体数が不足/);
});

test('does not silently replace a missing road or ferry connection', () => {
  const input=fixture();
  input.transfers=[];
  assert.throws(()=>buildNationalRouteManifestV2(input),/道路区間または検証済み船便乗継がありません/);
});


test('rejects duplicate road connector IDs instead of silently overwriting one', () => {
  const input = fixture();
  input.roadConnectors.push({...input.roadConnectors[0]});
  assert.throws(() => buildNationalRouteManifestV2(input), /重複/);
});

test('rejects a transfer plan that is also covered by a direct road leg', () => {
  const input = fixture();
  input.roadLegs.push(road('a-b-direct','13101','13102',[
    pt(a.lat,a.lon),pt(b.lat,b.lon)
  ]));
  assert.throws(() => buildNationalRouteManifestV2(input), /重複指定/);
});

test('rejects unused connectors and stale transfers outside the visit order', () => {
  const input = fixture();
  input.roadConnectors.push(connector('unused','visit:13101','port:a',[
    pt(a.lat,a.lon),pt(pA.lat,pA.lon)
  ]));
  assert.throws(() => buildNationalRouteManifestV2(input), /使われていない/);
});

test('rejects duplicate municipality IDs before building route nodes', () => {
  const input = fixture();
  input.municipalities.push({...input.municipalities[0]});
  assert.throws(() => buildNationalRouteManifestV2(input), /自治体ID/);
});

test('rejects road connectors without a verified duration estimate', () => {
  const input=fixture();
  delete input.roadConnectors[0].estimatedDurationSeconds;
  assert.throws(()=>buildNationalRouteManifestV2(input),/道路区間の形状・距離・出典が不足/);
});

test('supports a multi-leg ship transfer through an intermediate port without loading the car',()=>{
  const input=fixture();
  const intermediate={id:'port:transfer',nodeType:'port',name:'中継港',municipalityId:'13102',
    lat:35.686,lon:139.772,coordinateEvidence:{sourceUrl:'https://ports.example.jp/mid',accessedOn:'2026-12-18',license:'CC BY 4.0'}};
  input.ports.push(intermediate);
  const first=input.transfers[0].shipLeg;
  const firstGeometry=[pt(35.684,139.770),pt(35.686,139.772)];
  const secondGeometry=[pt(35.686,139.772),pt(35.685,139.771)];
  const second={...first,fromNodeId:'port:transfer',toNodeId:'port:b',shipRouteId:'test-ferry-2',
    geometry:secondGeometry,distanceMeters:measurePolyline(secondGeometry),
    service:{...first.service,direction:'中継港 to 到着港'}};
  input.transfers[0].shipLegs=[{...first,toNodeId:'port:transfer',geometry:firstGeometry,
    distanceMeters:measurePolyline(firstGeometry)},second];
  delete input.transfers[0].shipLeg;
  const {manifest}=buildNationalRouteManifestV2(input);
  const ships=manifest.legs.filter(x=>x.transport==='ship');
  assert.equal(ships.length,2);
  assert.deepEqual(ships.map(x=>[x.fromNodeId,x.toNodeId]),[
    ['port:a','port:transfer'],['port:transfer','port:b']
  ]);
  assert.ok(ships.every(x=>x.gameVehicleMode==='ship_mode_not_loaded_aboard'&&x.vehicleCarriageUsedByGame===false));
});

test('rejects a ship transfer that marks the player car as carried aboard',()=>{
  const input=fixture();
  input.transfers[0].shipLeg.vehicleCarriageUsedByGame=true;
  assert.throws(()=>buildNationalRouteManifestV2(input),/車両非積載指定/);
});

test('rejects a ship transfer without an explicit ship-mode transition',()=>{
  const input=fixture();
  delete input.transfers[0].shipLeg.gameVehicleMode;
  assert.throws(()=>buildNationalRouteManifestV2(input),/車両非積載指定/);
});
