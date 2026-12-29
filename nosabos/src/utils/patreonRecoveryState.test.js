import test from "node:test";
import assert from "node:assert/strict";
import {
  PATREON_MEMBER_GRACE_MS,
  PATREON_PASSIVE_RECHECK_TTL_MS,
  classifyPatreonAnswer,
  classifyPatreonReplacementResponse,
  clearPatreonRestoreMiss,
  createPatreonRecheckGate,
  forgetPatreonMember,
  hasFreshPatreonRestoreMiss,
  isRememberedPatreonMember,
  rememberPatreonMember,
  rememberPatreonRestoreMiss,
  settlePatreonAnswer,
  shouldAttemptPatreonKeyRestore,
  shouldHoldForInitialPatreonStatus,
  startPatreonRetryLoop,
} from "./patreonRecoveryState.js";

test("replacement success and restartable failures have stable frontend outcomes", () => {
  assert.deepEqual(
    classifyPatreonReplacementResponse(true, { authorized: true }),
    { kind: "success", error: "" },
  );
  assert.deepEqual(
    classifyPatreonReplacementResponse(false, {
      error: "replacement_expired",
    }),
    { kind: "restart", error: "replacement_expired" },
  );
  assert.deepEqual(
    classifyPatreonReplacementResponse(false, {
      error: "membership_not_active",
    }),
    { kind: "restart", error: "membership_not_active" },
  );
  assert.deepEqual(classifyPatreonReplacementResponse(false, {}), {
    kind: "failure",
    error: "replacement_failed",
  });
});

test("passive rechecks use a 16-hour TTL while pending returns stay responsive", () => {
  let currentTime = PATREON_PASSIVE_RECHECK_TTL_MS;
  const shouldRecheck = createPatreonRecheckGate({
    now: () => currentTime,
  });
  assert.equal(shouldRecheck("hidden"), false);
  assert.equal(shouldRecheck("visible"), true);
  currentTime += PATREON_PASSIVE_RECHECK_TTL_MS - 1;
  assert.equal(shouldRecheck("visible"), false);
  currentTime += 1;
  assert.equal(shouldRecheck("visible"), true);

  currentTime += 1500;
  assert.equal(shouldRecheck("visible", { pending: true }), true);
});

test("a confirmed missing key link is cached for 16 hours", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const npub = "npub1test";
  const now = 20_000;

  assert.equal(hasFreshPatreonRestoreMiss({ npub, storage, now }), false);
  rememberPatreonRestoreMiss({ npub, storage, now });
  assert.equal(hasFreshPatreonRestoreMiss({ npub, storage, now }), true);
  assert.equal(
    hasFreshPatreonRestoreMiss({
      npub,
      storage,
      now: now + PATREON_PASSIVE_RECHECK_TTL_MS,
    }),
    false,
  );
  clearPatreonRestoreMiss({ npub, storage });
  assert.equal(hasFreshPatreonRestoreMiss({ npub, storage, now }), false);
});

test("key restore never overwrites meaningful checkout or replacement state", () => {
  assert.equal(shouldAttemptPatreonKeyRestore({}), true);
  assert.equal(shouldAttemptPatreonKeyRestore({ authorized: true }), false);
  assert.equal(shouldAttemptPatreonKeyRestore({ connected: true }), false);
  assert.equal(shouldAttemptPatreonKeyRestore({ linked: true }), false);
  assert.equal(
    shouldAttemptPatreonKeyRestore({ replacementRequired: true }),
    false,
  );
  assert.equal(shouldAttemptPatreonKeyRestore({ checkoutRequired: true }), false);
});

test("only the initial unresolved Patreon check can hold the app boot", () => {
  assert.equal(
    shouldHoldForInitialPatreonStatus({
      isResolved: false,
      isChecking: true,
    }),
    true,
  );
  assert.equal(
    shouldHoldForInitialPatreonStatus({
      isResolved: true,
      isChecking: true,
    }),
    false,
  );
  assert.equal(
    shouldHoldForInitialPatreonStatus({
      isResolved: false,
      isChecking: false,
    }),
    true,
  );
});

test("only learners whose first screen depends on the answer wait for it", () => {
  const holds = (options) => shouldHoldForInitialPatreonStatus(options);

  // Free learners and remembered members never face the paywall at startup.
  assert.equal(holds({ needsSubscription: false }), false);
  // 300+ XP with nothing on record: the answer picks the paywall or the app.
  assert.equal(holds({ needsSubscription: true }), true);
  // /subscribe shows different screens depending on the answer.
  assert.equal(holds({ needsSubscription: false, isSubscriptionRoute: true }), true);
  assert.equal(holds({ hasEntered: true, isSubscriptionRoute: true }), true);
  // Passing 300 XP before the answer arrives never pulls a learner back out.
  assert.equal(holds({ needsSubscription: true, hasEntered: true }), false);
  // Once answered, nobody waits.
  assert.equal(
    holds({ isResolved: true, needsSubscription: true, isSubscriptionRoute: true }),
    false,
  );
});

const DAY_MS = 24 * 60 * 60 * 1000;
const YES = { authorized: true, configured: true, linked: true };
const NO = { authorized: false, configured: true, linked: true };

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

