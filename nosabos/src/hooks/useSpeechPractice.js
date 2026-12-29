// The microphone for a spoken answer, on Gemini. Every exercise and the game
// use this hook. It gives the text back through onResult, with a strict
// comparison against `targetText`; an answer that failed carries an `error`.
import { useCallback, useEffect, useRef, useState } from "react";
import { getLanguagePromptName } from "../constants/languages";
import { speechAnswerModel } from "../firebaseResources/firebaseResources";
import { evaluateAttemptStrict } from "../utils/speechEvaluation";
import {
  canRecordSpeech,
  createAnswerListener,
  openAnswerMic,
  speechError,
  transcribeAnswer,
} from "../utils/spokenAnswer";

const METHOD = "gemini-audio";
// The learner's saved pause, within what still feels like an answer
const MIN_PAUSE_MS = 1200;
const MAX_PAUSE_MS = 2000;
// If the microphone goes dead mid-answer nothing is heard, not even the end.
const GIVE_UP_MS = 25000;

export function useSpeechPractice(options = {}) {
  // targetText, targetLang, supportLang, transcriptionHint, pauseMs, onResult
  const optionsRef = useRef(options);
  optionsRef.current = options;
  // The answer being recorded now, or null
  const answerRef = useRef(null);
  const [phase, setPhase] = useState("idle"); // idle | connecting | recording | evaluating
  const [stream, setStream] = useState(null);

  const cleanup = useCallback(() => {
    const answer = answerRef.current;
    answerRef.current = null;
    if (answer) {
      clearTimeout(answer.giveUp);
      answer.mic?.close();
    }
    setStream(null);
    setPhase("idle");
  }, []);

  useEffect(() => cleanup, [cleanup]);

  useEffect(() => {
    const leave = () => {
      if (document.hidden && answerRef.current) cleanup();
    };
    document.addEventListener("visibilitychange", leave);
    return () => document.removeEventListener("visibilitychange", leave);
  }, [cleanup]);

  const finish = useCallback(
    async (answer, recognizedText, error = null) => {
      if (answerRef.current !== answer) return;
      const { targetText, targetLang = "es", onResult } = optionsRef.current;
      cleanup();
      await onResult?.({
        evaluation: error
          ? null
          : evaluateAttemptStrict({
              recognizedText,
              confidence: 0.9,
              audioMetrics: null,
              targetSentence: targetText,
              lang: targetLang,
            }),
        recognizedText,
        confidence: error ? 0 : 0.9,
        audioMetrics: null,
        method: METHOD,
        ...(error ? { error } : {}),
      });
    },
    [cleanup],
  );

  const understand = useCallback(
    async (answer) => {
      if (answerRef.current !== answer || answer.understanding) return;
      const nothing = () => finish(answer, "", speechError("no-speech", "No speech was captured."));
      if (!answer.listener.heardAnything()) return nothing();
      answer.understanding = true;
      setPhase("evaluating");
      const { targetLang = "es", supportLang, transcriptionHint } = optionsRef.current;
      let heard = "";
      try {
        heard = await transcribeAnswer({
          model: speechAnswerModel,
          chunks: answer.listener.recording(),
          language: getLanguagePromptName(targetLang) || targetLang,
          supportLanguage: supportLang ? getLanguagePromptName(supportLang) || supportLang : "",
          hint: transcriptionHint,
        });
      } catch (error) {
        console.warn("Spoken answer failed:", error);
        return finish(answer, "", speechError("transcription-failed", error?.message));
      }
      if (answerRef.current !== answer) return;
      if (heard) return finish(answer, heard);
      if (answer.stopped) return nothing();
      // It was only the room, so the learner hasn't answered yet.
      answer.listener.startOver();
      answer.understanding = false;
      setPhase("recording");
    },
    [finish],
  );

  const startRecording = useCallback(async () => {
    const { targetText, pauseMs } = optionsRef.current;
    if (!targetText) throw speechError("no-target", "target missing");
    if (answerRef.current) return;
    const answer = {
      listener: createAnswerListener({
        pauseMs: Math.min(MAX_PAUSE_MS, Math.max(MIN_PAUSE_MS, Number(pauseMs) || 0)),
      }),
    };
    answerRef.current = answer;
    setPhase("connecting");
    answer.mic = openAnswerMic((pcm) => {
      if (answerRef.current !== answer || answer.stopped) return;
      const now = answer.listener.hear(pcm);
      if (answer.understanding || now === "listening") return;
      answer.stopped = now === "nothing" || answer.listener.isLast();
      void understand(answer);
    });
    try {
      if (!(await answer.mic.ready) || answerRef.current !== answer) return;
    } catch (error) {
      if (answerRef.current === answer) cleanup();
      throw error;
    }
    answer.ready = true;
    answer.giveUp = setTimeout(() => {
      answer.stopped = true;
      void understand(answer);
    }, GIVE_UP_MS);
    setStream(answer.mic.stream);
    // A very short answer can already be on its way.
    if (!answer.understanding) setPhase("recording");
  }, [cleanup, understand]);

  const stopRecording = useCallback(() => {
    const answer = answerRef.current;
    if (!answer) return;
    // Stopping before the microphone opened is a change of mind.
    if (!answer.ready) return cleanup();
    answer.stopped = true;
    void understand(answer);
  }, [cleanup, understand]);

  return {
    startRecording,
    stopRecording,
    cancelRecording: cleanup,
    isRecording: phase === "recording",
    isConnecting: phase === "connecting",
    isEvaluating: phase === "evaluating",
    stream,
    supportsSpeech: canRecordSpeech(),
  };
}
