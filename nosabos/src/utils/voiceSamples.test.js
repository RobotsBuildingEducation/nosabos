import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { PRACTICE_LANGUAGE_VOICES } from "./geminiLiveVoices.js";
import { VOICE_SAMPLE_LINES } from "./voiceSampleLines.js";

test("every practice-language voice has a recorded sample, and no other file is shipped", () => {
  const recorded = readdirSync(new URL("../assets/voiceSamples/", import.meta.url))
    .filter((file) => file.endsWith(".m4a"))
    .map((file) => file.replace(".m4a", ""));
  const voices = Object.values(PRACTICE_LANGUAGE_VOICES).flatMap((options) =>
    options.map((option) => option.value),
  );
  assert.deepEqual(recorded.sort(), [...new Set(voices)].sort());
});

test("every practice language with voices has a sample line", () => {
  for (const lang of Object.keys(PRACTICE_LANGUAGE_VOICES)) {
    assert.ok(VOICE_SAMPLE_LINES[lang]?.trim(), lang);
  }
});
