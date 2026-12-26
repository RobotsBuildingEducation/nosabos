import { ACHIEVEMENTS, CATALOG_VERSION } from "./catalog.js";
import { localizeAchievement } from "./copy.js";
import { isCompletionMetric } from "./progressionRuntime.js";
import { flashcardEvidenceForLedger } from "./flashcardProgress.js";

export const PROGRESS_SOURCES = ["nosabos", "robotsbuildingeducation"];
const WRITE_BATCH_LIMIT = 400;

export async function completionDocumentId(metric, id) {
  // IDs may contain slashes or long provider IDs; hash the full tuple instead
  // of truncating it or using it as a Firestore path.
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([metric, id])));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function progressFromSnapshot(snapshot, source, onDoc) {
  const ledger = {};
  for (const document of snapshot.docs) {
    const value = document.data();
    onDoc?.(document.id, value);
    if (
      value.source !== source ||
      !isCompletionMetric(value.metric) ||
      typeof value.completionId !== "string" ||
      !value.completionId.trim()
    ) continue;
    let bucket = Object.hasOwn(ledger, value.metric) ? ledger[value.metric] : null;
    if (!bucket) {
      bucket = {};
      if (value.metric === "__proto__") Object.defineProperty(ledger, value.metric, { value: bucket, enumerable: true, writable: true, configurable: true });
      else ledger[value.metric] = bucket;
    }
    if (!Object.hasOwn(bucket, value.completionId)) {
      if (value.completionId === "__proto__") Object.defineProperty(bucket, value.completionId, { value: 1, enumerable: true, writable: true, configurable: true });
      else bucket[value.completionId] = 1;
    }
  }
  return ledger;
}

function awardsFromSnapshot(snapshot) {
  const awards = {};
  for (const item of snapshot.docs) {
    const value = item.data();
    const record = {
      unlockedAt: value.unlockedAt,
      source: value.source,
      catalogVersion: value.catalogVersion,
      ...(value.test ? { test: true } : {}),
    };
    if (item.id === "__proto__") Object.defineProperty(awards, item.id, { value: record, enumerable: true, writable: true, configurable: true });
    else awards[item.id] = record;
  }
  return awards;
}

const awardSignature = record => JSON.stringify([
  record?.unlockedAt,
  record?.catalogVersion || CATALOG_VERSION,
  Boolean(record?.test),
]);

async function withConcurrency(items, run, limit = 8) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) await run(items[next++]);
  }));
}

export const isAchievementAccount = npub => /^npub1[023456789acdefghjklmnpqrstuvwxyz]{58}$/.test(npub || "");
export function preferAwardRecord(current, incoming) {
  if (!incoming || !Number.isFinite(incoming.unlockedAt) || incoming.unlockedAt <= 0) return current;
  if (!current || (current.test && !incoming.test) || (Boolean(current.test) === Boolean(incoming.test) && incoming.unlockedAt < current.unlockedAt)) return incoming;
  return current;
}

