import { doc, runTransaction } from "firebase/firestore";
import { database } from "../firebaseResources/firebaseResources";
import { hasGrammarDeck } from "../data/grammar/constants";
import { loadGrammarPatternCatalog } from "../data/grammar/loader";
import { grammarExerciseForMemory } from "./grammarReview.js";
import { applyImplicitSrsSignal } from "./flashcardReview";

export function canMatchGrammar(lang, sourceMode) {
  return hasGrammarDeck(lang) && ["grammar", "tutor", "lesson", "realtime"].includes(sourceMode);
}

export async function grammarLabels(lang) {
  if (!hasGrammarDeck(lang)) return [];
  const cards = await loadGrammarPatternCatalog(lang);
  return cards.map((card) => card.label);
}

export async function matchGrammarCard(lang, tag) {
  if (!hasGrammarDeck(lang) || !tag?.startsWith("grammar:")) return null;
  const cards = await loadGrammarPatternCatalog(lang);
  // Older notes didn't include the language in their skill tag.
  return (
    cards.find(
      (card) =>
        card.label === tag || card.label === tag.replace("grammar:", "grammar:" + lang + "-"),
    ) || null
  );
}

export async function signalGrammar(npub, lang, tag, outcome, now = new Date(), source = {}) {
  if (!npub) return;
  const pattern = await matchGrammarCard(lang, tag);
  if (!pattern) return;
  const card = grammarExerciseForMemory(pattern, source) ?? pattern.sentences[0];
  return signalGrammarExercise(npub, {
    language: lang, id: card.id, patternId: pattern.id, level: pattern.level,
  }, outcome, now);
}

export async function signalGrammarExercise(npub, card, outcome, now = new Date()) {
  if (!npub) return;
  const lang = card.language;
  const ref = doc(database, "users", npub, "languageGrammarCards", lang + "_" + card.id);
  await runTransaction(database, async (tx) => {
    const prior = (await tx.get(ref)).data() || {};
    // A delayed help signal must not undo a rating submitted after the reveal.
    if (outcome === "slip" && Date.parse(prior.lastReviewedAt) >= now.getTime()) return;
    const patch = applyImplicitSrsSignal(prior, { outcome, now });
    if (patch)
      tx.set(
        ref,
        {
          ...patch,
          targetLang: lang,
          cardId: card.id,
          patternId: card.patternId,
          cefrLevel: card.level,
        },
        { merge: true },
      );
  });
}
