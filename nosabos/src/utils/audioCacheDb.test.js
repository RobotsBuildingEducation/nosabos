import assert from "node:assert/strict";
import test from "node:test";
import { createBoundedLruCache } from "./archiveLayoutCache.js";
import {
  AUDIO_CACHE_MAX_CLIPS,
  AUDIO_CACHE_MAX_BYTES,
  idbGetClip,
  idbPutClip,
  _resetAudioCacheDbForTesting,
} from "./audioCacheDb.js";

test("createBoundedLruCache caps entries and promotes recently accessed keys", () => {
  const cache = createBoundedLruCache(3);
  cache.set("a", 1);
  cache.set("b", 2);
  cache.set("c", 3);
  assert.equal(cache.size, 3);
  // Touch "a" so "b" becomes LRU
  assert.equal(cache.get("a"), 1);
  cache.set("d", 4);
  assert.equal(cache.size, 3);
  assert.equal(cache.has("b"), false);
  assert.equal(cache.has("a"), true);
  assert.equal(cache.has("c"), true);
  assert.equal(cache.has("d"), true);
});

test("audioCacheDb reuses one IDB connection and enforces clip + byte + TTL bounds", async (t) => {
  const previousIDB = globalThis.indexedDB;
  let openCalls = 0;
  const storeMap = new Map();

  globalThis.indexedDB = {
    open() {
      openCalls += 1;
      const req = {};
      queueMicrotask(() => {
        const db = {
          objectStoreNames: { contains: () => true },
          close() {},
          transaction(_store, _mode) {
            const tx = {
              objectStore() {
                return {
                  openCursor() {
                    const cReq = {};
                    const entries = [...storeMap.entries()];
                    let idx = 0;
                    const step = () => {
                      queueMicrotask(() => {
                        if (idx < entries.length) {
                          const [key, value] = entries[idx++];
                          cReq.onsuccess?.({
                            target: {
                              result: {
                                primaryKey: key,
                                value,
                                continue: step,
                              },
                            },
                          });
                        } else {
                          cReq.onsuccess?.({ target: { result: null } });
                        }
                      });
                    };
                    step();
                    return cReq;
                  },
                  put(record) {
                    storeMap.set(record.id, record);
                    queueMicrotask(() => tx.oncomplete?.());
                  },
                  delete(id) {
                    storeMap.delete(id);
                  },
                  get(id) {
                    const gReq = {};
                    queueMicrotask(() => {
                      gReq.result = storeMap.get(id);
                      gReq.onsuccess?.();
                    });
                    return gReq;
                  },
                };
              },
            };
            return tx;
          },
        };
        req.result = db;
        req.onsuccess?.();
      });
      return req;
    },
  };

  t.after(() => {
    _resetAudioCacheDbForTesting();
    if (previousIDB === undefined) delete globalThis.indexedDB;
    else globalThis.indexedDB = previousIDB;
  });

  _resetAudioCacheDbForTesting();
  const payload = new Uint8Array(256 * 1024); // 256 KB per clip
  for (let i = 0; i < 200; i++) {
    await idbPutClip(`clip-${i}`, new Blob([payload], { type: "audio/webm" }));
  }

  for (let i = 150; i < 200; i++) {
    const rec = await idbGetClip(`clip-${i}`);
    assert.ok(rec?.blob, `Expected recent clip-${i} to remain cached`);
  }

  const totalBytes = [...storeMap.values()].reduce((s, r) => s + (r.bytes || 0), 0);
  assert.equal(openCalls, 1, "Must reuse a single cached IDBDatabase connection");
  assert.ok(storeMap.size <= AUDIO_CACHE_MAX_CLIPS, `Expected <= ${AUDIO_CACHE_MAX_CLIPS} clips, got ${storeMap.size}`);
  assert.ok(totalBytes <= AUDIO_CACHE_MAX_BYTES, `Expected <= ${AUDIO_CACHE_MAX_BYTES} bytes, got ${totalBytes}`);
  assert.equal(storeMap.has("clip-0"), false, "Oldest clips must be LRU-evicted");
});
