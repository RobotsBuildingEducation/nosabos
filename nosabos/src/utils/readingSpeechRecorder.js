import { createAnswerListener, openAnswerMic, speechError } from "./spokenAnswer.js";

// Reading a whole paragraph aloud, on Gemini. The learner stops it by hand, so
// it keeps recording through their pauses. Each pause sends the part before it
// to be written down, which is how the text appears while they read.
const PART_PAUSE_MS = 700;
const LONGEST_PART_MS = 15000;
const LIMIT_MS = 180000;

export function createReadingSpeechRecorder({
  // Gives the text of one part: (chunks) => Promise<string>
  transcribe,
  openMic = openAnswerMic,
  onTranscript,
  onState,
  onError,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
}) {
  let current = null;
  let disposed = false;
  const state = (value) => {
    if (!disposed) onState?.(value);
  };
  const newPart = () =>
    createAnswerListener({ pauseMs: PART_PAUSE_MS, maxMs: LONGEST_PART_MS });
  const textOf = (session) => session.parts.filter(Boolean).join(" ");

  function end(session) {
    if (current !== session) return false;
    current = null;
    clearTimer(session.limit);
    session.mic.close();
    state("idle");
    return true;
  }

  function fail(session, error) {
    if (end(session) && !disposed) onError?.(error);
  }

  async function write(session, chunks) {
    const place = session.parts.push("") - 1;
    session.waiting += 1;
    let text;
    try {
      // A paragraph shouldn't be lost to one bad moment.
      text = await transcribe(chunks).catch(() => transcribe(chunks));
    } catch (error) {
      fail(session, speechError("transcription-failed", error?.message));
      return;
    }
    if (current !== session) return;
    session.waiting -= 1;
    session.parts[place] = text;
    if (text) onTranscript?.(textOf(session));
    settle(session);
  }

  // Stopped, and everything that was sent has come back
  function settle(session) {
    if (!session.stopping || session.waiting) return;
    if (textOf(session)) end(session);
    else fail(session, speechError("no-speech", "No speech was captured."));
  }

  function hear(session, pcm) {
    if (current !== session || session.stopping) return;
    const now = session.listener.hear(pcm);
    if (now === "nothing") stop();
    if (now !== "over") return;
    const { part, rest } = session.listener.split();
    session.listener = newPart();
    rest.forEach((chunk) => session.listener.hear(chunk));
    void write(session, part);
  }

  function stop() {
    const session = current;
    if (!session || session.stopping) return;
    // Stopping before the microphone opened is a change of mind.
    if (!session.open) {
      end(session);
      return;
    }
    session.stopping = true;
    state("stopping");
    session.mic.close();
    if (session.listener.heardAnything()) void write(session, session.listener.recording());
    else settle(session);
  }

  function cancel() {
    if (current) end(current);
  }

  return {
    async start() {
      if (disposed) return;
      cancel();
      const session = { parts: [], waiting: 0, listener: newPart() };
      current = session;
      session.mic = openMic((pcm) => hear(session, pcm));
      session.limit = setTimer(stop, LIMIT_MS);
      state("listening");
      try {
        session.open = await session.mic.ready;
      } catch (error) {
        fail(session, error);
      }
    },
    stop,
    cancel,
    dispose() {
      disposed = true;
      cancel();
    },
  };
}
