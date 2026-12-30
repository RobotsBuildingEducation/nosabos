import { useEffect, useMemo, useRef, useState } from "react";
import {
  TEXT_FLOW_MS,
  nextWordCount,
  nextWordDelay,
  splitTextForFlow,
} from "../utils/textFlow";

// The first word comes with the bubble, so it is never empty.
const startAt = (id, isFinished) => ({ id, shown: isFinished ? Infinity : 1 });

// The part of a reply to show right now, one word at a time while it is being
// spoken. The reply itself is never changed. `id` names the reply: a new one
// starts over, and one that was already finished shows whole. Without an id
// the text is returned as it is.
export default function useFlowingText(text, id, isFinished = false) {
  const words = useMemo(() => splitTextForFlow(text), [text]);
  const [flow, setFlow] = useState(() => startAt(id, isFinished));
  const doneByRef = useRef(0);
  const lastWordAtRef = useRef(0);

  const current = flow.id === id ? flow : startAt(id, isFinished);
  if (current !== flow) setFlow(current);

  const total = words.length;
  const { shown } = current;

  useEffect(() => {
    lastWordAtRef.current = performance.now();
  }, [id]);

  useEffect(() => {
    doneByRef.current = performance.now() + TEXT_FLOW_MS;
  }, [id, total]);

  useEffect(() => {
    if (!id || shown >= total) return undefined;
    const timer = setTimeout(() => {
      const now = performance.now();
      lastWordAtRef.current = now;
      const next = nextWordCount({ shown, total, now, doneBy: doneByRef.current });
      setFlow((latest) => (latest.id === id ? { id, shown: next } : latest));
    }, nextWordDelay({
      waiting: total - shown,
      now: performance.now(),
      lastWordAt: lastWordAtRef.current,
      doneBy: doneByRef.current,
    }));
    return () => clearTimeout(timer);
  }, [id, shown, total]);

  return !id || shown >= total ? text : words.slice(0, shown).join("");
}
