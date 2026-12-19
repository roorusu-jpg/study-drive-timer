/**
 * Validator for the terminal-based multimodal national route manifest v2.
 * Kept separate from engine.js because the existing playback engine is v1-shaped.
 */
import { haversineMeters, measurePolyline } from './engine.js';
import { decodePolyline6 } from './polyline6.js';

const MIN_LAT = 20;
const MAX_LAT = 50;
const MIN_LON = 120;
const MAX_LON = 155;
const MAX_ENDPOINT_OFFSET_METERS = 1500;

function validIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validPoint(point) {
  return point && Number.isFinite(point.lat) && Number.isFinite(point.lon) &&
    point.lat >= MIN_LAT && point.lat <= MAX_LAT &&
    point.lon >= MIN_LON && point.lon <= MAX_LON;
}

function geometryFor(leg) {
  const geometry = Array.isArray(leg.geometry) ? leg.geometry : leg.geometryPolyline6;
  if (!geometry) throw new Error(`区間 ${leg.id} に経路形状がありません`);
  return typeof geometry === 'string' ? decodePolyline6(geometry) : geometry;
}

function assertEndpoints(leg, geometry, from, to) {
  const startOffset = haversineMeters(from, geometry[0]);
  const endOffset = haversineMeters(geometry[geometry.length - 1], to);
  if (startOffset > MAX_ENDPOINT_OFFSET_METERS || endOffset > MAX_ENDPOINT_OFFSET_METERS) {
    throw new Error(`区間 ${leg.id} の経路端点がノードから離れすぎています`);
  }
}

function assertDistance(leg, geometry) {
  const measured = measurePolyline(geometry);
  if (!Number.isFinite(leg.distanceMeters) || leg.distanceMeters <= 0 ||
      Math.abs(measured - leg.distanceMeters) > Math.max(500, measured * 0.08)) {
    throw new Error(`区間 ${leg.id} の距離と形状が一致しません`);
  }
  return measured;
}

/**
 * Validates a v2 graph manifest and returns independent visit/transport totals.
 * Port nodes are intermediate graph nodes and never count as municipality visits.
 */
