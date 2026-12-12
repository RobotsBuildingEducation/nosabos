import { useEffect, useState } from "react";

const LOADING_LABELS = {
  en: "Loading…",
  es: "Cargando…",
  pt: "Carregando…",
  it: "Caricamento…",
  fr: "Chargement…",
  de: "Wird geladen…",
  ja: "読み込み中…",
  hi: "लोड हो रहा है…",
  ar: "جارٍ التحميل…",
  zh: "正在加载…",
};

const PULSE_CYCLE_MS = 1200;
const INITIAL_REVEAL_DELAY_MS = 180;
const DOT_OFFSETS_MS = [0, 150, 300];

const resolveLabel = (language) => {
  const code = String(
    language ||
      (typeof document !== "undefined" ? document.documentElement?.lang : "") ||
      "en",
  )
    .trim()
    .toLowerCase()
    .split(/[-_]/)[0];
  return LOADING_LABELS[code] || LOADING_LABELS.en;
};

const getBootElapsedMs = () => {
  if (typeof performance === "undefined") return INITIAL_REVEAL_DELAY_MS;
  const t0 =
    typeof window !== "undefined" && typeof window.__piyaliEllipsisT0 === "number"
      ? window.__piyaliEllipsisT0
      : 0;
  return Math.max(0, performance.now() - t0);
};

const getDotDelay = (elapsedMs, offsetMs) => {
  if (elapsedMs < offsetMs) {
    return `${Math.round(offsetMs - elapsedMs)}ms`;
  }
  return `-${Math.round((elapsedMs - offsetMs) % PULSE_CYCLE_MS)}ms`;
};

// Full-page loaders (boot/route) cover the viewport with the page background.
// Everywhere else (drawers, tabs, panels) the dots sit inline with no
// background or forced height.
export default function LoadingEllipsis({
  language,
  showSlowFallback = false,
  fullscreen = showSlowFallback,
}) {
  const [mountElapsedMs] = useState(getBootElapsedMs);
  const [takingLonger, setTakingLonger] = useState(false);
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    if (!showSlowFallback || typeof window === "undefined") return undefined;
    const timer = window.setTimeout(() => setTakingLonger(true), 12000);
    const updateOnline = () => setOnline(navigator.onLine);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, [showSlowFallback]);

  const showFallbackMessage = showSlowFallback && (!online || takingLonger);
  const remainingRevealDelayMs =
    showSlowFallback && mountElapsedMs < INITIAL_REVEAL_DELAY_MS
      ? Math.round(INITIAL_REVEAL_DELAY_MS - mountElapsedMs)
      : 0;

  // Keep the dots continuous across HTML -> Suspense -> App boot handoffs
  // so they never blink off to opacity 0 or restart their pulse mid-load.
  const dotsStyle =
    remainingRevealDelayMs > 0
      ? {
          opacity: 0,
          animation: `loading-ellipsis-appear 160ms ease ${remainingRevealDelayMs}ms forwards`,
        }
      : undefined;

  return (
    <div
      className={
        fullscreen ? "loading-ellipsis" : "loading-ellipsis loading-ellipsis--inline"
      }
      role="status"
    >
      <div className="loading-ellipsis__anchor">
        <span className="loading-ellipsis__label">{resolveLabel(language)}</span>
        <span className="loading-ellipsis__dots" aria-hidden="true" style={dotsStyle}>
          {DOT_OFFSETS_MS.map((offsetMs) => (
            <span
              key={offsetMs}
              style={{ animationDelay: getDotDelay(mountElapsedMs, offsetMs) }}
            >
              .
            </span>
          ))}
        </span>
        {showFallbackMessage ? (
          <div className="loading-ellipsis__fallback">
            <p>
              {!online
                ? "You appear to be offline."
                : "Taking longer than usual."}
            </p>
            <button
              type="button"
              className="loading-ellipsis__retry"
              onClick={() => window.location.reload()}
            >
              Reload
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
