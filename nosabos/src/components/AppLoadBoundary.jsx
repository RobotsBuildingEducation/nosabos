import { Component } from "react";
import { appUpdateCoordinator } from "../pwa/appUpdateCoordinator";
import { recordCrashlyticsError } from "../firebaseResources/crashlytics.js";

import {
  isChunkLoadError,
  getStaleAssetRecoveryInfo,
} from "../pwa/staleAssetRecovery";
import { getUpdateCopy } from "../pwa/updateCopy.js";
import { detectInitialLanguage } from "../utils/initialLanguage.js";

const DEV_CHUNK_RECOVERY_KEY = "nosabos_dev_chunk_recovery_attempted";

export default class AppLoadBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      error: null,
      isRecovering: false,
      isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
      updateState: appUpdateCoordinator.getState(),
    };
    this.handleOnline = this.handleOnline.bind(this);
    this.handleOffline = this.handleOffline.bind(this);
    this.handlePreloadError = this.handlePreloadError.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidMount() {
    if (typeof window !== "undefined") {
      window.addEventListener("online", this.handleOnline);
      window.addEventListener("offline", this.handleOffline);
      window.addEventListener("vite:preloadError", this.handlePreloadError);
    }
    this.unsubscribeCoordinator = appUpdateCoordinator.subscribe((nextState) => {
      this.setState({ updateState: nextState });
    });
  }

  componentWillUnmount() {
    if (typeof window !== "undefined") {
      window.removeEventListener("online", this.handleOnline);
      window.removeEventListener("offline", this.handleOffline);
      window.removeEventListener("vite:preloadError", this.handlePreloadError);
    }
    if (this.unsubscribeCoordinator) {
      this.unsubscribeCoordinator();
    }
  }

  componentDidCatch(error, errorInfo) {
    console.error("Unable to load Piyali:", error);
    const chunkError = isChunkLoadError(error);
    void recordCrashlyticsError(error, {
      error_boundary: "AppLoadBoundary",
      is_chunk_load_error: chunkError,
      pathname: typeof window !== "undefined" ? window.location.pathname : "",
      component_stack: errorInfo?.componentStack
        ? String(errorInfo.componentStack).slice(0, 1000)
        : undefined,
    });
    if (chunkError && import.meta.env.DEV) {
      this.recoverDevelopmentChunkFailure();
      return;
    }
    // If a chunk load failed and we are online, proactively check for an app update
    if (chunkError && navigator?.onLine) {
      appUpdateCoordinator.checkForUpdate({ force: true, reason: "chunk_error" }).catch(() => {});
    }
  }

  handleOnline() {
    this.setState({ isOnline: true });
    if (this.state.error && isChunkLoadError(this.state.error)) {
      appUpdateCoordinator.checkForUpdate({ force: true, reason: "online" }).catch(() => {});
    }
  }

  handleOffline() {
    this.setState({ isOnline: false });
  }

  // Vite reports every failed download here, including quiet background ones
  // for things the learner may never open. The page on screen still works, so
  // leave it alone: whatever needed the file shows its own fallback. Just look
  // for a new version, which brings up the update button.
  handlePreloadError(event) {
    console.warn("A file could not be downloaded:", event?.payload);
    const error =
      event?.payload instanceof Error
        ? event.payload
        : new Error("Failed to fetch dynamically imported module");
    void recordCrashlyticsError(error, {
      error_boundary: "none",
      error_source: "vite:preloadError",
      is_chunk_load_error: true,
      pathname: typeof window !== "undefined" ? window.location.pathname : "",
    });
    appUpdateCoordinator.checkForUpdate({ reason: "preload_error" }).catch(() => {});
  }

  async recoverDevelopmentChunkFailure(force = false) {
    if (typeof window === "undefined") return;

    try {
      const lastAttempt = Number(sessionStorage.getItem(DEV_CHUNK_RECOVERY_KEY)) || 0;
      if (!force && Date.now() - lastAttempt < 30_000) return;
      sessionStorage.setItem(DEV_CHUNK_RECOVERY_KEY, String(Date.now()));

      // A service worker can keep serving an old app shell even after Vite
      // has switched to its current module graph. Remove local app caches and
      // registrations, then fetch a fresh shell. This is dev-only; production
      // PWA caches and update behavior are left alone.
      if ("serviceWorker" in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
      }
      if ("caches" in window) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)));
      }

      const freshUrl = new URL(window.location.href);
      freshUrl.searchParams.set("_piyali_reload", String(Date.now()));
      window.location.replace(freshUrl.href);
    } catch (error) {
      console.warn("Could not automatically recover the local app shell:", error);
    }
  }

  handleAction(actionType) {
    if (actionType !== "update") {
      window.location.reload();
      return;
    }
    if (import.meta.env.DEV) {
      this.recoverDevelopmentChunkFailure(true);
      return;
    }
    this.setState({ isRecovering: true });
    // Ends in a reload into the new version.
    void appUpdateCoordinator.recoverFromChunkError();
  }

  render() {
    if (!this.state.error) return this.props.children;

    const language = detectInitialLanguage();
    const recovery = getStaleAssetRecoveryInfo({
      error: this.state.error,
      isOnline: this.state.isOnline,
      language,
    });
    const copy = getUpdateCopy(language);
    const updateFailed = this.state.updateState?.uiState === "error";
    const isUpdating =
      recovery.actionType === "update" && this.state.isRecovering && !updateFailed;

    return (
      <div className="app-load-error" role="alert">
        <div className="app-load-error__card">
          <h1>{recovery.title}</h1>
          <p>
            {recovery.actionType === "update" && this.state.isRecovering && updateFailed
              ? copy.failed
              : recovery.description}
          </p>
          <button
            type="button"
            disabled={isUpdating}
            aria-busy={isUpdating}
            onClick={() => this.handleAction(recovery.actionType)}
          >
            {isUpdating ? copy.updating : recovery.actionLabel}
          </button>
        </div>
      </div>
    );
  }
}
