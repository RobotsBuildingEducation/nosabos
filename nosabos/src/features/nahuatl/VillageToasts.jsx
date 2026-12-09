import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { guideIcons, toastIcons } from "./villageIcons.js";
import { dismissToast, subscribeToasts, toastSnapshot } from "./villageToasts.js";

function ToastIcon({ status }) {
  const canvas = useRef(null);
  useEffect(() => {
    (toastIcons[status] || toastIcons.info)(canvas.current);
  }, [status]);
  return <canvas ref={canvas} aria-hidden="true" />;
}

// The quest helper's arrow, marching the way to go (mirrored for left).
function GuideArrow({ heading, label }) {
  const canvas = useRef(null);
  const here = heading === "here";
  useEffect(() => {
    (here ? guideIcons.here : guideIcons.right)(canvas.current);
  }, [here]);
  return (
    <span className="village-toast-tile village-guide-arrow" role="img" aria-label={label}>
      <canvas ref={canvas} />
    </span>
  );
}

function ToastCard({ toast }) {
  const card = useRef(null);
  // A toast that moves to another page keeps burning from where it was.
  useLayoutEffect(() => {
    card.current.style.setProperty("--toast-elapsed", `${Date.now() - toast.born}ms`);
  }, [toast.born]);
  return (
    <li ref={card} role={toast.status === "error" ? "alert" : undefined}
      className={[
        "village-toast", `village-toast--${toast.status}`,
        toast.settled ? "" : "is-new", toast.leaving ? "is-leaving" : "",
        toast.heading ? `is-${toast.heading}` : "",
      ].filter(Boolean).join(" ")}
      style={toast.duration ? { "--toast-ms": `${toast.duration}ms` } : undefined}
      onClick={() => dismissToast(toast.id)}>
      {toast.status === "guide"
        ? <GuideArrow heading={toast.heading} label={toast.headingLabel} />
        : <span className="village-toast-tile"><ToastIcon status={toast.status} /></span>}
      <span className="village-toast-text">
        {toast.title && <strong>{toast.title}</strong>}
        {toast.description && <span>{toast.description}</span>}
      </span>
      {toast.duration ? <i className="village-toast-fuse" aria-hidden="true" /> : null}
    </li>
  );
}

// Toasts as HUD plates: a status tile with its pixel glyph, the message on
// the dark plate, and a gold fuse that burns down until it goes. A tap
// dismisses one early. inPage: shown inside an open codex page (a top-layer
// dialog). Otherwise they go on the page body, over the village and over
// Chakra's modals (settings), while no codex page is open.
export default function VillageToasts({ inPage = false }) {
  const { toasts, pages } = useSyncExternalStore(subscribeToasts, toastSnapshot);
  if (!inPage && pages > 0) return null;
  const list = (
    <ol className={`village-toasts${inPage ? "" : " village-toasts--screen"}`} aria-live="polite">
      {toasts.map((toast) => <ToastCard key={toast.id} toast={toast} />)}
    </ol>
  );
  return inPage ? list : createPortal(list, document.body);
}
