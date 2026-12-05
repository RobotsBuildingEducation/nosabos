import { useLayoutEffect, useRef } from "react";

// A codex page: gesso over hide, framed in red, with native dialog focus and
// keyboard handling. The frame and folded leaves are drawn in CSS.
export default function VillageScroll({ children, label, onClose, className = "", dir }) {
  const scroll = useRef(null);

  useLayoutEffect(() => {
    const dialog = scroll.current;
    dialog.showModal();
    dialog.querySelector("[data-scroll-focus]")?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={scroll} className={`village-scroll ${className}`} aria-label={label} dir={dir}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}>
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
