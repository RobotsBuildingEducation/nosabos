import { deck, forms, meet, mix, pick } from "./author.js";
import { GRAMMAR_THREADS } from "./constants.js";

// Each level has one row per thread in GRAMMAR_THREADS order. The slug and
// the order of the four variants are persistent IDs. Keep them stable.
// ~ inserts a variant. A variant may itself contain the grammatical contrast.
// [cue>answer] builds a form, [right/wrong] makes a choice, [link] joins
// clauses. Without brackets the learner replaces the variant in a fixed phrase.
function pattern([slug, rule, frame, variants, requires]) {
  const words = variants.split("|");
  const rows = words.map(word => frame.replace("~", word));
  const first = rows[0];
  let sentences;
  if (first.includes(">")) {
    sentences = forms(...rows.map(row => row.replace(">", "/")));
  } else if (first.includes("/")) {
    sentences = pick(...rows);
  } else if (first.includes("[")) {
    sentences = rows.map(row => {
      const [left, link, right] = row.split(/[\[\]]/);
      return mix(link, [left.trim(), right.trim(), row].join(">"))[0];
    });
  } else {
    sentences = meet(frame.replace("~", "_"), ...words);
  }
  const sample = words[0].includes("[") ? first : frame.replace("~", "…");
  const formula = sample.replace(/[\[\]]/g, "").replace(">", " → ").replace("/", " / ");
  return [slug, formula, rule, sentences, requires ? [requires] : []];
}

export function makeLevel(language, level, rows) {
  const threads = Object.fromEntries(GRAMMAR_THREADS.map((thread, i) => [thread, [pattern(rows[i])]]));
  return deck(level, threads, language);
}
