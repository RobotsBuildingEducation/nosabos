import test from "node:test";
import assert from "node:assert/strict";
import {
  AppUpdateCoordinator,
  STORAGE_KEYS,
} from "./appUpdateCoordinator.js";
import { resetBlockersForTest, registerUpdateBlocker } from "./updateSafety.js";

// Mock sessionStorage
function createMockStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

test("coordinator initializes and verifies successful previous reload", () => {
  const storage = createMockStorage({
    [STORAGE_KEYS.RELOAD_TARGET]: "build-v2",
    [STORAGE_KEYS.ATTEMPT_COUNT]: "1",
  });

  const coordinator = new AppUpdateCoordinator({
    runningBuildId: "build-v2",
    storage,
  });

  coordinator.verifyReloadResult();

  assert.equal(storage.getItem(STORAGE_KEYS.RELOAD_TARGET), null);
  assert.equal(storage.getItem(STORAGE_KEYS.ATTEMPT_COUNT), null);
});

test("coordinator guards against infinite reload loops on build mismatch", () => {
  const storage = createMockStorage({
    [STORAGE_KEYS.RELOAD_TARGET]: "build-v2",
    [STORAGE_KEYS.ATTEMPT_COUNT]: "2", // Reached max attempts
  });

  const coordinator = new AppUpdateCoordinator({
    runningBuildId: "build-v1", // Still on v1
    storage,
  });

  coordinator.verifyReloadResult();

  assert.equal(storage.getItem(STORAGE_KEYS.RELOAD_TARGET), null);
  const state = coordinator.getState();
  assert.equal(state.uiState, "error");
  assert.equal(state.isModalOpen, false);
  assert.ok(state.errorMessage.includes("couldn't finish the update"));
});

test("checkForUpdate detects new deployment from valid /version.json", async () => {
  const mockFetch = async (url) => {
    assert.equal(url, "/version.json");
    return {
      ok: true,
      headers: new Map([["content-type", "application/json"]]),
      json: async () => ({ buildId: "build-v2", builtAt: "2026-09-18T10:00:00Z" }),
    };
  };

  const coordinator = new AppUpdateCoordinator({
    runningBuildId: "build-v1",
    fetch: mockFetch,
    storage: createMockStorage(),
  });

  const detected = await coordinator.checkForUpdate({ force: true });
  assert.equal(detected, true);

  const state = coordinator.getState();
  assert.equal(state.discoveryStatus, "different_detected");
  assert.equal(state.advertisedBuildId, "build-v2");
  assert.equal(state.targetBuildId, "build-v2");
});

test("checkForUpdate marks idle when /version.json has matching buildId", async () => {
  const mockFetch = async () => ({
    ok: true,
    headers: new Map([["content-type", "application/json"]]),
    json: async () => ({ buildId: "build-v1", builtAt: "2026-09-18T10:00:00Z" }),
  });

  const coordinator = new AppUpdateCoordinator({
    runningBuildId: "build-v1",
    fetch: mockFetch,
    storage: createMockStorage(),
  });

  const detected = await coordinator.checkForUpdate({ force: true });
  assert.equal(detected, false);
  assert.equal(coordinator.getState().discoveryStatus, "idle");
});

test("checkForUpdate rejects HTML fallback response as check_failed", async () => {
  const mockFetch = async () => ({
    ok: true,
    headers: new Map([["content-type", "text/html; charset=utf-8"]]),
    json: async () => ({}),
  });

  const coordinator = new AppUpdateCoordinator({
    runningBuildId: "build-v1",
    fetch: mockFetch,
    storage: createMockStorage(),
  });

  const detected = await coordinator.checkForUpdate({ force: true });
  assert.equal(detected, false);
  assert.equal(coordinator.getState().discoveryStatus, "check_failed");
});

test("checkForUpdate coalesces calls within 30 seconds", async () => {
  let fetchCount = 0;
  const mockFetch = async () => {
    fetchCount++;
    return {
      ok: true,
      headers: new Map([["content-type", "application/json"]]),
      json: async () => ({ buildId: "build-v1" }),
    };
  };

  const coordinator = new AppUpdateCoordinator({
    runningBuildId: "build-v1",
    fetch: mockFetch,
    storage: createMockStorage(),
  });

  await coordinator.checkForUpdate({ force: false });
  assert.equal(fetchCount, 1);

  // Call again immediately without force
  await coordinator.checkForUpdate({ force: false });
  assert.equal(fetchCount, 1, "Throttled within 30s coalesce window");

  // Call with force: true
  await coordinator.checkForUpdate({ force: true });
  assert.equal(fetchCount, 2, "force: true bypasses throttle");
});

test("waiting updates ignore legacy deferrals and stay ready across foreground checks", () => {
  const storage = createMockStorage({
    nosabos_update_deferred_build: "build-v2",
    nosabos_update_deferred_at: String(Date.now()),
  });
  const coordinator = new AppUpdateCoordinator({
    runningBuildId: "build-v1",
    storage,
    document: { visibilityState: "visible" },
  });

  coordinator.setState({
    advertisedBuildId: "build-v2",
    hasUserInteracted: true,
  });

  try {
    coordinator.handleWorkerWaiting();
    assert.equal(coordinator.getState().isUpdateReady, true);
    assert.equal(coordinator.getState().uiState, "ready");

    coordinator.handleVisibilityChange();
    assert.equal(coordinator.getState().isUpdateReady, true);
    assert.equal(coordinator.getState().uiState, "ready");

    coordinator.handlePageShow();
    assert.equal(coordinator.getState().isUpdateReady, true);
    assert.equal(coordinator.getState().uiState, "ready");
  } finally {
    coordinator.destroy();
  }
});

