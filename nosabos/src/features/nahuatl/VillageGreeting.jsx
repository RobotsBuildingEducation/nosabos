import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import VillageScroll from "./VillageScroll.jsx";
import LoadingEllipsis from "../../components/LoadingEllipsis.jsx";
import { paintCodexIcon } from "./villageIcons.js";
import { playOfrenda } from "./villageOfrenda.js";

// A line whose voice hasn't started after this long shows its subtitle
// without it, and the dialogue carries on.
const VOICE_WAIT_MS = 25_000;
// Coming back to the page after being away longer than this closes the
// dialogue. A dialogue that's playing never closes on its own.
const AWAY_MS = 15_000;

// Minimum on-screen reading time, scaled to text length (including any
// Nahuatl quote above a translation) so longer lines stay readable even when
// audio is muted or unavailable.
function readingDuration(line) {
  const chars = line.text.length
    + (line.gloss ? Math.round(line.gloss.length * 0.4) : 0)
    + (line.quote ? Math.round(line.quote.length * 0.5) : 0);
  return Math.max(line.minimumMs ?? 1800, Math.min(8000, 1200 + chars * 55));
}

function Ofrenda({ line, nextLabel, advance }) {
  const canvas = useRef(null);
  useLayoutEffect(() => playOfrenda(canvas.current), []);
  return (
    <div className="village-ofrenda">
      <div className="village-ofrenda-view">
        <canvas ref={canvas} className="is-smooth" role="img" aria-label={line.ofrendaAlt} />
      </div>
      <div className="village-ofrenda-caption">
        <div aria-live="polite">
          <p className="codex-kicker" dir="auto">{line.speaker}</p>
          <p lang={line.lang} dir="auto">{line.text}</p>
        </div>
        <button type="button" autoFocus onClick={advance}>
          {nextLabel} <ChevronRight size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function SpeakerPortrait({ kind, mood }) {
  const canvas = useRef(null);

  useEffect(() => {
    paintCodexIcon(canvas.current, kind, false, mood);
  }, [kind, mood]);

  return <canvas ref={canvas} className="village-speaker-portrait" aria-hidden="true" />;
}

// Players can answer for themselves before hearing Weyitatah's reply.
function HungerAnswer({ words }) {
  const [answer, setAnswer] = useState(null);
  const options = [
    ["Kena", words.yes, "Kena, niapismiki.", words.imHungry],
    ["Axkanaj", words.no, "Axkanaj niapismiki.", words.notHungry],
  ];
  return (
    <section className="village-promise">
      <strong>{words.yourAnswer}</strong>
      <p>{words.areYouHungry}</p>
      <div className="village-promise-pieces village-hunger-options">
        {options.map(([word, meaning], i) => (
          <button type="button" key={word} className="codex-action" aria-pressed={answer === i}
            onClick={() => setAnswer(i)}>
            <bdi lang="nah">{word}</bdi> · {meaning}
          </button>
        ))}
      </div>
      {answer !== null && (
        <p role="status"><bdi lang="nah">{options[answer][2]}</bdi> {options[answer][3]}</p>
      )}
    </section>
  );
}

function PromisePractice({ practice, back }) {
  const [parts, setParts] = useState([]);
  const value = parts.join("");
  const wrong = !practice.answer.startsWith(value);
  const correct = value === practice.answer;
  return (
    <section className="village-promise">
      <strong>{practice.title}</strong>
      <p>{practice.meaning}</p>
      <p dir="ltr" lang="nah" aria-live="polite">{practice.command} → {value || "…"}</p>
      <div dir="ltr" className="village-promise-pieces">
        {practice.pieces.map((piece) => (
          <button type="button" lang="nah" key={piece} className="codex-action"
            disabled={wrong || correct || parts.includes(piece)} onClick={() => setParts([...parts, piece])}>
            {piece}
          </button>
        ))}
        <button type="button" className="village-back" disabled={!parts.length}
          aria-label={back} onClick={() => setParts(parts.slice(0, -1))}>↶</button>
      </div>
      <div role="status" className={correct ? "is-correct" : "is-wrong"}>
        {correct && practice.right}
        {wrong && (parts[0] === "xi" ? practice.subjectHint : practice.futureHint)}
      </div>
    </section>
  );
}

// onLine(line, coversScene) follows the voice or silent subtitle, after loading.
export default function VillageGreeting({ lines, locale, voice, player, copy, onFinish, onClose, onLine }) {
  const [index, setIndex] = useState(0);
  const [visibleIndex, setVisibleIndex] = useState(-1);
  const activeTurn = useRef(null);
  const finished = useRef(false);
  const line = lines[index];
  const visible = index === visibleIndex;
  const showOfrenda = Boolean(visible && line.ofrendaAlt);
  const lastLine = index === lines.length - 1;
  const nextLabel = copy?.next || "Continue";

  const close = useCallback(() => {
    activeTurn.current?.abort();
    onClose();
  }, [onClose]);

  const advance = useCallback(() => {
    activeTurn.current?.abort();
    if (lastLine) {
      if (finished.current) return;
      finished.current = true;
      onFinish();
    } else {
      setIndex(index + 1);
    }
  }, [index, lastLine, onFinish]);

  useEffect(() => {
    let hiddenAt = 0;
    function visibility() {
      if (document.hidden) {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) close();
      hiddenAt = 0;
    }
    window.addEventListener("pagehide", close);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pagehide", close);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [close]);

  // A gesture starts with the voice (or its silent subtitle), after loading.
  useEffect(() => {
    if (visible) onLine?.(line, showOfrenda);
  }, [line, visible, showOfrenda, onLine]);

  useEffect(() => {
    const request = new AbortController();
    activeTurn.current = request;
    // The voice can be given up on without ending the turn.
    const speaking = new AbortController();
    request.signal.addEventListener("abort", () => speaking.abort(), { once: true });
    let readingTimer;
    let finishReading;
    const readable = new Promise((resolve) => { finishReading = resolve; });

    function reveal() {
      if (request.signal.aborted || readingTimer !== undefined) return;
      setVisibleIndex(index);
      readingTimer = window.setTimeout(finishReading, readingDuration(line));
    }

    // The next line is fetched (or recorded) while this one plays.
    if (!lastLine) player?.prepare?.(lines[index + 1], voice);
    const voiceWait = window.setTimeout(() => {
      if (readingTimer === undefined) speaking.abort();
    }, VOICE_WAIT_MS);

    // Audio can arrive before the turn completes. Keep the subtitle visible
    // for at least the reading time, including when speech is unavailable.
    const playback = Promise.resolve(player?.speak(line, voice, speaking.signal, reveal)).finally(reveal);
    void Promise.allSettled([readable, playback]).then(() => {
      if (request.signal.aborted || line.hold) return;
      if (lastLine) {
        if (finished.current) return;
        finished.current = true;
        onFinish();
      } else {
        setIndex(index + 1);
      }
    });
    return () => {
      request.abort();
      window.clearTimeout(readingTimer);
      window.clearTimeout(voiceWait);
      finishReading();
    };
  }, [index, lastLine, line, lines, onFinish, player, voice]);

  if (showOfrenda) {
    return (
      <VillageScroll label={line.speaker} dir={locale.pageDirection} className="village-scroll--ofrenda" unframed onClose={close}>
        <Ofrenda line={line} nextLabel={nextLabel} advance={advance} />
      </VillageScroll>
    );
  }

  return (
    <VillageScroll label={line.speaker} dir={locale.pageDirection} className={line.practice || line.answer ? "village-scroll--practice" : "village-scroll--under-hud"} tone="jade"
      closeOnBackdropClick onClose={close}>
      <div className="village-talk">
        <SpeakerPortrait kind={line.portrait} mood={visible ? line.mood : undefined} />
        <div className="village-talk-copy">
          <p className="codex-kicker" dir="auto">{line.speaker}</p>
          {line.quote && <p className="village-quote" lang="nah" dir="ltr">{line.quote}</p>}
          {!visible && <LoadingEllipsis language={locale.language} />}
          <div aria-live="polite">
            {visible && (line.lang
              ? <p className="village-spoken village-spoken--support" lang={line.lang} dir="auto">{line.text}</p>
              : <p className="village-spoken" lang="nah" dir="ltr">{line.text}</p>)}
            {visible && line.gloss && <p className="village-gloss" dir="auto">{line.gloss}</p>}
          </div>
          {visible && line.answer && <HungerAnswer words={line.answer} />}
          {visible && line.practice && <PromisePractice practice={line.practice} back={copy.back} />}
          {visible && (
            <div className="village-talk-actions">
              <button type="button" className="codex-action village-talk-next" onClick={advance}>
                {nextLabel}
              </button>
            </div>
          )}
        </div>
      </div>
    </VillageScroll>
  );
}
