// Shared bounded IndexedDB audio clip cache ("RBE-AudioCache").
// Reuses a single IDBDatabase connection and enforces entry count, total byte
// budget, and TTL eviction to prevent unbounded disk growth and QuotaExceededError.

const IDB_DB = "RBE-AudioCache";
const IDB_VERSION = 1;
const IDB_STORE = "clips";

export const AUDIO_CACHE_MAX_CLIPS = 150;
export const AUDIO_CACHE_MAX_BYTES = 25 * 1024 * 1024; // 25 MB
export const AUDIO_CACHE_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

let dbPromise = null;
let metaIndex = null; // Map<id, { bytes, createdAt, lastAccessedAt }> ordered LRU -> MRU
let metaIndexPromise = null;
let totalTrackedBytes = 0;

function resetState() {
  dbPromise = null;
  metaIndex = null;
  metaIndexPromise = null;
  totalTrackedBytes = 0;
}

export function openAudioCacheDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      dbPromise = null;
      reject(new Error("IndexedDB not supported"));
      return;
    }

    const req = indexedDB.open(IDB_DB, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => {
        resetState();
      };
      db.onversionchange = () => {
        try {
          db.close();
        } catch {
          // Ignore close errors on version change.
        }
        resetState();
      };
      resolve(db);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error("IDB open failed"));
    };
  });

  return dbPromise;
}

function ensureMetaIndex(db) {
  if (metaIndex) return Promise.resolve(metaIndex);
  if (metaIndexPromise) return metaIndexPromise;

  metaIndexPromise = new Promise((resolve) => {
    const entries = [];
    try {
      const tx = db.transaction(IDB_STORE, "readonly");
      const store = tx.objectStore(IDB_STORE);
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
          const val = cursor.value;
          const bytes = Number(val?.bytes || val?.blob?.size || 0);
          const createdAt = Number(val?.createdAt || 0);
          const lastAccessedAt = Number(val?.lastAccessedAt || createdAt || 0);
          entries.push({
            id: cursor.primaryKey,
            bytes,
            createdAt,
            lastAccessedAt,
          });
          cursor.continue();
        } else {
          entries.sort((a, b) => a.lastAccessedAt - b.lastAccessedAt);
          const map = new Map();
          let bytesSum = 0;
          for (const entry of entries) {
            map.set(entry.id, {
              bytes: entry.bytes,
              createdAt: entry.createdAt,
              lastAccessedAt: entry.lastAccessedAt,
            });
            bytesSum += entry.bytes;
          }
          metaIndex = map;
          totalTrackedBytes = bytesSum;
          resolve(metaIndex);
        }
      };
      cursorReq.onerror = () => {
        metaIndex = new Map();
        totalTrackedBytes = 0;
        resolve(metaIndex);
      };
    } catch {
      metaIndex = new Map();
      totalTrackedBytes = 0;
      resolve(metaIndex);
    }
  }).finally(() => {
    metaIndexPromise = null;
  });

  return metaIndexPromise;
}

function trackPutInIndex(index, id, bytes, now) {
  const existing = index.get(id);
  if (existing) {
    totalTrackedBytes = Math.max(0, totalTrackedBytes - existing.bytes);
    index.delete(id);
  }
  index.set(id, { bytes, createdAt: now, lastAccessedAt: now });
  totalTrackedBytes += bytes;
}

function collectEvictions(index, protectId, now) {
  const evictIds = [];

  // 1. Evict expired entries first
  for (const [key, entry] of index.entries()) {
    if (key === protectId) continue;
    if (entry.createdAt > 0 && now - entry.createdAt > AUDIO_CACHE_TTL_MS) {
      evictIds.push(key);
    }
  }
  for (const key of evictIds) {
    const entry = index.get(key);
    if (entry) {
      totalTrackedBytes = Math.max(0, totalTrackedBytes - entry.bytes);
      index.delete(key);
    }
  }

  // 2. Evict LRU entries until within entry count and byte budget
  for (const [key, entry] of index.entries()) {
    if (
      index.size <= AUDIO_CACHE_MAX_CLIPS &&
      totalTrackedBytes <= AUDIO_CACHE_MAX_BYTES
    ) {
      break;
    }
    if (key === protectId && index.size === 1) break;
    if (key === protectId) continue;
    evictIds.push(key);
    totalTrackedBytes = Math.max(0, totalTrackedBytes - entry.bytes);
    index.delete(key);
  }

  return evictIds;
}

function runPutTransaction(db, record, evictIds) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error("IDB put failed"));
    tx.onabort = () => reject(tx.error || new Error("IDB put aborted"));
    const store = tx.objectStore(IDB_STORE);
    for (const evictId of evictIds) {
      store.delete(evictId);
    }
    store.put(record);
  });
}

export async function idbPutClip(id, blob, meta = {}) {
  const db = await openAudioCacheDB();
  const index = await ensureMetaIndex(db);
  const now = Date.now();
  const bytes = Number(blob?.size || 0);
  const record = {
    id,
    blob,
    createdAt: now,
    lastAccessedAt: now,
    bytes,
    ...meta,
  };

  trackPutInIndex(index, id, bytes, now);
  const evictIds = collectEvictions(index, id, now);

  try {
    return await runPutTransaction(db, record, evictIds);
  } catch (err) {
    if (err?.name === "QuotaExceededError" && index.size > 1) {
      // Evict oldest half of remaining entries and retry once.
      const extraEvict = [];
      const targetEvictCount = Math.max(1, Math.ceil((index.size - 1) / 2));
      for (const [key, entry] of index.entries()) {
        if (extraEvict.length >= targetEvictCount) break;
        if (key === id) continue;
        extraEvict.push(key);
        totalTrackedBytes = Math.max(0, totalTrackedBytes - entry.bytes);
        index.delete(key);
      }
      return runPutTransaction(db, record, [...evictIds, ...extraEvict]);
    }
    throw err;
  }
}

export async function idbGetClip(id) {
  const db = await openAudioCacheDB();
  const record = await new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    tx.onerror = () => reject(tx.error || new Error("IDB get failed"));
    const req = tx.objectStore(IDB_STORE).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error("IDB get failed"));
  });

  if (!record) return null;

  const now = Date.now();
  if (record.createdAt > 0 && now - record.createdAt > AUDIO_CACHE_TTL_MS) {
    if (metaIndex?.has(id)) {
      const entry = metaIndex.get(id);
      totalTrackedBytes = Math.max(0, totalTrackedBytes - (entry?.bytes || 0));
      metaIndex.delete(id);
    }
    try {
      const delTx = db.transaction(IDB_STORE, "readwrite");
      delTx.objectStore(IDB_STORE).delete(id);
    } catch {
      // Best-effort expired clip cleanup.
    }
    return null;
  }

  if (metaIndex?.has(id)) {
    const entry = metaIndex.get(id);
    metaIndex.delete(id);
    metaIndex.set(id, { ...entry, lastAccessedAt: now });
  }

  return record;
}

export function _resetAudioCacheDbForTesting() {
  if (dbPromise) {
    void dbPromise.then((db) => { try { db.close(); } catch {} }).catch(() => {});
  }
  resetState();
}
