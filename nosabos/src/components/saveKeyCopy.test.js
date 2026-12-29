import test from "node:test";
import assert from "node:assert/strict";
import { SUPPORT_LANGUAGE_CODES } from "../constants/supportLanguages.js";
import { SAVE_KEY_COPY, saveKeyCopy } from "./saveKeyCopy.js";

test("every app language has every line of the save-your-key window", () => {
  const english = Object.keys(SAVE_KEY_COPY.en);
  assert.deepEqual(Object.keys(SAVE_KEY_COPY).sort(), [...SUPPORT_LANGUAGE_CODES].sort());
  for (const lang of SUPPORT_LANGUAGE_CODES) {
    assert.deepEqual(Object.keys(SAVE_KEY_COPY[lang]), english, lang);
    for (const key of english) assert.ok(SAVE_KEY_COPY[lang][key].trim(), `${lang}.${key}`);
    assert.match(SAVE_KEY_COPY[lang].appsBody, /Robots Building Education/, lang);
  }
  assert.equal(saveKeyCopy("xx")("keepLearning"), "Keep learning");
});
