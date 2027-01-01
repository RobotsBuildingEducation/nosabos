// How a grammar deck is written. Each helper below makes one kind of exercise.
//
//   [ ]  marks what the learner has to get right, anywhere in the sentence
//   >    separates what is shown, what to change, and the answer
//   |    adds another answer that is just as right
//
// Sentences are numbered by their place on the card and saved progress points at
// those numbers, so add new ones at the end and never reorder them.

const clean = (text) => text.replace(/[[\]]/g, "");
const split = (text, mark) => text.split(mark).map((part) => part.trim());

// Which letters of the answer are marked. A language can change two places at once.
function marksOf(marked) {
  const marks = [];
  let removed = 0;
  for (const match of marked.matchAll(/\[([^\]]+)\]/g)) {
    const from = match.index - removed;
    marks.push([from, from + match[1].length]);
    removed += 2;
  }
  return marks;
}

// The last hint: how the marked word starts, never the whole word.
function startOf(answer, marks) {
  const words = [...answer.matchAll(/[\p{L}\p{M}]+/gu)].filter((word) =>
    marks.some(([from, to]) => word.index < to && from < word.index + word[0].length),
  );
  const word = words.map((match) => match[0]).sort((a, b) => b.length - a.length)[0] || "";
  return word.slice(0, Math.max(1, Math.min(3, word.length - 1)));
}

function sentence(task, marked, shown, alsoRight = []) {
  const answer = clean(marked);
  const offsets = marksOf(marked);
  return {
    task,
    ...shown,
    answer,
    offsets,
    highlight: offsets.map(([from, to]) => answer.slice(from, to)),
    start: startOf(answer, offsets),
    alsoRight,
  };
}

const each = (kind, rows, make) => ({ kind, sentences: rows.map(make) });

// "Soy de [México]." with "Perú|Chile": swap one word in a ready-made phrase.
export function meet(phrase, words) {
  const from = clean(phrase);
  const fromOffsets = marksOf(phrase);
  return each("meet", split(words, "|"), (change) =>
    sentence("swap", phrase.replace(/\[[^\]]+\]/, `[${change}]`), { from, fromOffsets, change }),
  );
}

// "Yo hablo. > ella > Ella habl[a].": say the sentence again with something changed.
const rewrite = (task) => (...rows) =>
  each("build", rows, (row) => {
    const [from, change, answers] = split(row, " > ");
    const [answer, ...alsoRight] = split(answers, " | ");
    return sentence(task, answer, { from, change }, alsoRight);
  });
export const build = rewrite("change");
// Reply to a question, starting with the words given.
export const reply = rewrite("answer");
// Ask the question that gets this answer.
export const ask = (...rows) => {
  const { sentences } = rewrite("ask")(...rows.map((row) => row.replace(" > ", " > ¿…? > ")));
  return { kind: "build", sentences };
};
// "Ana: Vengo mañana. > Ana dice que… > …": pass on what someone said.
export const report = rewrite("report");

// "Nunca [ir>he ido] a Perú.": the plain word sits where its right form belongs.
export function fill(...rows) {
  return each("build", rows, (row) => {
    const [marked, ...alsoRight] = split(row, " | ");
    const [slot, change, form] = marked.match(/\[([^>\]]+)>([^\]]+)\]/);
    const from = clean(marked.replace(slot, change));
    const at = marked.indexOf(slot);
    return {
      ...sentence("form", marked.replace(slot, `[${form}]`), {
        from,
        fromOffsets: [[at, at + change.length]],
        change,
      }, alsoRight),
      // Typing only the missing words is enough.
      slot: form,
    };
  });
}

// "Quiero ir + no puedo > pero > Quiero ir, [pero] no puedo.": join two ideas.
export function mix(...rows) {
  return each("mix", rows, (row) => {
    const [ideas, change, answers] = split(row, " > ");
    const [left, right] = split(ideas, " + ");
    const [answer, ...alsoRight] = split(answers, " | ");
    return sentence("join", answer, { left, right, from: `${left} + ${right}`, change }, alsoRight);
  });
}

