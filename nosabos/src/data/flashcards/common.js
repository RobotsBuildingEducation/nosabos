/**
 * Common flashcard utilities and constants
 */

export {
  CEFR_COLORS,
  CEFR_LEVELS,
  CEFR_LEVEL_COUNTS,
  TOTAL_FLASHCARDS,
} from "./constants.js";

// Every deck card carries its text in all ten support languages, so there is
// nothing to translate at run time. Cards made for one learner (repairs, goals)
// only have the languages they were made with, and fall back to English.
const CARD_LANGUAGES = ["en", "es", "pt", "it", "fr", "de", "ja", "hi", "ar", "zh"];

// Helper to get concept in the appropriate language
export const getConceptText = (card, supportLang) => {
  if (typeof card.concept === "string") {
    return card.concept;
  }

  // Bilingual mode picks the language from the card ID, so the same card always
  // shows the same language (no flickering)
  if (supportLang === "bilingual") {
    const hash = (card.id || "")
      .split("")
      .reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const selectedLang = CARD_LANGUAGES[hash % CARD_LANGUAGES.length];
    return card.concept[selectedLang] || card.concept.en;
  }

  return card.concept[supportLang] || card.concept.en;
};
