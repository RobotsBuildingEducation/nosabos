import { useCallback, useEffect, useRef, useState } from "react";
import VillageScroll from "./VillageScroll.jsx";
import LoadingEllipsis from "../../components/LoadingEllipsis.jsx";
import { paintCodexIcon } from "./villageIcons.js";

// A line whose voice hasn't started after this long shows its subtitle
// without it, and the dialogue carries on.
const VOICE_WAIT_MS = 25_000;
// Coming back to the page after being away longer than this closes the
// dialogue. A dialogue that's playing never closes on its own.
const AWAY_MS = 15_000;

function SpeakerPortrait({ kind }) {
  const canvas = useRef(null);

  useEffect(() => {
    paintCodexIcon(canvas.current, kind, false);
  }, [kind]);

  return <canvas ref={canvas} className="village-speaker-portrait" aria-hidden="true" />;
}

// onLine(line) hears each line as it starts (a speaker's face follows it).
export default function VillageGreeting({ lines, locale, voice, player, onFinish, onClose, onLine }) {
  const [index, setIndex] = useState(0);
  const [visibleIndex, setVisibleIndex] = useState(-1);
  const activeTurn = useRef(null);
  const line = lines[index];
  const lastLine = index === lines.length - 1;

  const close = useCallback(() => {
    activeTurn.current?.abort();
    onClose();
  }, [onClose]);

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
      readingTimer = window.setTimeout(finishReading, line.text.length > 20 ? 1700 : 1200);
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
      if (request.signal.aborted) return;
      if (lastLine) onFinish();
      else setIndex(index + 1);
    });
    return () => {
      request.abort();
      window.clearTimeout(readingTimer);
      window.clearTimeout(voiceWait);
      finishReading();
    };
  }, [index, lastLine, line, lines, onFinish, player, voice]);

  const visible = index === visibleIndex;
  return (
    <VillageScroll label={line.speaker} dir={locale.pageDirection} className="village-scroll--under-hud" tone="jade"
      closeOnBackdropClick onClose={close}>
      <div className="village-talk">
        <SpeakerPortrait kind={line.portrait} />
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
        </div>
      </div>
    </VillageScroll>
  );
}
