// What the AI said about an answer: true, false, or null when it gave no
// verdict (no connection, or both services are down). Null is not a wrong
// answer: the learner should get to try again.
export function parseAnswerVerdict(raw = "") {
  const verdict = String(raw || "").trim().toUpperCase();
  if (/^YES\b/.test(verdict)) return true;
  if (/^NO\b/.test(verdict)) return false;
  return null;
}
