import { orderSyllabus } from "./orderSyllabus.js";

export const GRAMMAR_THREADS = [
  "time",
  "people",
  "describe",
  "ask",
  "want",
  "join",
  "maybe",
  "tone",
];
export const GRAMMAR_KINDS = ["meet", "build", "mix", "choose"];
// Every written deck, with the number of cards per level.
export const PARALLEL_TARGETS = ["en", "pt", "it", "fr", "de", "nl", "ja", "ru", "el", "pl", "ga"];
const levels = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"];
export const GRAMMAR_PATTERN_COUNTS = {
  ...Object.fromEntries(PARALLEL_TARGETS.map((lang) => [
    lang, Object.fromEntries(levels.map((level) => [level, GRAMMAR_THREADS.length + orderSyllabus[level].length])),
  ])),
  es: { "Pre-A1": 20, A1: 34, A2: 42, B1: 45, B2: 42, C1: 32, C2: 19 },
};
export const GRAMMAR_COUNTS = Object.fromEntries(
  Object.entries(GRAMMAR_PATTERN_COUNTS).map(([language, counts]) => [
    language, Object.fromEntries(levels.map(level => [
      level, language === "es" ? counts[level] * 4 : GRAMMAR_THREADS.length * 4 + orderSyllabus[level].length * 16,
    ])),
  ]),
);
export const GRAMMAR_DAILY_TARGET = 3;

// A language gets Grammar as soon as it has a deck. The menu, daily focus, goals,
// repair and voice all follow this.
export function hasGrammarDeck(lang) {
  return Boolean(GRAMMAR_COUNTS[lang]);
}