// Host adapters provide their own Firebase instance. One document per award
// prevents an ever-growing profile and makes repeated saves idempotent.
export function createAchievementPersistence({ database, collection, doc, getDocs, runTransaction, writeBatch, onSnapshot, progressEvidence }) {
  const saved = new Map();
  const savedEntries = new Map();
  const pending = new Map();
  const watchedProgress = new Map();
  const watchedProgressTokens = new Map();
  const watchedInitial = new Map();
  const watchedAwards = new Map();
  const watchedAwardsTokens = new Map();
  const watchedAwardsInitial = new Map();

  const markEntrySaved = (scope, metric, id) => {
    let byMetric = savedEntries.get(scope);
    if (!byMetric) {
      byMetric = new Map();
      savedEntries.set(scope, byMetric);
    }
    let ids = byMetric.get(metric);
    if (!ids) {
      ids = new Set();
      byMetric.set(metric, ids);
    }
    ids.add(id);
  };

  const rememberProgress = (npub, source, snapshot) => {
    const scope = `${npub}:${source}`;
    const authoritative = !snapshot.metadata?.fromCache && !snapshot.metadata?.hasPendingWrites;
    return progressFromSnapshot(snapshot, source, (docId, value) => {
      if (!authoritative) return;
      saved.set(`progress:${scope}:${docId}`, true);
      if (value?.source === source && typeof value.metric === "string" && typeof value.completionId === "string" && value.completionId.trim()) {
        markEntrySaved(scope, value.metric, value.completionId);
      }
    });
  };

  const rememberAwards = (npub, snapshot) => {
    const awards = awardsFromSnapshot(snapshot);
    const authoritative = !snapshot.metadata?.fromCache && !snapshot.metadata?.hasPendingWrites;
    if (authoritative) {
      for (const [id, record] of Object.entries(awards)) {
        if (ACHIEVEMENTS[id] && Number.isFinite(record.unlockedAt) && record.unlockedAt > 0) {
          saved.set(`${npub}:${id}`, awardSignature(record));
        }
      }
    }
    return awards;
  };

  return {
    evidenceForProgress: (source, ledger) => [
      ...(source === "nosabos" ? flashcardEvidenceForLedger(ledger) : []),
      ...(progressEvidence?.(source, ledger) || []),
    ],
    async loadProgress(npub, source) {
      if (!isAchievementAccount(npub) || !PROGRESS_SOURCES.includes(source)) return {};
      const watchKey = `${npub}:${source}`;
      // When a live onSnapshot listener has already delivered (or is in-flight
      // delivering) an authoritative server snapshot, reuse it instead of
      // issuing a redundant full-collection read on boot or tab focus.
      if (watchedProgress.has(watchKey)) return watchedProgress.get(watchKey);
      const initial = watchedInitial.get(watchKey);
      if (initial) {
        const ledger = await initial.promise;
        if (ledger) return ledger;
      }
      const snapshot = await getDocs(collection(database, "users", npub, "achievementProgress", source, "events"));
      return rememberProgress(npub, source, snapshot);
    },
    watchProgress(npub, source, onProgress, onError) {
      if (!onSnapshot || !isAchievementAccount(npub) || !PROGRESS_SOURCES.includes(source)) return () => {};
      const watchKey = `${npub}:${source}`;
      const token = Symbol(watchKey);
      const priorInitial = watchedInitial.get(watchKey);
      if (priorInitial) {
        watchedInitial.delete(watchKey);
        priorInitial.resolve(null);
      }
      let resolveInitial;
      const initialPromise = new Promise(resolve => { resolveInitial = resolve; });
      const initialEntry = { promise: initialPromise, resolve: resolveInitial, token };
      watchedProgressTokens.set(watchKey, token);
      watchedInitial.set(watchKey, initialEntry);
      const settleInitial = value => {
        if (watchedInitial.get(watchKey) === initialEntry) {
          watchedInitial.delete(watchKey);
          resolveInitial(value);
        }
      };
      const stop = onSnapshot(collection(database, "users", npub, "achievementProgress", source, "events"),
        { includeMetadataChanges: true }, snapshot => {
          if (!snapshot.metadata?.hasPendingWrites && !snapshot.metadata?.fromCache) {
            const ledger = rememberProgress(npub, source, snapshot);
            if (watchedProgressTokens.get(watchKey) === token) {
              watchedProgress.set(watchKey, ledger);
            }
            settleInitial(ledger);
            onProgress(ledger);
          }
        }, error => {
          if (watchedProgressTokens.get(watchKey) === token) watchedProgress.delete(watchKey);
          settleInitial(null);
          onError?.(error);
        });
      return () => {
        if (watchedProgressTokens.get(watchKey) === token) {
          watchedProgressTokens.delete(watchKey);
          watchedProgress.delete(watchKey);
        }
        settleInitial(null);
        stop?.();
      };
    },
    async saveProgress(npub, source, ledger) {
      if (!isAchievementAccount(npub) || !PROGRESS_SOURCES.includes(source)) return;
      const scope = `${npub}:${source}`;
      const savedForScope = savedEntries.get(scope);
      const unsaved = [];
      if (ledger && typeof ledger === "object" && !Array.isArray(ledger)) {
        for (const [metric, completions] of Object.entries(ledger)) {
          if (!isCompletionMetric(metric) || !completions || typeof completions !== "object" || Array.isArray(completions)) continue;
          const savedIds = savedForScope?.get(metric);
          for (const [id, amount] of Object.entries(completions)) {
            if (!id.trim() || !Number.isSafeInteger(amount) || amount <= 0) continue;
            if (savedIds?.has(id)) continue;
            unsaved.push({ metric, id });
          }
        }
      }
      if (!unsaved.length) return;

      const toWrite = [];
      await withConcurrency(unsaved, async ({ metric, id }) => {
        const documentId = await completionDocumentId(metric, id);
        const key = `progress:${scope}:${documentId}`;
        if (saved.has(key)) {
          markEntrySaved(scope, metric, id);
          return;
        }
        toWrite.push({ metric, id, documentId, key });
      }, 32);
      if (!toWrite.length) return;

      if (writeBatch) {
        const inFlight = toWrite.map(item => pending.get(item.key)).filter(Boolean);
        if (inFlight.length) await Promise.allSettled(inFlight);
        const remaining = toWrite.filter(item => !saved.has(item.key));
        for (let i = 0; i < remaining.length; i += WRITE_BATCH_LIMIT) {
          const chunk = remaining.slice(i, i + WRITE_BATCH_LIMIT);
          const task = (async () => {
            const batch = writeBatch(database);
            for (const { metric, id, documentId } of chunk) {
              const ref = doc(database, "users", npub, "achievementProgress", source, "events", documentId);
              batch.set(ref, { source, metric, completionId: id, version: 1 });
            }
            await batch.commit();
            for (const { metric, id, key } of chunk) {
              saved.set(key, true);
              markEntrySaved(scope, metric, id);
            }
          })();
          for (const { key } of chunk) pending.set(key, task);
          try {
            await task;
          } finally {
            for (const { key } of chunk) {
              if (pending.get(key) === task) pending.delete(key);
            }
          }
        }
        return;
      }

      await withConcurrency(toWrite, async ({ metric, id, documentId, key }) => {
        if (saved.has(key)) return;
        const task = (pending.get(key) || Promise.resolve()).catch(() => {}).then(async () => {
          if (saved.has(key)) return;
          const ref = doc(database, "users", npub, "achievementProgress", source, "events", documentId);
          await runTransaction(database, async transaction => {
            const existing = await transaction.get(ref);
            if (!existing.exists()) transaction.set(ref, { source, metric, completionId: id, version: 1 });
          });
          saved.set(key, true);
          markEntrySaved(scope, metric, id);
        });
        pending.set(key, task);
        try { await task; } finally { if (pending.get(key) === task) pending.delete(key); }
      });
    },
    watchAwards(npub, onAwards, onError) {
      if (!onSnapshot || !isAchievementAccount(npub)) return () => {};
      const token = Symbol(npub);
      const priorInitial = watchedAwardsInitial.get(npub);
      if (priorInitial) {
        watchedAwardsInitial.delete(npub);
        priorInitial.resolve(null);
      }
      let resolveInitial;
      const initialPromise = new Promise(resolve => { resolveInitial = resolve; });
      const initialEntry = { promise: initialPromise, resolve: resolveInitial, token };
      watchedAwardsTokens.set(npub, token);
      watchedAwardsInitial.set(npub, initialEntry);
      const settleInitial = value => {
        if (watchedAwardsInitial.get(npub) === initialEntry) {
          watchedAwardsInitial.delete(npub);
          resolveInitial(value);
        }
      };
      const stop = onSnapshot(collection(database, "users", npub, "achievements"),
        { includeMetadataChanges: true }, snapshot => {
          if (!snapshot.metadata?.hasPendingWrites && !snapshot.metadata?.fromCache) {
            const awards = rememberAwards(npub, snapshot);
            if (watchedAwardsTokens.get(npub) === token) {
              watchedAwards.set(npub, awards);
            }
            settleInitial(awards);
            onAwards?.(awards);
          }
        }, error => {
          if (watchedAwardsTokens.get(npub) === token) watchedAwards.delete(npub);
          settleInitial(null);
          onError?.(error);
        });
      return () => {
        if (watchedAwardsTokens.get(npub) === token) {
          watchedAwardsTokens.delete(npub);
          watchedAwards.delete(npub);
        }
        settleInitial(null);
        stop?.();
      };
    },
    async load(npub) {
      if (!isAchievementAccount(npub)) return {};
      if (watchedAwards.has(npub)) return watchedAwards.get(npub);
      const initial = watchedAwardsInitial.get(npub);
      if (initial) {
        const awards = await initial.promise;
        if (awards) return awards;
      }
      const snapshot = await getDocs(collection(database, "users", npub, "achievements"));
      return rememberAwards(npub, snapshot);
    },
    async save(npub, records) {
      if (!isAchievementAccount(npub)) return;
      await Promise.all(Object.entries(records).filter(([id]) => ACHIEVEMENTS[id]).map(async ([id, incoming]) => {
        const key = `${npub}:${id}`;
        const signature = awardSignature(incoming);
        if (saved.get(key) === signature) return;
        const prior = pending.get(key) || Promise.resolve();
        const task = prior.catch(() => {}).then(async () => {
          if (saved.get(key) === signature) return;
          const ref = doc(database, "users", npub, "achievements", id);
          await runTransaction(database, async transaction => {
            const existing = await transaction.get(ref);
            const current = existing.exists() ? existing.data() : null;
            const chosen = preferAwardRecord(current, incoming);
            if (chosen !== incoming) return;
            const achievement = localizeAchievement(ACHIEVEMENTS[id], "en");
            transaction.set(ref, { unlockedAt: incoming.unlockedAt, catalogVersion: incoming.catalogVersion || CATALOG_VERSION,
              achievementId: id, source: achievement.source,
              title: achievement.title, description: achievement.desc, orb: achievement.orb,
              number: achievement.number, test: Boolean(incoming.test) });
          });
          saved.set(key, signature);
        });
        pending.set(key, task);
        try { await task; } finally { if (pending.get(key) === task) pending.delete(key); }
      }));
    },
  };
}
