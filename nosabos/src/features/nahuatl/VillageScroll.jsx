import { useLayoutEffect, useRef } from "react";

// A codex page: gesso over hide, framed in red, with native dialog focus and
// keyboard handling. The frame and folded leaves are drawn in CSS.
export default function VillageScroll({
  children,
  label,
  onClose,
  closeOnBackdropClick = false,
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
    return () => dialog.close();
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
      <div className="codex">
        <div className="codex-paper">{children}</div>
      </div>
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
