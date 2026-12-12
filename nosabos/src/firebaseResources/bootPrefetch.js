// One-shot cache for Firestore reads started early during app boot (while the
// App chunk is still downloading). Dependency-free so any module can consume
// it. Each entry is used at most once and only while fresh; anything else
// falls back to a normal read.
const BOOT_READ_MAX_AGE_MS = 15000;
const bootReads = new Map();

export function rememberBootRead(key, promise) {
  if (!key || !promise) return;
  // The consumer handles failures; never surface an unhandled rejection here.
  promise.catch(() => {});
  bootReads.set(key, { promise, startedAt: Date.now() });
}

export function takeBootRead(key) {
  const entry = bootReads.get(key);
  if (!entry) return null;
  bootReads.delete(key);
  if (Date.now() - entry.startedAt > BOOT_READ_MAX_AGE_MS) return null;
  return entry.promise;
}

export function userRootBootKey(userId) {
  return `user:${userId}`;
}

export function courseSummaryBootKey(userId, languageKey) {
  return `courseSummary:${userId}:${languageKey}`;
}
