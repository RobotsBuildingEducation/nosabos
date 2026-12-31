import { useEffect, useRef } from "react";
import { trackEvent } from "../utils/appEvents";

// Counts how long each call stays open, and calls that show the learner an
// error. Pausing hangs up, so a paused and resumed call counts as two.
export default function useVoiceCallEvents(surface, status, error, targetLang) {
  const isOpen = status === "connected";
  const hasError = isOpen && Boolean(error);
  const targetLangRef = useRef(targetLang);
  targetLangRef.current = targetLang;

  useEffect(() => {
    if (!isOpen) return undefined;
    const openedAt = Date.now();
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      trackEvent("voice_call_ended", {
        surface,
        targetLang: targetLangRef.current,
        seconds: Math.round((Date.now() - openedAt) / 1000),
      });
    };
    // Closing the tab never reaches the cleanup below.
    window.addEventListener("pagehide", end);
    return () => {
      window.removeEventListener("pagehide", end);
      end();
    };
  }, [isOpen, surface]);

  useEffect(() => {
    if (hasError) trackEvent("voice_problem", { surface, problem: "call_error" });
  }, [hasError, surface]);
}
