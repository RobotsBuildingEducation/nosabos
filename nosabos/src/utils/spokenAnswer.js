// What a learner says out loud, from microphone to text, on Gemini. Every
// exercise, the game and Reading record through this file.
//
// The recording is cut on this device and sent once, so there is no call to
// connect first. The end of an answer is found by comparing the room with the
// speaker's own voice, not with silence: a TV that is quieter than the learner
// no longer keeps the microphone open.
import { getPcm16DurationMs, getPcm16Rms, openMicPcm, toBase64 } from "./geminiLiveBridge.js";
import { reportMicAccessFailure, requestMicrophone } from "./micAccess.js";

const SAMPLE_RATE = 16000;
// Quieter than this is an empty room, whatever else was heard.
const EMPTY_ROOM = 0.0025;
const KEEP_BEFORE_MS = 500;
const AUDIO_START_MS = 3000;

export function speechError(code, message) {
  const error = new Error(message || code);
  error.code = code;
  return error;
}

export const canRecordSpeech = () =>
  typeof window !== "undefined" &&
  Boolean(window.AudioContext || window.webkitAudioContext) &&
  typeof AudioWorkletNode !== "undefined" &&
  Boolean(navigator.mediaDevices?.getUserMedia);

/**
 * Opens the microphone. Call it during the learner's tap, or phones keep it
 * suspended. `ready` resolves once sound arrives (false if it was closed
 * first) and rejects with a coded error; close() is safe at any time.
 */
export function openAnswerMic(onPcm) {
  const mic = { stream: null, close };
  let closed = false;
  let context = null;
  let disconnect = null;

  function close() {
    if (closed) return;
    closed = true;
    disconnect?.();
    mic.stream?.getTracks().forEach((track) => track.stop());
    context?.close?.().catch?.(() => {});
  }

  async function open() {
    if (!canRecordSpeech()) {
      const error = speechError("no-media", "Recording is not supported in this browser.");
      error.micErrorName = "NotSupportedError";
      reportMicAccessFailure(error);
      throw error;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    context = new Context();
    // A "playback" session (set when speech is unlocked) makes mobile Safari
    // refuse the microphone.
    try {
      if (navigator.audioSession) navigator.audioSession.type = "play-and-talk";
    } catch {
      // Best-effort; the microphone request reports real failures.
    }
    const stream = await requestMicrophone({
      // Automatic gain would turn the TV up as soon as the learner stops.
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
    }).catch((error) => {
      const denied = speechError("mic-denied", error?.message || "microphone access denied");
      // Keep the real cause so screens can tell the mic-help modal is up.
      denied.micErrorName = error?.name;
      denied.micAccessKind = error?.micAccessKind || null;
      throw denied;
    });
    mic.stream = stream;
    if (closed) {
      stream.getTracks().forEach((track) => track.stop());
      return false;
    }
    if (context.state !== "running") {
      await Promise.race([
        context.resume(),
        new Promise((resolve) => setTimeout(resolve, AUDIO_START_MS)),
      ]);
      if (!closed && context.state !== "running") throw new Error("The recorder did not start.");
    }
    if (closed) return false;
    const stopReading = await openMicPcm(context, stream, (pcm) => {
      if (!closed) onPcm(pcm);
    });
    if (closed) {
      stopReading();
      return false;
    }
    disconnect = stopReading;
    return true;
  }

  mic.ready = open().catch((error) => {
    if (closed) return false;
    close();
    throw error?.code ? error : speechError("connection-failed", error?.message);
  });
  return mic;
}

// The third loudest chunk, so a tap or a knock doesn't count as a voice
const voiceLevel = (chunks) =>
  chunks.map(({ level }) => level).sort((a, b) => b - a)[2] ?? 0;
const averageLevel = (chunks) =>
  Math.sqrt(chunks.reduce((sum, { level }) => sum + level * level, 0) / chunks.length);

/**
 * Listens to microphone chunks and says when an answer is over.
 * hear() returns "listening", "over" (someone spoke, then stopped) or
 * "nothing" (time is up and nobody made a sound).
 */
export function createAnswerListener({
  // The room went quiet after the answer
  pauseMs = 1200,
  // Something quieter than the learner goes on: wait longer, in case it is
  // the learner thinking or trailing off
  noisyPauseMs = pauseMs + 1000,
  startMs = 15000,
  maxMs = 20000,
} = {}) {
  let chunks = [];
  let heardMs = 0;
  let sent = 0;

  // Compares the last stretch with the loudest voice before it.
  function dropped(ms, isLower) {
    let from = chunks.length;
    for (let total = 0; total < ms; total += chunks[from].ms) {
      if (from === 0) return false;
      from -= 1;
    }
    const voice = voiceLevel(chunks.slice(0, from));
    return voice >= EMPTY_ROOM && isLower(chunks.slice(from), voice);
  }

  return {
    hear(pcm) {
      const ms = getPcm16DurationMs(pcm);
      chunks.push({ pcm, ms, level: getPcm16Rms(pcm) });
      heardMs += ms;
      const quiet = dropped(pauseMs, (recent, voice) => {
        const limit = Math.max(EMPTY_ROOM / 2, voice * 0.12);
        // One chunk may stick out: a click, or a cup put down
        return recent.filter(({ level }) => level >= limit).length <= 1;
      });
      if (quiet) return "over";
      if (dropped(noisyPauseMs, (recent, voice) => averageLevel(recent) < voice * 0.33)) {
        return "over";
      }
      if (heardMs >= startMs && voiceLevel(chunks) < EMPTY_ROOM) return "nothing";
      return heardMs >= maxMs ? "over" : "listening";
    },
    // What was sent was only the room: forget it, but nothing said since.
    startOver() {
      let kept = 0;
      let from = sent;
      while (from > 0 && kept < KEEP_BEFORE_MS) kept += chunks[--from].ms;
      chunks = chunks.slice(from);
    },
    // For a long reading: gives the part up to the quietest moment just now,
    // and what came after it to start the next part with.
    split(withinMs = 2000) {
      let quietest = chunks.length - 1;
      let looked = 0;
      for (let i = chunks.length - 1; i > 0 && looked < withinMs; i -= 1) {
        if (chunks[i].level < chunks[quietest].level) quietest = i;
        looked += chunks[i].ms;
      }
      const all = chunks.map(({ pcm }) => pcm);
      return { part: all.slice(0, quietest + 1), rest: all.slice(quietest + 1) };
    },
    // Time is up: whatever was heard is the answer.
    isLast: () => heardMs >= maxMs,
    heardAnything: () => voiceLevel(chunks) >= EMPTY_ROOM,
    recording() {
      sent = chunks.length;
      return chunks.map(({ pcm }) => pcm);
    },
  };
}

/** The chunks as one WAV file, turned up when the microphone is quiet. */
export function buildAnswerWav(chunks) {
  const parts = chunks.map((chunk) => new Int16Array(chunk));
  const length = parts.reduce((total, part) => total + part.length, 0);
  let peak = 1;
  for (const part of parts) for (const sample of part) peak = Math.max(peak, Math.abs(sample));
  const gain = Math.max(1, Math.min(20, 29000 / peak));

  const wav = new DataView(new ArrayBuffer(44 + length * 2));
  const text = (at, value) => [...value].forEach((char, i) => wav.setUint8(at + i, char.charCodeAt(0)));
  text(0, "RIFF");
  wav.setUint32(4, 36 + length * 2, true);
  text(8, "WAVEfmt ");
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true); // PCM
  wav.setUint16(22, 1, true); // one channel
  wav.setUint32(24, SAMPLE_RATE, true);
  wav.setUint32(28, SAMPLE_RATE * 2, true);
  wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true);
  text(36, "data");
  wav.setUint32(40, length * 2, true);
  let at = 44;
  for (const part of parts) for (const sample of part) {
    wav.setInt16(at, Math.max(-32768, Math.min(32767, Math.round(sample * gain))), true);
    at += 2;
  }
  return wav.buffer;
}

