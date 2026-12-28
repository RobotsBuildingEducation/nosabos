// The app's own listening (hooks/useSpeechPractice) for a page that is not
// made with React, set up the way the live game sets it up.
import { createElement, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useSpeechPractice } from "/src/hooks/useSpeechPractice.js";

let give = null, api = null, count = 0;
function Ear({ job }) {
  const told = useRef(false);
  const { startRecording, stopRecording, isRecording } = useSpeechPractice({
    targetText: job.target, targetLang: "es", vadSilenceDurationMs: 1200, speechStopDelayMs: 900, responseDoneDelayMs: 600,
    onResult: ({ recognizedText }) => job.text((recognizedText || "").trim()),
  });
  useEffect(() => { api = { stop: stopRecording }; }, [stopRecording]);
  useEffect(() => { if (isRecording) job.ready(); }, [isRecording, job]);
  useEffect(() => {
    if (told.current) return;
    told.current = true;
    startRecording().catch(() => job.fail());
  }, [startRecording, job]);
  return null;
}
function Ears() {
  const [job, setJob] = useState(null);
  useEffect(() => { give = setJob; }, []);
  // Taking it away closes the microphone
  return job && createElement(Ear, { key: job.id, job });
}
createRoot(document.createElement("div")).render(createElement(Ears));

// `ready` once it is listening, then `text` with what it heard, or nothing.
// Returns how to stop: `stop(true)` drops it without an answer.
export function listen({ target, ready, text, fail }) {
  if (!give || typeof RTCPeerConnection === "undefined" || !navigator.mediaDevices?.getUserMedia) return null;
  give({ id: ++count, target, ready, text, fail });
  return (drop) => (drop ? give(null) : api?.stop());
}
