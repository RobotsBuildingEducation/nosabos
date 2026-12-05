import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse } from "@babel/parser";

const source = readFileSync(new URL("../App.jsx", import.meta.url), "utf8");
const { program } = parse(source, { sourceType: "module", plugins: ["jsx"] });
const app = program.body.find(node => node.type === "ExportDefaultDeclaration").declaration;
const connect = app.body.body.flatMap(node => node.declarations || [])
  .find(node => node.id.name === "connectDID").init;

// Exercise the real boot handler with a controllable clock and account reads.
function setup() {
  const reads = [];
  const state = {};
  const storage = new Map([["local_npub", "account-A"]]);
  const timers = new Map();
  const deps = {
    accountLoadAttemptRef: { current: 0 },
    accountLoadFailedRef: { current: false },
    setAccountLoadFailed: value => { state.retry = value; },
    setIsLoadingApp: value => { state.loading = value; },
    localStorage: { getItem: key => storage.get(key), setItem: (k, v) => storage.set(k, v) },
    sessionStorage: { getItem: () => null },
    useUserStore: { getState: () => ({ user: state.user }) },
    activeNpub: "",
    getSecretKeySignInNpub: () => "",
    getAccountSwitchNpub: () => "",
    database: {},
    loadUserObjectFromDB: () => new Promise((resolve, reject) => reads.push({ resolve, reject })),
    USER_DOC_SLOW_LOAD_MS: 20000,
    setTimeout: (callback, ms) => { timers.set(callback, ms); return callback; },
    clearTimeout: callback => timers.delete(callback),
    hasCompletedOnboarding: () => true,
    rememberLocalOnboardingCompletion() {},
    normalizeSupportLang: value => value,
    ensureTranslationsLoaded: async () => {},
    setAppLanguage() {},
    setActiveNpub() {},
    setActiveNsec() {},
    setUser: user => { state.user = user; },
    console: { log() {}, warn() {}, error(error, cause) { throw cause || error; } },
  };
  const start = new Function(...Object.keys(deps), `return (${source.slice(connect.start, connect.end)})`)(...Object.values(deps));
  function timeout() {
    assert.equal(timers.size, 1);
    const [[showRetry, delay]] = timers;
    assert.equal(delay, 20000);
    showRetry();
    assert.equal(state.retry, true);
  }
  return { reads, start, state, timeout, storage };
}

const account = { id: "account-A", progress: { supportLang: "en" } };

test("a signed-in account arriving after Retry appears finishes the original login", async () => {
  const { reads, start, state, timeout } = setup();
  const boot = start();
  timeout();
  reads[0].resolve(account);
  await boot;
  assert.equal(reads.length, 1);
  assert.equal(state.user, account);
  assert.equal(state.retry, false);
  assert.equal(state.loading, false);
});

test("an older read cannot finish a newer retry or replace a switched account", async () => {
  for (const nextId of ["account-A", "account-B"]) {
    const { reads, start, state, timeout, storage } = setup();
    const initial = start();
    timeout();
    storage.set("local_npub", nextId);
    const retry = start();
    reads[0].resolve(account);
    await initial;
    assert.equal(state.user, undefined);
    assert.equal(state.loading, true);
    timeout();
    const nextAccount = { ...account, id: nextId };
    reads[1].resolve(nextAccount);
    await retry;
    assert.equal(state.user, nextAccount);
    assert.equal(state.retry, false);
  }
});

test("a rejected account read leaves Retry available", async () => {
  const { reads, start, state } = setup();
  const boot = start();
  reads[0].reject(new Error("Offline"));
  await boot;
  assert.equal(state.retry, true);
  assert.equal(state.loading, false);
  assert.equal(state.user, undefined);
});
