import test from "node:test";
import assert from "node:assert/strict";
import { ONBOARDING_STEPS_COPY } from "./onboardingStepsCopy.js";

const LANGUAGES = ["en", "es", "pt", "it", "fr", "de", "ja", "hi", "ar", "zh"];

test("the voice picker and second step are written in every app language", () => {
  assert.deepEqual(Object.keys(ONBOARDING_STEPS_COPY).sort(), [...LANGUAGES].sort());
  const english = ONBOARDING_STEPS_COPY.en;
  for (const lang of LANGUAGES) {
    const copy = ONBOARDING_STEPS_COPY[lang];
    assert.deepEqual(Object.keys(copy), Object.keys(english), lang);
    for (const [key, text] of Object.entries(copy)) {
      assert.ok(text.trim(), `${lang}.${key}`);
      if (lang !== "en") assert.notEqual(text, english[key], `${lang}.${key}`);
    }
  }
});
