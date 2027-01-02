import { deck, sentence } from "./cards.js";
import { formatAt, gapCard, meaningCard, ownIdeaCard, swapCard, whichCard } from "./formats.js";
import { orderSyllabus } from "./orderSyllabus.js";
import { rules } from "./rules.js";

const read = (lang) => import(`./order/${lang}.js`);

const ENDS = /[.,?¿!;،؟。！？、।]+$/u;
const join = (row) => row.replaceAll("/", "");
const bankOf = Object.fromEntries(Object.values(orderSyllabus).flat().map(([slug, bank]) => [slug, bank]));

// Each language marks its own phrase boundaries. Never tokenize Japanese by
// spaces or move a German verb into the position used in the translation.
const wordsOf = (data, slug) => data.words[data.forms?.[slug] ?? bankOf[slug]].split("|");
const row = (data, slug, word) =>
  data.render ? data.render(data.frames[slug], word) : data.frames[slug].replace("~", word);

// The other sentence on a choice card. It has the same detail ("at the station")
// and a clearly different meaning, so only the grammar tells them apart.
const others = {
  bag: "find", at: "outside", find: "bag", need: "prefer",
  lost: "also", ours: "lost", outside: "at", able: "prefer", prefer: "able", also: "lost", later: "outside", permission: "prefer",
  used: "never", borrow: "returned", still: "never", last: "returned", promise: "advice", cause: "even",
  intend: "advice", advice: "promise", never: "still", returned: "borrow",
  decided: "possible", offered: "wonder", belong: "suggest", wonder: "offered", effort: "possible",
  even: "cause", possible: "effort", suggest: "belong", knew: "cause", unless: "decided",
  expected: "rather", rumor: "doubt", left: "borrow", doubt: "rumor", wish: "expected", given: "even", might: "never", rather: "wish",
  rare: "irony", admit: "given", only: "nor", fact: "evidence", risk: "only",
  nor: "only", evidence: "fact", irony: "rare",
};

// The words that carry the grammar: the middle part, or the last one when the
// detail sits in the middle. Exceptions name another part, or the exact words.
const grammarWords = {
  all: { given: 0, admit: 0, fact: 0 },
  en: { able: 0, permission: 0, irony: "Of all places" },
  it: { possible: 0, irony: "È stato proprio" },
  pt: { irony: "Foi justamente" },
  fr: { bag: 0, ours: 0, permission: 0, irony: "C’est justement" },
  de: { able: 0, permission: 0, irony: "Ausgerechnet" },
  nl: { able: 0, permission: 0, irony: "Uitgerekend" },
  ja: {
    able: "ことができますか", prefer: "ほうが好きです", also: "も持っています", permission: "もいいですか",
    still: "まだ", promise: "と約束します", cause: "ので", intend: "つもりです", advice: "ほうがいいです",
    never: "会ったことは一度もありません", decided: "ことにしました", effort: "ことができました", even: "のに",
    possible: "必要があるかもしれません", suggest: "会いませんか", knew: "ことを私は知っていました", unless: 0,
    expected: "ことになっていました", rumor: "と言われていました", doubt: "というのは本当ですか", wish: 0, given: "ので",
    admit: "確かに", only: 0, fact: "という事実は", risk: "余裕はほとんどありませんでした",
    rather: "のは避けたいです", nor: "つもりは一度もありませんでした", evidence: "ことを示していました",
    rare: 2, wonder: "どこにあるのでしょう",
  },
  ru: { bag: 0, find: 0, at: 0, permission: 0, irony: "Именно" },
  pl: { bag: 0, at: 0, need: 0, advice: 0, effort: "Udało mi się", irony: "To właśnie" },
  el: {
    bag: 0, at: 0, need: 0, able: 0, prefer: 0, permission: 0, promise: 0, intend: 0, advice: 0,
    decided: 0, effort: 0, possible: 0, irony: "ακριβώς",
  },
  ga: {
    need: 0, lost: 0, decided: 0, effort: 0, advice: 0, rumor: 0, able: 0, prefer: 0, promise: 0,
    outside: 0, used: 0, fact: 1, knew: "a fhios agam",
  },
};

// Mark those words, without the punctuation around them.
function mark(text, words) {
  if (typeof words === "string") return join(text).replace(words, `[${words}]`);
  const parts = text.split("/");
  const cue = parts[words].trim().replace(ENDS, "").trim();
  parts[words] = parts[words].replace(cue, `[${cue}]`);
  return parts.join("");
}

const shuffles = [[1, 2, 0], [2, 0, 1], [1, 0, 2], [2, 1, 0], [0, 2, 1]];

export async function orderPatterns(language, level, supportLang) {
  const [target, support] = await Promise.all([
    read(language),
    supportLang && supportLang !== language && read(supportLang),
  ]);
  return orderSyllabus[level].map(([slug, , thread, key], patternIndex) => {
    const frame = target.frames[slug];
    const words = wordsOf(target, slug);
    const detail = frame.split("/").findIndex((part) => part.includes("~"));
    const carries = grammarWords[language]?.[slug] ?? grammarWords.all[slug] ?? (detail === 1 ? 2 : 1);
    const meaningOf = (which, index) => join(row(support, which, wordsOf(support, which)[index]));
    const other = others[slug];

    const make = (word, index) => {
      const text = row(target, slug, word);
      const marked = mark(text, carries);
      const meaning = support ? meaningOf(slug, index) : "";
      const shuffled = () => {
        const cues = text.split("/").map((piece) => piece.trim().replace(ENDS, "").trim());
        const order = shuffles[(slug.length + index) % shuffles.length];
        return sentence("order", marked, { from: order.map((i) => cues[i]).join(" · "), meaning });
      };
      const made = {
        order: shuffled,
        gap: () => gapCard(marked, { meaning }),
        swap: () => {
          const old = words[(index + 5) % words.length];
          return { ...swapCard(join(row(target, slug, old)), old, word, marked), meaning };
        },
        own: () => ({ ...ownIdeaCard(join(frame).replace("~", "___"), join(text), sentence("", marked, {}).highlight), meaning }),
        // These two need the app's language. Without it they ask for the sentence.
        meaning: () => support ? meaningCard(marked, meaning, meaningOf(other, index), index + patternIndex) : shuffled(),
        which: () => support
          ? whichCard(marked, meaning, join(row(target, other, wordsOf(target, other)[index])), index + patternIndex)
          : gapCard(marked, { meaning }),
      };
      return made[formatAt(index, patternIndex)]();
    };

    const exercise = { kind: "build", sentences: words.map(make) };
    const [pattern] = deck(language, level, { [thread]: { [slug]: [key, exercise] } });
    if (!supportLang) return pattern;
    const outline = (text, gap) => join(text).replace(gap, "…").replace(/….$/u, "…").replace(/[.。]$/u, "");
    const shape = (data) => outline(data.shapes?.[slug] ?? data.frames[slug], "~");
    // "Ela pegou … emprestada" on a card about a bag: words that agree with the
    // detail look in the tip the way this card needs them.
    const formOf = (data, index) => {
      const word = wordsOf(data, slug)[index];
      const text = row(data, slug, word);
      return data.shapes?.[slug] || formatAt(index, patternIndex) === "own" || !text.includes(word) ? shape(data) : outline(text, word);
    };
    return {
      ...pattern,
      tips: words.map((_, index) => support ? { form: formOf(target, index), means: formOf(support, index) }
        : { rule: rules[key].why[supportLang], form: formOf(target, index) }),
      name: rules[key].title[supportLang] + " · " + shape(target),
      hint: rules.order.hint[supportLang],
    };
  });
}