test("only a clear answer from the server counts as a no", () => {
  assert.equal(classifyPatreonAnswer({ status: 200, payload: YES }), "member");
  assert.equal(classifyPatreonAnswer({ status: 200, payload: NO }), "not-member");
  assert.equal(classifyPatreonAnswer({ status: 409, payload: NO }), "not-member");

  // Patreon down, timeout/offline, rate limit, a Wi-Fi login page, not set up.
  assert.equal(classifyPatreonAnswer({ status: 503, payload: NO }), "unknown");
  assert.equal(classifyPatreonAnswer({ status: 0, payload: {} }), "unknown");
  assert.equal(classifyPatreonAnswer({ status: 429, payload: NO }), "unknown");
  assert.equal(classifyPatreonAnswer({ status: 200, payload: {} }), "unknown");
  assert.equal(
    classifyPatreonAnswer({ status: 200, payload: { ...NO, configured: false } }),
    "unknown",
  );
  assert.equal(classifyPatreonAnswer(), "unknown");
});

test("a confirmed member keeps access for 7 days without an answer", () => {
  const storage = memoryStorage();
  const settle = (status, payload, now) =>
    settlePatreonAnswer({ npub: "npub1member", status, payload, storage, now });

  assert.equal(settle(200, YES, DAY_MS).verified, true);
  assert.deepEqual(settle(0, {}, 4 * DAY_MS), { answer: "unknown", verified: true });
  assert.equal(settle(503, NO, 8 * DAY_MS - 1).verified, true);
  // Failed checks never extend it.
  assert.equal(settle(503, NO, 8 * DAY_MS).verified, false);

  // A new yes starts the 7 days over.
  settle(200, YES, 20 * DAY_MS);
  assert.equal(settle(0, {}, 26 * DAY_MS).verified, true);
  assert.equal(PATREON_MEMBER_GRACE_MS, 7 * DAY_MS);
});

test("a no locks right away and clears the memory", () => {
  const storage = memoryStorage();
  const settle = (status, payload) =>
    settlePatreonAnswer({ npub: "npub1member", status, payload, storage, now: DAY_MS });

  settle(200, YES);
  assert.deepEqual(settle(200, NO), { answer: "not-member", verified: false });
  assert.equal(settle(0, {}).verified, false, "No grace after a no");
});

test("only fresh confirmations restart the 7 days", () => {
  const storage = memoryStorage();
  const settle = (status, payload, now) =>
    settlePatreonAnswer({ npub: "npub1member", status, payload, storage, now });

  settle(200, YES, DAY_MS);
  assert.equal(settle(200, { ...YES, stale: true }, 6 * DAY_MS).verified, true);
  assert.equal(settle(429, YES, 7 * DAY_MS).verified, true);
  assert.equal(settle(0, {}, 8 * DAY_MS).verified, false);
});

test("member memory belongs to one account and can be forgotten", () => {
  const storage = memoryStorage();
  rememberPatreonMember({ npub: "npub1member", storage, now: DAY_MS });
  const has = (npub, now = DAY_MS) => isRememberedPatreonMember({ npub, storage, now });

  assert.equal(has("npub1member"), true);
  assert.equal(has("npub1other"), false);
  assert.equal(has(""), false);
  assert.equal(has("npub1member", DAY_MS - 1), false, "Clock moved back");

  forgetPatreonMember({ npub: "npub1member", storage });
  assert.equal(has("npub1member"), false);
});

test("blocked storage never breaks a membership check", () => {
  const blocked = () => { throw new Error("blocked"); };
  const storage = { getItem: blocked, setItem: blocked, removeItem: blocked };
  const settle = (status, payload) =>
    settlePatreonAnswer({ npub: "npub1member", status, payload, storage });
  assert.equal(settle(200, YES).verified, true);
  assert.equal(settle(200, NO).verified, false);
  assert.equal(settle(0, {}).verified, false);
});

test("the retry loop slows down, waits while hidden, and stops", async () => {
  const timers = [];
  let checks = 0;
  let visible = true;
  const loop = startPatreonRetryLoop({
    check: async () => { checks += 1; if (checks === 1) throw new Error("offline"); },
    isVisible: () => visible,
    delaysMs: [10, 20, 30],
    setTimer: (callback, delay) => { timers.push({ callback, delay }); return timers.length; },
    clearTimer: () => {},
  });
  const last = () => timers.at(-1);

  assert.equal(last().delay, 10);
  await last().callback();
  assert.equal(checks, 1);
  assert.equal(last().delay, 20, "A failed check schedules a later one");

  visible = false;
  await last().callback();
  assert.equal(checks, 1, "Nothing is sent while the app is in the background");
  assert.equal(last().delay, 30);
  visible = true;
  await last().callback();
  assert.equal(checks, 2);
  assert.equal(last().delay, 30, "Stays at the slowest pace");

  await loop.retryNow();
  assert.equal(checks, 3);
  assert.equal(last().delay, 10, "Coming back online starts over");

  const scheduled = timers.length;
  loop.stop();
  await last().callback();
  await loop.retryNow();
  assert.equal(checks, 3);
  assert.equal(timers.length, scheduled);
});