export function validateNationalRouteManifestV2(manifest) {
  if (!manifest || manifest.schemaVersion !== 2 ||
      typeof manifest.routeVersion !== 'string' || !manifest.routeVersion.trim() ||
      !manifest.startLocation || typeof manifest.startLocation.id !== 'string' ||
      !manifest.startLocation.id.trim() || !validPoint(manifest.startLocation) ||
      !Array.isArray(manifest.municipalities) || !manifest.municipalities.length ||
      !Array.isArray(manifest.visitOrder) ||
      !Array.isArray(manifest.routeNodes) || !Array.isArray(manifest.legs) ||
      !manifest.legs.length) {
    throw new Error('全国ルートv2マニフェストの基本形式が不正です');
  }

  const municipalityById = new Map();
  for (const municipality of manifest.municipalities) {
    if (!municipality || typeof municipality.id !== 'string' ||
        !municipality.id.trim() || municipalityById.has(municipality.id) ||
        typeof municipality.visitNodeId !== 'string' || !municipality.visitNodeId.trim()) {
      throw new Error('市区町村IDまたは訪問ノードIDが空・重複しています');
    }
    municipalityById.set(municipality.id, municipality);
  }

  if (manifest.visitOrder.length !== municipalityById.size ||
      manifest.visitOrder.some((id, index) =>
        typeof id !== 'string' || !municipalityById.has(id) ||
        (index > 0 && manifest.visitOrder.indexOf(id) !== index))) {
    throw new Error('訪問順に市区町村の欠落・重複・不明IDがあります');
  }
  if (new Set(manifest.visitOrder).size !== municipalityById.size) {
    throw new Error('訪問順に市区町村の重複があります');
  }

  const excludedIds = manifest.excludedMunicipalityIds ?? [];
  if (!Array.isArray(excludedIds) ||
      excludedIds.some(id => typeof id !== 'string' || !id.trim()) ||
      new Set(excludedIds).size !== excludedIds.length ||
      excludedIds.some(id => municipalityById.has(id))) {
    throw new Error('対象外自治体IDの記録が不正、重複、または訪問対象と重複しています');
  }

  const nodeById = new Map();
  for (const node of manifest.routeNodes) {
    if (!node || typeof node.id !== 'string' || !node.id.trim() ||
        nodeById.has(node.id) || !validPoint(node)) {
      throw new Error('ルートノードのIDまたは座標が不正・重複しています');
    }
    if (!['start', 'municipality_visit', 'port'].includes(node.nodeType)) {
      throw new Error(`未対応のノード種別です: ${node.id}`);
    }
    nodeById.set(node.id, node);
  }

  const startNode = nodeById.get(manifest.startLocation.id);
  if (!startNode || startNode.nodeType !== 'start' ||
      Math.abs(startNode.lat - manifest.startLocation.lat) > 0.000001 ||
      Math.abs(startNode.lon - manifest.startLocation.lon) > 0.000001 ||
      manifest.routeNodes.filter(node => node.nodeType === 'start').length !== 1) {
    throw new Error('出発ノードがrouteNodesに正しく一つだけ定義されていません');
  }
  if (manifest.routeNodes.filter(node => node.nodeType === 'municipality_visit').length !== municipalityById.size) {
    throw new Error('市区町村の訪問ノード数が市区町村数と一致しません');
  }

  const visitNodeByMunicipality = new Map();
  for (const municipality of manifest.municipalities) {
    const node = nodeById.get(municipality.visitNodeId);
    if (!node || node.nodeType !== 'municipality_visit' ||
        node.municipalityId !== municipality.id) {
      throw new Error(`市区町村 ${municipality.id} の訪問ノードが一致しません`);
    }
    visitNodeByMunicipality.set(municipality.id, node.id);
  }

  for (const node of manifest.routeNodes) {
    if (node.nodeType === 'port') {
      if (typeof node.name !== 'string' || !node.name.trim() ||
          typeof node.municipalityId !== 'string' ||
          !municipalityById.has(node.municipalityId) ||
          !node.coordinateEvidence ||
          typeof node.coordinateEvidence.sourceUrl !== 'string' ||
          !node.coordinateEvidence.sourceUrl.startsWith('https://') ||
          !validIsoDate(node.coordinateEvidence.accessedOn) ||
          typeof node.coordinateEvidence.license !== 'string' ||
          !node.coordinateEvidence.license.trim()) {
        throw new Error(`港ノード ${node.id} の所在地・根拠・ライセンス情報が不足しています`);
      }
    }
  }

  const expectedVisitNodes = manifest.visitOrder.map(id => visitNodeByMunicipality.get(id));
  const legIds = new Set();
  const routeNodeSequence = [manifest.startLocation.id];
  const visitedNodes = [];
  let totalRoadMeters = 0;
  let totalShipMeters = 0;
  let totalScheduledShipSeconds = 0;

  for (let index = 0; index < manifest.legs.length; index += 1) {
    const leg = manifest.legs[index];
    if (!leg || typeof leg.id !== 'string' || !leg.id.trim() || legIds.has(leg.id)) {
      throw new Error('ルート区間IDが空または重複しています');
    }
    legIds.add(leg.id);
    const from = nodeById.get(leg.fromNodeId);
    const to = nodeById.get(leg.toNodeId);
    if (!from || !to || leg.fromNodeId === leg.toNodeId) {
      throw new Error(`区間 ${leg.id} の接続ノードが不正です`);
    }
    if (index === 0 && leg.fromNodeId !== manifest.startLocation.id) {
      throw new Error('ルートは出発地点から開始する必要があります');
    }
    if (index > 0 && leg.fromNodeId !== manifest.legs[index - 1].toNodeId) {
      throw new Error(`区間 ${leg.id} が前の区間と接続していません`);
    }

    const geometry = geometryFor(leg);
    const measured = assertDistance(leg, geometry);
    assertEndpoints(leg, geometry, from, to);
    if (geometry.length < 2 || !geometry.every(validPoint)) {
      throw new Error(`区間 ${leg.id} の経路座標が不正です`);
    }

    if (leg.transport === 'road') {
      if (leg.geometryType != null || leg.scheduledDurationSeconds != null) {
        throw new Error(`道路区間 ${leg.id} に船舶専用属性があります`);
      }
      if (!Number.isFinite(leg.estimatedDurationSeconds) || leg.estimatedDurationSeconds <= 0) {
        throw new Error(`道路区間 ${leg.id} の推定所要時間が不足しています`);
      }
      if (typeof leg.source?.provider !== 'string' ||
          !leg.source.provider.trim() ||
          typeof leg.source?.roadDatasetVersion !== 'string' ||
          !leg.source.roadDatasetVersion.trim() ||
          leg.source.roadDatasetVersion.trim().toLowerCase() === 'unknown' ||
          typeof leg.source?.license !== 'string' || !leg.source.license.trim() ||
          typeof leg.source?.licenseUrl !== 'string' || !leg.source.licenseUrl.startsWith('https://') ||
          typeof leg.source?.attribution !== 'string' || !leg.source.attribution.trim() ||
          typeof leg.source?.sourceUrl !== 'string' || !leg.source.sourceUrl.startsWith('https://') ||
          !validIsoDate(leg.source?.accessedOn)) {
        throw new Error(`道路区間 ${leg.id} の道路データ出典が不足しています`);
      }
      totalRoadMeters += measured;
    } else if (leg.transport === 'ship') {
      if (from.nodeType !== 'port' || to.nodeType !== 'port' ||
          typeof leg.shipRouteId !== 'string' || !leg.shipRouteId.trim() ||
          typeof leg.evidence !== 'string' || !leg.evidence.trim() ||
          typeof leg.sourceUrl !== 'string' || !leg.sourceUrl.startsWith('https://') ||
          !leg.service || typeof leg.service.operator !== 'string' ||
          !leg.service.operator.trim() || typeof leg.service.direction !== 'string' ||
          !leg.service.direction.trim() ||
          leg.gameVehicleMode !== 'ship_mode_not_loaded_aboard' ||
          leg.vehicleCarriageUsedByGame !== false ||
          typeof leg.service.validFrom !== 'string' ||
          !validIsoDate(leg.service.validFrom) ||
          !validIsoDate(leg.service.validThrough) ||
          leg.service.validFrom > leg.service.validThrough ||
          !leg.geometrySource || typeof leg.geometrySource.provider !== 'string' ||
          !leg.geometrySource.provider.trim() ||
          !validIsoDate(leg.geometrySource.accessedOn) ||
          typeof leg.geometrySource.license !== 'string' ||
          !leg.geometrySource.license.trim()) {
        throw new Error(`船舶区間 ${leg.id} の港・運航・出典情報が不足しています`);
      }
      if (leg.geometryType === 'schematic_port_chord') {
        if (geometry.length !== 2 ||
            !Number.isFinite(leg.scheduledDurationSeconds) ||
            leg.scheduledDurationSeconds <= 0) {
          throw new Error(`模式航路 ${leg.id} には港間2点と公式所要時間が必要です`);
        }
      } else if (leg.geometryType === 'navigated_route') {
        if (!Number.isFinite(leg.scheduledDurationSeconds) || leg.scheduledDurationSeconds <= 0) {
          throw new Error(`実航路 ${leg.id} には公式所要時間が必要です`);
        }
      } else {
        throw new Error(`船舶区間 ${leg.id} のgeometryTypeが不明です`);
      }
      totalShipMeters += measured;
      if (leg.geometryType === 'schematic_port_chord') {
        totalScheduledShipSeconds += leg.scheduledDurationSeconds;
      }
    } else {
      throw new Error(`未対応の移動手段です: ${leg.id}`);
    }

    routeNodeSequence.push(leg.toNodeId);
    if (to.nodeType === 'municipality_visit') {
      visitedNodes.push(to.id);
    }
  }

  if (manifest.legs[manifest.legs.length - 1].toNodeId !== manifest.startLocation.id) {
    throw new Error('全国ルートが出発地点に帰着していません');
  }
  if (visitedNodes.length !== expectedVisitNodes.length ||
      visitedNodes.some((id, index) => id !== expectedVisitNodes[index])) {
    throw new Error('実際の経路上の市区町村訪問順がvisitOrderと一致しません');
  }
  if (routeNodeSequence.filter(id => id === manifest.startLocation.id).length !== 2) {
    throw new Error('出発地点はルートの始点と終点にのみ存在できます');
  }

  return {
    schemaVersion: 2,
    municipalityCount: municipalityById.size,
    excludedMunicipalityCount: excludedIds.length,
    portNodeCount: manifest.routeNodes.filter(node => node.nodeType === 'port').length,
    routeNodeCount: manifest.routeNodes.length,
    legCount: manifest.legs.length,
    totalRoadMeters,
    totalShipMeters,
    totalScheduledShipSeconds
  };
}
