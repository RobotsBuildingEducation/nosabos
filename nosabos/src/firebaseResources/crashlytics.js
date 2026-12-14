/* global __APP_BUILD_ID__ */
import { loadFirebaseBackend } from "./loadBackend.js";

const isCrashlyticsEnabled = () => {
  if (typeof window === "undefined") return false;
  if (!import.meta.env.DEV) return true;
  return (
    String(import.meta.env.VITE_ENABLE_CRASHLYTICS_IN_DEV).toLowerCase() ===
    "true"
  );
};

export function getCrashlyticsAppVersion() {
  if (typeof __APP_BUILD_ID__ === "string" && __APP_BUILD_ID__.trim()) {
    return __APP_BUILD_ID__.trim();
  }
  return "development";
}

function sanitizeAttributes(attributes) {
  if (!attributes || typeof attributes !== "object") return undefined;
  const cleaned = {};
  let count = 0;

  for (const [key, value] of Object.entries(attributes)) {
    if (value == null) continue;
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      cleaned[key] = value;
      count += 1;
    } else if (Array.isArray(value)) {
      const filtered = value.filter(
        (item) =>
          typeof item === "string" ||
          typeof item === "number" ||
          typeof item === "boolean",
      );
      if (filtered.length > 0) {
        cleaned[key] = filtered;
        count += 1;
      }
    } else {
      cleaned[key] = String(value);
      count += 1;
    }
  }

  return count > 0 ? cleaned : undefined;
}

let crashlyticsPromise = null;

export function initCrashlytics(firebaseApp) {
  if (!isCrashlyticsEnabled()) return Promise.resolve(null);
  if (crashlyticsPromise) return crashlyticsPromise;

  crashlyticsPromise = Promise.resolve()
    .then(async () => {
      const app = firebaseApp || (await loadFirebaseBackend()).app;
      if (!app) return null;

      const mod = await import("@firebase/crashlytics");
      const crashlytics = mod.getCrashlytics(app, {
        appVersion: getCrashlyticsAppVersion(),
        captureUnhandledErrors: true,
        features: [
          mod.breadcrumbs({
            capture: [
              mod.lifecycleEvents(),
              mod.navigationTimings(),
              mod.webVitals(),
            ],
          }),
        ],
      });

      return { crashlytics, mod };
    })
    .catch((error) => {
      crashlyticsPromise = null;
      console.warn("Firebase Crashlytics unavailable:", error);
      return null;
    });

  return crashlyticsPromise;
}

export function recordCrashlyticsError(error, attributes) {
  if (!isCrashlyticsEnabled() || !error) return Promise.resolve(false);
  return initCrashlytics()
    .then((entry) => {
      if (!entry?.crashlytics) return false;
      try {
        const sanitized = sanitizeAttributes(attributes);
        entry.mod.recordError(entry.crashlytics, error, sanitized);
        return true;
      } catch (recordErr) {
        console.warn("Failed to record Crashlytics error:", recordErr);
        return false;
      }
    })
    .catch(() => false);
}

export function logCrashlyticsMessage(message, attributes) {
  if (!isCrashlyticsEnabled() || message == null) return Promise.resolve(false);
  return initCrashlytics()
    .then((entry) => {
      if (!entry?.crashlytics) return false;
      try {
        const sanitized = sanitizeAttributes(attributes);
        entry.mod.log(entry.crashlytics, String(message), sanitized);
        return true;
      } catch {
        return false;
      }
    })
    .catch(() => false);
}

export function flushCrashlytics() {
  if (!crashlyticsPromise) return Promise.resolve();
  return crashlyticsPromise
    .then((entry) => {
      if (!entry?.crashlytics) return;
      return entry.mod.flush(entry.crashlytics);
    })
    .catch(() => {});
}
