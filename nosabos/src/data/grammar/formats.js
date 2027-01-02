import { sentence } from "./cards.js";

// What a learner does on each card. Every format follows the same rules:
//   1. The instruction says exactly what to do, and everything needed is on the card.
//   2. Nobody can answer without using the card's own grammar.
//   3. Only that grammar can make an answer wrong (see grammarGrading.js).
// `open` cards take the learner's own idea. Every other card has one answer.

const unmark = (text) => text.replace(/[[\]]/g, "");
const GAP = "___";

// Hide the marked words. `marked` has exactly one pair of brackets.
export function gapCard(marked, shown = {}) {
  const made = sentence("complete", marked, shown);
  const [[from, to]] = made.offsets;
  const before = made.answer.slice(0, from);
  const after = made.answer.slice(to);
  return { ...made, before, after, from: before + GAP + after, slot: made.highlight[0] };
}

// "I used to work ___.": only their own idea is missing, and an example shows how.
// The grammar stays marked in the example, never their idea.
export function ownIdeaCard(frame, example, highlight = []) {
  const [before, after] = frame.split(GAP);
  return {
    task: "complete", instruction: "yours", open: true, before, after, from: frame,
    answer: example, example, offsets: [], highlight, start: "", alsoRight: [],
  };
}

// "I used to work [at school]." with "at the museum": the rest stays the same.
export function swapCard(from, old, change, marked) {
  const at = from.indexOf(old);
  return sentence("swap", marked, {
    instruction: "swapTo", from, fromOffsets: [[at, at + old.length]], change,
  });
}

// Two meanings in the app's language. The other one belongs to other grammar.
export function meaningCard(marked, meaning, wrong, seed) {
  const made = sentence("choose", marked, { instruction: "meaning" });
  return {
    ...made, from: made.answer, fromOffsets: made.offsets, meaning,
    options: seed % 2 ? [meaning, wrong] : [wrong, meaning], optionsInAppLanguage: true,
    correct: meaning, wrong,
  };
}

// The meaning is the question and two sentences are the answers.
export function whichCard(marked, meaning, wrong, seed) {
  const made = sentence("choose", marked, { instruction: "which" });
  return {
    ...made, from: meaning, fromInAppLanguage: true, meaning,
    options: seed % 2 ? [wrong, made.answer] : [made.answer, wrong],
    correct: made.answer, wrong,
  };
}

// Show the wrong option of a choice as a mistake to fix.
function correctionCard(raw) {
  const { before, after, wrong, correct, answer, offsets, highlight, start, alsoRight } = raw;
  return {
    task: "form", instruction: "correct", from: before + wrong + after,
    fromOffsets: [[before.length, before.length + wrong.length]], change: wrong,
    slot: correct, answer, offsets, highlight, start, alsoRight,
  };
}

// Hide what has to be right in a finished sentence. Only when it is in one place.
function gapFrom(raw) {
  if (raw.offsets.length !== 1) return raw;
  const [[from, to]] = raw.offsets;
  return gapCard(raw.answer.slice(0, from) + "[" + raw.answer.slice(from, to) + "]" + raw.answer.slice(to));
}

// Single words, for languages that write them apart ("m’appelle" and "po’" are
// one). The first word keeps its capital letter, so there is a place to start.
// Returns undefined when the sentence is too short, too long or in two parts.
const WORDS = /[\p{L}\p{M}\d]+(?:[’'-][\p{L}\p{M}\d]+)*[’']?/gu;
function wordOrder(raw, number) {
  const words = [...raw.answer.matchAll(WORDS)].map((match) => match[0]);
  if (words.length < 3 || words.length > 7 || /[—;:]|[.!?] /.test(raw.answer)) return undefined;
  const pivot = 1 + (number % (words.length - 1));
  const from = [...words.slice(pivot), ...words.slice(0, pivot)].join(" · ");
  const { answer, offsets, highlight, start, alsoRight } = raw;
  return { task: "order", from, answer, offsets, highlight, start, alsoRight };
}

// "A un amigo: ¿Me pasas la sal?": who it is said to is a note, not something to say.
const withoutNote = (text) => text.replace(/^(?:A|Un) [^:]+: |^Con ironía: /, "");

// "Quiero [agua].": what the learner swaps, puts in order and, on the last card,
// replaces with their own idea.
function readyMade(raw, index, own) {
  const [[from, to]] = raw.fromOffsets;
  const frame = raw.from.slice(0, from) + GAP + raw.from.slice(to);
  if (index === 3 && own) return ownIdeaCard(frame, raw.answer);
  const [[start, end]] = raw.offsets;
  if (index === 1) {
    // Here the phrase is what matters, not the detail.
    const [before, after] = [raw.answer.slice(0, start).trimEnd(), raw.answer.slice(end)];
    const rest = after.match(WORDS) ? after.length : 0;
    const made = wordOrder(before.length >= rest
      ? sentence("order", "[" + before + "]" + raw.answer.slice(before.length), {}, raw.alsoRight)
      : sentence("order", raw.answer.slice(0, end) + after.replace(/^(\P{L}*)(.*\p{L})/u, "$1[$2]"), {}, raw.alsoRight), index + raw.answer.length);
    if (made) return made;
  }
  return swapCard(raw.from, raw.from.slice(from, to), raw.change,
    raw.answer.slice(0, start) + "[" + raw.answer.slice(start, end) + "]" + raw.answer.slice(end));
}

const unaccented = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// The word that joins two ideas, written the way it looks on its own.
const joiner = (word) => word.replace(/qu’$/, "que").replace(/^(.*\bs)’$/, "$1i");

// The four cards of a hand-written pattern. `frame` is the same pattern with a
// gap for the learner's own idea, where the pattern has room for one.
// `varied`: the sentences differ, so a gap would leave the word to guess.
// `tone`: both options are good sentences for someone else, so it stays a choice.
export function fourCards(raw, index, { frame, varied = false, spanish = false, tone = false } = {}) {
  const own = index === 3 && frame && raw.task !== "swap";
  const make = () => {
    if (own) return ownIdeaCard(frame, raw.answer, raw.highlight);
    if (raw.task === "swap") return readyMade(raw, index, frame || spanish);
    if (raw.task === "choose") {
      if (index % 2 === 0 || tone) return raw;
      return varied || index === 1 ? correctionCard(raw) : gapFrom(raw);
    }
    if (raw.task === "join") {
      const link = unmark(raw.change);
      if (index === 0 && raw.highlight.length === 1 && raw.highlight[0].toLowerCase() === link.toLowerCase()) return gapFrom(raw);
      return { ...raw, instruction: "joinWith", change: joiner(link) };
    }
    return (spanish && index === 2 && wordOrder(raw, index + raw.answer.length)) || raw;
  };
  // "przyjaciółka" or "przyjaciółką": here the accent is the grammar.
  const accents = Boolean(raw.wrong) && raw.wrong !== raw.correct && unaccented(raw.wrong) === unaccented(raw.correct);
  const made = accents ? { ...make(), accents } : make();
  const short = withoutNote(made.answer);
  return short === made.answer ? made : { ...made, alsoRight: [...made.alsoRight, short] };
}

// Sixteen cards: four easy rounds first, then the same jobs with less repetition.
// Patterns start at a different place so a level never asks the same thing in a row.
const rounds = [
  ["meaning", "order", "gap", "swap"],
  ["which", "order", "swap", "own"],
  ["meaning", "gap", "order", "swap"],
  ["which", "order", "gap", "own"],
];
export function formatAt(index, patternIndex) {
  const round = rounds[Math.floor(index / 4)];
  return round[(index + patternIndex) % 4];
}
