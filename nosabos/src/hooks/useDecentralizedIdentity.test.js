import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { generateSecretKey, getPublicKey, nip19 } from "nostr-tools";
import { useDecentralizedIdentity } from "./useDecentralizedIdentity.js";

// The Nostr library starts a timer that never ends. Don't let it hold the tests open.
for (const name of ["setTimeout", "setInterval"]) {
  const start = globalThis[name];
  globalThis[name] = (...args) => start(...args).unref();
}

// Signing in never opens a relay connection, so these tests stay offline.
function setup(t, saved = {}) {
  const values = new Map(Object.entries(saved));
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
  const logged = [];
  for (const method of ["log", "warn", "error"])
    t.mock.method(console, method, (...args) => logged.push(args.map(String).join(" ")));
  let identity;
  renderToString(createElement(() => {
    identity = useDecentralizedIdentity();
    return null;
  }));
  return { identity, values, logged };
}

function account() {
  const secret = generateSecretKey();
  return { nsec: nip19.nsecEncode(secret), npub: nip19.npubEncode(getPublicKey(secret)) };
}

const mistype = (key) => key.slice(0, 20) + (key[20] === "q" ? "p" : "q") + key.slice(21);

test("a key pasted with spaces around it signs in and is saved without them", async (t) => {
  const { nsec, npub } = account();
  const { identity, values } = setup(t);
  const result = await identity.auth(`  ${nsec} `);
  assert.equal(result.user.npub, npub);
  assert.equal(values.get("local_nsec"), nsec);
  assert.equal(values.get("local_npub"), npub);
});

test("a public key or a mistyped key signs nobody in and keeps the saved account", async (t) => {
  const mine = account();
  const { identity, values } = setup(t, { local_nsec: mine.nsec, local_npub: mine.npub });
  for (const key of [mine.npub, account().npub, mistype(account().nsec), "", null])
    assert.equal(await identity.auth(key), null);
  assert.equal(values.get("local_nsec"), mine.nsec);
  assert.equal(values.get("local_npub"), mine.npub);
});

test("no part of a secret key reaches the console", async (t) => {
  // An account is already saved, so making this one posts nothing.
  const { identity, logged } = setup(t, { local_nsec: account().nsec });
  const made = await identity.generateNostrKeys("Test");
  await identity.auth(made.nsec);
  assert.doesNotMatch(logged.join("\n"), new RegExp(made.nsec.slice(0, 12)));
});

test("Switch account keeps the saved key unless the new one signs in", async (t) => {
  const source = fs.readFileSync(new URL("../components/IdentityDrawer.jsx", import.meta.url), "utf8");
  const start = source.indexOf("const switchAccountWithNsec = async () =>");
  const body = source.slice(start, source.indexOf("const cefrTimestamp", start));
  const mine = account();
  const other = account();
  const { identity, values } = setup(t, { local_nsec: mine.nsec, local_npub: mine.npub });
  const switchTo = async (switchNsec) => {
    const toasts = [];
    const nothing = () => {};
    const scope = {
      switchNsec, toast: (message) => toasts.push(message.status), t: {}, auth: identity.auth,
      endPatreonBrowserSession: async () => {}, rememberAccountSwitch: nothing, setIsSwitching: nothing,
      setCurrentId: nothing, setCurrentSecret: nothing, setSwitchNsec: nothing, onClose: nothing,
      onSwitchedAccount: nothing, window: { location: { reload: nothing } },
    };
    await new Function(...Object.keys(scope), `${body}; return switchAccountWithNsec();`)(...Object.values(scope));
    return toasts;
  };

  assert.deepEqual(await switchTo(mistype(other.nsec)), ["error"]);
  assert.equal(values.get("local_nsec"), mine.nsec);
  assert.equal(values.get("local_npub"), mine.npub);

  assert.deepEqual(await switchTo(` ${other.nsec} `), ["success"]);
  assert.equal(values.get("local_nsec"), other.nsec);
  assert.equal(values.get("local_npub"), other.npub);
});
