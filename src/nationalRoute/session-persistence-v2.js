/**
 * Defensive local persistence for the nationwide V2 driving session.
 * A saved session is accepted only for the exact validated route version.
 */
export const DEFAULT_DRIVE_SESSION_STORAGE_KEY = 'sd_national_route_session_v2';

export function saveDriveSessionV2(storage, session, key = DEFAULT_DRIVE_SESSION_STORAGE_KEY) {
  if (!storage || !session || typeof session !== 'object') return false;
  try {
    storage.setItem(key, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

export function loadDriveSessionV2(storage, manifest, key = DEFAULT_DRIVE_SESSION_STORAGE_KEY) {
  if (!storage || manifest?.status !== 'ready') return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    const playback = saved?.routePlayback;
    const validStatuses = ['running', 'paused', 'rest_required', 'completed'];
    if (saved?.routeVersion !== manifest.routeVersion ||
        !validStatuses.includes(saved.status) ||
        !Number.isFinite(saved.drivingSeconds) || saved.drivingSeconds < 0 ||
        !Number.isFinite(saved.driveLimitSeconds) || saved.driveLimitSeconds <= 0 ||
        saved.drivingSeconds > saved.driveLimitSeconds ||
        !Number.isInteger(saved.restCount) || saved.restCount < 0 ||
        playback?.routeVersion !== manifest.routeVersion ||
        !['running', 'completed'].includes(playback.status) ||
        !Number.isInteger(playback.legIndex) || playback.legIndex < 0 ||
        playback.legIndex > manifest.legs.length ||
        !['car', 'ship'].includes(playback.transportMode) ||
        !Number.isFinite(playback.distanceAlongLegMeters) || playback.distanceAlongLegMeters < 0 ||
        !Number.isFinite(playback.elapsedOnLegSeconds) || playback.elapsedOnLegSeconds < 0 ||
        !Number.isFinite(playback.fractionalMeters) || playback.fractionalMeters < 0 ||
        playback.fractionalMeters >= 1000 ||
        !Number.isFinite(playback.totalDistanceMeters) || playback.totalDistanceMeters < 0 ||
        !Number.isInteger(playback.points) || playback.points < 0 ||
        !Number.isFinite(playback.position?.lat) || !Number.isFinite(playback.position?.lon) ||
        !Array.isArray(playback.completedMunicipalityIds) ||
        playback.completedMunicipalityIds.some(id => !manifest.municipalities.some(item => item.id === id)) ||
        new Set(playback.completedMunicipalityIds).size !== playback.completedMunicipalityIds.length ||
        playback.municipalityCount !== manifest.municipalities.length) {
      return null;
    }
    if (playback.legIndex < manifest.legs.length) {
      const leg = manifest.legs[playback.legIndex];
      if (playback.distanceAlongLegMeters > leg.distanceMeters + 0.01) return null;
    } else if (playback.status !== 'completed') {
      return null;
    }
    return {
      ...saved,
      routePlayback: {
        ...playback,
        position: { lat: playback.position.lat, lon: playback.position.lon },
        completedMunicipalityIds: [...playback.completedMunicipalityIds]
      }
    };
  } catch {
    return null;
  }
}
