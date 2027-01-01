// One color family per thread, with a lighter tone for marked words. Dark text reads
// well on all of them, so they stay the same in light and dark mode.
export const GRAMMAR_INK = "#22303c";
export const GRAMMAR_THREAD_COLORS = {
  time: { paper: "#7fb8e6", mark: "#c9e3f7" },
  people: { paper: "#f39480", mark: "#fbd0c5" },
  describe: { paper: "#f5bf5a", mark: "#fce3a9" },
  ask: { paper: "#62c4b6", mark: "#b3e6de" },
  want: { paper: "#ef9dbb", mark: "#fad3e0" },
  join: { paper: "#b8a0e3", mark: "#ded1f5" },
  maybe: { paper: "#9fcb7a", mark: "#d3e9bf" },
  tone: { paper: "#d9b48f", mark: "#efdcc8" },
};

// Long sentences get smaller so the whole card fits on a phone.
export function sentenceSize(text) {
  if (text.length <= 24) return { base: "2xl", md: "3xl" };
  if (text.length <= 46) return { base: "xl", md: "2xl" };
  return { base: "lg", md: "xl" };
}

// Vocabulary uses a 28px grid over softly shaded paper.
const paperGrid = (stroke, opacity) => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><path d="M28 0H0V28" fill="none" stroke="${stroke}" stroke-opacity="${opacity}"/></svg>`,
)}")`;
export const GRAMMAR_COLOR_GRID = paperGrid(GRAMMAR_INK, 0.075);
export const GRAMMAR_LIGHT_GRID = paperGrid("#604d38", 0.035);
export const GRAMMAR_DARK_GRID = paperGrid("#94a3b8", 0.06);

export const GRAMMAR_PAPER_BACKGROUND = `${GRAMMAR_COLOR_GRID}, linear-gradient(155deg, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.22) 46%, rgba(34,48,60,0.045) 100%)`;
export const GRAMMAR_PAPER_SHADOW = "inset 0 1px 0 rgba(255,255,255,0.75), inset 0 0 0 1px rgba(255,255,255,0.23), 0 3px 0 rgba(34,48,60,0.10), 0 10px 22px rgba(34,48,60,0.12)";
