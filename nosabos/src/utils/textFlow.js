// Gemini 4 Live sends a reply's words in blocks, about one a second and in step
// with the voice. Spreading each block over that second lets the text flow.
export const TEXT_FLOW_MS = 1000;

// Words, each with the space after it. Chinese and Japanese don't put spaces
// between words, so there each character counts as one.
const PIECES =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]\p{M}*\s*|[^\s\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]+\s*/gu;

export function splitTextForFlow(text = "") {
  return String(text || "").match(PIECES) || [];
}

// When the next word is due. `doneBy` is when everything that has arrived should
// be showing, so the more words are waiting, the closer together they come.
export function nextWordDelay({ waiting, now, lastWordAt, doneBy }) {
  const gap = Math.max(0, doneBy - now) / (waiting + 1);
  return Math.max(0, lastWordAt + gap - now);
}

// How many words show next. Late (a hidden tab, a busy phone) means all of them.
export function nextWordCount({ shown, total, now, doneBy }) {
  return now >= doneBy ? total : Math.min(total, shown + 1);
}
