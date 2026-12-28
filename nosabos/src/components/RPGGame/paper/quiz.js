import { matchSpokenTarget } from "../content/speechMatch";
import { ATTEMPT_POINTS, FINALE_WEIGHT, getCefrProfile } from "../episodes/profile";

// The rules of a question, with no pictures in it. There are five kinds:
//   pick     one of these answers is right
//   listen   the same, but what matters is only heard
//   odd      one of these does not fit: it is not true, or not possible
//   form     a few blanks, each with its own words to choose from
//   say      say it aloud. Nobody is ever kept waiting for a microphone.
// Whatever is wrong is struck out and can be tried again. After the third miss
// the answer is shown, and the story goes on.
//
//   ask       [what is asked, in the learner's language]
//   hear      [what is only spoken, in the learner's language]
//   options   [{ text, help, pic, right, reply: [what they say to it, ...] }]
//   fields    [{ name: [...], options }]
//   samples   [something that could be said]
//   yes / no  [what they say to a right or a wrong answer, ...]
export const TRIES = ATTEMPT_POINTS.length;
const OF = { pick: "choice-check", listen: "listen-and-pick", odd: "spot-the-mismatch", form: "form-fill", say: "say-aloud" };

function shuffled(list, roll) {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) { const k = Math.floor(roll() * (i + 1)); [all[i], all[k]] = [all[k], all[i]]; }
  return all;
}

export function createQuiz(q, { weight = 1, roll = Math.random } = {}) {
  const spoken = q.kind === "say", form = q.kind === "form";
  // One list of answers, or one for every blank of a form
  const lists = spoken ? [] : (form ? q.fields : [q]).map((f) => shuffled(f.options, roll));
  const out = lists.map(() => new Set()), filled = lists.map(() => null), sure = lists.map(() => false);
  let missed = 0, end = null, miss = null;
  const text = (o) => o.text ?? o.pic, answer = () => (spoken ? q.samples[0] : lists.map((l) => text(l.find((o) => o.right))).join(", "));
  const finish = (how, points) => { end = { how, points: points * weight }; };
  // What went wrong last, for the pet to bring back another day
  const note = (said) => { missed++; miss = { concept: q.concept ?? answer(), expectedAnswer: answer(), userAnswer: said, primitive: OF[q.kind] }; };
  const show = () => { lists.forEach((l, i) => { filled[i] = l.findIndex((o) => o.right); sure[i] = true; }); finish("shown", 0); return "shown"; };
  return {
    q, kind: q.kind, weight, lists,
    get over() { return Boolean(end); },
    get end() { return end; },
    get missed() { return missed; },
    get miss() { return miss; },
    get answer() { return answer(); },
    get filled() { return [...filled]; },
    // Which of a blank's words have already turned out to be wrong
    out: (i, field = 0) => out[field].has(i),
    sure: (field) => sure[field],
    get full() { return filled.every((i) => i !== null); },
    // One of the answers
    pick(i) {
      if (end || form || spoken || out[0].has(i) || !lists[0][i]) return null;
      const option = lists[0][i];
      if (option.right) { filled[0] = i; finish("right", ATTEMPT_POINTS[missed]); return { kind: "right", option, reply: option.reply ?? q.yes }; }
      out[0].add(i);
      note(text(option));
      return { kind: missed >= TRIES ? show() : "wrong", option, reply: option.reply ?? q.no };
    },
    // Writes a word into a blank. It can be changed until the form is handed in
    fill(field, i) {
      if (end || !form || sure[field] || out[field]?.has(i) || !lists[field]?.[i]) return false;
      filled[field] = i;
      return true;
    },
    // Hands in the form: what is right stays, what is wrong is struck out
    check() {
      if (end || !form || !this.full) return null;
      const wrong = filled.flatMap((i, f) => (lists[f][i].right ? [] : [f]));
      if (!wrong.length) { sure.fill(true); finish("right", ATTEMPT_POINTS[missed]); return { kind: "right", wrong, reply: q.yes }; }
      note(filled.map((i, f) => text(lists[f][i])).join(", "));
      const reply = lists[wrong[0]][filled[wrong[0]]].reply ?? q.no;
      filled.forEach((i, f) => { if (wrong.includes(f)) { out[f].add(i); filled[f] = null; } else sure[f] = true; });
      return { kind: missed >= TRIES ? show() : "wrong", wrong, reply };
    },
    // How it sounded: "full", "part" or "miss". As in the live game whatever is
    // said is taken, and only what it is worth depends on it.
    say(grade, heard = "") {
      if (end || !spoken) return null;
      if (grade !== "full") note(heard);
      finish(grade === "full" ? "right" : "done", ATTEMPT_POINTS[{ full: 0, part: 1, miss: 2 }[grade]]);
      return { kind: grade === "full" ? "right" : "near" };
    },
    // On without a word, or without a microphone: it is simply not counted
    leave() { if (!end && spoken) finish("left", 0); return end; },
  };
}

