import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { validateTerminalRegistry, buildTerminalConnectors, buildReadyNationalRouteV2 } from './terminal-route-pipeline.mjs';

const registry={schemaVersion:1,terminals:[{id:'a',name:'港A',municipalityId:'13103',operatorEvidenceUrl:'https://example.test',status:'candidate',coordinate:null,coordinateEvidence:null}]};
const input={nodes:[{id:'v',nodeType:'municipality_visit',lat:35.65,lon:139.76},{id:'p',nodeType:'port',status:'verified',lat:35.65,lon:139.76,coordinateEvidence:{sourceUrl:'https://example.test/coords',accessedOn:'2026-12-18',license:'CC0',attribution:'Test data'}}],connectors:[{id:'v-p',fromNodeId:'v',toNodeId:'p',transport:'road'}]};

test('registry keeps candidate ports pending and strict mode fails closed',()=>{
  assert.deepEqual(validateTerminalRegistry(registry),{terminalCount:1,verifiedCount:0,pendingCount:1});
  assert.throws(()=>validateTerminalRegistry(registry,{strict:true}),/未確認/);
});
test('connector builder requests road-only geometry and checkpoints',async()=>{
  let checkpoint;
  const result=await buildTerminalConnectors(input,{apiKey:'test',pauseMs:0,fetchImpl:async(_u,o)=>{
    assert.deepEqual(JSON.parse(o.body).options.avoid_features,['ferries']);
    return {ok:true,json:async()=>({metadata:{engine:{graph_date:'test-date'},attribution:'© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors'},features:[{geometry:{coordinates:[[139.76,35.65],[139.761,35.651]]}}]})};
  },onCheckpoint:s=>{checkpoint=s;}});
  assert.equal(result.completedCount,1); assert.equal(checkpoint.completed[0],'v-p');
});
test('connector builder refuses unverified port nodes',async()=>{
  const bad=structuredClone(input); bad.nodes[1].status='candidate';
  await assert.rejects(()=>buildTerminalConnectors(bad,{apiKey:'test',pauseMs:0}),/未検証/);
});
test('ready manifest gate refuses research-only data',()=>{
  assert.throws(()=>buildReadyNationalRouteV2({status:'research_only'}),/status=ready/);
});

test('Toshima and Futami ports are registered as candidates without guessed coordinates',()=>{
  const checkedIn=JSON.parse(fs.readFileSync(new URL('../routing/maritime/terminal-evidence-registry.json',import.meta.url),'utf8'));
  const byId=new Map(checkedIn.terminals.map(t=>[t.id,t]));
  for(const id of ['toshima-port','futami-port-chichijima']){
    const terminal=byId.get(id);
    assert.ok(terminal, id+' must be registered');
    assert.equal(terminal.status,'candidate');
    assert.equal(terminal.coordinate,null);
    assert.equal(terminal.coordinateEvidence,null);
    assert.match(terminal.notes,/ship_mode_not_loaded_aboard/);
  }
});

test('Tokyo island transfer plan covers each required island municipality once and remains research-only',()=>{
  const plan=JSON.parse(fs.readFileSync(new URL('../routing/maritime/island-transfer-plan.json',import.meta.url),'utf8'));
  assert.equal(plan.status,'research_only');
  assert.equal(plan.gameVehicleMode,'ship_mode_not_loaded_aboard');
  assert.equal(plan.vehicleCarriageUsedByGame,false);
  assert.equal(new Set(plan.orderedIslandMunicipalityIds).size,plan.orderedIslandMunicipalityIds.length);
  const grouped=plan.serviceGroups.flatMap(group=>group.municipalityIds);
  assert.deepEqual([...new Set(grouped)].sort(),[...plan.orderedIslandMunicipalityIds].sort());
  assert.ok(plan.serviceGroups.every(group=>group.returnToTakeshibaRequired===true));
  assert.equal(plan.terminalAndGeometryStatus.playable,false);
  assert.equal(plan.terminalAndGeometryStatus.dateSpecificTimetablesLocked,false);
  assert.equal(plan.terminalAndGeometryStatus.portCoordinatesVerified,0);
});
