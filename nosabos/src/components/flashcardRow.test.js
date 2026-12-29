// A1 has 300 flashcards. Drawing them all froze slow devices, and in dark mode
// every unlocked card kept glowing off screen.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("./FlashcardSkillTree.jsx", import.meta.url),
  "utf8",
);

test("card rows draw in batches instead of all at once", () => {
  assert.match(source, /\{cards\.slice\(0, drawnCount\)\.map\(\(card\) => \{/);
  assert.doesNotMatch(source, /\{cards\.map\(/);
});

test("each card glow pauses while the card is off screen", () => {
  const card = source.slice(
    source.indexOf("const FlashcardCard = "),
    source.indexOf("function sortByReviewDate"),
  );
  const glows = card.match(/animation: "flashcardGlowShift|\$\{activeGlow\}/g);
  const pauses = card.match(/animationPlayState: glowPlayState/g);
  assert.equal(glows.length, 2);
  assert.equal(pauses.length, glows.length);
});
