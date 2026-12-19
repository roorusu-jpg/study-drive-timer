#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Apply the officially evidenced Toshima visit-order correction to a review
 * artifact only. It does not create ferry geometry, port coordinates or times.
 */
export function insertToshimaVisit(source) {
  if (!source || !Array.isArray(source.orderedMunicipalityIds) ||
      !Array.isArray(source.legs) || !Array.isArray(source.unresolvedTransfers) ||
      !Array.isArray(source.unresolvedMunicipalities)) {
    throw new Error('道路ルートレビュー入力の形式が不正です');
  }
  const ids = [...source.orderedMunicipalityIds];
  if (new Set(ids).size !== ids.length) throw new Error('訪問順に重複IDがあります');
  if (ids.includes('13362')) throw new Error('利島村は既に訪問順に含まれています');
  const niijimaIndex = ids.indexOf('13363');
  if (niijimaIndex < 0 || ids[niijimaIndex + 1] !== '13361') {
    throw new Error('新島村→大島町の連続箇所が見つからず、安全に挿入できません');
  }
  const oldKey = '13363>13361';
  const oldRoad = source.legs.filter(x =>
    x.fromMunicipalityId + '>' + x.toMunicipalityId === oldKey);
  const oldGap = source.unresolvedTransfers.filter(x =>
    x.fromMunicipalityId + '>' + x.toMunicipalityId === oldKey);
  if (oldRoad.length || oldGap.length !== 1) {
    throw new Error('新島村→大島町の既存エッジが未解決1件ではありません');
  }

  ids.splice(niijimaIndex + 1, 0, '13362');
  const unresolvedTransfers = source.unresolvedTransfers.filter(x =>
    x.fromMunicipalityId + '>' + x.toMunicipalityId !== oldKey);
  const reason = 'Official MLIT island profile confirms the Tokyo/Oshima/Toshima/Niijima/Shikinejima/Kozushima ferry chain. Inserted municipality visit; terminal coordinates, exact operator terminal pair, current timetable and geometry/license still require separate approval.';
  unresolvedTransfers.push(
    {fromMunicipalityId:'13363',toMunicipalityId:'13362',
      status:'unresolved_requires_terminal_and_timetable_review',reason},
    {fromMunicipalityId:'13362',toMunicipalityId:'13361',
      status:'unresolved_requires_terminal_and_timetable_review',reason}
  );
  const result = {
    ...source,
    routeVersion: (source.routeVersion || 'national-road-draft') + '-toshima-order-correction',
    orderedMunicipalityIds: ids,
    expectedClosedLoopLegCount: ids.length + 1,
    unresolvedTransfers,
    islandTransferPlan: {
      path: 'routing/maritime/island-transfer-plan.json',
      status: 'research_only',
      gameVehicleMode: 'ship_mode_not_loaded_aboard',
      vehicleCarriageUsedByGame: false,
      requiredTransferVisitMunicipalityIds: ['13362', '13421']
    },
    routeOrderCorrections: [
      ...(source.routeOrderCorrections || []),
      {
        municipalityId:'13362',
        municipalityName:'利島村',
        insertedAfter:'13363',
        before:'13361',
        evidenceUrl:'https://www.mlit.go.jp/kokudoseisaku/chirit/kokudoseisaku_chirit_tk_000281.html',
        evidenceSummary:'国土交通省の離島概要に東京（竹芝）～大島～利島～新島～式根島～神津島の航路が掲載されている。',
        status:'visit_order_corrected_transfer_geometry_pending',
        coordinateNote:'Geoshape CODH 2020 census boundary centroid is available under CC BY 4.0; it is a municipality representative point, not a port coordinate and must not be used as a ferry terminal.',
        coordinateEvidenceUrl:'https://geoshape.ex.nii.ac.jp/ka/resource/13362.html'
      }
    ],
    status:'road_legs_retrieved_transfer_review_pending',
    limitations:[
      ...(source.limitations || []),
      'Toshima (13362) was inserted into visit order using official MLIT ferry-chain evidence.',
      'The two replacement edges remain unresolved; no ferry geometry, terminal coordinate or timetable was invented.',
      'Toshima remains a road-snap exception and requires a port-based municipality visit implementation.'
    ]
  };
  if (result.orderedMunicipalityIds.length !== 1725) {
    throw new Error('補正後の訪問自治体数が想定外です: ' + result.orderedMunicipalityIds.length);
  }
  return result;
}

async function main() {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) throw new Error('Usage: node scripts/insert-toshima-visit.mjs input.json output.json');
  const source = JSON.parse(await fs.readFile(inputPath, 'utf8'));
  const result = insertToshimaVisit(source);
  await fs.mkdir(path.dirname(path.resolve(outputPath)), {recursive:true});
  await fs.writeFile(outputPath, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({
    municipalities: result.orderedMunicipalityIds.length,
    expectedClosedLoopLegCount: result.expectedClosedLoopLegCount,
    roadLegs: result.legs.length,
    unresolvedTransfers: result.unresolvedTransfers.length,
    unresolvedMunicipalities: result.unresolvedMunicipalities.length,
    playable: false
  }));
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
