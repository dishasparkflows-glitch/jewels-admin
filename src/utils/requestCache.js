/**
 * Lightweight Stale-While-Revalidate In-Memory Cache for Admin List Queries
 *
 * Keeps recently fetched module lists in memory so switching back to a tab
 * renders immediately without 0-count jumps or loading spinner flashes while
 * fresh data revalidates silently in the background.
 */

const cacheStore = new Map();
const inFlightStore = new Map();
const MAX_ENTRIES = 120;
const DEFAULT_TTL_MS = 60_000;

export function getCachedData(key, ttlMs = DEFAULT_TTL_MS) {
  if (!key) return null;
  const entry = cacheStore.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > ttlMs) {
    cacheStore.delete(key);
    return null;
  }
  return entry.data;
}

export function setCachedData(key, data) {
  if (!key) return;
  if (cacheStore.size >= MAX_ENTRIES && !cacheStore.has(key)) {
    const oldestKey = cacheStore.keys().next().value;
    if (oldestKey !== undefined) cacheStore.delete(oldestKey);
  }
  cacheStore.set(key, { data, timestamp: Date.now() });
}

/**
 * Returns fresh cached data immediately without issuing a network request,
 * and deduplicates concurrent / StrictMode in-flight requests for the same key.
 */
export async function getCachedOrFetch(key, fetcher, ttlMs = 120_000) {
  const cached = getCachedData(key, ttlMs);
  if (cached !== null) {
    return cached;
  }
  if (key && inFlightStore.has(key)) {
    return inFlightStore.get(key);
  }

  const promise = (async () => {
    try {
      const data = await fetcher();
      if (key && data !== undefined && data !== null) {
        setCachedData(key, data);
      }
      return data;
    } finally {
      if (key) {
        inFlightStore.delete(key);
      }
    }
  })();

  if (key) {
    inFlightStore.set(key, promise);
  }
  return promise;
}

export function clearRequestCache(keyPrefix = '') {
  if (!keyPrefix) {
    cacheStore.clear();
    inFlightStore.clear();
    return;
  }
  for (const key of cacheStore.keys()) {
    if (String(key).startsWith(keyPrefix)) {
      cacheStore.delete(key);
    }
  }
  for (const key of inFlightStore.keys()) {
    if (String(key).startsWith(keyPrefix)) {
      inFlightStore.delete(key);
    }
  }
}

export function isAbortError(err) {
  return (
    err?.name === 'CanceledError' ||
    err?.name === 'AbortError' ||
    err?.code === 'ERR_CANCELED'
  );
}
