import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { EventEmitter } from "node:events";
import { generateSecretKey, getPublicKey, nip19 } from "nostr-tools";
import {
  readLearningProfiles,
  readLearningProgress,
  readLearningTeams,
  readTeamLeaves,
  withTeamPool,
} from "./learningTeams.js";
import { fetchPassFromRelays } from "./nostrPassReader.js";
import {
  NDK_EOSE_TIMEOUT_MS,
  waitForSubscriptionEose,
} from "../hooks/useDecentralizedIdentity.js";

const SRC_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

const withMockNavigator = async (onLine, fn) => {
  const hadDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    value: { onLine },
    configurable: true,
    writable: true,
  });
  try {
    return await fn();
  } finally {
    if (hadDescriptor) {
      Object.defineProperty(globalThis, "navigator", hadDescriptor);
    } else {
      delete globalThis.navigator;
    }
  }
};

test("waitForSubscriptionEose resolves immediately when eose arrives", async () => {
  const sub = new EventEmitter();
  let stopped = false;
  sub.stop = () => {
    stopped = true;
  };
  const promise = waitForSubscriptionEose(sub, 3000);
  setTimeout(() => sub.emit("eose"), 15);
  const t0 = Date.now();
  await promise;
  assert.ok(Date.now() - t0 < 500);
  assert.equal(stopped, false);
});

test("waitForSubscriptionEose bounds a blackholed relay and stops the subscription", async () => {
  assert.equal(NDK_EOSE_TIMEOUT_MS, 3000);
  const sub = new EventEmitter();
  let stopped = false;
  sub.stop = () => {
    stopped = true;
  };
  const t0 = Date.now();
  await waitForSubscriptionEose(sub, 60);
  const elapsed = Date.now() - t0;
  assert.ok(elapsed >= 45 && elapsed < 500, `unexpected elapsed=${elapsed}`);
  assert.equal(stopped, true);
});

test("learningTeams queries bail out cleanly without opening relays when offline", async () => {
  const npub = nip19.npubEncode(getPublicKey(generateSecretKey()));
  await withMockNavigator(false, async () => {
    await assert.rejects(readLearningTeams(npub), /Offline/);
    assert.equal((await readLearningProgress([npub])).size, 0);
    assert.equal((await readLearningProfiles([npub])).size, 0);
    assert.equal((await readTeamLeaves({ id: "t1", createdBy: npub })).size, 0);
  });
});

test("withTeamPool passes a single SimplePool instance to callers and cleans it up", async () => {
  let seenPool = null;
  const result = await withTeamPool(async (pool) => {
    seenPool = pool;
    assert.equal(typeof pool.subscribeEose, "function");
    assert.equal(typeof pool.destroy, "function");
    return "ok";
  });
  assert.equal(result, "ok");
  assert.ok(seenPool);
});

test("fetchPassFromRelays returns null without querying relays when offline", async () => {
  const npub = nip19.npubEncode(getPublicKey(generateSecretKey()));
  const issuerNpub = nip19.npubEncode(getPublicKey(generateSecretKey()));
  await withMockNavigator(false, async () => {
    const pass = await fetchPassFromRelays(npub, { issuerNpub });
    assert.equal(pass, null);
  });
});

