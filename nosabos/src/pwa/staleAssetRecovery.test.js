import test from "node:test";
import assert from "node:assert/strict";
import {
  isChunkLoadError,
  getStaleAssetRecoveryInfo,
} from "./staleAssetRecovery.js";
import { UPDATE_COPY } from "./updateCopy.js";

test("isChunkLoadError detects chunk and dynamic import errors", () => {
  assert.equal(isChunkLoadError(null), false);
  assert.equal(isChunkLoadError(new Error("Generic runtime crash")), false);

  assert.equal(
    isChunkLoadError(new Error("Failed to fetch dynamically imported module: https://example.com/asset.js")),
    true,
  );
  assert.equal(
    isChunkLoadError(new Error("error loading dynamically imported module /src/App.jsx")),
    true,
  );
  assert.equal(
    isChunkLoadError(new Error("Importing a module script failed")),
    true,
  );
  assert.equal(
    isChunkLoadError(new Error("Loading chunk 42 failed")),
    true,
  );

  // Safari's wording when a missing file is answered with a web page, and
  // Vite's wording for a missing stylesheet.
  assert.equal(
    isChunkLoadError(new TypeError("'text/html' is not a valid JavaScript MIME type.")),
    true,
  );
  assert.equal(
    isChunkLoadError(new Error("Unable to preload CSS for /assets/App-abc.css")),
    true,
  );

  const chunkError = new Error("Custom");
  chunkError.name = "ChunkLoadError";
  assert.equal(isChunkLoadError(chunkError), true);
});

test("getStaleAssetRecoveryInfo provides offline messaging when offline", () => {
  const info = getStaleAssetRecoveryInfo({
    error: new Error("Failed to fetch dynamically imported module"),
    isOnline: false,
  });

  assert.equal(info.type, "offline_missing_chunk");
  assert.ok(info.description.includes("appear to be offline"));
  assert.equal(info.actionLabel, "Try again");
  assert.equal(info.actionType, "reload");
});

test("a missing file always offers the update button, in the learner's language", () => {
  for (const [language, copy] of Object.entries(UPDATE_COPY)) {
    const info = getStaleAssetRecoveryInfo({
      error: new Error("Failed to fetch dynamically imported module"),
      isOnline: true,
      language,
    });
    assert.equal(info.type, "update_required");
    assert.equal(info.title, copy.title);
    assert.equal(info.actionLabel, copy.updateApp);
    assert.equal(info.actionType, "update");
  }
});

test("every update language has the same complete copy", () => {
  const keys = Object.keys(UPDATE_COPY.en).sort();
  for (const [language, copy] of Object.entries(UPDATE_COPY)) {
    assert.deepEqual(Object.keys(copy).sort(), keys, language);
    assert.ok(Object.values(copy).every((text) => text.trim()), language);
  }
});

test("getStaleAssetRecoveryInfo preserves ordinary runtime error copy", () => {
  const info = getStaleAssetRecoveryInfo({
    error: new TypeError("Cannot read properties of undefined (reading 'foo')"),
    isOnline: true,
  });

  assert.equal(info.type, "runtime_error");
  assert.equal(info.title, "Piyali couldn't finish loading");
  assert.ok(info.description.includes("unexpected error"));
});
