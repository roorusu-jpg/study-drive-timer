import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateTerminalRegistry,
  buildTerminalConnectors,
  buildReadyNationalRouteV2
} from './terminal-route-pipeline.mjs';

const validPort = {
  id: 'port-a', name: 'Port A', municipalityId: '13101',
  nodeType: 'port', status: 'verified', lat: 35, lon: 139,
  coordinateEvidence: {
    sourceUrl: 'https://ports.example.jp/a',
    accessedOn: '2026-12-18', license: 'CC BY 4.0',
    attribution: 'Port authority'
  }
};
const validVisit = {
  id: 'visit-a', name: 'Visit A', municipalityId: '13101',
  nodeType: 'municipality_visit', lat: 35.01, lon: 139.01
};

test('registry rejects duplicate terminal IDs', () => {
  const item = {
    id: 'a', name: 'A', municipalityId: '13101',
    operatorEvidenceUrl: 'https://operator.example.jp',
    status: 'candidate', coordinate: null, coordinateEvidence: null
  };
  assert.throws(() => validateTerminalRegistry({
    schemaVersion: 1, terminals: [item, {...item}]
  }), /重複/);
});

test('strict registry rejects candidate terminals and reports pending count', () => {
  const item = {
    id: 'a', name: 'A', municipalityId: '13101',
    operatorEvidenceUrl: 'https://operator.example.jp',
    status: 'candidate', coordinate: null, coordinateEvidence: null
  };
  const registry = {schemaVersion: 1, terminals: [item]};
  assert.deepEqual(validateTerminalRegistry(registry), {
    terminalCount: 1, verifiedCount: 0, pendingCount: 1
  });
  assert.throws(() => validateTerminalRegistry(registry, {strict: true}), /未確認/);
});

test('road connector refuses unverified port before making a network request', async () => {
  let calls = 0;
  const candidate = {...validPort, status: 'candidate', coordinateEvidence: null};
  await assert.rejects(buildTerminalConnectors({
    nodes: [candidate, validVisit],
    connectors: [{id:'a-to-port', fromNodeId:'visit-a', toNodeId:'port-a', transport:'road'}]
  }, {apiKey:'test', fetchImpl: async () => { calls++; }}), /未検証/);
  assert.equal(calls, 0);
});

test('road connector requests ferry-avoiding geometry and saves checkpoint', async () => {
  let requestBody;
  let saved;
  const result = await buildTerminalConnectors({
    nodes: [validPort, validVisit],
    connectors: [{id:'port-to-visit', fromNodeId:'port-a', toNodeId:'visit-a', transport:'road'}]
  }, {
    apiKey:'test-key', pauseMs:0,
    fetchImpl: async (_url, options) => {
      requestBody = JSON.parse(options.body);
      return {
        ok:true,
        json: async () => ({features:[{geometry:{coordinates:[[139,35],[139.005,35.005],[139.01,35.01]]}}],metadata:{engine:{graph_date:'2026-12-01'},attribution:'© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors'}})
      };
    },
    onCheckpoint: async checkpoint => { saved = checkpoint; }
  });
  assert.deepEqual(requestBody.options.avoid_features, ['ferries']);
  assert.equal(result.connectors[0].source.license, 'CC-BY-4.0');
  assert.match(result.connectors[0].source.sourceUrl, /^https:\/\/api\.heigit\.org\/openrouteservice/);
  assert.match(result.connectors[0].source.attribution, /OpenStreetMap contributors/);
  assert.equal(result.playable, false);
  assert.equal(result.completedCount, 1);
  assert.equal(saved.completed[0], 'port-to-visit');
  assert.equal(result.connectors[0].source.roadDatasetVersion, '2026-12-01');
  assert.equal(result.connectors[0].source.licenseUrl, 'https://staging.openrouteservice.org/terms-of-service/');
});

test('ready builder never promotes research or unresolved route data', () => {
  assert.throws(() => buildReadyNationalRouteV2({status:'research_only'}), /status=ready/);
  assert.throws(() => buildReadyNationalRouteV2({
    status:'ready', unresolvedTransfers:[{id:'gap'}], unresolvedMunicipalities:[]
  }), /未解決/);
  assert.throws(() => buildReadyNationalRouteV2({
    status:'ready', unresolvedTransfers:[], unresolvedMunicipalities:[],
    excludedMunicipalityIds:[]
  }), /対象外自治体01698・01700・13362/);
  assert.throws(() => buildReadyNationalRouteV2({
    status:'ready', unresolvedTransfers:[], unresolvedMunicipalities:[],
    excludedMunicipalityIds:['01698','01700','01701']
  }), /対象外自治体01698・01700・13362/);
});


