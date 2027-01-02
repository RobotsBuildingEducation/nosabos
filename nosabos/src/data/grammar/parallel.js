import { deck, fill, meet, mix, pick } from "./cards.js";
import { fourCards, gapCard } from "./formats.js";
import { GRAMMAR_THREADS } from "./constants.js";
import { rules, terms } from "./rules.js";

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
  // Who lives where: only the verb is missing, and the translation says who.
  if (slug === "home") return { kind: "build", sentences: rows.map((row) => gapCard(row)) };
  if (rows[0].includes(">")) return fill(...rows);
  if (rows[0].includes("/")) return pick(...rows);
  if (!rows[0].includes("[")) {
    const [prompt, ...choices] = (data.words[slug] ?? data.words[bank]).split("|");
    return meet(frame.replace("~", "[" + prompt + "]"), choices.join("|"));
  }
  // Some joining words change the second idea, so a language can also give how
  // that idea reads before they are joined.
  const plain = data.plain?.[slug]?.split("|");
  return mix(...rows.map((row, i) => {
    const [left, link, right] = row.split(/[[\]]/);
    const second = plain ? plain[i] ?? plain[0] : right.replace(/^[\s、]+|[.。]$/g, "");
    return `${left.trim().replace(/,$/, "")} + ${second} > ${link} > ${row}`;
  }));
}

// Where a learner can add an idea of their own. Names and documents are left out:
// in many languages the rest of the sentence has to agree with them.
const ownIdeas = new Set(["name", "food", "action", "reason", "city", "hour"]);

// "Sara lives in …": the same person with the city left open, so a beginner sees
// the form that goes in the gap instead of someone else's.
const cityPlace = { ja: /[ァ-ヶー]+(?=に)/u, hi: /\S+(?= में)/u, zh: /[^在]+$/u };
const withoutCity = (text, lang) =>
  answer(text).replace(/[.。।]$/u, "").replace(cityPlace[lang] ?? /\S+$/u, "…");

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
    const raw = pattern(target, level, slug, bank);
    const key = target.rules?.[slug] ?? rule;
    const template = target.frames[level][slug];
    const frame = typeof template === "string" && template;
    const shape = target.shapes?.[slug];
    const own = frame && ownIdeas.has(slug === "name" ? slug : bank)
      && (shape ? shape.replace("…", "___") + "." : answer(frame).replace("~", "___"));
    const sentences = raw.sentences.map((entry, index) =>
      slug === "home" ? entry : fourCards(entry, index, { frame: own, varied: !frame }));
    threads[GRAMMAR_THREADS[i]] = { [slug]: [key, { ...raw, sentences }] };
    if (!supportLang) continue;

    const { title, why, hint } = rules[key];
    const meanings = translation && examples(translation, level, slug, bank).map(answer);
    if (meanings) sentences.forEach((entry, index) => { entry.meaning = meanings[index]; });
    const theirs = translation && translation.frames[level][slug];
    const points = target.points?.[slug];
    const outline = (text) => answer(text).replace("~", "…").replace(/….$/u, "…").replace(/[.。]$/u, "");
    descriptions[slug] = {
      name: title[supportLang] + (shape || frame ? " · " + (shape ?? outline(frame)) : ""),
      hint: hint[supportLang],
      // The pattern beside its translation. A pattern without a shared frame
      // shows the rule and another of its sentences instead. Where its sentences
      // teach different points, `points` names the rule or the phrase of each one.
      tips: sentences.map((_, index) => {
        const point = points?.[index];
        if (slug === "home") {
          return { form: withoutCity(sentences[index].answer, language), means: meanings && withoutCity(meanings[index], supportLang) };
        }
        if (Array.isArray(point)) return { form: point[0], means: terms[point[1]][supportLang] };
        const form = shape ?? (frame && outline(frame));
        if (form && typeof theirs === "string") return { form, means: outline(theirs) };
        const next = [1, 2, 3].map((step) => (index + step) % sentences.length)
          .find((other) => points?.[other] === point);
        return {
          // "Keep the frame" says nothing about a pattern that has none.
          rule: point ? rules[point].why[supportLang] : key === "phrase" ? undefined : why[supportLang],
          form: form || sentences[next]?.answer,
          means: form || !meanings ? undefined : meanings[next],
        };
      }),
    };
  }
  const cards = deck(language, level, threads);
  return supportLang ? cards.map((card) => ({ ...card, ...descriptions[card.slug] })) : cards;
}
