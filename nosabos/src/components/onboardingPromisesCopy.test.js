import test from "node:test";
import assert from "node:assert/strict";
import { SUPPORT_LANGUAGE_CODES } from "../constants/supportLanguages.js";
import { ONBOARDING_PROMISES_COPY, PROMISE_DAILIES } from "./onboardingPromisesCopy.js";

test("every app language has every line of the promises step", () => {
  const english = Object.keys(ONBOARDING_PROMISES_COPY.en);
  for (const daily of PROMISE_DAILIES) {
    assert.ok(english.includes(`daily${daily}Title`) && english.includes(`daily${daily}Body`));
  }
  assert.ok(english.includes("daily90NoGoalBody"));
  assert.deepEqual(
    Object.keys(ONBOARDING_PROMISES_COPY).sort(),
    [...SUPPORT_LANGUAGE_CODES].sort(),
  );
  for (const lang of SUPPORT_LANGUAGE_CODES) {
    const copy = ONBOARDING_PROMISES_COPY[lang];
    assert.deepEqual(Object.keys(copy), english, lang);
    for (const key of english) assert.ok(copy[key].trim(), `${lang}.${key}`);
  }
});
