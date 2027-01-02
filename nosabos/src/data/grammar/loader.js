import { fourCards } from "./formats.js";
import { GRAMMAR_COUNTS } from "./constants.js";
import { tipText } from "./copy.js";
import { guide } from "./guided.js";

// The cards and their words are separate files, so a learner only downloads the
// level they are on, in their own app language.
const DECKS = {
  es: {
    cards: (level) => import(`./es/${level}.js`),
    text: (level, lang) => import(`./es/text/${level}.${lang}.js`),
    hints: (lang) => import(`./es/text/hints.${lang}.js`),
  },
};

// Patterns about who you are talking to, where the sentence itself is the choice.
const tones = new Set(["friend-boss", "three-tones", "irony"]);

const kinds = { choose: "choose", swap: "meet", join: "mix" };

// Keeps an ending like "-an" on one line instead of leaving its hyphen behind.
const keepEndings = (text) => text.replace(/(^|[^a-zà-ÿ])-(?=[a-zà-ÿ])/gi, "$1-\u2060");

const fileOf = (level) => level.toLowerCase();

// Without an app language the cards come without their name, hint, reason and
// meanings. That is enough to match a label.
export async function loadGrammarPatterns(language, level, supportLang) {
  if (!GRAMMAR_COUNTS[language]?.[level]) return [];
  const deck = DECKS[language];
  if (!deck) {
    const [{ loadParallelLevel }, { orderPatterns }] = await Promise.all([
      import("./parallel.js"), import("./order.js"),
    ]);
    const [base, extension] = await Promise.all([
      loadParallelLevel(language, level, supportLang), orderPatterns(language, level, supportLang),
    ]);
    return [...base, ...extension];
  }
  const [cards, text, hints] = await Promise.all([
    deck.cards(fileOf(level)),
    supportLang && deck.text(fileOf(level), supportLang),
    supportLang && deck.hints(supportLang),
  ]);
  const clear = cards.default.map((card) => ({
    ...card, sentences: card.sentences.map((entry, index) => ({
      ...fourCards(entry, index, { spanish: true, varied: true, tone: tones.has(card.slug) }), id: entry.id,
    })),
  }));
  if (!supportLang) return clear;
  return clear.map((card) => {
    const [name, why, ...meanings] = text.default[card.slug];
    return {
      ...card,
      name: keepEndings(name),
      tip: { rule: keepEndings(why) },
      hint: keepEndings(hints.default[card.hintKey]),
      // Someone who practices the language their app is in needs no translation.
      sentences: card.sentences.map((entry, i) => ({ ...entry, meaning: meanings[i] || "" })),
    };
  });
}

// Every level up to `through`, or all of them.
export async function loadGrammarPatternCatalog(language, through, supportLang) {
  const levels = Object.keys(GRAMMAR_COUNTS[language] || {});
  const selected = through ? levels.slice(0, levels.indexOf(through) + 1) : levels;
  const decks = await Promise.all(
    selected.map((level) => loadGrammarPatterns(language, level, supportLang)),
  );
  return decks.flat();
}

// Keep pattern IDs for memory, prerequisites and saved focus selections. Each
// sentence ID is also the permanent key of its own independent review document.
export function exerciseCards(patterns, supportLang) {
  return patterns.flatMap(({ id: patternId, sentences, tip, tips, ...pattern }) =>
    sentences.map((entry, index) => {
      const shown = tips?.[index] ?? tip;
      const card = {
        ...pattern,
        patternId,
        id: entry.id,
        kind: kinds[entry.task] ?? "build",
        sentence: entry,
        ...(shown && { tip: shown, why: tipText(shown) }),
      };
      return guide(card, supportLang);
    }),
  );
}

export async function loadGrammarLevel(language, level, supportLang) {
  return exerciseCards(await loadGrammarPatterns(language, level, supportLang), supportLang);
}

export async function loadGrammarCatalog(language, through, supportLang) {
  return exerciseCards(await loadGrammarPatternCatalog(language, through, supportLang), supportLang);
}
