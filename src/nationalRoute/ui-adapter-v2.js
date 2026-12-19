import { decodePolyline6 } from './polyline6.js';
import { getDriveSessionSnapshotV2 } from './session-v2.js';

/** Return whether every leg has a supported geometry and positive travel duration. */
export function isNationalRouteTimingReadyV2(manifest) {
  if (manifest?.status !== 'ready' || !Array.isArray(manifest.legs) || manifest.legs.length === 0) return false;
  return manifest.legs.every(leg => {
    if (leg.transport === 'road') return Number.isFinite(leg.estimatedDurationSeconds) && leg.estimatedDurationSeconds > 0;
    if (leg.transport === 'ship') return ['schematic_port_chord', 'navigated_route'].includes(leg.geometryType) && Number.isFinite(leg.scheduledDurationSeconds) && leg.scheduledDurationSeconds > 0;
    return false;
  });
}

function legPoints(leg) {
  const geometry = Array.isArray(leg.geometry)
    ? leg.geometry
    : decodePolyline6(leg.geometryPolyline6);
  return geometry.map(point => [point.lat, point.lon]);
}

/**
 * Converts the validated v2 session into stable, presentation-only data for
 * the MOTION map and timer. It does not enable playback for research manifests.
 */
export function getNationalRouteUiModelV2(session, manifest) {
  if (!manifest || manifest.status !== 'ready') {
    throw new Error('未完成の全国ルートは画面表示・再生に使用できません');
  }
  const snapshot = getDriveSessionSnapshotV2(session, manifest);
  const currentLeg = manifest.legs[session.routePlayback.legIndex] ?? null;
  const routeCoordinates = [];
  for (const leg of manifest.legs) {
    const points = legPoints(leg);
    if (routeCoordinates.length && points.length &&
        routeCoordinates.at(-1)[0] === points[0][0] &&
        routeCoordinates.at(-1)[1] === points[0][1]) {
      points.shift();
    }
    routeCoordinates.push(...points);
  }
  const currentLegCoordinates = currentLeg ? legPoints(currentLeg) : [];
  const totalRoadMeters = manifest.legs
    .filter(leg => leg.transport === 'road')
    .reduce((sum, leg) => sum + leg.distanceMeters, 0);
  const totalShipMeters = manifest.legs
    .filter(leg => leg.transport === 'ship')
    .reduce((sum, leg) => sum + leg.distanceMeters, 0);
  const totalApproximateShipMeters = manifest.legs
    .filter(leg => leg.transport === 'ship' && leg.geometryType === 'schematic_port_chord')
    .reduce((sum, leg) => sum + leg.distanceMeters, 0);

  return {
    status: snapshot.status,
    transportMode: snapshot.route.transportMode,
    transportLabel: snapshot.route.transportMode === 'ship' ? '船' : '車',
    position: [snapshot.route.position.lat, snapshot.route.position.lon],
    routeCoordinates,
    currentLegCoordinates,
    currentLegId: snapshot.route.currentLegId,
    legProgress: snapshot.route.legProgress,
    points: snapshot.route.points,
    totalDistanceKm: snapshot.route.totalDistanceMeters / 1000,
    completedMunicipalityCount: snapshot.route.completedMunicipalityCount,
    municipalityCount: snapshot.route.municipalityCount,
    remainingDrivingSeconds: snapshot.remainingDrivingSeconds,
    driveLimitSeconds: session.driveLimitSeconds,
    restCount: session.restCount,
    canStart: session.status === 'paused' && session.drivingSeconds === 0 &&
      session.routePlayback.totalDistanceMeters === 0,
    canResume: session.status === 'paused' && session.drivingSeconds > 0 &&
      session.drivingSeconds < session.driveLimitSeconds,
    canRest: session.status === 'running' || session.status === 'rest_required',
    restRequired: session.status === 'rest_required',
    completed: session.status === 'completed',
    isSchematicShipLeg: currentLeg?.geometryType === 'schematic_port_chord',
    totalRoadKm: totalRoadMeters / 1000,
    totalShipKm: totalShipMeters / 1000,
    approximateShipKm: totalApproximateShipMeters / 1000
  };
}
