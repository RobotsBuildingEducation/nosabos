import { preparePublicPageCopy } from "./features/publicCopy/startup";
import { loadFirebaseBackend } from "./firebaseResources/loadBackend.js";
import { detectInitialLanguage } from "./utils/initialLanguage.js";
import { INVITE_PASSES_ENABLED } from "./utils/invitePassConfig.js";
import { captureInviteCodeFromLocation } from "./utils/pendingInviteCode.js";
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
// Self-hosted DM Sans (the landing-page hero font) — bundled by Vite so it
// renders reliably without an external request. Used by the companion's
// speech balloon (and available app-wide).
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/700.css";
import "./useThemeStore";
import { ChakraProvider } from "@chakra-ui/react";
import { BrowserRouter as Router, Route, Routes, Outlet } from "react-router-dom";
import { theme } from "./theme";
import LoadingEllipsis from "./components/LoadingEllipsis.jsx";
import RouteLoadingFallback from "./components/RouteLoadingFallback.jsx";
import AppLoadBoundary from "./components/AppLoadBoundary.jsx";
import MicAccessHelpHost from "./components/MicAccessHelpHost.jsx";
import { initAppUpdateCoordinator } from "./pwa/appUpdateCoordinator";

// Dev only: mirror the Voice-Only Mode route trace to voice-route.log.
if (import.meta.env.DEV && typeof window !== "undefined") {
  globalThis.__voiceRouteSink = (line) => {
    try {
      void fetch("/__voice-route", { method: "POST", body: String(line), keepalive: true });
    } catch {
      // Tracing is best-effort.
    }
  };
}

// Keep the one-time cache-busting recovery parameter out of the visible URL
// once the fresh application entry point has loaded.
if (typeof window !== "undefined") {
  const currentUrl = new URL(window.location.href);
  if (currentUrl.searchParams.has("_piyali_reload")) {
    currentUrl.searchParams.delete("_piyali_reload");
    window.history.replaceState(window.history.state, "", currentUrl.href);
  }
  // Friends arrive on the landing page, so remember their invite before it
  // renders.
  if (INVITE_PASSES_ENABLED) captureInviteCodeFromLocation();
}

// Signed-in boot: start the user's Firestore reads while the App chunk is
// still downloading. App boot consumes them once; failures fall back to a
// normal read, so this never blocks or changes startup.
function startUserBootPrefetch() {
  let userId = "";
  try {
    userId = (localStorage.getItem("local_npub") || "").trim();
  } catch {
    return;
  }
  if (!userId) return;
  void import("./firebaseResources/prefetchUserBoot.js")
    .then((module) => module.prefetchUserBoot(userId))
    .catch(() => {});
}

function lazyPage(key, load) {
  return lazy(() => {
    if (key === "app") startUserBootPrefetch();
    // Only the public landing/links pages postpone backend startup.
    const isPublicPage = ["landing", "links"].includes(key);
    const preparation = isPublicPage
      ? preparePublicPageCopy(key)
      : Promise.all([
          loadFirebaseBackend(),
          import("./utils/translation").then((m) =>
            m.ensureTranslationsLoaded(detectInitialLanguage()),
          ),
        ]);
    return Promise.all([load(), preparation]).then(([module]) => module);
  });
}

const App = lazyPage("app", () => import("./App.jsx"));
const LandingPage = lazyPage("landing", () => import("./components/LandingPage.jsx"));
const LinksPage = lazyPage("links", () => import("./components/LinksPage.jsx"));
const NahuatlVillage = lazyPage("links", () => import("./features/nahuatl/NahuatlVillage.jsx"));
const ProficiencyTest = lazyPage("proficiency", () => import("./components/ProficiencyTest.jsx"));
const SquirclePlayground = lazyPage("squircle", () => import("./components/SquirclePlayground.jsx"));
const OrbingPlayground = lazyPage("orbing", () => import("./components/orbing/OrbingPlayground.jsx"));
// TEMP: code-switching pronunciation A/B for the hands-free voice host.
const VoiceTestPage = lazyPage("voicetest", () => import("./features/voiceTest/VoiceTestPage.jsx"));
const CitizenshipGuide = lazyPage("citizenship", () => import("./components/CitizenshipGuide.jsx"));
const PatreonOAuthDrawerReturn = lazyPage("patreon-return", () => import("./components/PatreonOAuthDrawerReturn.jsx"));

