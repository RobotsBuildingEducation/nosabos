import { useEffect, useRef, useState } from "react";

// The end of a day in the story, between Act 2's notes. The sun goes down
// over the scene and night covers it; the note just brought home comes up
// out of the dark like a chapter heading ("2 · The nixtamal"), then
// "3 months later…"; then the night lifts on Huitzilin's landing, where the dog
// waits with her for the next one. `onCovered` runs once the screen is
// dark (the move happens unseen), `onDone` once the night has lifted.
// A tap or key past the dusk lifts it early.
const DUSK_MS = 1500;
const CARD_MS = 3800;
const DAWN_MS = 1200;
const QUICK_MS = 450;

const reducedMotion = () => typeof window !== "undefined"
  && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function VillageLater({ chapter, text, dir, onCovered, onDone }) {
  const [phase, setPhase] = useState("day");
  const calls = useRef({ onCovered, onDone });
  calls.current = { onCovered, onDone };
  const quick = useRef(reducedMotion());
  const dusk = quick.current ? QUICK_MS : DUSK_MS;
  const dawn = quick.current ? QUICK_MS : DAWN_MS;

  useEffect(() => {
    const frame = requestAnimationFrame(() => setPhase("dusk"));
    const timer = window.setTimeout(() => {
      calls.current.onCovered?.();
      setPhase("night");
    }, dusk);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [dusk]);

  useEffect(() => {
    if (phase === "night") {
      const timer = window.setTimeout(() => setPhase("dawn"), CARD_MS);
      return () => window.clearTimeout(timer);
    }
    if (phase === "dawn") {
      const timer = window.setTimeout(() => calls.current.onDone?.(), dawn);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [dawn, phase]);

  // Past the dusk, a tap or a key lifts the night early.
  useEffect(() => {
    if (phase !== "night") return undefined;
    function key(event) {
      if (["Enter", " ", "Escape"].includes(event.key)) {
        event.preventDefault();
        setPhase("dawn");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [phase]);

  return (
    <div className="village-later" data-phase={phase} data-quick={quick.current || undefined}
      style={{ "--later-dusk": `${dusk}ms`, "--later-dawn": `${dawn}ms` }}
      onClick={() => phase === "night" && setPhase("dawn")}>
      <div className="village-later-sunset" aria-hidden="true" />
      <div className="village-later-night" aria-hidden="true" />
      <div className="village-later-card" role="status" aria-live="polite">
        {chapter && <p className="village-later-chapter" dir={dir}>{chapter}</p>}
        <span className="village-later-rule" aria-hidden="true"><i /></span>
        <p className="village-later-text" dir={dir}>{text}</p>
      </div>
    </div>
  );
}
