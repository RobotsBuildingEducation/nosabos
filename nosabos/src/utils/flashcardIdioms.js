// Idiom and proverb cards ask for the practice language's own saying, not a
// word-for-word copy. The deck already holds that saying for ten languages, so
// it is the answer there; the rest get it from the model with these rules.

const SAYING_CATEGORIES = new Set(["idiom", "proverb"]);

export const isSayingCard = (card) => SAYING_CATEGORIES.has(card?.category);

/** The deck's own answer for a saying, or "" when it has none. */
export const authoredSaying = (card, targetLang) =>
  isSayingCard(card) ? String(card.concept?.[targetLang] || "").trim() : "";

export function buildFlashcardAnswerPrompt({ card, concept, targetName }) {
  const reply =
    "Reply with ONLY the translated word or phrase, nothing else. No explanations, no quotes, no punctuation unless part of the translation.";
  if (!isSayingCard(card)) {
    return `Translate "${concept}" to ${targetName}. ${reply}`;
  }
  return `"${concept}" is a ${card.category} (in English: "${card.concept?.en || concept}"). Give the ${card.category} native ${targetName} speakers really use for the same meaning. Never translate it word for word. If ${targetName} has no such ${card.category}, say the meaning in plain, natural ${targetName}. ${reply}`;
}

/** Extra grading lines for a saying; "" for every other card. */
export function sayingGradingRules({ card, targetLang, targetName }) {
  if (!isSayingCard(card)) return "";
  const reference = authoredSaying(card, targetLang);
  return `
- This card is a ${card.category} (in English: "${card.concept?.en || ""}"). Judge the meaning, not the words.${
    reference
      ? `\n- A known good answer is "${reference}". It is not the only one.`
      : ""
  }
- Say YES to any ${targetName} saying with the same meaning, and to a plain ${targetName} phrase that gives the meaning.
- Say NO to a word-for-word copy that ${targetName} speakers would not understand as this ${card.category}.`;
}

/** Extra explanation line for a saying; "" for every other card. */
export function sayingExplanationRule({ card, targetLang, targetName }) {
  if (!isSayingCard(card)) return "";
  const reference = authoredSaying(card, targetLang);
  return `
This is a ${card.category} (in English: "${card.concept?.en || ""}"). ${
    reference
      ? `Use "${reference}" as the correct translation.`
      : `Give the saying native ${targetName} speakers really use, or the plain meaning if there is none.`
  } If the student translated it word for word, say why that does not work.`;
}
