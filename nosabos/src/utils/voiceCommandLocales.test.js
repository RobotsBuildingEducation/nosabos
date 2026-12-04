import assert from "node:assert/strict";
import test from "node:test";
import { SUPPORT_LANGUAGE_CODES } from "../constants/supportLanguages.js";
import {
  detectNativeVoiceEscapeIntent,
  detectVoiceActivityIntent,
  detectVoiceNavigationIntent,
  detectVoicePanelIntent,
  isExplicitVoiceConsent,
  mightBeAppRequest,
  readLocalizedVoiceCommand,
  resolveVoiceChoiceIndex,
} from "./handsFreeVoice.js";
import { resolveTutorLessonsVoiceCommand } from "./tutorLessonsVoice.js";

const phrases = {
  en: ["go to Tutor", "pause", "pause voice mode", "open lessons", "the main one"],
  es: ["ir al tutor", "pausa la llamada", "pausar el modo voz", "abre las lecciones", "la segunda"],
  pt: ["abra o tutor", "pause a chamada", "pause o modo de voz", "abra lições", "segunda"],
  it: ["apri il tutor", "metti in pausa la chiamata", "metti in pausa la modalità vocale", "apri le lezioni", "seconda"],
  fr: ["ouvre le tuteur", "mets l’appel en pause", "mets le mode vocal en pause", "ouvre les leçons", "deuxième"],
  de: ["öffne den Tutor", "pausiere den Anruf", "pausiere den Sprachmodus", "öffne die Lektionen", "zweite"],
  ja: ["チューターを開いて。", "通話を一時停止して。", "音声モードを一時停止して。", "レッスンを開いて", "二つ目"],
  hi: ["मुझे ट्यूटर पर ले चलो।", "कॉल थोड़ी देर के लिए रोक दो", "वॉइस मोड रोक दो", "मुझे पाठ दिखाओ", "मुख्य पाठ"],
  ar: ["افتح المدرس", "أوقف المكالمة مؤقتًا", "أوقف الوضع الصوتي مؤقتا", "افتح الدروس", "الثاني"],
  zh: ["打开导师。", "暂停通话", "暂停语音模式", "打开课程", "第二个"],
};

test("each supported locale can route common commands and answer the Tutor lesson choice", () => {
  assert.deepEqual(Object.keys(phrases).sort(), [...SUPPORT_LANGUAGE_CODES].sort());
  for (const [supportLang, [open, pause, guide, lessons, choice]] of Object.entries(phrases)) {
    const context = { supportLang, targetLang: "nl", surface: "tutor" };
    assert.equal(detectVoiceNavigationIntent(open, context), "tutor", open);
    assert.equal(detectVoiceActivityIntent(pause, context), "pause", pause);
    assert.deepEqual(detectNativeVoiceEscapeIntent(guide, context), { action: "pause_voice" }, guide);
    assert.match(detectVoicePanelIntent(lessons, context)?.question || "", /Tutor lessons/, lessons);
    assert.deepEqual(detectVoicePanelIntent(choice, { ...context, awaitingChoice: true }), { destination: "lessons" }, choice);
  }
});

test("Hinglish and Hindi go through command routing, with explicit call, guide, and timer targets", () => {
  const context = { supportLang: "hi-IN", targetLang: "es", surface: "conversations" };
  for (const phrase of ["Tutor खोलो", "Tutor kholo", "ट्यूटर में चलो"]) {
    assert.equal(detectVoiceNavigationIntent(phrase, context), "tutor", phrase);
  }
  assert.equal(detectVoiceActivityIntent("pause karo", context), "pause");
  assert.deepEqual(detectNativeVoiceEscapeIntent("voice mode pause karo", context), { action: "pause_voice" });
  assert.deepEqual(readLocalizedVoiceCommand("टाइमर रोक दो", context.supportLang), { kind: "timer", action: "pause" });
  assert.equal(detectVoiceActivityIntent("टाइमर रोक दो", context), "");
  assert.equal(detectVoiceActivityIntent("कॉल मत रोकना", context), "");
  assert.equal(mightBeAppRequest("कॉल मत रोकना", context), false);
  assert.equal(mightBeAppRequest("क्या थोड़ा ब्रेक मिल सकता है", context), true);
  assert.equal(detectVoiceNavigationIntent("मैं रोज़ पाठ पढ़ता हूँ", context), "");
  assert.equal(detectVoicePanelIntent("मेरी बातचीत अच्छी है", context), null);
});

