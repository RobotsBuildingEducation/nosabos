import { useContext, useEffect, useRef, useState } from "react";
import { listenIcon, paintCodexIcon } from "./villageIcons.js";
import { VillageSayContext } from "./villageSayContext.js";

// One example at a time: starting another stops the one playing.
let playing = null;

// A megaphone beside a line a character says in a quest, so the player can
// hear it again in a lesson. It plays that line's own recording (one per
// line, already heard in the quest), never a separate one.
export default function SayButton({ line }) {
  const speech = useContext(VillageSayContext);
  const canvas = useRef(null);
  const request = useRef(null);
  const [state, setState] = useState("idle");

  useEffect(() => {
    if (canvas.current) listenIcon(canvas.current);
  }, [speech]);
  useEffect(() => () => request.current?.abort(), []);
  if (!speech) return null;

  async function play() {
    const player = speech.getPlayer();
    if (!player) return;
    playing?.abort();
    const controller = new AbortController();
    playing = controller;
    request.current = controller;
    setState("loading");
    player.unlock();
    try {
      await player.speak(line, speech.voice, controller.signal, () => setState("playing"));
    } catch {
      // Stopped by another example, or the voice couldn't be reached.
    }
    if (request.current === controller) setState("idle");
    if (playing === controller) playing = null;
  }

  return (
    <button type="button" className={`village-say is-${state}`} onClick={play}
      aria-label={`${speech.label}: ${line.text}`} title={speech.label} aria-busy={state === "loading"}>
      <canvas ref={canvas} aria-hidden="true" />
    </button>
  );
}

// The speaker's portrait, as it appears in the dialogue box.
function Portrait({ kind }) {
  const canvas = useRef(null);
  useEffect(() => {
    paintCodexIcon(canvas.current, kind, false);
  }, [kind]);
  return <canvas ref={canvas} className="village-speaker-portrait" aria-hidden="true" />;
}

// Every line said in a quest, in order: who says it (their portrait and
// name), the line with its megaphone, and what it means. Opens each lesson.
export function QuestLines({ title, lines }) {
  return (
    <section className="village-note-section">
      <h3>{title}</h3>
      <ul className="village-note-patterns village-quest-lines">
        {lines.map(({ line, meaning }) => (
          <li key={`${line.speaker}:${line.text}`}>
            <Portrait kind={line.portrait} />
            <div className="village-quest-line">
              <small className="codex-kicker">{line.speaker}</small>
              <b lang="nah" dir="ltr">{line.text}<SayButton line={line} /></b>
              <span>{meaning}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
