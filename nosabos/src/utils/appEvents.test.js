import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test, { beforeEach } from "node:test";
import {
  APP_EVENTS,
  cleanEventFields,
  newAccountSource,
  rememberAccountFromLinks,
  rememberMembershipCheckout,
  rememberMembershipTap,
  takeMembershipTap,
  trackEvent,
  trackEventOnce,
  trackEventOncePerDay,
  trackMembershipConfirmed,
} from "./appEvents.js";

const memoryStorage = () => {
  const items = new Map();
  return {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: (key) => items.delete(key),
  };
};

let sent;
beforeEach(() => {
  sent = [];
  globalThis.localStorage = memoryStorage();
  globalThis.sessionStorage = memoryStorage();
  globalThis.window = { location: { hostname: "localhost" }, localStorage, sessionStorage };
  // On localhost an event is printed instead of sent.
  console.info = (label, name, fields) => {
    if (label === "[app-event]") sent.push([name, fields]);
  };
});

test("sends only the listed fields, never names, keys or text a learner wrote", () => {
  trackEvent("onboarding_completed", {
    supportLang: "en",
    targetLang: "ja",
    displayName: "Ana",
    npub: "npub1abc",
    helpRequest: "I want to order food",
  });
  assert.deepEqual(sent, [
    ["onboarding_completed", { supportLang: "en", targetLang: "ja" }],
  ]);
  for (const fields of Object.values(APP_EVENTS))
    for (const field of fields)
      assert.doesNotMatch(field, /name|npub|nsec|key|text|message|email/i);
});

test("drops unknown events, empty values and overlong text", () => {
  trackEvent("something_else", { mode: "x" });
  assert.equal(sent.length, 0);
  assert.deepEqual(
    cleanEventFields("focus_task_completed", { mode: "x".repeat(200), targetLang: "", step: NaN, total: 3 }),
    { mode: "x".repeat(40), total: 3 },
  );
});

test("a repeated moment counts once, also after a reload", () => {
  trackEventOnce("a", "paywall_viewed");
  trackEventOnce("a", "paywall_viewed");
  assert.equal(sent.length, 1);
  sessionStorage.setItem("appEvent:b", "1"); // an earlier page of this visit
  trackEventOnce("b", "paywall_viewed");
  assert.equal(sent.length, 1);
});

test("a daily moment counts once a day, also after the app is reopened", () => {
  const start = (day, mode) =>
    trackEventOncePerDay(`start:npub1a:es:${mode}`, day, "focus_task_started", { mode });
  start("2026-12-30", "speak");
  start("2026-12-30", "speak");
  globalThis.sessionStorage = window.sessionStorage = memoryStorage(); // reopened
  start("2026-12-30", "speak");
  start("2026-12-30", "learn");
  start("2026-12-31", "speak");
  assert.deepEqual(sent.map(([, fields]) => fields.mode), ["speak", "learn", "speak"]);
  assert.equal(JSON.parse(localStorage.getItem("appEvents:today")).keys.length, 1);
});

test("new accounts say where they came from", () => {
  assert.equal(newAccountSource("npub1a"), "direct");
  assert.equal(newAccountSource("npub1a", { usedOwnKey: true }), "own_key");
  rememberAccountFromLinks("npub1a");
  assert.equal(newAccountSource("npub1a"), "links");
  assert.equal(newAccountSource("npub1b"), "direct");
  assert.equal(newAccountSource("npub1a", { hasInvite: true }), "invite");
});

test("a membership is confirmed once, only after a recent tap by that account", () => {
  trackMembershipConfirmed("npub1a"); // an existing member opening the app
  assert.equal(sent.length, 0);
  rememberMembershipCheckout(); // no tap to update
  trackMembershipConfirmed("npub1a");
  assert.equal(sent.length, 0);
  rememberMembershipTap("npub1a", "connect");
  rememberMembershipCheckout();
  trackMembershipConfirmed("npub1b");
  assert.equal(sent.length, 0);
  trackMembershipConfirmed("npub1a");
  trackMembershipConfirmed("npub1a");
  assert.deepEqual(sent, [["membership_confirmed", { via: "checkout" }]]);
  rememberMembershipTap("npub1a", "connect", 0);
  assert.equal(takeMembershipTap("npub1a"), null);
});

test("every event used in the app is on the list, and every listed one is used", () => {
  const used = new Set();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(path);
      else if (/\.jsx?$/.test(entry.name) && !/\.test\./.test(entry.name))
        for (const [, name] of readFileSync(path, "utf8").matchAll(
          /\btrack[A-Z]\w*\([^;]*?"([a-z]+(?:_[a-z]+)+)"/g,
        ))
          used.add(name);
    }
  };
  walk(new URL("..", import.meta.url).pathname.replace(/\/$/, ""));
  assert.deepEqual([...used].sort(), Object.keys(APP_EVENTS).sort());
});