test("App.jsx eliminates unprompted boot Teams/feed fan-out, strips localStorage progress, prevents cold-boot level echo writes, and guards hydrateCourseProgress", () => {
  const appSrc = fs.readFileSync(path.join(SRC_ROOT, "App.jsx"), "utf8");

  // 1. No unprompted 2.5s Teams preload or 3s Global Team Feed boot timer
  assert.equal(appSrc.includes("const delayMs = teamsOpen ? 0 : 2500"), false);
  assert.equal(appSrc.includes("const delayMs = teamsOpen ? 0 : 3000"), false);

  // 2. saveGlobalSettings strips subcollection-backed maps BEFORE localStorage.setItem("progress", ...)
  assert.equal(
    appSrc.includes('localStorage.setItem("progress", JSON.stringify(next))'),
    false,
  );
  assert.ok(
    appSrc.includes(
      'localStorage.setItem("progress", JSON.stringify(progressForFirestore))',
    ),
  );

  // 3. Cold-boot level refs are seeded from savedLessonLevel/savedFlashcardLevel during hydration
  const syncIdx = appSrc.indexOf("// Sync active levels from user document when it loads");
  assert.ok(syncIdx !== -1);
  const syncBlock = appSrc.slice(syncIdx, syncIdx + 650);
  assert.ok(syncBlock.includes("prevLessonLevelRef.current = savedLessonLevel"));
  assert.ok(syncBlock.includes("prevFlashcardLevelRef.current = savedFlashcardLevel"));

  // 4. hydrateCourseProgress effect guards on !isLoadingApp && hasUserHydrated and passes allowBootPrefetch
  const hydrateIdx = appSrc.indexOf(
    "hydrateCourseProgress(database, activeNpub, normalizedTargetLang",
  );
  assert.ok(hydrateIdx !== -1);
  const hydrateWindow = appSrc.slice(hydrateIdx - 220, hydrateIdx + 120);
  assert.ok(hydrateWindow.includes("isLoadingApp"));
  assert.ok(hydrateWindow.includes("hasUserHydrated"));
  assert.ok(hydrateWindow.includes("allowBootPrefetch: true"));

  // 5. Deferred background wallet hydration is gated on navigator.onLine and resumes on online
  const walletEffectIdx = appSrc.indexOf("useNostrWalletStore.getState().isWalletReady");
  assert.ok(walletEffectIdx !== -1);
  const walletWindow = appSrc.slice(walletEffectIdx, walletEffectIdx + 900);
  assert.ok(walletWindow.includes("navigator.onLine === false"));
  assert.ok(walletWindow.includes('addEventListener("online"'));
});

test("teams.js and TeamView.jsx eliminate duplicate N+1 fan-out, share SimplePool, and use deterministic invite paths", () => {
  const teamsSrc = fs.readFileSync(path.join(SRC_ROOT, "utils/teams.js"), "utf8");
  const teamViewSrc = fs.readFileSync(
    path.join(SRC_ROOT, "components/Teams/TeamView.jsx"),
    "utf8",
  );

  // No redundant readTeamLeaves() call or import in teams.js
  assert.equal(/\breadTeamLeaves\b/.test(teamsSrc.replace(/\/\/.*$/gm, "")), false);

  // Skips N+1 getUserData for v2 Nostr progress & viewerData
  assert.equal(
    teamsSrc.includes("Promise.all(entries.map((entry) => getUserData(entry.npub)"),
    false,
  );
  assert.ok(teamsSrc.includes("fallbackEntries"));

  // Uses shared pool via withTeamPool
  assert.ok(teamsSrc.includes("withTeamPool"));
  assert.ok(teamViewSrc.includes("withTeamPool"));

  // Deterministic invite doc paths for renameTeam, deleteTeam, leaveTeam
  const renameBlock = teamsSrc.slice(
    teamsSrc.indexOf("export const renameTeam"),
    teamsSrc.indexOf("export const acceptTeamInvite"),
  );
  assert.ok(renameBlock.includes("`team_${team.id}`"));

  const deleteBlock = teamsSrc.slice(
    teamsSrc.indexOf("export const deleteTeam"),
    teamsSrc.indexOf("export const leaveTeam"),
  );
  assert.ok(deleteBlock.includes("`team_${teamId}`"));
  assert.equal(deleteBlock.includes('where("teamId", "==", teamId)'), false);

  // TeamView skips initial onSnapshot duplicate fan-out and passes teamData + pool
  assert.ok(teamViewSrc.includes("let isFirstSnapshot = true;"));
  assert.ok(teamViewSrc.includes("{ teamData: team, pool }"));
});

test("useNostrWalletStore and useInvitePasses enforce offline guards and connect timeout", () => {
  const walletSrc = fs.readFileSync(
    path.join(SRC_ROOT, "hooks/useNostrWalletStore.js"),
    "utf8",
  );
  const inviteSrc = fs.readFileSync(
    path.join(SRC_ROOT, "hooks/useInvitePasses.js"),
    "utf8",
  );

  assert.ok(walletSrc.includes("NDK_CONNECT_TIMEOUT_MS = 3000"));
  assert.ok(walletSrc.includes("ndkInstance.connect(NDK_CONNECT_TIMEOUT_MS)"));
  assert.ok(walletSrc.includes("navigator.onLine === false"));

  assert.ok(inviteSrc.includes("navigator.onLine === false"));
  assert.ok(inviteSrc.includes("!isOffline()"));
});
