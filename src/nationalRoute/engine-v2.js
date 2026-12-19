/**
 * Terminal-based multimodal playback engine (manifest schema v2).
 *
 * Kept isolated from the v1 UI until real ferry evidence and all route gaps
 * are resolved. A ship leg moves between ports; it never carries a car object.
 */
import { pointAtLegDistance, advanceDistance, getLegScheduledDurationSeconds } from './engine.js';
import { validateNationalRouteManifestV2 } from './manifest-v2.js';

function modeFor(leg) {
  return leg?.transport === 'ship' ? 'ship' : 'car';
}

function currentLeg(state, manifest) {
  return manifest.legs[state.legIndex] ?? null;
}

function copyState(state) {
  return {
    ...state,
    completedMunicipalityIds: [...state.completedMunicipalityIds]
  };
}

function applyDistance(state, manifest, distanceMeters) {
  const next = copyState(state);
  const leg = currentLeg(next, manifest);
  if (!leg || next.status === 'completed') return next;

  const remaining = Math.max(0, leg.distanceMeters - next.distanceAlongLegMeters);
  const applied = Math.min(distanceMeters, remaining);
  const award = advanceDistance({
    legDistanceMeters: remaining,
    travelledMeters: applied,
    fractionalMeters: next.fractionalMeters
  });
  next.distanceAlongLegMeters += award.appliedMeters;
  next.totalDistanceMeters += award.appliedMeters;
  next.points += award.pointsEarned;
  next.fractionalMeters = award.fractionalMeters;
  next.position = pointAtLegDistance(leg, next.distanceAlongLegMeters);

  if (award.legCompleted) {
    const destination = manifest.routeNodes.find(node => node.id === leg.toNodeId);
    if (destination?.nodeType === 'municipality_visit' &&
        !next.completedMunicipalityIds.includes(destination.municipalityId)) {
      next.completedMunicipalityIds.push(destination.municipalityId);
    }
    next.legIndex += 1;
    next.distanceAlongLegMeters = 0;
    next.elapsedOnLegSeconds = 0;
    if (next.legIndex >= manifest.legs.length) {
      next.status = 'completed';
      next.position = { ...manifest.startLocation };
      next.transportMode = 'car';
    } else {
      const following = currentLeg(next, manifest);
      next.transportMode = modeFor(following);
      const fromNode = manifest.routeNodes.find(node => node.id === following.fromNodeId);
      next.position = { lat: fromNode.lat, lon: fromNode.lon };
    }
  }
  return next;
}

/** Creates a fresh playback at Tokyo Station (or the manifest's declared start). */
export function createRoutePlaybackV2(manifest) {
  if (manifest?.status !== 'ready') {
    throw new Error('全国ルートは未完成のため、再生を開始できません');
  }
  const summary = validateNationalRouteManifestV2(manifest);
  return {
    routeVersion: manifest.routeVersion,
    status: 'running',
    legIndex: 0,
    transportMode: modeFor(manifest.legs[0]),
    position: { lat: manifest.startLocation.lat, lon: manifest.startLocation.lon },
    distanceAlongLegMeters: 0,
    elapsedOnLegSeconds: 0,
    fractionalMeters: 0,
    totalDistanceMeters: 0,
    points: 0,
    completedMunicipalityIds: [],
    municipalityCount: summary.municipalityCount
  };
}

/**
 * Advances a road or detailed ship leg by travelled meters.
 * Schematic port chords must use advanceSchematicShipTimeV2 so their arrival
 * time remains tied to the official timetable duration.
 */
export function advanceRouteDistanceV2(state, manifest, travelledMeters) {
  if (!Number.isFinite(travelledMeters) || travelledMeters < 0) {
    throw new Error('移動距離は0以上の数値で指定してください');
  }
  if (state.routeVersion !== manifest.routeVersion) {
    throw new Error('再生状態とルートバージョンが一致しません');
  }
  const startingLeg = currentLeg(state, manifest);
  if (startingLeg?.geometryType === 'schematic_port_chord' && travelledMeters > 0) {
    throw new Error('模式フェリーは公式所要時間で進めてください');
  }
  let next = copyState(state);
  let remainingMeters = travelledMeters;
  while (remainingMeters > 0 && next.status !== 'completed') {
    const leg = currentLeg(next, manifest);
    // Stop at the departure port; the remaining car-frame distance must not
    // accidentally move the ship before its timetable clock advances.
    if (leg?.geometryType === 'schematic_port_chord') break;
    const before = next.totalDistanceMeters;
    next = applyDistance(next, manifest, remainingMeters);
    const consumed = next.totalDistanceMeters - before;
    remainingMeters -= consumed;
    if (consumed <= 0) break;
  }
  return next;
}

