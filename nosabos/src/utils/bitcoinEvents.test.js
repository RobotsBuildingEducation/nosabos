import { Buffer } from "node:buffer";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test, { beforeEach } from "node:test";
import { bech32 } from "bech32";
import { create } from "zustand";
import * as appEvents from "./appEvents.js";
import * as recipients from "../constants/bitcoinRecipients.js";

// Runs the real wallet code against a pretend mint and relay. No sats move.
const memoryStorage = () => {
  const items = new Map();
  return {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: (key) => items.delete(key),
  };
};
let sent;
let mint;
globalThis.localStorage = memoryStorage();
globalThis.window = { location: { hostname: "localhost", pathname: "/" }, localStorage };
console.info = (label, name, fields) => {
  if (label === "[app-event]") sent.push([name, fields]);
};
console.log = console.error = console.warn = () => {};

class PretendEvent {
  constructor(_ndk, event) { Object.assign(this, event, { pubkey: "me", id: "e1" }); }
  async sign() {}
  async publish() { return mint.publish(); }
}
class PretendWallet {
  async start() { if (mint.walletError) throw mint.walletError; }
  async publish() {}
  state = wallet().state;
}
const modules = () => ({
  NDKEvent: PretendEvent,
  NDKCashuWallet: PretendWallet,
  NDKPrivateKeySigner: class {},
  toNdkProofs: (proofs) => proofs,
  getUnspentCashuProofs: async (_wallet, proofs) => proofs,
  getCashuMintWallet: async () => ({
    ops: { send: (amount, proofs) => ({ asP2PK: () => ({ run: async () => {
      mint.sendTries += 1;
      if (mint.sendError) throw mint.sendError;
      return { keep: proofs.slice(amount), send: proofs.slice(0, amount) };
    } }) }) },
  }),
  createBolt11DepositQuote: async () => {
    if (mint.invoiceError) throw mint.invoiceError;
    return { quote: "q1", request: "lnbc-secret-invoice", state: "UNPAID", expiry: 1 };
  },
  waitForPaidMintQuote: async () => { if (mint.payError) throw mint.payError; return {}; },
  mintPaidBolt11Quote: async (_wallet, amount) => proofsOf(amount, "new"),
  CashuDepositError: Error,
});
const proofsOf = (count, from = "old") =>
  Array.from({ length: count }, (_, index) => ({ amount: 1, secret: `${from}-${index}` }));
function wallet() {
  return { state: {
    getProofs: () => mint.proofs,
    update: async ({ store = [], destroy = [] }) => {
      mint.proofs = [...mint.proofs.filter((proof) => !destroy.includes(proof)), ...store];
    },
  } };
}

globalThis.__wallet = { create, bech32, Buffer, appEvents, recipients, modules };
const stubs = {
  "../utils/achievements.js": "const awardProgressionAchievements = async () => {}; const pubkeyFromNpub = () => 'someone';",
  "../utils/appEvents.js": "const { appSurface, trackEvent } = globalThis.__wallet.appEvents;",
  "../constants/bitcoinRecipients.js": "const { bitcoinRecipientName } = globalThis.__wallet.recipients;",
  zustand: "const { create } = globalThis.__wallet;",
  buffer: "const { Buffer } = globalThis.__wallet;",
  bech32: "const { bech32 } = globalThis.__wallet;",
};
let source = await readFile(new URL("../hooks/useNostrWalletStore.js", import.meta.url), "utf8");
source = source
  .replace(/^import\s+[^;]*?from\s+"([^"]+)";/gm, (_match, name) => {
    assert.ok(stubs[name], `Stub is explicit: ${name}`);
    return stubs[name];
  })
  .replace(/function loadCashuModules\(\) \{[\s\S]*?\n\}\n/, "const loadCashuModules = async () => globalThis.__wallet.modules();\n");
const { useNostrWalletStore: store } = await import(
  `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
);

const [rbe, girls] = recipients.BITCOIN_RECIPIENTS;
const names = () => sent.map(([name]) => name);
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

beforeEach(() => {
  sent = [];
  mint = { proofs: proofsOf(5), sendTries: 0, publish: async () => new Set(["relay"]) };
  globalThis.localStorage = memoryStorage();
  window.localStorage = localStorage;
  window.location.pathname = "/";
  store.setState({
    cashuWallet: wallet(), walletBalance: 5, invoice: "", initWallet: async () => {},
    ndkInstance: { fetchEvents: async () => [] },
    signer: { privateKey: "secret-key", user: async () => ({ pubkey: "me" }) },
  });
});

test("a delivered send counts once, with who it went to", async () => {
  assert.equal(await store.getState().sendOneSatToNpub(girls.npub), true);
  assert.deepEqual(sent, [
    ["bitcoin_sent", { sats: 1, recipient: "Girls On Campus", surface: "piyali" }],
  ]);
  assert.equal(store.getState().walletBalance, 4);
});

test("no choice yet counts as the default recipient, and NahuaStory is told apart", async () => {
  window.location.pathname = "/nahuatl";
  await store.getState().sendOneSatToNpub();
  assert.deepEqual(sent[0][1], { sats: 1, recipient: rbe.label, surface: "nahuastory" });
});

test("sending the last sat also says giving has stopped", async () => {
  mint.proofs = proofsOf(1);
  await store.getState().sendOneSatToNpub(rbe.npub);
  assert.deepEqual(names(), ["bitcoin_sent", "bitcoin_ran_out"]);
});

test("a send that did not reach anyone never counts, however often it is tried", async () => {
  mint.publish = async () => { throw new Error("Not enough relays received the event"); };
  assert.equal(await store.getState().sendOneSatToNpub(rbe.npub), false);
  mint.sendError = new Error("Token already spent");
  assert.equal(await store.getState().sendOneSatToNpub(rbe.npub), false);
  assert.equal(mint.sendTries, 4);
  assert.deepEqual(sent, []);
});

test("an invoice counts when it is made, and again when it is paid", async () => {
  let pay;
  mint.payError = null;
  const paid = new Promise((resolve) => { pay = resolve; });
  globalThis.__wallet.modules = () => ({ ...modules(), waitForPaidMintQuote: () => paid });
  await store.getState().initiateDeposit(100);
  await store.getState().initiateDeposit(100); // shows the same invoice again
  assert.deepEqual(sent, [["bitcoin_deposit_started", { sats: 100, surface: "piyali" }]]);
  pay({});
  await settle();
  globalThis.__wallet.modules = modules;
  assert.deepEqual(sent.slice(1), [["bitcoin_deposit_completed", { sats: 100, surface: "piyali" }]]);
  assert.equal(store.getState().walletBalance, 105);
});

test("an unpaid invoice only counts as started, and one never made not at all", async () => {
  mint.payError = Object.assign(new Error("expired"), { code: "EXPIRED" });
  await store.getState().initiateDeposit(100);
  await settle();
  mint.invoiceError = new Error("mint is down");
  await store.getState().initiateDeposit(100);
  assert.deepEqual(names(), ["bitcoin_deposit_started"]);
});

test("a new wallet counts once it works, and nothing private is ever included", async () => {
  await store.getState().createNewWallet();
  mint.walletError = new Error("no");
  await store.getState().createNewWallet();
  await store.getState().initiateDeposit(100);
  await settle();
  assert.deepEqual(names(), ["bitcoin_wallet_created", "bitcoin_deposit_started", "bitcoin_deposit_completed"]);
  assert.doesNotMatch(JSON.stringify(sent), /npub|nsec|secret|lnbc|balance/i);
});
