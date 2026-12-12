import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_GEMINI_LIVE_VOICE,
  GEMINI_LIVE_VOICE_OPTIONS,
  PRACTICE_LANGUAGE_VOICES,
  findPracticeLanguageVoice,
  getGeminiLiveVoiceChoices,
  getGeminiLiveVoiceForModel,
  getGeminiLiveVoiceOption,
  normalizeClassicGeminiLiveVoice,
  normalizeGeminiLiveVoice,
  normalizePracticeLanguageVoices,
  resolveGeminiLiveSessionVoices,
  resolvePracticeLanguageVoice,
} from "./geminiLiveVoices.js";

test("Gemini Live voices expose Naomi (default), Michael, John, and Zephyr labels with correct API IDs", () => {
  assert.equal(DEFAULT_GEMINI_LIVE_VOICE, "Vindemiatrix");
  assert.equal(getGeminiLiveVoiceOption().label, "Naomi");
  assert.equal(GEMINI_LIVE_VOICE_OPTIONS.length, 4);

  assert.deepEqual(
    GEMINI_LIVE_VOICE_OPTIONS.map(({ value, label, type }) => [value, label, type]),
    [
      ["Vindemiatrix", "Naomi", "girl"],
      ["Enceladus", "John", "boy"],
      ["Zephyr", "Zephyr", "girl"],
      ["Charon", "Michael", "boy"],
    ],
  );
});

test("Voice normalization handles labels, spelling variants, and legacy selections", () => {
  // Friendly labels resolve to API IDs
  assert.equal(normalizeGeminiLiveVoice("Naomi"), "Vindemiatrix");
  assert.equal(normalizeGeminiLiveVoice("naomi"), "Vindemiatrix");
  assert.equal(normalizeGeminiLiveVoice("Michael"), "Charon");
  assert.equal(normalizeGeminiLiveVoice("michael"), "Charon");
  assert.equal(normalizeGeminiLiveVoice("John"), "Enceladus");
  assert.equal(normalizeGeminiLiveVoice("john"), "Enceladus");
  assert.equal(normalizeGeminiLiveVoice("Zephyr"), "Zephyr");

  // User spelling variants
  assert.equal(normalizeGeminiLiveVoice("Vindematrix"), "Vindemiatrix");
  assert.equal(normalizeGeminiLiveVoice("vindematrix"), "Vindemiatrix");
  assert.equal(normalizeGeminiLiveVoice("Vindemeatrix"), "Vindemiatrix");

  // Direct exact API IDs
  assert.equal(normalizeGeminiLiveVoice("Vindemiatrix"), "Vindemiatrix");
  assert.equal(normalizeGeminiLiveVoice("Charon"), "Charon");
  assert.equal(normalizeGeminiLiveVoice("Enceladus"), "Enceladus");

  // OpenAI voice settings default to Naomi (Vindemiatrix)
  assert.equal(normalizeGeminiLiveVoice("marin"), "Vindemiatrix");
  assert.equal(normalizeGeminiLiveVoice("cedar"), "Vindemiatrix");
  assert.equal(normalizeGeminiLiveVoice("alloy"), "Vindemiatrix");
  assert.equal(normalizeGeminiLiveVoice("echo"), "Vindemiatrix");
  assert.equal(normalizeGeminiLiveVoice("shimmer"), "Vindemiatrix");

  // Legacy mappings
  assert.equal(normalizeGeminiLiveVoice("Trey"), "Enceladus");
  assert.equal(normalizeGeminiLiveVoice("David"), "Charon");
});

test("Unknown voices fallback to the default Naomi (Vindemiatrix) voice", () => {
  assert.equal(normalizeGeminiLiveVoice("unknown-voice"), DEFAULT_GEMINI_LIVE_VOICE);
  assert.equal(normalizeGeminiLiveVoice(""), DEFAULT_GEMINI_LIVE_VOICE);
  assert.equal(normalizeGeminiLiveVoice(null), DEFAULT_GEMINI_LIVE_VOICE);
});

test("every practice language has one default voice plus a female and a male voice", () => {
  for (const [lang, options] of Object.entries(PRACTICE_LANGUAGE_VOICES)) {
    assert.equal(options.filter((o) => o.isDefault).length, 1, lang);
    assert.ok(options[0].isDefault, `${lang} lists its default first`);
    assert.deepEqual(options.map((o) => o.type).sort(), ["boy", "girl"], lang);
    for (const option of options) assert.equal(option.description, undefined);
  }
});

test("library voice IDs pass through normalization unchanged", () => {
  assert.equal(normalizeGeminiLiveVoice("es-419-advisor-4"), "es-419-advisor-4");
  assert.equal(normalizeGeminiLiveVoice("ES-419-Advisor-4"), "es-419-advisor-4");
  assert.equal(normalizeGeminiLiveVoice("en-us-knox"), "en-us-knox");
  assert.equal(normalizeGeminiLiveVoice("en-us-enya"), "en-us-enya");
  // Legacy unprefixed US English IDs migrate to the locale-prefixed IDs
  assert.equal(normalizeGeminiLiveVoice("knox"), "en-us-knox");
  assert.equal(normalizeGeminiLiveVoice("enya"), "en-us-enya");
});