test("applyUpdate enforces safety checks", async () => {
  resetBlockersForTest();
  const storage = createMockStorage();
  let reloadCalled = false;
  const mockLocation = { reload: () => { reloadCalled = true; } };

  const coordinator = new AppUpdateCoordinator({
    runningBuildId: "build-v1",
    storage,
    location: mockLocation,
  });

  coordinator.setState({
    targetBuildId: "build-v2",
    isUpdateReady: true,
  });

  // Register active blocker
  const unregister = registerUpdateBlocker("active-lesson", {
    description: "In lesson",
  });

  const applied = await coordinator.applyUpdate();
  assert.equal(applied, false, "Blocked while lesson active");
  assert.equal(reloadCalled, false);
  assert.ok(coordinator.getState().errorMessage.includes("finish or save"));

  // Unregister blocker
  unregister();
  const appliedNow = await coordinator.applyUpdate();
  assert.equal(appliedNow, true, "Proceeds when safe");
  assert.equal(reloadCalled, true);
  assert.equal(storage.getItem(STORAGE_KEYS.RELOAD_TARGET), "build-v2");
});

function createRecovery({ online = true, liveBuildId = "build-v2", update } = {}) {
  const calls = { reloads: 0, replaced: [], messages: [], unregistered: 0, deletedCaches: [] };
  const registration = {
    installing: null,
    waiting: null,
    update: async () => update?.(registration),
    unregister: async () => {
      calls.unregistered += 1;
      return true;
    },
  };
  const coordinator = new AppUpdateCoordinator({
    runningBuildId: "build-v1",
    storage: createMockStorage(),
    fetch: async () => {
      if (!online) throw new TypeError("Failed to fetch");
      return {
        ok: true,
        headers: new Map([["content-type", "application/json"]]),
        json: async () => ({ buildId: liveBuildId }),
      };
    },
    location: {
      href: "https://piyali.app/?lesson=1",
      reload: () => { calls.reloads += 1; },
      replace: (url) => calls.replaced.push(url),
    },
    navigator: { serviceWorker: { getRegistrations: async () => [registration] } },
    caches: {
      keys: async () => ["workbox-precache-v2-https://piyali.app/", "piyali-lazy-assets", "learner-audio"],
      delete: async (name) => calls.deletedCaches.push(name),
    },
  });
  coordinator.registration = registration;
  return { coordinator, registration, calls };
}

function createWaitingWorker(calls) {
  return { state: "installed", postMessage: (message) => calls.messages.push(message.type) };
}

test("chunk recovery waits for the new version and switches to it instead of reloading the old one", async () => {
  resetBlockersForTest();
  let finishInstall;
  const { coordinator, registration, calls } = createRecovery({
    // The worker only shows up a moment after update() is called.
    update: async (current) => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (current.installing || current.waiting) return;
      const worker = {
        state: "installing",
        addEventListener: (_type, listener) => {
          finishInstall = () => {
            worker.state = "installed";
            current.installing = null;
            current.waiting = createWaitingWorker(calls);
            listener();
          };
        },
        removeEventListener: () => {},
      };
      current.installing = worker;
    },
  });
  // A lesson that just lost its screen must not block the update.
  const unregister = registerUpdateBlocker("active-lesson");

  try {
    const recovery = coordinator.recoverFromChunkError();
    await new Promise((resolve) => setTimeout(resolve, 40));
    assert.equal(calls.reloads, 0, "Never reloads the old app while the new one downloads");
    finishInstall();
    await recovery;

    assert.deepEqual(calls.messages, ["SKIP_WAITING"]);
    assert.equal(calls.reloads, 0);
    assert.ok(registration.waiting);
  } finally {
    unregister();
    coordinator.destroy();
  }
});

test("repeated taps share one chunk recovery", async () => {
  const { coordinator, calls } = createRecovery();
  const first = coordinator.recoverFromChunkError();
  assert.equal(coordinator.recoverFromChunkError(), first);
  await first;
  assert.equal(calls.reloads, 1);
});

test("a file still missing on the newest version replaces the stored app, not learner data", async () => {
  const { coordinator, calls } = createRecovery({ liveBuildId: "build-v1" });

  await coordinator.recoverFromChunkError();
  assert.equal(calls.reloads, 1, "First try is an ordinary reload");
  assert.equal(calls.unregistered, 0);

  await coordinator.recoverFromChunkError();
  assert.equal(calls.reloads, 1);
  assert.equal(calls.unregistered, 1);
  assert.deepEqual(calls.deletedCaches, [
    "workbox-precache-v2-https://piyali.app/",
    "piyali-lazy-assets",
  ]);
  assert.equal(calls.replaced.length, 1);
  assert.match(calls.replaced[0], /^https:\/\/piyali\.app\/\?lesson=1&_piyali_reload=\d+$/);
});

test("offline recovery never deletes the stored app", async () => {
  const { coordinator, calls } = createRecovery({ online: false });
  await coordinator.recoverFromChunkError();
  await coordinator.recoverFromChunkError();
  assert.equal(calls.reloads, 2);
  assert.equal(calls.unregistered, 0);
  assert.deepEqual(calls.deletedCaches, []);
});
