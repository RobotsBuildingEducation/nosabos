import test from "node:test";
import assert from "node:assert/strict";
import { resolveSubscriptionAccess } from "./subscriptionAccessModel.js";

test("Patreon verification authorizes subscription access", () => {
  assert.deepEqual(
    resolveSubscriptionAccess({ patreonVerified: true, passcodeVerified: false }),
    { authorized: true, accessKind: "patreon", requiresPatreonMigration: false },
  );
});

test("legacy passcode verification requires Patreon migration", () => {
  assert.deepEqual(
    resolveSubscriptionAccess({ patreonVerified: false, passcodeVerified: true }),
    { authorized: false, accessKind: "none", requiresPatreonMigration: true },
  );
});

test("an unverified user sees the standard subscription flow", () => {
  assert.deepEqual(resolveSubscriptionAccess(), {
    authorized: false,
    accessKind: "none",
    requiresPatreonMigration: false,
  });
});

test("a free pass unlocks the app without the legacy migration screen", () => {
  assert.deepEqual(
    resolveSubscriptionAccess({ passVerified: true, passcodeVerified: true }),
    { authorized: true, accessKind: "pass", requiresPatreonMigration: false },
  );
});

test("a Patreon membership outranks a free pass", () => {
  assert.equal(
    resolveSubscriptionAccess({ patreonVerified: true, passVerified: true })
      .accessKind,
    "patreon",
  );
});
