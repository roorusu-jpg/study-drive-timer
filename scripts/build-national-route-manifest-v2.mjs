#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { validateNationalRouteManifestV2 } from '../src/nationalRoute/manifest-v2.js';

/**
 * Assemble a terminal-based graph from already-reviewed road and ferry legs.
 * This script never invents a route, port, coordinate, timetable, or license.
 *
 * Input:
 * - startLocation
 * - municipalities [{id,name,lat,lon}]
 * - visitOrder [municipality IDs]
 * - ports [fully evidenced v2 port nodes]
 * - roadLegs [{fromMunicipalityId,toMunicipalityId,...}]
 * - roadConnectors [{id,fromNodeId,toNodeId,transport:'road',...}]
 * - transfers [{fromMunicipalityId,toMunicipalityId,departurePortNodeId,
 *               arrivalPortNodeId,toDepartureConnectorId,shipLeg|shipLegs,
 *               fromArrivalConnectorId}]
 */
export const DEFAULT_EXCLUDED_MUNICIPALITY_IDS = Object.freeze(['01698', '01700', '13362']);

export function buildNationalRouteManifestV2(input, { expectedMunicipalityCount = 1724 } = {}) {
  if (!input || !input.startLocation || !Array.isArray(input.municipalities) ||
      !Array.isArray(input.visitOrder) || !Array.isArray(input.roadLegs) ||
      !Array.isArray(input.roadConnectors) || !Array.isArray(input.transfers) ||
      !Array.isArray(input.ports)) {
    throw new Error('v2生成入力に必要な配列または出発地点がありません');
  }
  if (input.status !== 'research_only' && input.status !== 'ready') {
    throw new Error('入力statusはresearch_onlyまたはreadyを指定してください');
  }
  const excludedMunicipalityIds = input.excludedMunicipalityIds ?? [...DEFAULT_EXCLUDED_MUNICIPALITY_IDS];
  if (!Array.isArray(excludedMunicipalityIds) ||
      excludedMunicipalityIds.some(id => typeof id !== 'string' || !id.trim()) ||
      new Set(excludedMunicipalityIds).size !== excludedMunicipalityIds.length ||
      DEFAULT_EXCLUDED_MUNICIPALITY_IDS.some(id => !excludedMunicipalityIds.includes(id))) {
    throw new Error('一般の道路・旅客船ルート対象外となる自治体の除外記録が不足または不正です');
  }
  const municipalityById = new Map();
  for (const municipality of input.municipalities) {
    if (!municipality || typeof municipality.id !== 'string' || !municipality.id.trim() ||
        municipalityById.has(municipality.id) || municipality.id === input.startLocation.id) {
      throw new Error('自治体IDが空・重複、または出発地点IDと競合しています');
    }
    municipalityById.set(municipality.id, municipality);
  }
  if (excludedMunicipalityIds.some(id => municipalityById.has(id))) {
    throw new Error('対象外自治体が訪問対象に混入しています');
  }
  if (municipalityById.size !== input.municipalities.length ||
      input.visitOrder.length !== municipalityById.size ||
      new Set(input.visitOrder).size !== municipalityById.size ||
      input.visitOrder.some(id => !municipalityById.has(id))) {
    throw new Error('自治体一覧と訪問順が一致していません');
  }
  const startId = input.startLocation.id;
  const visitNodeId = id => 'visit:' + id;
  const nodeById = new Map([[startId, {
    id: startId, nodeType: 'start',
    lat: input.startLocation.lat, lon: input.startLocation.lon,
    name: input.startLocation.name
  }]]);
  for (const id of input.visitOrder) {
    const m = municipalityById.get(id);
    if (!m || typeof m.name !== 'string' || !Number.isFinite(m.lat) || !Number.isFinite(m.lon)) {
      throw new Error('訪問地点の名称または座標が不足しています: ' + id);
    }
    nodeById.set(visitNodeId(id), {
      id: visitNodeId(id), nodeType: 'municipality_visit',
      municipalityId: id, name: m.name, lat: m.lat, lon: m.lon
    });
  }
  for (const port of input.ports) {
    if (!port || port.nodeType !== 'port' || typeof port.id !== 'string' ||
        !port.id.trim() || nodeById.has(port.id)) {
      throw new Error('港ノードの形式またはIDが不正・重複しています');
    }
    nodeById.set(port.id, port);
  }

  const roadByPair = new Map();
  for (const leg of input.roadLegs) {
    if (!leg || typeof leg.fromMunicipalityId !== 'string' ||
        typeof leg.toMunicipalityId !== 'string' ||
        !municipalityById.has(leg.fromMunicipalityId) && leg.fromMunicipalityId !== startId ||
        !municipalityById.has(leg.toMunicipalityId) && leg.toMunicipalityId !== startId) {
      throw new Error('道路区間の自治体IDが不正です');
    }
    const key = leg.fromMunicipalityId + '>' + leg.toMunicipalityId;
    if (roadByPair.has(key)) throw new Error('道路区間が重複しています: ' + key);
    roadByPair.set(key, leg);
  }
  const connectorById = new Map();
  for (const connector of input.roadConnectors) {
    if (!connector || typeof connector.id !== 'string' || !connector.id.trim() ||
        connectorById.has(connector.id) || connector.transport !== 'road') {
      throw new Error('道路コネクタIDまたは移動種別が不正・重複しています');
    }
    connectorById.set(connector.id, connector);
  }
  const transferByPair = new Map();
  for (const transfer of input.transfers) {
    const key = transfer.fromMunicipalityId + '>' + transfer.toMunicipalityId;
    if (transferByPair.has(key)) throw new Error('船便乗継が重複しています: ' + key);
    transferByPair.set(key, transfer);
  }

  const expectedPairs = [
    [startId, input.visitOrder[0]],
    ...input.visitOrder.slice(1).map((id, i) => [input.visitOrder[i], id]),
    [input.visitOrder.at(-1), startId]
  ];
  const legs = [];
  const usedConnectorIds = new Set();
  const usedTransferPairs = new Set();
  const usedRoadPairs = new Set();
  const appendRoad = (source, fromNodeId, toNodeId, label) => {
    if (!source || source.transport !== 'road' ||
        !source.geometryPolyline6 || !Number.isFinite(source.distanceMeters) ||
        !Number.isFinite(source.estimatedDurationSeconds) || source.estimatedDurationSeconds <= 0 ||
        !source.source?.provider || !source.source?.roadDatasetVersion ||
        !source.source?.license || !source.source?.licenseUrl?.startsWith('https://') ||
        !source.source?.attribution || !source.source?.sourceUrl?.startsWith('https://') ||
        !source.source?.accessedOn) {
      throw new Error('道路区間の形状・距離・出典が不足しています: ' + label);
    }
    legs.push({
      ...source,
      id: 'leg-' + String(legs.length + 1).padStart(5, '0'),
      fromNodeId, toNodeId, transport: 'road'
    });
  };

  for (const [fromId, toId] of expectedPairs) {
    const fromNode = fromId === startId ? startId : visitNodeId(fromId);
    const toNode = toId === startId ? startId : visitNodeId(toId);
    const key = fromId + '>' + toId;
    const direct = roadByPair.get(key);
    const transfer = transferByPair.get(key);
    if (direct && transfer) {
      throw new Error('同じ区間に道路と船便乗継が重複指定されています: ' + key);
    }
    if (direct) {
      appendRoad(direct, fromNode, toNode, key);
      usedRoadPairs.add(key);
      continue;
    }
    if (!transfer) throw new Error('道路区間または検証済み船便乗継がありません: ' + key);
    const departurePort = nodeById.get(transfer.departurePortNodeId);
    const arrivalPort = nodeById.get(transfer.arrivalPortNodeId);
    if (!departurePort || departurePort.nodeType !== 'port' ||
        !arrivalPort || arrivalPort.nodeType !== 'port') {
      throw new Error('船便の出発港・到着港が港ノードとして登録されていません: ' + key);
    }
    const toDeparture = connectorById.get(transfer.toDepartureConnectorId);
    const fromArrival = connectorById.get(transfer.fromArrivalConnectorId);
    if (!toDeparture || toDeparture.fromNodeId !== fromNode ||
        toDeparture.toNodeId !== departurePort.id ||
        usedConnectorIds.has(toDeparture.id)) {
      throw new Error('訪問地点から出発港への道路接続が一致しません: ' + key);
    }
    if (!fromArrival || fromArrival.fromNodeId !== arrivalPort.id ||
        fromArrival.toNodeId !== toNode ||
        usedConnectorIds.has(fromArrival.id) || fromArrival.id === toDeparture.id) {
      throw new Error('到着港から次の訪問地点への道路接続が一致しません: ' + key);
    }
    usedConnectorIds.add(toDeparture.id);
    usedConnectorIds.add(fromArrival.id);
    usedTransferPairs.add(key);
    appendRoad(toDeparture, fromNode, departurePort.id, key + ':to-port');
    const shipLegs = Array.isArray(transfer.shipLegs)
      ? transfer.shipLegs
      : transfer.shipLeg ? [transfer.shipLeg] : [];
    if (!shipLegs.length) {
      throw new Error('船便区間がありません: ' + key);
    }
    let currentPortNodeId = departurePort.id;
    for (const ship of shipLegs) {
      const nextPort = ship && nodeById.get(ship.toNodeId);
      if (!ship || ship.transport !== 'ship' ||
          ship.fromNodeId !== currentPortNodeId ||
          !nextPort || nextPort.nodeType !== 'port' ||
          !Number.isFinite(ship.scheduledDurationSeconds) || ship.scheduledDurationSeconds <= 0 ||
          !Number.isFinite(ship.distanceMeters) || ship.distanceMeters < 0 ||
          ship.gameVehicleMode !== 'ship_mode_not_loaded_aboard' ||
          ship.vehicleCarriageUsedByGame !== false) {
        throw new Error('船便区間の方向・港・所要時間・車両非積載指定が不正です: ' + key);
      }
      legs.push({...ship, id:'leg-' + String(legs.length + 1).padStart(5, '0')});
      currentPortNodeId = ship.toNodeId;
    }
    if (currentPortNodeId !== arrivalPort.id) {
      throw new Error('船便乗継の最終到着港が指定港と一致しません: ' + key);
    }
    appendRoad(fromArrival, arrivalPort.id, toNode, key + ':from-port');
  }

  if (usedRoadPairs.size !== roadByPair.size) {
    throw new Error('訪問順に含まれない余分な道路区間があります');
  }
  if (usedTransferPairs.size !== transferByPair.size) {
    throw new Error('訪問順に含まれない余分な船便乗継があります');
  }
  if (usedConnectorIds.size !== connectorById.size) {
    throw new Error('船便乗継に使われていない余分な道路コネクタがあります');
  }

  const usedPorts = new Set(legs.flatMap(leg => [leg.fromNodeId, leg.toNodeId])
    .filter(id => nodeById.get(id)?.nodeType === 'port'));
  const manifest = {
    schemaVersion: 2,
    routeVersion: input.routeVersion || 'japan-national-v2-draft',
    status: input.status,
    startLocation: input.startLocation,
    municipalities: input.visitOrder.map(id => ({
      id, name: municipalityById.get(id).name, visitNodeId: visitNodeId(id)
    })),
    routeNodes: [...nodeById.values()].filter(node =>
      node.nodeType !== 'port' || usedPorts.has(node.id)),
    legs,
    visitOrder: [...input.visitOrder],
    excludedMunicipalityIds: [...excludedMunicipalityIds],
    unresolvedTransfers: [],
    unresolvedMunicipalities: [],
    limitations: input.status === 'ready' ? [] : [
      'Research-only assembly. Do not enable playback until all legal, timetable, and route reviews are complete.'
    ]
  };
  const summary = validateNationalRouteManifestV2(manifest);
  if (input.status === 'ready' && summary.municipalityCount !== expectedMunicipalityCount) {
    throw new Error('完成判定の自治体数が不足しています: ' +
      summary.municipalityCount + '/' + expectedMunicipalityCount);
  }
  return { manifest, summary };
}

async function main() {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) {
    throw new Error('Usage: node scripts/build-national-route-manifest-v2.mjs input.json output.json');
  }
  const input = JSON.parse(await fs.readFile(inputPath, 'utf8'));
  const result = buildNationalRouteManifestV2(input);
  await fs.mkdir(path.dirname(path.resolve(outputPath)), {recursive:true});
  await fs.writeFile(outputPath, JSON.stringify(result.manifest, null, 2) + '\n');
  process.stdout.write(JSON.stringify(result.summary) + '\n');
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
