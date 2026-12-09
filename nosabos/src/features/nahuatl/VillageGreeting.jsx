import { useCallback, useEffect, useRef, useState } from "react";
import VillageScroll from "./VillageScroll.jsx";
import LoadingEllipsis from "../../components/LoadingEllipsis.jsx";
import { paintCodexIcon } from "./villageIcons.js";

const DIALOGUE_IDLE_MS = 15_000;

function SpeakerPortrait({ kind }) {
  const canvas = useRef(null);

  useEffect(() => {
    paintCodexIcon(canvas.current, kind, false);
  }, [kind]);

  return <canvas ref={canvas} className="village-speaker-portrait" aria-hidden="true" />;
}

export default function VillageGreeting({ lines, locale, voice, player, onFinish, onClose }) {
  const [index, setIndex] = useState(0);
  const [visibleIndex, setVisibleIndex] = useState(-1);
  const activeTurn = useRef(null);
  const idleDeadline = useRef(0);
  const line = lines[index];
  const lastLine = index === lines.length - 1;

  const close = useCallback(() => {
    activeTurn.current?.abort();
    onClose();
  }, [onClose]);

  const closeIfIdle = useCallback(() => {
    if (Date.now() < idleDeadline.current) return false;
    close();
    return true;
  }, [close]);

  useEffect(() => {
    let timeout;

    function recordActivity(event) {
      if (event?.repeat || (event && closeIfIdle())) return;
      idleDeadline.current = Date.now() + DIALOGUE_IDLE_MS;
      window.clearTimeout(timeout);
      timeout = window.setTimeout(close, DIALOGUE_IDLE_MS);
    }

    recordActivity();
    window.addEventListener("pointerdown", recordActivity);
    window.addEventListener("keydown", recordActivity);
    window.addEventListener("pagehide", close);
    document.addEventListener("visibilitychange", closeIfIdle);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("pointerdown", recordActivity);
      window.removeEventListener("keydown", recordActivity);
      window.removeEventListener("pagehide", close);
      document.removeEventListener("visibilitychange", closeIfIdle);
    };
  }, [close, closeIfIdle]);

  useEffect(() => {
    const request = new AbortController();
    activeTurn.current = request;
    let readingTimer;
    let finishReading;
    const readable = new Promise((resolve) => { finishReading = resolve; });

    function reveal() {
      if (request.signal.aborted || readingTimer !== undefined) return;
      setVisibleIndex(index);
      readingTimer = window.setTimeout(finishReading, line.text.length > 20 ? 1700 : 1200);
    }

    // Audio can arrive before the turn completes. Keep the subtitle visible
    // for at least the reading time, including when speech is unavailable.
    const playback = Promise.resolve(player?.speak(line, voice, request.signal, reveal)).finally(reveal);
    void Promise.allSettled([readable, playback]).then(() => {
      if (request.signal.aborted || closeIfIdle()) return;
      if (lastLine) onFinish();
      else setIndex(index + 1);
    });
    return () => {
      request.abort();
      window.clearTimeout(readingTimer);
      finishReading();
    };
  }, [closeIfIdle, index, lastLine, line, onFinish, player, voice]);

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
          </div>
        </div>
      </div>
    </VillageScroll>
  );
}