const hasStoredKey = () => {
  if (typeof window === "undefined") return false;
  const secret = localStorage.getItem("local_nsec");
  return Boolean(secret && secret.trim());
};

function AppContainer() {
  const [isAuthenticated, setIsAuthenticated] = useState(hasStoredKey);
  const handleAuthenticated = useCallback(() => {
    setIsAuthenticated(true);
  }, []);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key && event.key !== "local_nsec") return;
      setIsAuthenticated(hasStoredKey());
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  if (!isAuthenticated) {
    return <LandingPage onAuthenticated={handleAuthenticated} />;
  }

  return (
    <AppLoadBoundary>
      <Suspense fallback={<LoadingEllipsis showSlowFallback />}>
        <App />
      </Suspense>
      <Outlet />
    </AppLoadBoundary>
  );
}

function ProficiencyContainer() {
  const [isAuthenticated, setIsAuthenticated] = useState(hasStoredKey);

  const handleAuthenticated = useCallback(() => {
    setIsAuthenticated(true);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const handleStorage = (event) => {
      if (event.key && event.key !== "local_nsec") return;
      setIsAuthenticated(hasStoredKey());
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  if (!isAuthenticated) {
    return <LandingPage onAuthenticated={handleAuthenticated} />;
  }

  return (
    <Suspense fallback={<LoadingEllipsis showSlowFallback />}>
      <ProficiencyTest />
    </Suspense>
  );
}

// Defer SW registration and /version.json metadata checks until after initial
// load + idle so they never compete with cold-boot chunks on Slow 3G.
function scheduleAppUpdateCoordinatorInit() {
  if (typeof window === "undefined") return;
  if (import.meta.env.DEV) {
    void initAppUpdateCoordinator();
    return;
  }
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    void initAppUpdateCoordinator();
  };
  const queueAfterLoad = () => {
    window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(start, { timeout: 1000 });
      } else {
        start();
      }
    }, 1500);
  };
  if (document.readyState === "complete") {
    queueAfterLoad();
  } else {
    window.addEventListener("load", queueAfterLoad, { once: true });
  }
}

scheduleAppUpdateCoordinatorInit();
createRoot(document.getElementById("root")).render(
  <ChakraProvider theme={theme}>
    <div className="app-shell">
      <Router>
        <AppLoadBoundary>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route element={<AppContainer />}>
                <Route path="/" element={null} />
                <Route path="/onboarding" element={null} />
                <Route path="/onboarding/*" element={null} />
                <Route path="/subscribe" element={null} />
              </Route>
              <Route
                path="/patreon-return"
                element={<PatreonOAuthDrawerReturn />}
              />
              <Route path="/proficiency" element={<ProficiencyContainer />} />
              <Route
                path="/orbing"
                element={
                  <AppLoadBoundary>
                    <OrbingPlayground />
                  </AppLoadBoundary>
                }
              />
              <Route path="/links" element={<LinksPage />} />
              <Route path="/nahuatl" element={<NahuatlVillage />} />
              <Route path="/squircle" element={<SquirclePlayground />} />
              <Route path="/voicetest" element={<VoiceTestPage />} />
              <Route path="/citizenship" element={<CitizenshipGuide />} />
            </Routes>
          </Suspense>
        </AppLoadBoundary>
      </Router>
      <MicAccessHelpHost />
    </div>
  </ChakraProvider>,
);
