/**
 * src/pwa/staleAssetRecovery.js
 *
 * Utilities to detect stale chunk/module load failures and determine recovery actions.
 */

import { getUpdateCopy } from "./updateCopy.js";

/**
 * Identify if an error is caused by a missing chunk / stale dynamic import.
 * @param {Error|any} error
 * @returns {boolean}
 */
export function isChunkLoadError(error) {
  if (!error) return false;
  if (error.name === "ChunkLoadError") return true;
  const msg = String(error.message || error);
  return (
    /failed to fetch dynamically imported module/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg) ||
    /importing a module script failed/i.test(msg) ||
    /failed to load module script/i.test(msg) ||
    /expected a javascript-or-wasm module script/i.test(msg) ||
    /loading chunk .* failed/i.test(msg) ||
    /dynamically imported module/i.test(msg) ||
    // Safari's wording when Hosting answers a missing file with a web page.
    /not a valid javascript mime type/i.test(msg) ||
    /unable to preload css/i.test(msg)
  );
}

/**
 * Determine appropriate user recovery information based on error type and online status.
 */
export function getStaleAssetRecoveryInfo({
  error,
  isOnline = typeof navigator !== "undefined" ? navigator.onLine : true,
  language = "en",
}) {
  const isChunk = isChunkLoadError(error);

  if (!isChunk) {
    return {
      type: "runtime_error",
      title: "Piyali couldn't finish loading",
      description:
        "An unexpected error occurred while loading this page. Reload the page to try again.",
      actionLabel: "Reload Piyali",
      actionType: "reload",
    };
  }

  if (!isOnline) {
    return {
      type: "offline_missing_chunk",
      title: "Piyali couldn't load this content",
      description:
        "You appear to be offline. This part of Piyali hasn't been cached yet. Reconnect to the internet and try again.",
      actionLabel: "Try again",
      actionType: "reload",
    };
  }

  const copy = getUpdateCopy(language);
  return {
    type: "update_required",
    title: copy.title,
    description: copy.description,
    actionLabel: copy.updateApp,
    actionType: "update",
  };
}