test('road connector rejects responses without attribution metadata', async () => {
  await assert.rejects(buildTerminalConnectors({
    nodes: [validPort, validVisit],
    connectors: [{id:'port-to-visit', fromNodeId:'port-a', toNodeId:'visit-a', transport:'road'}]
  }, {
    apiKey:'test-key', pauseMs:0,
    fetchImpl: async () => ({
      ok:true,
      json: async () => ({features:[{geometry:{coordinates:[[139,35],[139.005,35.005],[139.01,35.01]]}}],metadata:{engine:{graph_date:'2026-12-01'}}})
    })
  }), /帰属表示/);
});

test('road connector rejects responses without an identifiable graph version', async () => {
  await assert.rejects(buildTerminalConnectors({
    nodes: [validPort, validVisit],
    connectors: [{id:'port-to-visit', fromNodeId:'port-a', toNodeId:'visit-a', transport:'road'}]
  }, {
    apiKey:'test-key', pauseMs:0,
    fetchImpl: async () => ({
      ok:true,
      json: async () => ({features:[{geometry:{coordinates:[[139,35],[139.005,35.005],[139.01,35.01]]}}]})
    })
  }), /道路グラフ版/);
});

test('Tokyo island transfer plan is integrated as a non-playable, no-car ship itinerary',()=>{
  const plan=JSON.parse(fs.readFileSync(new URL('../routing/maritime/island-transfer-plan.json',import.meta.url),'utf8'));
  assert.equal(plan.status,'research_only');
  assert.equal(plan.gameVehicleMode,'ship_mode_not_loaded_aboard');
  assert.equal(plan.vehicleCarriageUsedByGame,false);
  assert.equal(new Set(plan.orderedIslandMunicipalityIds).size,8);
  assert.equal(plan.orderedIslandMunicipalityIds.includes('13362'),false);
  const grouped=plan.serviceGroups.flatMap(group=>group.municipalityIds);
  assert.deepEqual([...new Set(grouped)].sort(),[...plan.orderedIslandMunicipalityIds].sort());
  assert.ok(plan.serviceGroups.every(group=>group.returnToTakeshibaRequired));
  assert.equal(plan.serviceGroups.flatMap(group=>group.municipalityIds).includes('13362'),false);
  assert.deepEqual(plan.excludedMunicipalityIds,['01698','01700','13362']);
  assert.ok(plan.serviceGroups.find(group=>group.id==='izu-north').transitOnlyStops.some(stop=>stop.includes('13362')));
  assert.equal(plan.terminalAndGeometryStatus.playable,false);
  assert.equal(plan.terminalAndGeometryStatus.portCoordinatesVerified,0);
  const north=plan.serviceGroups.find(group=>group.id==='izu-north');
  assert.equal(north.publishedTimetableEvidence.outbound.serviceCode,'3000');
  assert.equal(north.publishedTimetableEvidence.return.serviceCode,'2000');
  assert.match(north.publishedTimetableEvidence.usePolicy,/date-specific/);
  const hokkaido=plan.regionalTransferGroups.find(group=>group.id==='rebun-rishiri');
  assert.ok(hokkaido);
  assert.equal(hokkaido.status,'service_pattern_verified_geometry_pending');
  assert.deepEqual(hokkaido.proposedVisitOrder,['01517','01519','01518']);
  assert.deepEqual(hokkaido.legs.map(leg=>leg.mode),['road','passenger_ship','passenger_ship','road_round_trip','passenger_ship']);
  assert.ok(hokkaido.legs.filter(leg=>leg.mode==='passenger_ship').every(leg=>leg.playerVehicleCarried===false));
  assert.equal(hokkaido.legs[1].scheduledDurationMinutes,115);
  assert.equal(hokkaido.legs[1].fromTerminal,'wakkanai-port');
  assert.equal(hokkaido.legs[1].toTerminal,'kafuka-port');
  assert.equal(hokkaido.legs[2].fromTerminal,'kafuka-port');
  assert.equal(hokkaido.legs[2].toTerminal,'oshidomari-port');
  assert.ok(hokkaido.legs[2].seasonalSchedule2026.periods.length >= 5);
  assert.equal(hokkaido.legs[3].mode,'road_round_trip');
  assert.equal(hokkaido.legs[3].avoidFerries,true);
  assert.equal(hokkaido.legs[4].fromTerminal,'oshidomari-port');
  assert.equal(hokkaido.legs[4].toTerminal,'wakkanai-port');
  assert.equal(hokkaido.legs[2].scheduledDurationMinutes,45);
  assert.equal(hokkaido.legs[4].scheduledDurationMinutes,100);
  assert.match(hokkaido.publishedTimetableEvidence.usePolicy,/selected game date/);
  const ogasawara=plan.serviceGroups.find(group=>group.id==='ogasawara');
  assert.equal(ogasawara.returnPathPlan.status,'service_pattern_verified_geometry_pending');
  assert.deepEqual(ogasawara.returnPathPlan.legs.map(leg=>leg.mode),['passenger_ship','road']);
  assert.equal(ogasawara.returnPathPlan.legs[0].from,'13421');
  assert.equal(ogasawara.returnPathPlan.legs[0].to,'TAKESHIBA_TERMINAL');
  assert.equal(ogasawara.returnPathPlan.legs[0].scheduledDurationHours,24);
  assert.equal(ogasawara.returnPathPlan.legs[0].playerVehicleCarried,false);
  assert.equal(ogasawara.returnPathPlan.legs[0].dateSpecificOperationMustBeChecked,true);
  assert.equal(ogasawara.returnPathPlan.legs[1].from,'TAKESHIBA_TERMINAL');
  assert.equal(ogasawara.returnPathPlan.legs[1].to,'TOKYO_STATION');
  assert.equal(ogasawara.returnPathPlan.terminalEvidence.origin.coordinates,null);
  assert.equal(ogasawara.returnPathPlan.terminalEvidence.destination.coordinates,null);
});