/**
 * Advances a road leg using its ORS-derived, distance-apportioned duration.
 * The duration is an estimate for each split leg, not a live traffic promise.
 * Call with short slices (normally one second) so transport handoffs stay exact.
 */
export function advanceRoadTimeV2(state, manifest, elapsedSeconds) {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) {
    throw new Error('道路区間の経過時間は0以上の数値で指定してください');
  }
  if (state.routeVersion !== manifest.routeVersion) {
    throw new Error('再生状態とルートバージョンが一致しません');
  }
  let next = copyState(state);
  let remainingSeconds = elapsedSeconds;
  while (remainingSeconds > 1e-9 && next.status !== 'completed') {
    const leg = currentLeg(next, manifest);
    if (!leg || leg.transport !== 'road') break;
    const duration = leg.estimatedDurationSeconds;
    if (!Number.isFinite(duration) || duration <= 0) {
      throw new Error('道路区間に有効な推定所要時間がありません');
    }
    const elapsedOnLeg = Math.max(0, Number(next.elapsedOnLegSeconds) || 0);
    const secondsLeft = Math.max(0, duration - elapsedOnLeg);
    if (secondsLeft <= 1e-9) {
      next = applyDistance(next, manifest, Math.max(0, leg.distanceMeters - next.distanceAlongLegMeters));
      continue;
    }
    const slice = Math.min(remainingSeconds, secondsLeft);
    const completesLeg = slice >= secondsLeft - 1e-9;
    const targetMeters = completesLeg
      ? leg.distanceMeters
      : leg.distanceMeters * ((elapsedOnLeg + slice) / duration);
    const distanceDelta = Math.max(0, targetMeters - next.distanceAlongLegMeters);
    const previousLegIndex = next.legIndex;
    next = applyDistance(next, manifest, distanceDelta);
    if (next.legIndex === previousLegIndex) {
      next.elapsedOnLegSeconds = Math.min(duration, elapsedOnLeg + slice);
    }
    remainingSeconds -= slice;
    if (next.legIndex === previousLegIndex) break;
  }
  return next;
}

/**
 * Advances a schematic ferry by elapsed seconds. Its chord distance is
 * explicitly approximate, but the arrival moment uses the official duration.
 */
export function advanceShipTimeV2(state, manifest, elapsedSeconds) {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) {
    throw new Error('船舶の経過時間は0以上の数値で指定してください');
  }
  if (state.routeVersion !== manifest.routeVersion) {
    throw new Error('再生状態とルートバージョンが一致しません');
  }
  const leg = currentLeg(state, manifest);
  if (!leg || leg.transport !== 'ship' || !['schematic_port_chord', 'navigated_route'].includes(leg.geometryType)) {
    throw new Error('現在の区間は公式所要時間を持つ船舶区間ではありません');
  }
  const duration = leg.scheduledDurationSeconds;
  if (!Number.isFinite(duration) || duration <= 0) throw new Error('船舶区間の公式所要時間が不正です');
  const nextElapsed = Math.min(duration, state.elapsedOnLegSeconds + elapsedSeconds);
  const nextFraction = nextElapsed / duration;
  const targetDistance = leg.distanceMeters * nextFraction;
  const delta = Math.max(0, targetDistance - state.distanceAlongLegMeters);
  const next = applyDistance(state, manifest, delta);
  if (next.legIndex === state.legIndex) {
    next.elapsedOnLegSeconds = nextElapsed;
  }
  return next;
}

/** Backwards-compatible alias for existing schematic ferry callers. */
export function advanceSchematicShipTimeV2(state, manifest, elapsedSeconds) {
  return advanceShipTimeV2(state, manifest, elapsedSeconds);
}

/** Read-only summary for UI rendering; port nodes are never municipality visits. */
export function getRoutePlaybackSnapshotV2(state, manifest) {
  const leg = currentLeg(state, manifest);
  const legProgress = leg
    ? Math.min(1, state.distanceAlongLegMeters / leg.distanceMeters)
    : 1;
  return {
    status: state.status,
    transportMode: state.transportMode,
    currentLegId: leg?.id ?? null,
    legProgress,
    position: { ...state.position },
    points: state.points,
    fractionalMeters: state.fractionalMeters,
    totalDistanceMeters: state.totalDistanceMeters,
    completedMunicipalityCount: state.completedMunicipalityIds.length,
    municipalityCount: state.municipalityCount,
    completedMunicipalityIds: [...state.completedMunicipalityIds]
  };
}
