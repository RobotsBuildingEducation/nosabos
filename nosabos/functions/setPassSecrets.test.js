/* global require */

const test = require("node:test");
const assert = require("node:assert/strict");
const { generateSecretKey, getPublicKey, nip19 } = require("nostr-tools");
const { setPassSecrets } = require("./setPassSecrets");

const PIYALI = "nosabo-30dcb";
const RBE = "test-data-895e2";

// Stands in for the Firebase command line and Secret Manager.
function fakeFirebase(saved = {}, { failOn = () => "" } = {}) {
  const store = new Map(Object.entries(saved));
  const calls = [];
  const firebase = (args, input) => {
    const [command, name] = args;
    const key = `${args[args.indexOf("--project") + 1]}/${name}`;
    calls.push({ command, key, args });
    const failure = failOn(command, key);
    if (failure) return { ok: false, stdout: "", message: failure };
    if (command === "functions:secrets:set") {
      store.set(key, input);
      return { ok: true, stdout: "", message: "" };
    }
    return store.has(key)
      ? { ok: true, stdout: `${store.get(key)}\n`, message: "" }
      : { ok: false, stdout: "", message: "HTTP Error: 404, Secret not found" };
  };
  const writes = () =>
    calls.filter(({ command }) => command === "functions:secrets:set");
  return { firebase, store, calls, writes };
}

function run(fake) {
  const lines = [];
  const npub = setPassSecrets({
    firebase: fake.firebase,
    log: (line) => lines.push(line),
  });
  return { npub, output: lines.join("\n") };
}

test("a first run gives both apps one issuer key and separate salts", () => {
  const fake = fakeFirebase();
  const { npub, output } = run(fake);
  const issuer = fake.store.get(`${PIYALI}/PASS_ISSUER_NSEC`);
  assert.equal(fake.store.get(`${RBE}/PASS_ISSUER_NSEC`), issuer);
  assert.equal(nip19.npubEncode(getPublicKey(nip19.decode(issuer).data)), npub);
  const salts = [PIYALI, RBE].map((id) => fake.store.get(`${id}/PASS_HASH_SALT`));
  assert.notEqual(salts[0], salts[1]);
  assert.ok(salts.every((salt) => salt.length >= 32));
  assert.match(output, new RegExp(`VITE_PASS_ISSUER_NPUB=${npub}`));
});

test("no secret value is printed or passed on a command line", () => {
  const fake = fakeFirebase();
  const { output } = run(fake);
  const commands = JSON.stringify(fake.calls);
  for (const value of fake.store.values()) {
    assert.ok(!output.includes(value));
    assert.ok(!commands.includes(value));
  }
});

test("running it again changes nothing", () => {
  const fake = fakeFirebase();
  const first = run(fake).npub;
  const before = fake.writes().length;
  assert.equal(run(fake).npub, first);
  assert.equal(fake.writes().length, before);
});

test("an interrupted run is finished with the same issuer key", () => {
  const issuer = nip19.nsecEncode(generateSecretKey());
  const fake = fakeFirebase({
    [`${PIYALI}/PASS_ISSUER_NSEC`]: issuer,
    [`${PIYALI}/PASS_HASH_SALT`]: "salt-already-in-use",
  });
  run(fake);
  assert.equal(fake.store.get(`${RBE}/PASS_ISSUER_NSEC`), issuer);
  assert.equal(fake.store.get(`${PIYALI}/PASS_HASH_SALT`), "salt-already-in-use");
  assert.equal(fake.writes().length, 2);
});

test("different issuer keys stop it before any change", () => {
  const fake = fakeFirebase({
    [`${PIYALI}/PASS_ISSUER_NSEC`]: nip19.nsecEncode(generateSecretKey()),
    [`${RBE}/PASS_ISSUER_NSEC`]: nip19.nsecEncode(generateSecretKey()),
  });
  assert.throws(() => run(fake), /different PASS_ISSUER_NSEC/);
  assert.equal(fake.writes().length, 0);
});

test("a sign-in problem is not mistaken for a missing key", () => {
  const fake = fakeFirebase(
    {},
    { failOn: (_command, key) => (key.startsWith(RBE) ? "HTTP Error: 401" : "") },
  );
  assert.throws(() => run(fake), /Could not check PASS_ISSUER_NSEC/);
  assert.equal(fake.writes().length, 0);
});

test("a failed save says so and can be finished later", () => {
  let broken = true;
  const fake = fakeFirebase(
    {},
    {
      failOn: (command, key) =>
        broken && command.endsWith(":set") && key.startsWith(RBE) ? "500" : "",
    },
  );
  assert.throws(() => run(fake), /Run this again to finish/);
  broken = false;
  run(fake);
  assert.equal(
    fake.store.get(`${RBE}/PASS_ISSUER_NSEC`),
    fake.store.get(`${PIYALI}/PASS_ISSUER_NSEC`),
  );
});
