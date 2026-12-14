import { useLayoutEffect, useRef } from "react";
import VillageToasts from "./VillageToasts.jsx";
import { holdToasts } from "./villageToasts.js";

// A codex page: gesso over hide, framed in red, with native dialog focus and
// keyboard handling. The frame and folded leaves are drawn in CSS.
export default function VillageScroll({
  children,
  label,
  onClose,
  closeOnBackdropClick = false,
  unframed = false,
  className = "",
  // The trim's color: "jade" for dialogue, "gold" for lessons and quests,
  // "crimson" for the HUD's own pages.
  tone = "crimson",
  dir,
}) {
  const scroll = useRef(null);

  useLayoutEffect(() => {
    const dialog = scroll.current;
    dialog.showModal();
    dialog.querySelector("[data-scroll-focus]")?.focus({ preventScroll: true });
    // The page sits in the top layer, so its toasts have to be shown inside it.
    const release = holdToasts();
    return () => {
      release();
      dialog.close();
    };
  }, []);

  return (
    <dialog ref={scroll} className={`village-scroll codex-tone--${tone} ${className}`} aria-label={label} dir={dir}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
      onClick={closeOnBackdropClick ? (event) => {
        if (event.target === event.currentTarget) onClose?.();
      } : undefined}>
      {unframed ? children : (
        <div className="codex">
          <div className="codex-paper">{children}</div>
        </div>
      )}
      <VillageToasts inPage />
    </dialog>
  );
}

export function ScrollClose({ label, onClose }) {
  return (
    <button type="button" className="codex-close" aria-label={label} onClick={onClose}>
      <span aria-hidden="true">×</span>
    </button>
  );
}
