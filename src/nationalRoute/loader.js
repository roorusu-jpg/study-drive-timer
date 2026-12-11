/**
 * Fetches only the route chunk needed by the current vehicle position.
 * Keeps a small LRU cache so the browser never has to hold the full route.
 */
export function createNationalRouteLoader({
  indexUrl = '/data/national-route/index.json',
  maxCachedChunks = 3,
  fetchImpl = fetch
} = {}) {
  let indexPromise;
  const cache = new Map();

  async function getIndex() {
    if (!indexPromise) {
      indexPromise = fetchImpl(indexUrl).then(async response => {
        if (!response.ok) throw new Error('全国ルート目次を読み込めません');
        const data = await response.json();
        if (data?.schemaVersion !== 1 || !Array.isArray(data.chunks) ||
            !Number.isInteger(data.legCount) || data.legCount < 1) {
          throw new Error('全国ルート目次の形式が不正です');
        }
        return data;
      }).catch(error => {
        indexPromise = null;
        throw error;
      });
    }
    return indexPromise;
  }

  async function getChunk(chunkIndex) {
    const index = await getIndex();
    const descriptor = index.chunks[chunkIndex];
    if (!descriptor) throw new Error('指定されたルート区間がありません');
    if (cache.has(chunkIndex)) {
      const cached = cache.get(chunkIndex);
      cache.delete(chunkIndex);
      cache.set(chunkIndex, cached);
      return cached;
    }

    const base = indexUrl.slice(0, indexUrl.lastIndexOf('/') + 1);
    let payload;
    if (typeof DecompressionStream === 'function' && descriptor.gzipFile) {
      const compressed = await fetchImpl(base + descriptor.gzipFile);
      if (compressed.ok && compressed.body) {
        try {
          const stream = compressed.body.pipeThrough(new DecompressionStream('gzip'));
          payload = await new Response(stream).json();
        } catch {
          // If a browser cannot decode this stream, use the plain JSON twin.
          payload = null;
        }
      }
    }
    if (!payload) {
      const response = await fetchImpl(base + descriptor.file);
      if (!response.ok) throw new Error('全国ルート区間を読み込めません: ' + descriptor.id);
      payload = await response.json();
    }
    if (payload?.routeVersion !== index.routeVersion ||
        payload.fromLeg !== descriptor.fromLeg ||
        payload.toLegExclusive !== descriptor.toLegExclusive ||
        !Array.isArray(payload.legs) ||
        payload.legs.length !== descriptor.toLegExclusive - descriptor.fromLeg) {
      throw new Error('全国ルート区間の整合性が取れません');
    }

    cache.set(chunkIndex, payload);
    while (cache.size > maxCachedChunks) cache.delete(cache.keys().next().value);
    return payload;
  }

  async function loadLeg(legIndex) {
    const index = await getIndex();
    if (!Number.isInteger(legIndex) || legIndex < 0 || legIndex >= index.legCount) {
      throw new RangeError('ルート区間番号が範囲外です');
    }
    let low = 0;
    let high = index.chunks.length - 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      const item = index.chunks[mid];
      if (legIndex < item.fromLeg) high = mid - 1;
      else if (legIndex >= item.toLegExclusive) low = mid + 1;
      else {
        const chunk = await getChunk(mid);
        return chunk.legs[legIndex - item.fromLeg];
      }
    }
    throw new Error('ルート区間に対応するチャンクがありません');
  }

  return {
    getIndex,
    getChunk,
    loadLeg,
    clearCache() { cache.clear(); },
    getCachedChunkCount() { return cache.size; }
  };
}
