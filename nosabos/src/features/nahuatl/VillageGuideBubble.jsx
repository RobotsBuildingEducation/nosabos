import { useEffect, useRef } from "react";
import { guideIcons } from "./villageIcons.js";

// The quest helper's arrow, marching the way to go (mirrored for left), or
// bobbing down for "right here".
function GuideArrow({ heading }) {
  const canvas = useRef(null);
  const here = heading === "here";
  useEffect(() => {
    (here ? guideIcons.here : guideIcons.right)(canvas.current);
  }, [here]);
  return (
    <span className="village-guide-tile" aria-hidden="true">
      <canvas ref={canvas} />
    </span>
  );
}

// "Drag to move": a thumb's dot gliding side to side in a little track.
function DragGlyph() {
  return (
    <span className="village-guide-tile village-guide-drag" aria-hidden="true">
      <i />
    </span>
  );
}

// The quest helper as a speech bubble over the dog's head: what to do next,
// with an arrow for which way. The scene keeps `anchorRef` over his head as
// the camera moves (and hides it while the page turns). `bubble` is null when
// there's nothing to say; the last words stay up while it fades. Up on a
// timer (`bubble.fuse`: { ms, at }), a gold fuse burns down along its foot,
// like the toasts'.
export default function VillageGuideBubble({ anchorRef, bubble }) {
  const last = useRef(bubble);
  if (bubble) last.current = bubble;
  const shown = last.current;
  const fuse = shown?.fuse;
  return (
    <div ref={anchorRef} hidden className="village-dog-guide">
      <div className={[
        "village-guide-bubble", bubble ? "is-shown" : "", shown?.heading ? `is-${shown.heading}` : "",
        fuse ? "has-fuse" : "",
      ].filter(Boolean).join(" ")} role="status" aria-live="polite">
        {shown && (
          <>
            {shown.kind === "move" ? <DragGlyph /> : <GuideArrow heading={shown.heading} />}
            <span className="village-guide-text" dir="auto">
              <strong>{shown.text}</strong>
              {shown.sub && <span>{shown.sub}</span>}
            </span>
            {/* A new timer lights a new fuse. */}
            {fuse && <i key={fuse.at} className="village-guide-fuse" aria-hidden="true"
              style={{ "--fuse-ms": `${fuse.ms}ms` }} />}
          </>
        )}
      </div>
    </div>
  );
}

// Over a person or a way out: a gold arrow bobbing down at it, with words
// ("Tap the portal") when the helper is asking for that tap. `next`: it's
// the way the helper is pointing.
export function TapCue({ label, next = false }) {
  const canvas = useRef(null);
  useEffect(() => {
    guideIcons.here(canvas.current);
  }, []);
  return (
    <span className={`village-tap-cue${next || label ? " is-next" : ""}`} aria-hidden="true">
      {label && <span className="village-tap-label" dir="auto">{label}</span>}
      <canvas ref={canvas} />
    </span>
  );
}

// Over someone the next step needs a word with.
export function QuestMark() {
  return <span className="village-quest-mark" aria-hidden="true">?</span>;
}
