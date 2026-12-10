import test from "node:test";
import assert from "node:assert/strict";

import { isLegacyDefaultPersona } from "./personaDefaults.js";

test("old shipped default personas still count as untouched defaults", () => {
  assert.equal(isLegacyDefaultPersona("A friendly and helpful assistant"), true);
  assert.equal(isLegacyDefaultPersona("  a friendly and helpful assistant. "), true);
  assert.equal(isLegacyDefaultPersona("Un asistente amable y servicial"), true);
  assert.equal(isLegacyDefaultPersona("友好且乐于助人的助手"), true);
});

test("current defaults and custom personas are not legacy", () => {
  assert.equal(
    isLegacyDefaultPersona("A friendly, helpful and professional assistant"),
    false,
  );
  assert.equal(isLegacyDefaultPersona("A strict grammar coach"), false);
  assert.equal(isLegacyDefaultPersona(""), false);
  assert.equal(isLegacyDefaultPersona(null), false);
});
