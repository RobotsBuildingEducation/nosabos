import assert from "node:assert/strict";
import test from "node:test";
import { pickSettingsProgress } from "./settingsProgress.js";

test("a settings save never writes XP or activity back", () => {
  const saved = pickSettingsProgress({
    level: "A1",
    targetLang: "es",
    pauseMs: 1200,
    showTranslations: false,
    helpRequest: "",
    totalXp: 100,
    xp: 0,
    languageXp: { es: 100 },
    lessonActivity: { es: { "2026-12-29": 3 } },
    languageLessons: { es: {} },
    courseProgress: { es: {} },
  });
  assert.deepEqual(saved, {
    level: "A1",
    targetLang: "es",
    showTranslations: false,
    pauseMs: 1200,
    helpRequest: "",
  });
});

test("settings nobody has chosen are left out, since Firestore rejects undefined", () => {
  assert.deepEqual(pickSettingsProgress({ level: "A1", tutorVoiceByLang: undefined }), { level: "A1" });
  assert.deepEqual(pickSettingsProgress(), {});
});
