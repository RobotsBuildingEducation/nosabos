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

export default function LoadingEllipsis({ language, showSlowFallback = false }) {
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

  return (
    <div className="loading-ellipsis" role="status">
      <div className="loading-ellipsis__anchor">
        <span className="loading-ellipsis__label">{resolveLabel(language)}</span>
        <span className="loading-ellipsis__dots" aria-hidden="true">
          <span>.</span>
          <span>.</span>
          <span>.</span>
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