export function buildAnswerPrompt({ language, supportLanguage = "", hint = "" }) {
  return [
    `A learner of ${language} is speaking out loud in a language app. Write down exactly what the learner says.`,
    "The learner is the person closest to the microphone. Leave out everyone else: a TV, music, or people further away.",
    `They should be speaking ${language}; use its normal writing system. If they clearly speak ${supportLanguage || "another language"} instead, write those words in ${supportLanguage || "that language"}.`,
    "Keep mistakes, missing words and wrong words as they were said. Never correct, complete, translate or answer them.",
    hint
      ? `They were asked to say "${hint}" and may say it wrong or say something else. Write what you hear, not what they were asked to say.`
      : "",
    'Leave "heard" empty if nobody close to the microphone says anything.',
  ]
    .filter(Boolean)
    .join("\n");
}

const ANSWER_SCHEMA = {
  type: "object",
  properties: { heard: { type: "string" } },
  required: ["heard"],
};

/** What the learner said, or "" when it was only the room. Throws if Gemini fails. */
export async function transcribeAnswer({ model, chunks, language, supportLanguage, hint }) {
  const result = await model.generateContent({
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType: "audio/wav", data: toBase64(buildAnswerWav(chunks)) } },
          { text: buildAnswerPrompt({ language, supportLanguage, hint }) },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: ANSWER_SCHEMA,
      temperature: 0,
      thinkingConfig: { thinkingBudget: 0 },
    },
  });
  const answer = JSON.parse(result.response.text());
  return String(answer?.heard || "").replace(/\s+/g, " ").trim();
}
