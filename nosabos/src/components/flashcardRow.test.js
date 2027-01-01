// A1 has 300 flashcards. Drawing them all froze slow devices, and in dark mode
// every unlocked card kept glowing off screen.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("./DeckParts.jsx", import.meta.url),
  "utf8",
);

test("card rows draw in batches instead of all at once", () => {
  assert.match(source, /\{cards\.slice\(0, drawnCount\)\.map\(\(card\) => \{/);
  assert.doesNotMatch(source, /\{cards\.map\(/);
});

test("each card glow pauses while the card is off screen", () => {
  const card = source.slice(
    source.indexOf("const DeckTile = "),
    source.indexOf("function DashboardStat"),
  );
  const glows = card.match(/animation: "flashcardGlowShift|\$\{activeGlow\}/g);
  const pauses = card.match(/animationPlayState: glowPlayState/g);
  assert.equal(glows.length, 2);
  assert.equal(pauses.length, glows.length);
});

test("all eight grammar threads have their own colors", async () => {
  const { GRAMMAR_THREADS } = await import("../data/grammar/constants.js");
  const { GRAMMAR_THREAD_COLORS } = await import("./grammarLook.js");
  const { flashcardAccent } = await import("./flashcardAccent.js");
  for (const light of [true, false]) {
    assert.equal(flashcardAccent(undefined, light), null);
    const styles = GRAMMAR_THREADS.map(thread =>
      flashcardAccent(GRAMMAR_THREAD_COLORS[thread].paper, light));
    assert.equal(new Set(styles.map(s => s.background)).size, 8);
    assert.equal(new Set(styles.map(s => s.borderColor)).size, 8);
  }
});

test("locked cards are gray in every mode, whatever their subject color", () => {
  assert.match(source, /const tint = isLocked \? null : flashcardAccent\(/);
  assert.match(source, /filter=\{isLocked \? "grayscale\(100%\)" : "none"\}/);
});
