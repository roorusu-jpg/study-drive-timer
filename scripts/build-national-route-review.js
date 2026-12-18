#!/usr/bin/env node
/**
 * Build an auditable, explicitly non-playable review bundle from the ORS road
 * geometry artifact. It preserves every ordered edge and marks each gap rather
 * than guessing a ferry or drawing an invented connector.
 *
 * Usage:
 *   node scripts/build-national-route-review.js input.json output.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodePolyline6 } from '../src/nationalRoute/polyline6.js';

function prefectureRelation(fromId, toId) {
  const fromCode = /^\\d{5}$/.test(fromId) ? fromId.slice(0, 2) : null;
  const toCode = /^\\d{5}$/.test(toId) ? toId.slice(0, 2) : null;
  if (!fromCode || !toCode) return 'unknown';
  return fromCode === toCode ? 'same_prefecture' : 'cross_prefecture';
}

function endpointMap(legs, startLocation) {
  const points = new Map([[startLocation.id, { lat: startLocation.lat, lon: startLocation.lon }]]);
  for (const leg of legs) {
    const decoded = decodePolyline6(leg.geometryPolyline6);
    if (decoded.length < 2) throw new Error('道路形状に2点未満の区間があります');
    points.set(leg.fromMunicipalityId, decoded[0]);
    points.set(leg.toMunicipalityId, decoded[decoded.length - 1]);
  }
  return points;
}

export function buildNationalRouteReviewBundle(source) {
  if (!source || !Array.isArray(source.orderedMunicipalityIds) ||
      !Array.isArray(source.legs) || !Array.isArray(source.unresolvedTransfers) ||
      !source.startLocation) {
    throw new Error('道路ルート下書きの形式が不正です');
  }
  const ordered = source.orderedMunicipalityIds;
  if (new Set(ordered).size !== ordered.length) {
    throw new Error('訪問順に重複した市区町村IDがあります');
  }

  const roadByPair = new Map(source.legs.map(leg => [
    leg.fromMunicipalityId + '>' + leg.toMunicipalityId, leg
  ]));
  const gapByPair = new Map(source.unresolvedTransfers.map(gap => [
    gap.fromMunicipalityId + '>' + gap.toMunicipalityId, gap
  ]));
  const expectedPairs = [
    [source.startLocation.id, ordered[0]],
    ...ordered.slice(1).map((id, index) => [ordered[index], id]),
    [ordered.at(-1), source.startLocation.id]
  ];
  const points = endpointMap(source.legs, source.startLocation);
  const edges = expectedPairs.map(([fromId, toId], index) => {
    const key = fromId + '>' + toId;
    const road = roadByPair.get(key);
    if (road) {
      return {
        id: 'edge-' + String(index + 1).padStart(4, '0'),
        sequence: index,
        fromNodeId: fromId,
        toNodeId: toId,
        status: 'road_geometry_available',
        transport: 'road',
        distanceMeters: road.distanceMeters,
        geometryPolyline6: road.geometryPolyline6
      };
    }
    const gap = gapByPair.get(key);
    if (!gap) throw new Error('道路形状にも未解決一覧にもない区間があります: ' + key);
    return {
      id: 'edge-' + String(index + 1).padStart(4, '0'),
      sequence: index,
      fromNodeId: fromId,
      toNodeId: toId,
      status: 'requires_transfer_review',
      transport: 'unresolved',
      prefectureRelation: prefectureRelation(fromId, toId),
      fromCoordinate: points.get(fromId) ?? null,
      toCoordinate: points.get(toId) ?? null,
      reason: gap.reason || '未解決理由がありません'
    };
  });

  return {
    bundleVersion: 2,
    bundleType: 'national_route_transfer_review',
    status: 'research_only',
    playable: false,
    routeVersion: source.routeVersion,
    sourceStatus: source.status,
    startLocation: source.startLocation,
    orderedMunicipalityIds: [...ordered],
    expectedMunicipalityCount: ordered.length,
    edgeCount: edges.length,
    roadEdgeCount: edges.filter(edge => edge.transport === 'road').length,
    unresolvedTransferCount: edges.filter(edge => edge.transport === 'unresolved').length,
    transferReviewSummary: {
      samePrefecture: edges.filter(edge => edge.transport === 'unresolved' && edge.prefectureRelation === 'same_prefecture').length,
      crossPrefecture: edges.filter(edge => edge.transport === 'unresolved' && edge.prefectureRelation === 'cross_prefecture').length,
      unknownPrefecture: edges.filter(edge => edge.transport === 'unresolved' && edge.prefectureRelation === 'unknown').length
    },
    edges,
    unresolvedMunicipalities: source.unresolvedMunicipalities || [],
    limitations: [
      'This is an audit bundle, not a playable route manifest.',
      'Unresolved edges are never interpreted as ferries or straight-line travel.',
      'Every transfer requires official operator, terminal, direction, service-date and duration evidence.',
      'Municipalities without a verified road snap remain separately unresolved.'
    ]
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) {
    process.stderr.write('Usage: node scripts/build-national-route-review.js input.json output.json\\n');
    process.exitCode = 2;
  } else {
    const source = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
    const bundle = buildNationalRouteReviewBundle(source);
    fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
    fs.writeFileSync(outputPath, JSON.stringify(bundle));
    process.stdout.write(JSON.stringify({
      output: outputPath,
      municipalities: bundle.expectedMunicipalityCount,
      roadEdges: bundle.roadEdgeCount,
      unresolvedTransfers: bundle.unresolvedTransferCount,
      unresolvedMunicipalities: bundle.unresolvedMunicipalities.length,
      playable: bundle.playable
    }) + '\\n');
  }
}
