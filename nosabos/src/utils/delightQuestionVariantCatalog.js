// Data-only catalog of delight question variants. Kept separate from
// delightQuestionVariants.js so lesson-option selection (part of the startup
// App chunk) doesn't pull in the full generator and the lesson curriculum.
export const DELIGHT_VARIANTS = [
  {
    id: "sentence_detective",
    label: "Sentence Detective",
    icon: "🔎",
    description: "Find the broken word and repair it.",
  },
  {
    id: "dialogue_fork",
    label: "Dialogue Fork",
    icon: "💬",
    description: "Choose the most natural reply.",
  },
  {
    id: "sentence_shapeshifter",
    label: "Sentence Shapeshifter",
    icon: "✨",
    description: "Transform a sentence without losing its meaning.",
  },
  {
    id: "word_neighborhoods",
    label: "Word Neighborhoods",
    icon: "🏘️",
    description: "Sort words into the groups where they belong.",
  },
  {
    id: "morphology_forge",
    label: "Morphology Forge",
    icon: "⚒️",
    description: "Build the right word from meaningful pieces.",
  },
  {
    id: "three_clue_mystery",
    label: "Three-Clue Mystery",
    icon: "🕵️",
    description: "Name the word with as few clues as possible.",
  },
  {
    id: "listen_difference",
    label: "Listen for the Difference",
    icon: "🎧",
    description: "Hear the detail that changes the meaning.",
  },
  {
    id: "three_word_challenge",
    label: "Three-Word Challenge",
    icon: "🎨",
    description: "Create an original sentence from three cues.",
  },
  {
    id: "natural_or_weird",
    label: "Natural or Weird?",
    icon: "🌀",
    description: "Trust your ear, then uncover the repair.",
  },
];

export const DELIGHT_VARIANT_IDS = DELIGHT_VARIANTS.map(({ id }) => id);
