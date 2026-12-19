import {
  advanceRouteDistanceV2,
  advanceRoadTimeV2,
  advanceSchematicShipTimeV2,
  createRoutePlaybackV2,
  getRoutePlaybackSnapshotV2
} from './engine-v2.js';

export const DEFAULT_DRIVE_LIMIT_SECONDS = 3 * 60 * 60;

function cloneSession(session) {
  return { ...session, routePlayback: { ...session.routePlayback,
    completedMunicipalityIds: [...session.routePlayback.completedMunicipalityIds] } };
}

/** Creates a persisted-friendly driving session around a validated v2 route. */
export function createDriveSessionV2(manifest, options = {}) {
  const limit = Number.isFinite(options.driveLimitSeconds) && options.driveLimitSeconds > 0
    ? Math.floor(options.driveLimitSeconds)
    : DEFAULT_DRIVE_LIMIT_SECONDS;
  return {
    routeVersion: manifest.routeVersion,
    status: 'running',
    drivingSeconds: 0,
    driveLimitSeconds: limit,
    restCount: 0,
    routePlayback: createRoutePlaybackV2(manifest)
  };
}

/** Ordinary pause: freezes both travel and the 180-minute driving clock. */
export function pauseDriveSessionV2(session) {
  if (session.status !== 'running') return cloneSession(session);
  return { ...cloneSession(session), status: 'paused' };
}

/** Resume never resets the accumulated driving time or route position. */
export function resumeDriveSessionV2(session) {
  if (session.status !== 'paused') return cloneSession(session);
  if (session.drivingSeconds >= session.driveLimitSeconds) {
    return { ...cloneSession(session), status: 'rest_required' };
  }
  return { ...cloneSession(session), status: 'running' };
}

/** Rest resets only the continuous-driving clock; route position and points remain. */
export function restDriveSessionV2(session) {
  if (session.status === 'completed') return cloneSession(session);
  return {
    ...cloneSession(session),
    status: 'paused',
    drivingSeconds: 0,
    restCount: session.restCount + 1
  };
}

/**
 * Applies one elapsed-time slice. For road/detailed legs, caller supplies the
 * distance travelled during that slice. For schematic ferries, official
 * timetable seconds drive the movement and chord distance is approximate.
 */
export function advanceDriveSessionV2(session, manifest, {
  elapsedSeconds,
  travelledMeters = null
}) {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0 ||
      (travelledMeters != null && (!Number.isFinite(travelledMeters) || travelledMeters < 0))) {
    throw new Error('経過時間と移動距離は0以上の数値で指定してください');
  }
  if (session.routeVersion !== manifest.routeVersion) {
    throw new Error('セッションとルートバージョンが一致しません');
  }
  const next = cloneSession(session);
  if (next.status !== 'running' || elapsedSeconds === 0) return next;

  const allowedSeconds = Math.min(
    elapsedSeconds,
    Math.max(0, next.driveLimitSeconds - next.drivingSeconds)
  );
  const movementRatio = elapsedSeconds > 0 ? allowedSeconds / elapsedSeconds : 0;
  const leg = manifest.legs[next.routePlayback.legIndex];

  if (leg?.geometryType === 'schematic_port_chord') {
    next.routePlayback = advanceSchematicShipTimeV2(
      next.routePlayback, manifest, allowedSeconds
    );
  } else if (travelledMeters == null && leg?.transport === 'road') {
    next.routePlayback = advanceRoadTimeV2(next.routePlayback, manifest, allowedSeconds);
  } else if (Number.isFinite(travelledMeters) && travelledMeters > 0 && movementRatio > 0) {
    next.routePlayback = advanceRouteDistanceV2(
      next.routePlayback, manifest, travelledMeters * movementRatio
    );
  }
  next.drivingSeconds += allowedSeconds;

  if (next.routePlayback.status === 'completed') {
    next.status = 'completed';
  } else if (next.drivingSeconds >= next.driveLimitSeconds) {
    next.status = 'rest_required';
  }
  return next;
}

export function getDriveSessionSnapshotV2(session, manifest) {
  return {
    status: session.status,
    drivingSeconds: session.drivingSeconds,
    driveLimitSeconds: session.driveLimitSeconds,
    remainingDrivingSeconds: Math.max(0, session.driveLimitSeconds - session.drivingSeconds),
    restCount: session.restCount,
    route: getRoutePlaybackSnapshotV2(session.routePlayback, manifest)
  };
}