// Whether it comes near enough to one of the samples. The live game asks a
// model first and only falls back on this, and then too nothing is a miss.
export const gradeSpoken = (heard, samples, { lang = "es", level = "A1" } = {}) => (samples.some((target) => matchSpokenTarget({ transcript: heard, target, lang, level }).pass) ? "full" : "part");

// A story: questions and errands one after the other. An "errand" is one stage
// of the place's gather quest, and the last step of all counts twice.
export function createStory(steps, { roll } = {}) {
  let n = 0, quiz = null, score = 0, best = 0;
  const misses = [], marks = [], begin = () => { quiz = steps[n] && steps[n] !== "errand" ? createQuiz(steps[n], { weight: n === steps.length - 1 ? FINALE_WEIGHT : 1, roll }) : null; };
  begin();
  return {
    get step() { return n; },
    get size() { return steps.length; },
    get over() { return n >= steps.length; },
    get errand() { return steps[n] === "errand"; },
    get quiz() { return quiz; },
    get score() { return score; },
    // The most there was to be had so far
    get best() { return best; },
    get misses() { return [...misses]; },
    // What the stamp card shows for every step: "star" for right the first
    // time, "tick" for right in the end, "skip" for shown or left out, "now",
    // or nothing yet
    get marks() { return steps.map((s, i) => ({ kind: s === "errand" ? "errand" : "ask", how: marks[i] ?? (i === n ? "now" : null) })); },
    // On to the next one, once this one is done with
    next() {
      if (n >= steps.length || (quiz && !quiz.over)) return false;
      if (quiz) { score += quiz.end.points; if (quiz.end.how !== "left") best += ATTEMPT_POINTS[0] * quiz.weight; if (quiz.miss) misses.push({ step: n, ...quiz.miss }); }
      marks.push(!quiz ? "star" : quiz.end.how === "right" ? (quiz.missed ? "tick" : "star") : quiz.end.how === "done" ? "tick" : "skip");
      n++;
      begin();
      return true;
    },
  };
}

// How much of what is spoken can also be read, by level: "shown" at once,
// "later" once it has been heard, or "hidden" until it is asked for
export const wordsFor = (level) => ({ visible: "shown", delayed: "later", hidden: "hidden" })[getCefrProfile(level).textDuringTts];

// A question as the lessons deal it out (content/slots.js), as one of these.
// Something to fetch is not a question, but an errand.
export function fromBeat(beat, { level = "A1", reactions = {} } = {}) {
  const ask = [beat.promptTarget, beat.promptSupport], options = (list) => list.map((o) => ({ text: o.label, right: Boolean(o.correct) }));
  const same = { ask, concept: beat.conceptLabel, words: wordsFor(level), yes: [reactions.right ?? ""], no: [reactions.wrong ?? ""], who: beat.npcIdx };
  if (beat.kind === "fetch") return null;
  if (beat.kind === "form") return { ...same, kind: "form", fields: beat.fields.map((f) => ({ name: [f.label], options: options(f.options) })) };
  if (beat.kind === "mismatch") return { ...same, kind: "odd", options: beat.statements.map((s) => ({ text: s.text, right: Boolean(s.wrong) })) };
  if (beat.kind === "listen" && !beat.options.length) return { ...same, kind: "say", samples: [beat.sayAloudTarget] };
  return { ...same, kind: beat.kind === "listen" ? "listen" : "pick", ...(beat.kind === "listen" ? { hear: [beat.ttsText, beat.promptSupport] } : {}), options: options(beat.options) };
}