test('review-only terminal coordinates still require valid bounds and license evidence',()=>{
  const registry=JSON.parse(fs.readFileSync(new URL('../routing/maritime/terminal-evidence-registry.json',import.meta.url),'utf8'));
  const takeshiba=registry.terminals.find(item=>item.id==='takeshiba-tokyo');
  takeshiba.coordinate={lat:99,lon:139};
  assert.throws(()=>validateTerminalRegistry(registry),/座標候補にも出典/);
});

test('Takeshiba OSM terminal-area centroid stays review-only and is not promoted to a verified berth',()=>{
  const registry=JSON.parse(fs.readFileSync(new URL('../routing/maritime/terminal-evidence-registry.json',import.meta.url),'utf8'));
  const terminal=registry.terminals.find(item=>item.id==='takeshiba-tokyo');
  assert.ok(terminal);
  assert.equal(terminal.status,'needs_coordinate_review');
  assert.deepEqual(terminal.coordinate,{lat:35.65408,lon:139.76273});
  assert.equal(terminal.coordinateEvidence.license,'ODbL-1.0');
  assert.equal(terminal.coordinateEvidence.geometryRole,'ferry_terminal_area_centroid');
  assert.equal(validateTerminalRegistry(registry).verifiedCount,0);
  assert.throws(()=>validateTerminalRegistry(registry,{strict:true}),/未確認/);
});

test('Toshima and Futami terminal registry entries stay pending until coordinates and reuse terms are verified',()=>{
  const registry=JSON.parse(fs.readFileSync(new URL('../routing/maritime/terminal-evidence-registry.json',import.meta.url),'utf8'));
  const byId=new Map(registry.terminals.map(terminal=>[terminal.id,terminal]));
  for(const id of ['toshima-port','futami-port-chichijima']){
    const terminal=byId.get(id);
    assert.ok(terminal,id+' must exist');
    assert.equal(terminal.status,'candidate');
    assert.equal(terminal.coordinate,null);
    assert.equal(terminal.coordinateEvidence,null);
  }
});

test('Hokkaido ferry terminal address evidence does not falsely verify coordinates',()=>{
  const plan=JSON.parse(fs.readFileSync(new URL('../routing/maritime/island-transfer-plan.json',import.meta.url),'utf8'));
  const group=plan.regionalTransferGroups.find(item=>item.id==='rebun-rishiri');
  assert.ok(group);
  const evidence=group.terminalEvidence;
  assert.equal(evidence.status,'terminal_names_and_address_references_collected_coordinates_pending');
  const byId=new Map(evidence.terminals.map(item=>[item.id,item]));
  for(const id of ['wakkanai-port','kafuka-port','oshidomari-port','kutsugata-port']){
    const terminal=byId.get(id);
    assert.ok(terminal,id+' must have terminal evidence');
    assert.equal(typeof terminal.address,'string');
    assert.ok(terminal.address.length>0);
    assert.equal(terminal.coordinate,null);
    assert.equal(terminal.coordinateStatus,'pending_exact_passenger_terminal_point');
    assert.ok(terminal.addressEvidenceUrl);
  }
  assert.match(evidence.coordinatePolicy,/exact passenger-terminal coordinate/i);
});