test("lesson pickers accept localized ordinals and names while requesting clarification on duplicate titles", () => {
  const lessons = [{ titles: ["पहली मुलाकात", "First meeting"] }, { titles: ["खाना", "Meals"] }];
  const hi = { lessons, supportLang: "hi" };
  assert.deepEqual(resolveTutorLessonsVoiceCommand("पाठ २ खोलो", hi), { action: "preview", index: 1 });
  assert.deepEqual(resolveTutorLessonsVoiceCommand("दूसरा पाठ शुरू करो", hi), { action: "start", index: 1 });
  assert.deepEqual(resolveTutorLessonsVoiceCommand("इसे शुरू करो", { ...hi, previewOpen: true }), { action: "start", index: -1 });
  assert.deepEqual(resolveTutorLessonsVoiceCommand("वापस जाओ", { ...hi, previewOpen: true }), { action: "close_preview" });
  assert.deepEqual(resolveTutorLessonsVoiceCommand("दूसरा पाठ मत खोलो", hi), null);
  assert.deepEqual(resolveTutorLessonsVoiceCommand("खाना खोलो", { ...hi, lessons: [...lessons, lessons[1]] }), { action: "ambiguous" });
  assert.deepEqual(resolveTutorLessonsVoiceCommand("affiche la deuxième", { lessons, supportLang: "fr" }), { action: "preview", index: 1 });
  assert.equal(resolveVoiceChoiceIndex({ answer: "विकल्प २", supportLang: "hi" }, ["A", "B"]), 1);
  assert.equal(resolveVoiceChoiceIndex({ answer: "الخيار ٢", supportLang: "ar" }, ["A", "B"]), 1);
});

test("localized confirmations require explicit consent", () => {
  const hi = { supportLang: "hi", targetLang: "hi" };
  assert.equal(isExplicitVoiceConsent("हाँ जी", hi), true);
  assert.equal(isExplicitVoiceConsent("हाँ, लेकिन कौन सा", hi), false);
  assert.equal(isExplicitVoiceConsent("हाँ?", hi), false);
  assert.equal(isExplicitVoiceConsent("haan lekin kaunsa", hi), false);
  assert.equal(isExplicitVoiceConsent("はい、どれですか", { supportLang: "ja" }), false);
  assert.equal(isExplicitVoiceConsent("是的", { supportLang: "zh" }), true);
  assert.equal(isExplicitVoiceConsent("是的但是为什么", { supportLang: "zh" }), false);
  assert.equal(isExplicitVoiceConsent("अगला", hi), false);
});

test("Hindi routes each lesson module to its own destination", () => {
  const context = { supportLang: "hi", targetLang: "es" };
  for (const [phrase, destination] of [
    ["शब्दावली खोलो", "vocabulary"],
    ["व्याकरण खोलो", "grammar"],
    ["रीडिंग दिखाओ", "reading"],
    ["कहानियाँ खोलो", "stories"],
    ["पाठ की बातचीत खोलो", "chat"],
    ["गेम खोलो", "game"],
  ]) {
    assert.equal(detectVoiceNavigationIntent(phrase, context), destination, phrase);
  }
  assert.deepEqual(readLocalizedVoiceCommand("स्तर बी २ खोलो", "hi"), { kind: "browse_level", level: "b2" });
});
