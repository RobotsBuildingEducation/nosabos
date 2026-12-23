import test, { beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  captureInviteCodeFromLocation,
  clearPendingInviteCode,
  normalizeInviteCode,
  readPendingInviteCode,
  savePendingInviteCode,
} from "./pendingInviteCode.js";

function openPage(href) {
  const saved = new Map();
  globalThis.window = {
    location: { href },
    localStorage: {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, value) => saved.set(key, value),
      removeItem: (key) => saved.delete(key),
    },
    history: {
      state: { idx: 2 },
      replaceState(state, _title, url) {
        this.state = state;
        globalThis.window.location.href = url;
      },
    },
  };
}

beforeEach(() => openPage("https://piyali.app/"));
afterEach(() => delete globalThis.window);

test("normalizes the ways people type or paste a code", () => {
  for (const input of [
    "PIY-7K9D-2M4X",
    " piy 7k9d 2m4x ",
    "piy7k9d2m4x",
    "https://piyali.app/?invite=PIY-7K9D-2M4X&utm=x",
    "Join me: https://piyali.app/?invite=piy-7k9d-2m4x",
  ]) {
    assert.equal(normalizeInviteCode(input), "PIY-7K9D-2M4X", input);
  }
  assert.equal(normalizeInviteCode("rbe-abcd-2345"), "RBE-ABCD-2345");
});

test("rejects malformed codes", () => {
  for (const input of ["", null, "PIY-7K9D", "ABC-7K9D-2M4X", "PIY-7K9D-2M4XX"]) {
    assert.equal(normalizeInviteCode(input), "", String(input));
  }
});

test("captures the code and strips only the invite parameter", () => {
  openPage("https://piyali.app/learn?utm=a&invite=piy-7k9d-2m4x&lang=es#top");
  assert.equal(captureInviteCodeFromLocation(), "PIY-7K9D-2M4X");
  assert.equal(readPendingInviteCode(), "PIY-7K9D-2M4X");
  assert.equal(window.location.href, "https://piyali.app/learn?utm=a&lang=es#top");
  assert.deepEqual(window.history.state, { idx: 2 });
  clearPendingInviteCode();
  assert.equal(readPendingInviteCode(), "");
});

test("a malformed link is cleaned up without replacing a good pending code", () => {
  openPage("https://piyali.app/?invite=PIY-7K9D-2M4X");
  captureInviteCodeFromLocation();
  window.location.href = "https://piyali.app/?invite=nonsense";
  assert.equal(captureInviteCodeFromLocation(), "");
  assert.equal(window.location.href, "https://piyali.app/");
  assert.equal(readPendingInviteCode(), "PIY-7K9D-2M4X");
});

test("leaves other links alone", () => {
  openPage("https://piyali.app/?patreon=connected");
  assert.equal(captureInviteCodeFromLocation(), "");
  assert.equal(window.location.href, "https://piyali.app/?patreon=connected");
});

test("a typed code is remembered like a link's", () => {
  openPage("https://piyali.app/onboarding");
  savePendingInviteCode("piy 7k9d 2m4x");
  assert.equal(readPendingInviteCode(), "PIY-7K9D-2M4X");
});
