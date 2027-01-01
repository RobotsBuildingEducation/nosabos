// The same paper, grid and frame can carry a subject color independently
// of level and review status. The accent is a six-digit hex color.
export function flashcardAccent(accent, light, locked = false) {
  if (!accent) return null;
  return {
    background: light
      ? `linear-gradient(180deg, ${accent}${locked ? "94" : "c4"} 0%, ${accent}40 58%, #f4ede3 100%), #fffcf7`
      : `radial-gradient(circle at 20% 15%, ${accent}40, transparent 42%), radial-gradient(circle at 82% 25%, ${accent}24, transparent 40%), radial-gradient(circle at 50% 100%, ${accent}30, transparent 62%), linear-gradient(180deg, ${accent}3d, #051024e6), #08142b`,
    borderColor: `${accent}${locked ? "a8" : "ed"}`,
    ringColor: `${accent}55`,
  };
}
