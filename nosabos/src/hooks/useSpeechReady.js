import { useEffect } from "react";
import { openSpeechScreen } from "../utils/tts";

// For a screen with speech buttons: makes a tap speak sooner. Pass false while
// the screen is mounted but closed, and keepConnection: false where the next
// line rarely has the same voice as the last.
export default function useSpeechReady(isOpen = true, { keepConnection = true } = {}) {
  useEffect(
    () => (isOpen ? openSpeechScreen({ keepConnection }) : undefined),
    [isOpen, keepConnection],
  );
}
