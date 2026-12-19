/**
 * Strict loader for the terminal-based nationwide route manifest v2.
 *
 * A research draft is never playable: only a manifest explicitly marked
 * status="ready" and containing the expected municipality count is accepted.
 * The manifest is fetched as one validated graph because engine-v2 currently
 * traverses the complete ordered leg list in memory.
 */
import { validateNationalRouteManifestV2 } from './manifest-v2.js';

export const DEFAULT_NATIONAL_MUNICIPALITY_COUNT = 1724;
export const DEFAULT_EXCLUDED_NATIONAL_MUNICIPALITY_IDS = Object.freeze(['01698', '01700', '13362']);

export function createNationalRouteManifestLoaderV2({
  manifestUrl = '/data/national-route/manifest-v2.json',
  expectedMunicipalityCount = DEFAULT_NATIONAL_MUNICIPALITY_COUNT,
  fetchImpl = fetch
} = {}) {
  let manifestPromise = null;

  async function load() {
    if (!manifestPromise) {
      manifestPromise = (async () => {
        const response = await fetchImpl(manifestUrl, { cache: 'no-cache' });
        if (!response?.ok) {
          throw new Error('全国ルートマニフェストを読み込めません');
        }
        const manifest = await response.json();
        if (manifest?.status !== 'ready') {
          throw new Error('全国ルートは未完成のため、まだ走行を開始できません');
        }
        const summary = validateNationalRouteManifestV2(manifest);
        if (summary.municipalityCount !== expectedMunicipalityCount) {
          throw new Error(
            `全国ルートの市区町村数が不足しています（${summary.municipalityCount}/${expectedMunicipalityCount}）`
          );
        }
        if (expectedMunicipalityCount === DEFAULT_NATIONAL_MUNICIPALITY_COUNT) {
          const excluded = manifest.excludedMunicipalityIds;
          if (!Array.isArray(excluded) ||
              excluded.length !== DEFAULT_EXCLUDED_NATIONAL_MUNICIPALITY_IDS.length ||
              DEFAULT_EXCLUDED_NATIONAL_MUNICIPALITY_IDS.some(id => !excluded.includes(id)) ||
              new Set(excluded).size !== excluded.length ||
              excluded.some(id => manifest.municipalities.some(municipality => municipality.id === id))) {
            throw new Error('一般の道路・旅客船ルート対象外となる3自治体の除外記録が不足しています');
          }
        }
        if (manifest.unresolvedTransfers?.length ||
            manifest.unresolvedMunicipalities?.length) {
          throw new Error('未解決の道路・航路が残っているため、全国ルートを有効化できません');
        }
        return { manifest, summary };
      })().catch(error => {
        manifestPromise = null;
        throw error;
      });
    }
    return manifestPromise;
  }

  return {
    load,
    clearCache() { manifestPromise = null; }
  };
}
