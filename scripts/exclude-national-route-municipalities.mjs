#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';

export const EXCLUDED_NATIONAL_MUNICIPALITY_IDS = Object.freeze(['01698', '01700', '13362']);

/**
 * Remove all three excluded municipalities from the required visit list.
 * Keep the Niijima-to-Oshima edge unresolved unless a reviewed route exists.
 * This transformation never invents road or ferry geometry.
 */
export function excludeToshimaFromNationalRoute(source, { expectedMunicipalityCount = 1724 } = {}) {
  if (!source || !Array.isArray(source.orderedMunicipalityIds) ||
      !Array.isArray(source.legs) || !Array.isArray(source.unresolvedTransfers) ||
      !Array.isArray(source.unresolvedMunicipalities)) {
    throw new Error('道路ルートレビュー入力の形式が不正です');
  }

  const ids = source.orderedMunicipalityIds.filter(id =>
    !EXCLUDED_NATIONAL_MUNICIPALITY_IDS.includes(id));
  if (new Set(ids).size !== ids.length) throw new Error('訪問順に重複IDがあります');

  const excludedMunicipalityIds = [...new Set([
    ...(source.excludedMunicipalityIds || []),
    ...EXCLUDED_NATIONAL_MUNICIPALITY_IDS
  ])];
  const excludedEdgePairs = new Set(['13363>13362', '13362>13361']);
  const unresolvedTransfers = source.unresolvedTransfers.filter(edge =>
    !excludedEdgePairs.has(edge.fromMunicipalityId + '>' + edge.toMunicipalityId));
  const hasNiijimaOshimaGap = unresolvedTransfers.some(edge =>
    edge.fromMunicipalityId === '13363' && edge.toMunicipalityId === '13361');
  const retainedLegs = source.legs.filter(edge =>
    !EXCLUDED_NATIONAL_MUNICIPALITY_IDS.includes(edge.fromMunicipalityId) &&
    !EXCLUDED_NATIONAL_MUNICIPALITY_IDS.includes(edge.toMunicipalityId));
  const hasNiijimaOshimaRoad = retainedLegs.some(edge =>
    edge.fromMunicipalityId === '13363' && edge.toMunicipalityId === '13361');

  if (ids.includes('13363') && ids.includes('13361') &&
      !hasNiijimaOshimaRoad && !hasNiijimaOshimaGap) {
    unresolvedTransfers.push({
      fromMunicipalityId: '13363',
      toMunicipalityId: '13361',
      status: 'unresolved_requires_verified_transfer',
      reason: 'Toshima (13362) is excluded from required visits. The remaining Niijima-to-Oshima connection still needs a verified route; no direct ferry or road is assumed.'
    });
  } else if (hasNiijimaOshimaGap) {
    const edge = unresolvedTransfers.find(item =>
      item.fromMunicipalityId === '13363' && item.toMunicipalityId === '13361');
    edge.reason = [edge.reason,
      'Toshima (13362) is excluded from required municipality visits; this connection remains unresolved.'
    ].filter(Boolean).join(' ');
  }

  const excludedNames = {
    '01698': '留別村',
    '01700': '蘂取村',
    '13362': '利島村'
  };
  const result = {
    ...source,
    routeVersion: (source.routeVersion || 'national-road-draft') + '-three-municipality-exclusion',
    orderedMunicipalityIds: ids,
    expectedClosedLoopLegCount: ids.length + 1,
    legs: retainedLegs,
    unresolvedTransfers,
    unresolvedMunicipalities: source.unresolvedMunicipalities.filter(item =>
      !EXCLUDED_NATIONAL_MUNICIPALITY_IDS.includes(item.id)),
    excludedMunicipalityIds,
    routeOrderCorrections: (source.routeOrderCorrections || []).filter(item =>
      !EXCLUDED_NATIONAL_MUNICIPALITY_IDS.includes(item.municipalityId)),
    routeExclusions: [
      ...(source.routeExclusions || []).filter(item =>
        !EXCLUDED_NATIONAL_MUNICIPALITY_IDS.includes(item.municipalityId)),
      ...EXCLUDED_NATIONAL_MUNICIPALITY_IDS.map(municipalityId => ({
        municipalityId,
        municipalityName: excludedNames[municipalityId],
        reason: 'User decision: exclude from required nationwide route visits.'
      }))
    ],
    status: 'road_legs_retrieved_transfer_review_pending',
    limitations: [
      ...(source.limitations || []),
      'Municipalities 01698, 01700, and 13362 are explicitly excluded from required nationwide visits.',
      'The Niijima-to-Oshima route remains unresolved; excluding Toshima does not imply a direct road or ferry connection.'
    ]
  };

  if (EXCLUDED_NATIONAL_MUNICIPALITY_IDS.some(id =>
      result.orderedMunicipalityIds.includes(id) ||
      result.unresolvedMunicipalities.some(item => item.id === id))) {
    throw new Error('対象外自治体が訪問対象または未解決自治体に残っています');
  }
  if (result.excludedMunicipalityIds.length !== 3 ||
      EXCLUDED_NATIONAL_MUNICIPALITY_IDS.some(id => !result.excludedMunicipalityIds.includes(id))) {
    throw new Error('対象外自治体3件の明示記録が不正です');
  }
  if (result.orderedMunicipalityIds.length !== expectedMunicipalityCount) {
    throw new Error('補正後の訪問自治体数が想定外です: ' +
      result.orderedMunicipalityIds.length + '/' + expectedMunicipalityCount);
  }
  return result;
}

async function main() {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) {
    throw new Error('Usage: node scripts/exclude-national-route-municipalities.mjs input.json output.json');
  }
  const source = JSON.parse(await fs.readFile(inputPath, 'utf8'));
  const result = excludeToshimaFromNationalRoute(source);
  await fs.mkdir(path.dirname(path.resolve(outputPath)), {recursive:true});
  await fs.writeFile(outputPath, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({
    municipalities: result.orderedMunicipalityIds.length,
    excludedMunicipalityIds: result.excludedMunicipalityIds,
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
