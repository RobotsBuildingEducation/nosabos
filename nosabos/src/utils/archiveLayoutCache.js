// Bounded LRU cache shared by Tutor, Conversations, and realtimeArchiveStream
// so transcript layout measurements cannot grow unbounded over long sessions.

export const ARCHIVE_LAYOUT_CACHE_MAX_ENTRIES = 250;

export function createBoundedLruCache(maxEntries = ARCHIVE_LAYOUT_CACHE_MAX_ENTRIES) {
  const limit = Math.max(1, Number(maxEntries) || ARCHIVE_LAYOUT_CACHE_MAX_ENTRIES);
  const store = new Map();

  return {
    get(key) {
      if (!store.has(key)) return undefined;
      const value = store.get(key);
      store.delete(key);
      store.set(key, value);
      return value;
    },
    set(key, value) {
      if (store.has(key)) {
        store.delete(key);
      }
      store.set(key, value);
      while (store.size > limit) {
        const oldestKey = store.keys().next().value;
        store.delete(oldestKey);
      }
      return this;
    },
    has(key) {
      return store.has(key);
    },
    delete(key) {
      return store.delete(key);
    },
    clear() {
      store.clear();
    },
    get size() {
      return store.size;
    },
  };
}

export const archiveLayoutCache = createBoundedLruCache(
  ARCHIVE_LAYOUT_CACHE_MAX_ENTRIES,
);
