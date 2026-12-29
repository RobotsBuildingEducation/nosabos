import assert from "node:assert/strict";
import test from "node:test";

import { resolveGeminiLiveSessionVoices } from "./geminiLiveVoices.js";
import {
  resolveConversationPersona,
  resolveConversationVoices,
} from "./conversationVoicePreferences.js";

test("Conversations speaks with the learner's Tutor voice for the practiced language", () => {
  const progress = { tutorVoice: "Puck", tutorVoiceByLang: { es: "PICK_ES", ja: "PICK_JA" } };
  const tutor = (targetLang) =>
    resolveGeminiLiveSessionVoices({
      voiceByLang: progress.tutorVoiceByLang,
      classicVoice: progress.tutorVoice,
      targetLang,
    });
  for (const lang of ["es", "ja", "fr"]) {
    assert.deepEqual(resolveConversationVoices(progress, lang), tutor(lang));
  }
});

test("Conversations uses the default Tutor voice when nothing was picked", () => {
  const { voice, classicVoice } = resolveConversationVoices({}, "es");
  assert.ok(voice);
  assert.ok(classicVoice);
  assert.deepEqual(resolveConversationVoices(null, "es"), { voice, classicVoice });
});

test("Conversations consumes the selected Tutor personality", () => {
  assert.equal(
    resolveConversationPersona(
      { tutorVoicePersona: "Rude and mean" },
      "Friendly",
    ),
    "Rude and mean",
  );
});
