import { useEffect, useRef } from "react";
import { createTutorVoiceEnvelope, waveformRms } from "../utils/tutorVoiceEnvelope.js";

// Lightweight module-level pub/sub for live assistant speech (Tutor,
// Conversations, RealTimeTest, ProficiencyTest) so chrome indicators like the
// top-bar sound-wave icon can follow tutor speech with zero React re-renders.
const assistantSpeechSources = new Map();
const assistantSpeechListeners = new Set();
let nextAssistantSourceId = 1;

function notifyAssistantSpeechListeners() {
  assistantSpeechListeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore listener errors
    }
  });
}

export function getLiveAssistantSpeechSnapshot() {
  for (const source of assistantSpeechSources.values()) {
    if (source.active) {
      return {
        active: true,
        level: source.level,
        analyser: source.analyser,
      };
    }
  }
  return { active: false, level: 0, analyser: null };
}

export function subscribeLiveAssistantSpeech(listener) {
  if (typeof listener !== "function") return () => {};
  assistantSpeechListeners.add(listener);
  return () => {
    assistantSpeechListeners.delete(listener);
  };
}

/** Share one live, smoothed amplitude between the orb, border, and tutor atmosphere. */
export function useTutorVoiceLevel({
  enabled, state, microphoneEnabled = true,
  micAnalyserRef, micFloatBufRef, tutorAnalyserRef, tutorFloatBufRef,
}) {
  const levelRef = useRef(0);
  const sourceIdRef = useRef(null);
  if (sourceIdRef.current === null) {
    sourceIdRef.current = nextAssistantSourceId++;
  }

  useEffect(() => {
    const sourceId = sourceIdRef.current;
    levelRef.current = 0;
    const isAssistantSpeaking = Boolean(enabled && state === "speaking");

    if (!enabled || !["listening", "speaking"].includes(state)) {
      if (assistantSpeechSources.delete(sourceId)) {
        notifyAssistantSpeechListeners();
      }
      return;
    }

    const microphone = state === "listening";
    if (microphone && !microphoneEnabled) {
      if (assistantSpeechSources.delete(sourceId)) {
        notifyAssistantSpeechListeners();
      }
      return;
    }

    const analyserRef = microphone ? micAnalyserRef : tutorAnalyserRef;
    const bufferRef = microphone ? micFloatBufRef : tutorFloatBufRef;
    const envelope = createTutorVoiceEnvelope({ microphone });
    const sourceEntry = isAssistantSpeaking
      ? { active: true, level: 0, analyser: analyserRef?.current || null }
      : null;

    if (sourceEntry) {
      assistantSpeechSources.set(sourceId, sourceEntry);
      notifyAssistantSpeechListeners();
    } else if (assistantSpeechSources.delete(sourceId)) {
      notifyAssistantSpeechListeners();
    }

    let frame;
    let previousTime;
    let samples;

    const update = (now) => {
      const dt = previousTime == null ? 0 : now - previousTime;
      previousTime = now;
      let rms = 0;
      const analyser = analyserRef?.current;
      if (analyser && analyser.context?.state !== "suspended" && analyser.context?.state !== "closed") {
        try {
          samples = bufferRef?.current || samples;
          if (!samples || samples.length !== analyser.fftSize) samples = new Float32Array(analyser.fftSize);
          analyser.getFloatTimeDomainData(samples);
          rms = waveformRms(samples);
        } catch {
          // A disconnected audio graph settles back to silence.
        }
      }
      const nextLevel = envelope(rms, dt);
      levelRef.current = nextLevel;
      if (sourceEntry) {
        sourceEntry.level = nextLevel;
        sourceEntry.analyser = analyser || null;
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(frame);
      levelRef.current = 0;
      if (assistantSpeechSources.delete(sourceId)) {
        notifyAssistantSpeechListeners();
      }
    };
  }, [enabled, state, microphoneEnabled, micAnalyserRef, micFloatBufRef, tutorAnalyserRef, tutorFloatBufRef]);

  return levelRef;
}
