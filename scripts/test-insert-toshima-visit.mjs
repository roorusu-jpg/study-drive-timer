import test from 'node:test';
import assert from 'node:assert/strict';
import { insertToshimaVisit } from './insert-toshima-visit.mjs';

function fixture() {
  const ids=Array.from({length:1723},(_,i)=>String(20000+i));
  const at=ids.indexOf('13363');
  ids.splice(at,2,'13363','13361');
  return {
    routeVersion:'test',
    orderedMunicipalityIds:ids,
    legs:[{fromMunicipalityId:'a',toMunicipalityId:'b'}],
    unresolvedTransfers:[{fromMunicipalityId:'13363',toMunicipalityId:'13361',reason:'no car route'}],
    unresolvedMunicipalities:[{id:'13362',name:'利島村',reason:'no car snap'}],
    status:'road_legs_retrieved_transfer_review_pending'
  };
}

test('inserts Toshima between Niijima and Oshima and splits unresolved edge',()=>{
  const out=insertToshimaVisit(fixture());
  const i=out.orderedMunicipalityIds.indexOf('13362');
  assert.equal(out.orderedMunicipalityIds.length,1725);
  assert.deepEqual(out.orderedMunicipalityIds.slice(i-1,i+2),['13363','13362','13361']);
  assert.equal(out.expectedClosedLoopLegCount,1726);
  assert.equal(out.unresolvedTransfers.length,2);
  assert.equal(out.legs.length,1);
  assert.equal(out.status,'road_legs_retrieved_transfer_review_pending');
  assert.equal(out.routeOrderCorrections[0].status,'visit_order_corrected_transfer_geometry_pending');
  assert.deepEqual(out.islandTransferPlan.requiredTransferVisitMunicipalityIds,['13362','13421']);
  assert.equal(out.islandTransferPlan.status,'research_only');
  assert.equal(out.islandTransferPlan.gameVehicleMode,'ship_mode_not_loaded_aboard');
  assert.equal(out.islandTransferPlan.vehicleCarriageUsedByGame,false);
});

test('does not duplicate Toshima on repeated application',()=>{
  const once=insertToshimaVisit(fixture());
  assert.throws(()=>insertToshimaVisit(once),/既に訪問順/);
});

test('refuses to guess insertion point when Niijima and Oshima are not adjacent',()=>{
  const input=fixture();
  input.orderedMunicipalityIds.splice(input.orderedMunicipalityIds.indexOf('13361'),0,'99999');
  assert.throws(()=>insertToshimaVisit(input),/連続箇所/);
});

test('refuses to overwrite an existing road edge or ambiguous gap',()=>{
  const input=fixture();
  input.legs.push({fromMunicipalityId:'13363',toMunicipalityId:'13361'});
  assert.throws(()=>insertToshimaVisit(input),/未解決1件/);
});