test('Hokkaido ferry registry keeps approximate port points as candidates, not verified berths',()=>{
  const registry=JSON.parse(fs.readFileSync(new URL('../routing/maritime/terminal-evidence-registry.json',import.meta.url),'utf8'));
  const byId=new Map(registry.terminals.map(item=>[item.id,item]));
  for(const id of ['wakkanai-port','kutsugata-port']){
    const terminal=byId.get(id);
    assert.ok(terminal,id+' must exist');
    assert.equal(terminal.status,'candidate');
    assert.ok(terminal.address,id+' must have an address');
    assert.ok(terminal.addressEvidenceUrl?.startsWith('https://'));
    assert.ok(terminal.operatorLandingUrl?.startsWith('https://'));
    assert.equal(terminal.coordinate,null);
    assert.equal(terminal.coordinateEvidence,null);
  }
  for(const id of ['kafuka-port','oshidomari-port']){
    const terminal=byId.get(id);
    assert.equal(terminal.status,'candidate');
    assert.ok(terminal.coordinate);
    assert.equal(terminal.coordinateEvidence.license,'CC-BY-4.0');
    assert.equal(terminal.coordinateEvidence.geometryRole,'approximate_port_location_not_exact_berth');
  }
  assert.equal(validateTerminalRegistry(registry).verifiedCount,0);
  assert.throws(()=>validateTerminalRegistry(registry,{strict:true}),/未確認/);
});



test('licensed port dataset points remain approximate candidates and cannot enable connectors',()=>{
  const registry=JSON.parse(fs.readFileSync(new URL('../routing/maritime/terminal-evidence-registry.json',import.meta.url),'utf8'));
  const byId=new Map(registry.terminals.map(item=>[item.id,item]));
  const expected={
    'niijima-port':{lat:34.36730237,lon:139.24436249},
    'oshima-motomachi-port':{lat:34.75193557,lon:139.35250786},
    'kafuka-port':{lat:45.298402490862784,lon:141.04613526313148},
    'oshidomari-port':{lat:45.24144850631521,lon:141.228354599151}
  };
  for(const [id,coordinate] of Object.entries(expected)){
    const terminal=byId.get(id);
    assert.ok(terminal,id+' must exist');
    assert.equal(terminal.status,'candidate');
    assert.deepEqual(terminal.coordinate,coordinate);
    assert.equal(terminal.coordinateEvidence.license,'CC-BY-4.0');
    assert.equal(terminal.coordinateEvidence.attribution,'@yy_kuso (CC BY 4.0); modified for MOTION research preview');
    assert.equal(terminal.coordinateEvidence.geometryRole,'approximate_port_location_not_exact_berth');
  }
  assert.equal(validateTerminalRegistry(registry).verifiedCount,0);
});

test('national transfer review queue matches the current route gaps without enabling playback',()=>{
  const queue=JSON.parse(fs.readFileSync(new URL('../routing/maritime/national-transfer-review-queue.json',import.meta.url),'utf8'));
  assert.ok(Number.isInteger(queue.source.workflowRunNumber));
  assert.equal(queue.transferCount,74);
  assert.equal(queue.transfers.length,74);
  assert.equal(queue.plannedInExistingTransferPlanCount,2);
  assert.equal(queue.unreviewedCount,0);
  assert.equal(queue.reviewMetadata.matchedReviewedPairs,74);
  assert.equal(queue.reviewMetadata.newlyAnnotatedUnreviewedPairs,1);
  assert.equal(queue.reviewMetadata.remainingUnreviewedPairs,0);
  assert.equal(queue.transfers.filter(item=>item.reviewStatus==='reviewed_research_only').length,72);
  assert.equal(queue.transfers.filter(item=>item.reviewStatus==='covered_by_existing_transfer_plan_geometry_pending').length,2);
  assert.equal(queue.transfers.filter(item=>item.ledgerReview).length,74);
  const identityPending=queue.transfers.filter(item=>item.reviewStatus==='unreviewed');
  assert.equal(identityPending.length,0);
  assert.equal(identityPending.every(item=>item.municipalityIdentity?.from && item.municipalityIdentity?.to && item.municipalityIdentitySource==='MLIT Common_localPublicAuthorities code list'),true);
  assert.equal(queue.transfers.every(item=>item.playable===false),true);
  assert.equal(queue.policy.noInventedSeaRoutes,true);
  assert.equal(queue.policy.noStraightLineRoadFallback,true);
  assert.deepEqual(queue.policy.blockedMunicipalitiesRemainExcludedFromOrdinaryPublicRoute,['01698','01700','13362']);
  assert.equal(new Set(queue.transfers.map(item=>item.sequence)).size,74);
  assert.equal(new Set(queue.transfers.map(item=>item.fromMunicipalityId+'>'+item.toMunicipalityId)).size,74);
  assert.equal(queue.transfers.some(item=>item.fromMunicipalityId==='13363'&&item.toMunicipalityId==='13361'),true);
  assert.equal(queue.transfers.some(item=>item.fromMunicipalityId==='13363'&&item.toMunicipalityId==='13362'),false);
  assert.equal(queue.transfers.some(item=>item.fromMunicipalityId==='13362'&&item.toMunicipalityId==='13361'),false);
});
