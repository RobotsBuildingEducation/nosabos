import { deck, fill, meet, mix, pick, respond } from "./cards.js";
import { GRAMMAR_THREADS } from "./constants.js";
import { rules } from "./rules.js";

// Rows follow the eight threads. Each language supplies its own marked exercise
// for the same situation. Word lists start with the swap prompt, then the four
// answers in saved sentence order. A slug-specific list overrides the default.
const syllabus = {
  "Pre-A1": [
    ["home", "city", "phrase"], ["name", "person", "phrase"],
    ["here", "person", "order"], ["where", "person", "ask"],
    ["want", "food", "phrase"], ["together", "food", "link"],
    ["maybe", "hour", "phrase"], ["please", "food", "polite"],
  ],
  A1: [
    ["work", "person", "present"], ["friend", "person", "phrase"],
    ["quantity", "city", "phrase"], ["when", "person", "ask"],
    ["can", "action", "ask"], ["because", "reason", "link"],
    ["perhaps", "action", "guess"], ["request", "food", "polite"],
  ],
  A2: [
    ["arrived", "person", "past"], ["object", "person", "pronoun"],
    ["more", "food", "compare"], ["did", "person", "ask"],
    ["plan", "action", "phrase"], ["while", "person", "link"],
    ["tomorrow", "city", "condition"], ["command", "action", "denial"],
  ],
  B1: [
    ["since", "person", "auxiliary"], ["self", "person", "phrase"],
    ["relative", "city", "relative"], ["indirect", "person", "ask"],
    ["purpose", "action", "purpose"], ["although", "reason", "contrast"],
    ["would", "action", "condition"], ["mind", "person", "polite"],
  ],
  B2: [
    ["already", "person", "auxiliary"], ["passive", "item", "passive"],
    ["participle", "item", "relative"], ["confirm", "person", "ask"],
    ["arrange", "item", "phrase"], ["despite", "person", "contrast"],
    ["regret", "person", "condition"], ["report", "person", "report"],
  ],
  C1: [
    ["barely", "city", "order"], ["whoever", "item", "relative"],
    ["extent", "person", "compare"], ["why", "person", "ask"],
    ["insist", "person", "register"], ["provided", "action", "condition"],
    ["deduction", "person", "guess"], ["hedge", "item", "register"],
  ],
  C2: [
    ["immediate", "person", "link"], ["focus", "person", "order"],
    ["exception", "city", "phrase"], ["rhetorical", "person", "ask"],
    ["lest", "item", "purpose"], ["concession", "person", "contrast"],
    ["unreal", "person", "condition"], ["formal", "action", "register"],
  ],
};

// A list of complete sentences lets agreement and verb stems vary together.
function examples(data, level, slug, bank) {
  const frame = data.frames[level][slug];
  if (Array.isArray(frame)) return frame;
  const [, ...choices] = (data.words[slug] ?? data.words[bank]).split("|");
  return choices.map((word) => frame.replace("~", word));
}

function answer(row) {
  return row.replace(/\[([^/\]]+)\/[^\]]+\]/, "$1")
    .replace(/\[[^>\]]+>([^\]]+)\]/, "$1").replace(/[[\]]/g, "");
}

function pattern(data, level, slug, bank) {
  const frame = data.frames[level][slug];
  const rows = examples(data, level, slug, bank);
  if (slug === "home") return respond(data.homeQuestions, rows);
  if (rows[0].includes(">")) return fill(...rows);
  if (rows[0].includes("/")) return pick(...rows);
  if (!rows[0].includes("[")) {
    const [prompt, ...choices] = (data.words[slug] ?? data.words[bank]).split("|");
    return meet(frame.replace("~", "[" + prompt + "]"), choices.join("|"));
  }
  return mix(...rows.map((row) => {
    const [left, link, right] = row.split(/[[\]]/);
    return `${left.trim()} + ${right.trim()} > ${link} > ${row}`;
  }));
}

// Load only the two small language files used by this pair.
const read = (lang) => import(`./parallel/${lang}.js`);

export async function loadParallelLevel(language, level, supportLang) {
  const [target, translation] = await Promise.all([
    read(language),
    supportLang && supportLang !== language && read(supportLang),
  ]);
  const threads = {};
  const descriptions = {};
  for (const [i, [slug, bank, rule]] of syllabus[level].entries()) {
    const exercise = pattern(target, level, slug, bank);
    const key = target.rules?.[slug] ?? rule;
    threads[GRAMMAR_THREADS[i]] = { [slug]: [key, exercise] };
    if (!supportLang) continue;

    const { title, why, hint } = rules[key];
    const template = target.frames[level][slug];
    const frame = Array.isArray(template) ? "" : template;
    const titleFrame = frame.replace(/\[.*?\]/, "___").replace("~", "…");
    const example = answer(frame).replace("~", "…");
    descriptions[slug] = {
      name: title[supportLang] + (titleFrame ? " · " + titleFrame : ""),
      why: why[supportLang] + (example ? "  " + example : ""),
      hint: hint[supportLang],
    };
    const meanings = translation && examples(translation, level, slug, bank).map(answer);
    exercise.sentences.forEach((entry, index) => {
      entry.meaning = meanings ? meanings[index] : "";
    });
  }
  const cards = deck(language, level, threads);
  return supportLang ? cards.map((card) => ({ ...card, ...descriptions[card.slug] })) : cards;
}
