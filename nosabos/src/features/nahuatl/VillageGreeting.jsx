import { useCallback, useEffect, useRef, useState } from "react";
import VillageScroll from "./VillageScroll.jsx";
import LoadingEllipsis from "../../components/LoadingEllipsis.jsx";
import { listenIcon, paintCodexIcon } from "./villageIcons.js";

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
  return Math.max(1800, Math.min(8000, 1200 + chars * 55));
}

function SpeakerPortrait({ kind }) {
  const canvas = useRef(null);

  useEffect(() => {
    paintCodexIcon(canvas.current, kind, false);
  }, [kind]);

  return <canvas ref={canvas} className="village-speaker-portrait" aria-hidden="true" />;
}

function ListenGlyph() {
  const canvas = useRef(null);

  useEffect(() => {
    if (canvas.current) listenIcon(canvas.current);
  }, []);

  return <canvas ref={canvas} aria-hidden="true" />;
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

// onLine(line) hears each line as it starts (a speaker's face follows it).
export default function VillageGreeting({ lines, locale, voice, player, copy, onFinish, onClose, onLine }) {
  const [index, setIndex] = useState(0);
  const [visibleIndex, setVisibleIndex] = useState(-1);
  const [replayState, setReplayState] = useState("idle");
  const activeTurn = useRef(null);
  const replayRequest = useRef(null);
  const held = useRef(false);
  const finished = useRef(false);
  const line = lines[index];
  const lastLine = index === lines.length - 1;
  const listenLabel = copy?.listen || "Listen";
  const nextLabel = copy?.next || "Continue";

  const close = useCallback(() => {
    activeTurn.current?.abort();
    replayRequest.current?.abort();
    onClose();
  }, [onClose]);

  const advance = useCallback(() => {
    activeTurn.current?.abort();
    replayRequest.current?.abort();
    held.current = false;
    setReplayState("idle");
    if (lastLine) {
      if (finished.current) return;
      finished.current = true;
      onFinish();
    } else {
      setIndex(index + 1);
    }
  }, [index, lastLine, onFinish]);

  const [playingQuote, setPlayingQuote] = useState(false);
  const replay = useCallback(async (spokenLine) => {
    setPlayingQuote(spokenLine === line.quoteVoice);
    if (!player) return;
    held.current = true;
    activeTurn.current?.abort();
    replayRequest.current?.abort();
    const controller = new AbortController();
    replayRequest.current = controller;
    setReplayState("loading");
    player.unlock?.();
    try {
      await player.speak(spokenLine, voice, controller.signal, () => setReplayState("playing"));
    } catch {
      // Stopped by Continue, close, or another replay.
    }
    if (replayRequest.current === controller) {
      replayRequest.current = null;
      setReplayState("idle");
    }
  }, [line, player, voice]);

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

  useEffect(() => {
    onLine?.(line);
  }, [line, onLine]);

  useEffect(() => {
    held.current = false;
    replayRequest.current?.abort();
    replayRequest.current = null;
    setReplayState("idle");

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
      if (request.signal.aborted || held.current || line.hold) return;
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
      replayRequest.current?.abort();
      window.clearTimeout(readingTimer);
      window.clearTimeout(voiceWait);
      finishReading();
    };
  }, [index, lastLine, line, lines, onFinish, player, voice]);

  const visible = index === visibleIndex;
  return (
    <VillageScroll label={line.speaker} dir={locale.pageDirection} className={line.practice || line.answer ? "village-scroll--practice" : "village-scroll--under-hud"} tone="jade"
      closeOnBackdropClick onClose={close}>
      <div className="village-talk">
        <SpeakerPortrait kind={line.portrait} />
        <div className="village-talk-copy">
          <p className="codex-kicker" dir="auto">{line.speaker}</p>
          {line.quote && (
            <p className="village-quote" lang="nah" dir="ltr">
              {line.quote}
              {visible && player && line.quoteVoice && (
                <button type="button" className={"village-say is-" + (playingQuote ? replayState : "idle")}
                  onClick={() => replay(line.quoteVoice)} aria-label={listenLabel + " · " + line.quote}
                  title={listenLabel} aria-busy={playingQuote && replayState === "loading"}>
                  <ListenGlyph />
                </button>
              )}
            </p>
          )}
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
              {player && (
                <button type="button" className={`village-say is-${playingQuote ? "idle" : replayState}`} onClick={() => replay(line)}
                  aria-label={`${listenLabel}: ${line.text}`} title={listenLabel} aria-busy={!playingQuote && replayState === "loading"}>
                  <ListenGlyph />
                </button>
              )}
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