test("the Gemini 4 Live voice is saved per practice language, else that language's default", () => {
  assert.equal(resolvePracticeLanguageVoice(null, "es"), "es-419-advisor-4");
  assert.equal(resolvePracticeLanguageVoice({}, "en"), "en-us-knox");
  assert.equal(resolvePracticeLanguageVoice({ en: "enya" }, "en"), "en-us-enya");
  assert.equal(resolvePracticeLanguageVoice({ en: "en-us-enya" }, "en"), "en-us-enya");
  assert.equal(resolvePracticeLanguageVoice({}, "pt"), "pt-br-assistant-1");
  const saved = { es: "es-419-commercial-1" };
  assert.equal(resolvePracticeLanguageVoice(saved, "es"), "es-419-commercial-1");
  assert.equal(resolvePracticeLanguageVoice(saved, "es-MX"), "es-419-commercial-1");
  // No carry-over: another language keeps its own default
  assert.equal(resolvePracticeLanguageVoice(saved, "fr"), "fr-ca-advisor-4");
  // A voice saved under the wrong language is ignored
  assert.equal(resolvePracticeLanguageVoice({ fr: "es-419-commercial-1" }, "fr"), "fr-ca-advisor-4");
  assert.equal(resolvePracticeLanguageVoice({}, "nah"), "");
  assert.deepEqual(
    normalizePracticeLanguageVoices({ es: "ES-419-Commercial-1", en: "enya", fr: "knox", xx: "a" }),
    { es: "es-419-commercial-1", en: "en-us-enya" },
  );
  assert.equal(findPracticeLanguageVoice("alonso", "es")?.value, "es-419-commercial-1");
  assert.equal(findPracticeLanguageVoice("Alonso", "fr"), null);
  assert.equal(findPracticeLanguageVoice("enya", "en")?.value, "en-us-enya");
  assert.equal(findPracticeLanguageVoice("Naomi", "en")?.value, "en-us-enya");
});

test("Xochitl's dialogue voice stays on Gemini 4 Live without entering the tutor picker", () => {
  const voice = "es-419-commercial-8";
  assert.equal(getGeminiLiveVoiceForModel(voice, "gemini-4-live"), voice);
  assert.equal(getGeminiLiveVoiceForModel(voice, "gemini-3.8-live"), DEFAULT_GEMINI_LIVE_VOICE);
  assert.ok(!getGeminiLiveVoiceChoices("es", "gemini-4-live").some(({ value }) => value === voice));
});

test("Huitzilin's dialogue voice stays on Gemini 4 Live without entering the tutor picker", () => {
  const voice = "es-419-csagent-8";
  assert.equal(getGeminiLiveVoiceForModel(voice, "gemini-4-live"), voice);
  assert.equal(getGeminiLiveVoiceForModel(voice, "gemini-3.8-live"), DEFAULT_GEMINI_LIVE_VOICE);
  assert.ok(!getGeminiLiveVoiceChoices("es", "gemini-4-live").some(({ value }) => value === voice));
});

test("the dog's female dialogue voice stays on Gemini 4 Live without entering the tutor picker", () => {
  const voice = "es-419-commercial-6";
  assert.equal(getGeminiLiveVoiceForModel(voice, "gemini-4-live"), voice);
  assert.equal(getGeminiLiveVoiceForModel(voice, "gemini-3.8-live"), DEFAULT_GEMINI_LIVE_VOICE);
  assert.ok(!getGeminiLiveVoiceChoices("es", "gemini-4-live").some(({ value }) => value === voice));
});

test("sessions get the practice-language voice plus the backup voice (default Naomi)", () => {
  assert.deepEqual(resolveGeminiLiveSessionVoices({ targetLang: "es" }), {
    voice: "es-419-advisor-4",
    classicVoice: "Vindemiatrix",
  });
  assert.deepEqual(
    resolveGeminiLiveSessionVoices({
      voiceByLang: { de: "de-de-advisor-3" },
      classicVoice: "Charon",
      targetLang: "de",
    }),
    { voice: "de-de-advisor-3", classicVoice: "Charon" },
  );
  // Unmapped practice language: the backup voice is the voice
  assert.deepEqual(resolveGeminiLiveSessionVoices({ classicVoice: "Zephyr", targetLang: "nah" }), {
    voice: "Zephyr",
    classicVoice: "Zephyr",
  });
  // The backup field never holds a library voice
  assert.equal(normalizeClassicGeminiLiveVoice("es-419-advisor-4"), "Vindemiatrix");
  assert.equal(getGeminiLiveVoiceOption("Charon").label, "Michael");
});

test("older Live models speak with the backup voice instead of a library voice", () => {
  assert.equal(getGeminiLiveVoiceForModel("es-419-advisor-4", "gemini-4-live", "Charon"), "es-419-advisor-4");
  assert.equal(getGeminiLiveVoiceForModel("es-419-advisor-4", "gemini-3.1-flash-live-preview"), "Vindemiatrix");
  assert.equal(getGeminiLiveVoiceForModel("es-419-advisor-4", "gemini-3.1-flash-live-preview", "Charon"), "Charon");
  assert.equal(getGeminiLiveVoiceForModel("es-419-commercial-1", "gemini-3.8-live", "Zephyr"), "Zephyr");
  assert.equal(getGeminiLiveVoiceForModel("Zephyr", "gemini-3.8-live", "Charon"), "Zephyr");
  assert.equal(getGeminiLiveVoiceForModel("Zephyr", "gemini-4-live"), "Zephyr");
});

test("the voice list follows the model sessions are on", () => {
  assert.deepEqual(
    getGeminiLiveVoiceChoices("es", "gemini-4-live").map((v) => v.label),
    ["Xochitl", "Alonso"],
  );
  assert.equal(getGeminiLiveVoiceChoices("es", "gemini-3.1-flash-live-preview"), GEMINI_LIVE_VOICE_OPTIONS);
  assert.equal(getGeminiLiveVoiceChoices("nah", "gemini-4-live"), GEMINI_LIVE_VOICE_OPTIONS);
});
