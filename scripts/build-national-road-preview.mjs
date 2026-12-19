import fs from 'node:fs/promises';
import path from 'node:path';
import { decodePolyline6, encodePolyline6 } from '../src/nationalRoute/polyline6.js';

export const REQUIRED_EXCLUDED_MUNICIPALITY_IDS = Object.freeze(['01698', '01700', '13362']);
const DEFAULT_EXPECTED_MUNICIPALITY_COUNT = 1724;

export function buildNationalRoadPreview(draft, {
  expectedMunicipalityCount = DEFAULT_EXPECTED_MUNICIPALITY_COUNT
} = {}) {
  if (!draft || !Array.isArray(draft.orderedMunicipalityIds) ||
      !Array.isArray(draft.legs) || !Array.isArray(draft.unresolvedTransfers)) {
    throw new Error('全国道路ドラフトの基本データが不足しています');
  }
  const visitOrder = draft.orderedMunicipalityIds;
  if (visitOrder.length !== expectedMunicipalityCount ||
      new Set(visitOrder).size !== visitOrder.length ||
      visitOrder.some(id => typeof id !== 'string' || !/^\\d{5}$/.test(id))) {
    throw new Error('訪問対象自治体の件数またはIDが不正です');
  }
  const excluded = draft.excludedMunicipalityIds;
  if (!Array.isArray(excluded) ||
      excluded.length !== REQUIRED_EXCLUDED_MUNICIPALITY_IDS.length ||
      REQUIRED_EXCLUDED_MUNICIPALITY_IDS.some(id => !excluded.includes(id)) ||
      new Set(excluded).size !== excluded.length ||
      excluded.some(id => visitOrder.includes(id))) {
    throw new Error('除外自治体は指定された3自治体と完全一致する必要があります');
  }
  const start = draft.startLocation;
  if (start?.id !== 'TOKYO_STATION' || !Number.isFinite(start.lat) || !Number.isFinite(start.lon)) {
    throw new Error('東京駅の開始地点情報が不正です');
  }

  const roadByPair = new Map();
  for (const leg of draft.legs) {
    const key = leg?.fromMunicipalityId + '>' + leg?.toMunicipalityId;
    if (!leg || leg.transport !== 'road' || roadByPair.has(key) ||
        typeof leg.geometryPolyline6 !== 'string' || !leg.geometryPolyline6 ||
        !Number.isFinite(leg.distanceMeters) || leg.distanceMeters <= 0) {
      throw new Error('道路区間に重複または不正なデータがあります: ' + key);
    }
  roadByPair.set(key, leg);
  }
  const transferByPair = new Map();
  for (const transfer of draft.unresolvedTransfers) {
    const key = transfer?.fromMunicipalityId + '>' + transfer?.toMunicipalityId;
    if (!transfer || transferByPair.has(key)) throw new Error('未解決区間が重複しています: ' + key);
    transferByPair.set(key, transfer);
  }

  const expectedPairs = [
    ['TOKYO_STATION', visitOrder[0]],
    ...visitOrder.slice(1).map((id, index) => [visitOrder[index], id]),
    [visitOrder.at(-1), 'TOKYO_STATION']
  ];
  const roadSegments = [];
  const unresolvedTransfers = [];
  let current = null;
  const flush = () => {
    if (!current) return;
    if (current.points.length < 2) throw new Error('道路プレビュー区間の座標が不足しています');
    roadSegments.push({
      id: 'road-segment-' + String(roadSegments.length + 1).padStart(3, '0'),
      fromMunicipalityId: current.from,
      toMunicipalityId: current.to,
      roadLegCount: current.roadLegCount,
      distanceMeters: Math.round(current.distanceMeters * 10) / 10,
      geometryPolyline6: encodePolyline6(current.points)
    });
    current = null;
  };

  for (const [fromId, toId] of expectedPairs) {
    const key = fromId + '>' + toId;
    const road = roadByPair.get(key);
    const transfer = transferByPair.get(key);
    if (road && transfer) throw new Error('同じ区間が道路と未解決区間に重複しています: ' + key);
    if (!road) {
      if (!transfer) throw new Error('道路・未解決のどちらにも登録されていない区間があります: ' + key);
      flush();
      unresolvedTransfers.push({
        fromMunicipalityId: fromId,
        toMunicipalityId: toId,
        status: 'unresolved_requires_official_transfer_review'
      });
      continue;
    }
    const points = decodePolyline6(road.geometryPolyline6);
    if (points.length < 2) throw new Error('道路区間の形状が短すぎます: ' + key);
    if (current && current.to === fromId) {
      const last = current.points.at(-1);
      const first = points[0];
      if (last.lat !== first.lat || last.lon !== first.lon) flush();
    }
    if (!current) {
      current = {
        from: fromId,
        to: toId,
        roadLegCount: 1,
        distanceMeters: road.distanceMeters,
        points
      };
    } else {
      current.to = toId;
      current.roadLegCount += 1;
      current.distanceMeters += road.distanceMeters;
      current.points.push(...points.slice(1));
    }
  }
  flush();

  if (unresolvedTransfers.length !== transferByPair.size ||
      roadSegments.reduce((sum, segment) => sum + segment.roadLegCount, 0) !== roadByPair.size ||
      roadByPair.size + unresolvedTransfers.length !== expectedPairs.length) {
    throw new Error('全国ルートの道路区間と未解決区間の合計が訪問順に一致しません');
  }
  if (draft.unresolvedMunicipalities?.length) {
    throw new Error('未解決自治体が残っているためプレビュー資産を生成できません');
  }

  return {
    schemaVersion: 1,
    routeVersion: draft.routeVersion,
    status: 'road_preview_only',
    playable: false,
    startLocation: start,
    municipalityCount: visitOrder.length,
    expectedClosedLoopLegCount: expectedPairs.length,
    roadLegCount: roadByPair.size,
    roadSegmentCount: roadSegments.length,
    unresolvedTransferCount: unresolvedTransfers.length,
    unresolvedMunicipalityCount: 0,
    excludedMunicipalityIds: [...REQUIRED_EXCLUDED_MUNICIPALITY_IDS],
    visitOrder,
    roadSegments,
    unresolvedTransfers,
    attribution: '© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors',
    license: 'CC-BY-4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    sourceUrl: 'https://api.heigit.org/openrouteservice/v2/directions/driving-car/json',
    accessedOn: '2026-12-19',
    limitations: [
      'Road geometry is a preview only; missing connections are not drawn as straight lines.',
      'Playback remains disabled until every road gap and the Tokyo Station return are resolved with verified transport evidence.',
      'Ferry routes and timetables are not inferred from geographic distance.'
    ]
  };
}

async function main() {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) {
    throw new Error('Usage: node scripts/build-national-road-preview.mjs input-draft.json output-preview.json');
  }
  const draft = JSON.parse(await fs.readFile(inputPath, 'utf8'));
  const preview = buildNationalRoadPreview(draft);
  const destination = path.resolve(outputPath);
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.writeFile(destination, JSON.stringify(preview) + '\\n');
  process.stdout.write(JSON.stringify({
    municipalityCount: preview.municipalityCount,
    roadLegCount: preview.roadLegCount,
    roadSegmentCount: preview.roadSegmentCount,
    unresolvedTransferCount: preview.unresolvedTransferCount,
    playable: preview.playable,
    outputBytes: Buffer.byteLength(JSON.stringify(preview))
  }) + '\\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
