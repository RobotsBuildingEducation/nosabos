import { SUPPORT_LANGUAGE_CODES } from "../../constants/supportLanguages.js";
import { rules } from "./rules.js";



// Square brackets mark the changed spans, including changes inside a word.
// Rows have stable positions within each pattern. Append new examples, don't reorder.
function example(marked, prompt) {
  const matches = [...marked.matchAll(/\[([^\]]+)\]/g)];
  const highlight = matches.map((m) => m[1]);
  const answer = marked.replace(/[[\]]/g, "");
  const offsets = matches.map((m, i) => {
    const start = m.index - 2 * i;
    return [start, start + m[1].length];
  });
  const word = highlight.find((part) => part.length > 1) || answer;
  const start = word.slice(0, Math.min(3, Math.max(1, word.length - 1)));
  return { ...prompt, answer, highlight, offsets, start, alsoRight: [] };
}

export function build(...rows) {
  return rows.map((row) => {
    const [from, change, answer, ...alsoRight] = row.split(">");
    return { ...example(answer, { from, change }), alsoRight };
  });
}

export function meet(phrase, ...words) {
  return words.map((change, i) => {
    const replace = words[(i + 1) % words.length];
    return example(phrase.replace("_", "[" + change + "]"), {
      phrase: phrase.replace("_", replace),
      replace,
      change,
    });
  });
}

export function mix(link, ...rows) {
  return rows.map((row) => {
    const [left, right, answer] = row.split(">");
    return example(answer || left + " [" + link + "] " + right + ".", { left, right, link });
  });
}

export function choose(...rows) {
  return rows.map((row, i) => {
    const [scene, correct, wrong] = row.split(">");
    const options = [correct, wrong];
    if ((scene.length + i) % 2) options.reverse();
    return example(scene.replace("_", "[" + correct + "]"), { scene, options, correct, wrong });
  });
}

export function deck(level, threads, language = "es") {
  const idFor = (slug) => "grammar:" + language + ":" + slug;
  return Object.entries(threads).flatMap(([thread, cards]) =>
    cards.map(([slug, formula, rule, sentences, prerequisites = [], taughtBy]) => {
      const { title, hint, why } = rules[rule];
      const first = sentences[0];
      const kind = first.options ? "choose" : first.link ? "mix" : first.phrase ? "meet" : "build";
      const id = idFor(slug);
      const localized = (fn) =>
        Object.fromEntries(SUPPORT_LANGUAGE_CODES.map((lang) => [lang, fn(lang)]));
      return {
        id,
        level,
        thread,
        kind,
        formula,
        hint,
        language,
        strictAccent: language === "es" && ["past-regular", "past-shift", "indirect-question"].includes(slug),
        requireQuestion: language === "es" && slug === "yes-no",
        label: "grammar:" + language + "-" + slug,
        name: localized((lang) => title[lang] + " · " + formula),
        why: localized((lang) => why[lang] + "  " + formula),
        buildsOn: prerequisites.map(idFor),
        taughtBy: taughtBy && idFor(taughtBy),
        sentences: sentences.map((s, i) => ({ ...s, id: id + ":" + (i + 1) })),
      };
    }),
  );
}

// A single marked slot: [cue/answer] for a transformation, or
// [correct/distractor] for a choice. All variants are written by hand.
function slot(row) {
  const [marked, a, b] = row.match(/\[([^/]+)\/([^\]]+)\]/);
  return { scene: row.replace(marked, "_"), a, b };
}
export function forms(...rows) {
  return rows.map((row) => {
    const { scene, a, b } = slot(row);
    return example(scene.replace("_", "[" + b + "]"), {
      from: scene.replace("_", "____"),
      change: a,
    });
  });
}
export function pick(...rows) {
  return choose(
    ...rows.map((row) => {
      const { scene, a, b } = slot(row);
      return [scene, a, b].join(">");
    }),
  );
}
