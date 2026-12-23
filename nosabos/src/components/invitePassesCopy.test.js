import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  formatPassDate,
  INVITE_PASSES_COPY,
  inviteErrorKey,
  invitePassesCopy,
} from "./invitePassesCopy.js";
import { emptyPassStatus } from "../utils/invitePassModel.js";

const LANGUAGES = ["en", "es", "pt", "it", "fr", "de", "ja", "hi", "ar", "zh"];
const placeholders = (text) => [...new Set(text.match(/\{\w+\}/g) || [])].sort();

test("every app language has every string with the same placeholders", () => {
  assert.deepEqual(Object.keys(INVITE_PASSES_COPY).sort(), [...LANGUAGES].sort());
  for (const lang of LANGUAGES) {
    const copy = INVITE_PASSES_COPY[lang];
    assert.deepEqual(Object.keys(copy), Object.keys(INVITE_PASSES_COPY.en), lang);
    for (const [key, english] of Object.entries(INVITE_PASSES_COPY.en)) {
      assert.ok(copy[key].trim(), `${lang}.${key}`);
      assert.deepEqual(
        placeholders(copy[key]),
        placeholders(english),
        `${lang}.${key}`,
      );
    }
  }
});

test("every string the screens ask for exists", () => {
  const source = [
    "InviteWelcomeCard.jsx",
    "InviteRewardModal.jsx",
    "GuestPassesPanel.jsx",
    "InviteCodeForm.jsx",
    "SignupInviteCode.jsx",
    "LandingSignupModal.jsx",
    "GuestPassModal.jsx",
    "GuestPassAppsRow.jsx",
    "GuestPassSavedRow.jsx",
    "useGuestPassSharing.js",
  ]
    .map((name) => readFileSync(new URL(name, import.meta.url), "utf8"))
    .join("\n");
  const calls = source
    .match(/\bt\([^)]*/g)
    .join("\n")
    .replace(/=== "\w+"/g, "");
  const keys = new Set([
    ...[...calls.matchAll(/"([a-zA-Z]+)"/g)].map((match) => match[1]),
    ...[...source.matchAll(/label: "(state\w+)"/g)].map((match) => match[1]),
    ...[...source.matchAll(/"(\w+Copied)"/g)].map((match) => match[1]),
    ...[...source.matchAll(/(?:starter|activated|subscriber): "(\w+)"/g)].map((match) => match[1]),
    ...[...source.matchAll(/key: "(\w+)"/g)].flatMap(([, key]) => [
      `${key}Title`,
      `${key}Body`,
    ]),
  ]);
  assert.ok(keys.size > 20);
  assert.deepEqual([...keys].filter((key) => !INVITE_PASSES_COPY.en[key]), []);
});

test("no placeholder reaches the learner", () => {
  for (const lang of LANGUAGES) {
    const t = invitePassesCopy(lang, emptyPassStatus());
    for (const key of Object.keys(INVITE_PASSES_COPY.en)) {
      const text = t(key, { days: 5, count: 2, max: 3, date: "1" });
      assert.doesNotMatch(text, /[{}]|undefined|NaN/, `${lang}.${key}`);
    }
  }
});

test("day counts use each language's own plurals", () => {
  const days = (lang, count) =>
    invitePassesCopy(lang, emptyPassStatus())("daysLeft", { days: count });
  assert.equal(days("en", 1), "1 day left");
  assert.equal(days("en", 12), "12 days left");
  assert.equal(days("es", 1), "Tiempo restante: 1 día");
  assert.equal(days("ja", 7), "残り7日");
  assert.match(days("ar", 3), /3 أيام/);
});

test("reward sizes come from the server's settings", () => {
  const t = invitePassesCopy("en", { ...emptyPassStatus(), starterDays: 14 });
  assert.match(t("rewardStarterTitle"), /14 days/);
});

test("an unknown error still explains itself", () => {
  assert.equal(inviteErrorKey("code_used"), "errorUsed");
  assert.equal(inviteErrorKey("something_new"), "errorNetwork");
  assert.match(formatPassDate("en", Date.UTC(2027, 0, 5, 12)), /January 5/);
});
