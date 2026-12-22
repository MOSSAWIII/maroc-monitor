const PREFIX = 'mm_cache_v1_';

export function readCache(key) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeCache(key, data) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({
      ts: Date.now(),
      data,
    }));
  } catch {
    // Storage quota exceeded — ignore gracefully
  }
}

export function cacheAgeMinutes(ts) {
  if (!ts) return null;
  return Math.max(0, Math.round((Date.now() - ts) / 60000));
}
