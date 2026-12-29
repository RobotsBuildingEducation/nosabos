const RESTARTABLE_REPLACEMENT_ERRORS = new Set([
  "replacement_expired",
  "replacement_state_changed",
  "membership_not_active",
]);

export const PATREON_PASSIVE_RECHECK_TTL_MS = 16 * 60 * 60 * 1000;
export const PATREON_PENDING_RECHECK_INTERVAL_MS = 1500;

const RESTORE_MISS_KEY_PREFIX = "piyali:patreon-restore-miss:";

function browserStorage(storage) {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function restoreMissKey(npub) {
  const normalizedNpub = String(npub || "").trim();
  return normalizedNpub ? `${RESTORE_MISS_KEY_PREFIX}${normalizedNpub}` : "";
}

export function classifyPatreonReplacementResponse(responseOk, payload = {}) {
  if (responseOk && payload.authorized) {
    return { kind: "success", error: "" };
  }
  const error = String(payload.error || "replacement_failed");
  if (RESTARTABLE_REPLACEMENT_ERRORS.has(error)) {
    return { kind: "restart", error };
  }
  return { kind: "failure", error };
}

export function createPatreonRecheckGate({
  minimumIntervalMs = PATREON_PASSIVE_RECHECK_TTL_MS,
  pendingIntervalMs = PATREON_PENDING_RECHECK_INTERVAL_MS,
  now = () => Date.now(),
} = {}) {
  let lastCheckAt = 0;
  return (
    visibilityState = "visible",
    { pending = false, lastCheckAtMs } = {},
  ) => {
    const currentTime = now();
    const requiredInterval = pending ? pendingIntervalMs : minimumIntervalMs;
    const effectiveLastCheckAt = Number.isFinite(lastCheckAtMs)
      ? lastCheckAtMs
      : lastCheckAt;
    if (
      visibilityState === "hidden" ||
      currentTime - effectiveLastCheckAt < requiredInterval
    ) {
      return false;
    }
    lastCheckAt = currentTime;
    return true;
  };
}

export function hasFreshPatreonRestoreMiss({
  npub,
  storage,
  now = Date.now(),
  ttlMs = PATREON_PASSIVE_RECHECK_TTL_MS,
} = {}) {
  const key = restoreMissKey(npub);
  const targetStorage = browserStorage(storage);
  if (!key || !targetStorage) return false;
  try {
    const recordedAtMs = Number(targetStorage.getItem(key) || 0);
    return (
      recordedAtMs > 0 &&
      now - recordedAtMs >= 0 &&
      now - recordedAtMs < ttlMs
    );
  } catch {
    return false;
  }
}

export function rememberPatreonRestoreMiss({
  npub,
  storage,
  now = Date.now(),
} = {}) {
  const key = restoreMissKey(npub);
  const targetStorage = browserStorage(storage);
  if (!key || !targetStorage) return;
  try {
    targetStorage.setItem(key, String(now));
  } catch {
    // Storage can be unavailable in restricted embedded browsers.
  }
}

export function clearPatreonRestoreMiss({ npub, storage } = {}) {
  const key = restoreMissKey(npub);
  const targetStorage = browserStorage(storage);
  if (!key || !targetStorage) return;
  try {
    targetStorage.removeItem(key);
  } catch {
    // Storage can be unavailable in restricted embedded browsers.
  }
}

export function shouldAttemptPatreonKeyRestore(statusPayload = {}) {
  return !(
    statusPayload.authorized ||
    statusPayload.connected ||
    statusPayload.linked ||
    statusPayload.replacementRequired ||
    statusPayload.checkoutRequired
  );
}

// Everyone gets checked on every open, but only learners whose first screen
// depends on the answer wait for it: the paywall or the app, or /subscribe,
// which has several screens. Someone already inside is never pulled back out.
export function shouldHoldForInitialPatreonStatus({
  isResolved = false,
  needsSubscription = true,
  isSubscriptionRoute = false,
  hasEntered = false,
} = {}) {
  if (isResolved) return false;
  return isSubscriptionRoute || (needsSubscription && !hasEntered);
}

// How long a phone trusts Patreon's last "yes" while Patreon can't be reached.
// Counts from the last confirmed check, so every successful check restarts it.
export const PATREON_MEMBER_GRACE_MS = 7 * 24 * 60 * 60 * 1000;
export const PATREON_RETRY_DELAYS_MS = [
  15_000, 30_000, 60_000, 2 * 60_000, 5 * 60_000,
];

const MEMBER_KEY_PREFIX = "piyali:patreon-member:";

function memberKey(npub) {
  const normalizedNpub = String(npub || "").trim();
  return normalizedNpub ? `${MEMBER_KEY_PREFIX}${normalizedNpub}` : "";
}

export function rememberPatreonMember({
  npub,
  storage,
  now = Date.now(),
} = {}) {
  const key = memberKey(npub);
  const targetStorage = browserStorage(storage);
  if (!key || !targetStorage) return;
  try {
    targetStorage.setItem(key, String(now));
  } catch {
    // Storage can be unavailable in restricted embedded browsers.
  }
}

export function forgetPatreonMember({ npub, storage } = {}) {
  const key = memberKey(npub);
  const targetStorage = browserStorage(storage);
  if (!key || !targetStorage) return;
  try {
    targetStorage.removeItem(key);
  } catch {
    // Storage can be unavailable in restricted embedded browsers.
  }
}

export function isRememberedPatreonMember({
  npub,
  storage,
  now = Date.now(),
  graceMs = PATREON_MEMBER_GRACE_MS,
} = {}) {
  const key = memberKey(npub);
  const targetStorage = browserStorage(storage);
  if (!key || !targetStorage) return false;
  try {
    const confirmedAtMs = Number(targetStorage.getItem(key) || 0);
    return (
      confirmedAtMs > 0 &&
      now - confirmedAtMs >= 0 &&
      now - confirmedAtMs < graceMs
    );
  } catch {
    return false;
  }
}

// "I couldn't check" is not the same as "they don't pay". Only a clear answer
// from the server counts as a no; errors, timeouts, captive-portal pages, and
// rate limits are "unknown".
export function classifyPatreonAnswer({ status = 0, payload = {} } = {}) {
  if (payload?.authorized === true) return "member";
  const isClearAnswer = (status >= 200 && status < 300) || status === 409;
  return isClearAnswer &&
    payload?.authorized === false &&
    payload.configured !== false
    ? "not-member"
    : "unknown";
}

// Turns one finished check into access, keeping the phone's memory up to date.
export function settlePatreonAnswer({
  npub,
  status = 0,
  payload = {},
  storage,
  now = Date.now(),
} = {}) {
  const answer = classifyPatreonAnswer({ status, payload });
  if (answer === "member") {
    // A "stale" yes is the server's own grace period, and a rate-limited yes
    // is an old one. Neither is a fresh confirmation, so don't restart ours.
    if (status === 200 && !payload.stale) {
      rememberPatreonMember({ npub, storage, now });
    }
    return { answer, verified: true };
  }
  if (answer === "not-member") {
    forgetPatreonMember({ npub, storage });
    return { answer, verified: false };
  }
  return { answer, verified: isRememberedPatreonMember({ npub, storage, now }) };
}

// Keeps checking after a failure, slower each time, and only while the app is
// on screen. The caller stops it once a check gets a clear answer.
export function startPatreonRetryLoop({
  check,
  isVisible = () => true,
  delaysMs = PATREON_RETRY_DELAYS_MS,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
} = {}) {
  let attempt = 0;
  let timer = null;
  let running = false;
  let stopped = false;

  const schedule = () => {
    if (stopped) return;
    clearTimer(timer);
    timer = setTimer(run, delaysMs[Math.min(attempt, delaysMs.length - 1)]);
    attempt += 1;
  };
  async function run() {
    if (stopped || running) return;
    if (!isVisible()) {
      schedule();
      return;
    }
    running = true;
    try {
      await check();
    } catch {
      // The next attempt covers it.
    } finally {
      running = false;
      schedule();
    }
  }

  schedule();
  return {
    retryNow() {
      attempt = 0;
      return run();
    },
    stop() {
      stopped = true;
      clearTimer(timer);
    },
  };
}