// "Ana [está/es] cansada.": the first option is the right one.
export function pick(...rows) {
  return each("choose", rows, (row, index) => {
    const [slot, correct, wrong] = row.match(/\[([^/\]]+)\/([^\]]+)\]/);
    const at = row.indexOf(slot);
    // Spread the right answer over both sides, the same way every time.
    const options = (row.length + index) % 2 ? [correct, wrong] : [wrong, correct];
    return sentence("choose", row.replace(slot, `[${correct}]`), {
      before: row.slice(0, at),
      after: row.slice(at + slot.length),
      from: row.replace(slot, "___"),
      options,
      correct,
      wrong,
    });
  });
}

// One entry per pattern: [name of the card, where to look, exercise, extras].
// Extras: buildsOn (cards to start first), taughtBy (where a ready-made phrase is
// explained later) and accents (when an accent is what the card is about).
export function deck(language, level, threads) {
  const idOf = (slug) => `grammar:${language}:${slug}`;
  return Object.entries(threads).flatMap(([thread, cards]) =>
    Object.entries(cards).map(([slug, [hint, exercise, extras = {}]]) => ({
      id: idOf(slug),
      slug,
      language,
      level,
      thread,
      kind: exercise.kind,
      label: `grammar:${language}-${slug}`,
      hintKey: hint,
      buildsOn: (extras.buildsOn || []).map(idOf),
      taughtBy: extras.taughtBy ? idOf(extras.taughtBy) : undefined,
      accents: extras.accents === true,
      sentences: exercise.sentences.map((entry, index) => ({
        ...entry,
        id: `${idOf(slug)}:${index + 1}`,
      })),
    })),
  );
}

// Slashes delimit three grammatical units, preserving spaces in the solution.
// The cue order stays stable for a given exercise across languages and reloads.
export function order(rows, slug, detail, patternIndex, prompts) {
  const permutations = [[1, 2, 0], [2, 0, 1], [1, 0, 2], [2, 1, 0], [0, 2, 1]];
  const offset = [...slug].reduce((value, char) => value + char.charCodeAt(0), 0);
  return each("build", rows, (row, index) => {
    const parts = row.split("/");
    const cues = parts.map(part => part.trim().replace(/[.,?¿!;،؟。！？、।]+$/u, "").trim());
    // Rotate within each 16-card pattern without reordering its saved IDs.
    // Keep the variable detail visible so siblings have distinct questions.
    const task = ["order", "complete", "compose"][(index + patternIndex) % 3];
    const fixed = [0, 1, 2].filter(i => i !== detail);
    const gap = detail === 1 ? 2 : 1;
    const mark = (i) => {
      const marked = [...parts];
      marked[i] = parts[i].replace(cues[i], `[${cues[i]}]`);
      return marked.join("");
    };
    if (task === "complete") {
      // Two patterns can otherwise produce the same prompt, e.g. I ___ go.
      for (const i of [gap, fixed.find(i => i !== gap)]) {
        const model = mark(i);
        const from = model.replace(/\[[^\]]+\]/, "___");
        if (prompts.has(from)) continue;
        prompts.add(from);
        const [before, after] = from.split("___");
        return sentence(task, model, { from, before, after });
      }
    }
    if (task === "compose") {
      for (const other of fixed.sort((a, b) => cues[b].length - cues[a].length)) {
        const [left, right] = [detail, other].sort().map(i => cues[i]);
        const from = `${left} + ${right}`;
        if (prompts.has(from)) continue;
        prompts.add(from);
        return sentence(task, mark(fixed.find(i => i !== other)), { left, right, from });
      }
    }
    const from = permutations[(offset + index) % permutations.length].map(i => cues[i]).join(" · ");
    return sentence("order", mark(1), { from });
  });
}

// The answer models one valid response. The question determines the person,
// while the place and the learner's phrasing are open.
export function respond(questions, examples) {
  return each("meet", examples, (marked, index) =>
    sentence("respond", marked, { from: questions[index] }),
  );
}
