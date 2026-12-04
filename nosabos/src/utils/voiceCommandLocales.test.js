import assert from "node:assert/strict";
import test from "node:test";
import { SUPPORT_LANGUAGE_CODES } from "../constants/supportLanguages.js";
import {
  detectNativeVoiceEscapeIntent,
  detectVoiceActivityIntent,
  detectVoiceNavigationIntent,
  detectVoicePanelIntent,
  isClarifyingVoiceQuestion,
  isExplicitVoiceConsent,
  isExplicitVoiceRefusal,
  isPostAnswerAdvanceConfirmation,
  localizedFlashcardRating,
  mightBeAppRequest,
  normalizeSpokenCefrLevel,
  readLocalizedVoiceCommand,
  resolveVoiceChoiceIndex,
  resolveVoiceChoiceIndices,
  resolveVoiceDelightResponse,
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
  assert.deepEqual(readLocalizedVoiceCommand("प्री ए १ खोलो", "hi"), { kind: "browse_level", level: "pre a1" });
  assert.equal(normalizeSpokenCefrLevel("बी २"), "B2");
});

test("non-English support languages handle ratings, follow-ups, bare mute, multi-select, clarifications, and Delight consistently", () => {
  // Post-answer follow-ups and flashcard feelings must not falsely advance.
  assert.equal(isPostAnswerAdvanceConfirmation("oui explique", { supportLang: "fr" }), false);
  assert.equal(isPostAnswerAdvanceConfirmation("ja warum", { supportLang: "de" }), false);
  assert.equal(isPostAnswerAdvanceConfirmation("sì spiega", { supportLang: "it" }), false);
  assert.equal(isPostAnswerAdvanceConfirmation("oui difficile", { isFlashcard: true, supportLang: "fr" }), false);
  assert.equal(isPostAnswerAdvanceConfirmation("sì", { supportLang: "it" }), true);

  // Flashcard ratings handle natural phrases and trailing CJK/Arabic punctuation.
  assert.equal(localizedFlashcardRating("era difficile", "it"), "hard");
  assert.equal(localizedFlashcardRating("c'était difficile", "fr"), "hard");
  assert.equal(localizedFlashcardRating("das war schwer", "de"), "hard");
  assert.equal(localizedFlashcardRating("難しい。", "ja"), "hard");
  assert.equal(localizedFlashcardRating("简单。", "zh"), "easy");
  assert.equal(localizedFlashcardRating("वह कठिन था", "hi"), "hard");

  // Bare mute/unmute, Japanese open prefix, and Hindi pause/repeat edge cases.
  assert.equal(detectVoiceActivityIntent("muta", { supportLang: "it", targetLang: "es", surface: "tutor" }), "mute");
  assert.equal(detectVoiceActivityIntent("stumm", { supportLang: "de", targetLang: "es", surface: "tutor" }), "mute");
  assert.equal(detectVoiceActivityIntent("ミュート", { supportLang: "ja", targetLang: "es", surface: "tutor" }), "mute");
  assert.equal(detectVoiceActivityIntent("म्यूट करो", { supportLang: "hi", targetLang: "es", surface: "tutor" }), "mute");
  assert.equal(detectVoiceActivityIntent("रुको", { supportLang: "hi", targetLang: "es", surface: "tutor" }), "pause");
  assert.equal(readLocalizedVoiceCommand("सुनो", "hi"), null);
  assert.equal(detectVoiceNavigationIntent("開く チューター", { supportLang: "ja", targetLang: "es" }), "tutor");

  // Confirmations: clarifying questions and multi-word refusals in Hindi and Arabic.
  assert.equal(isClarifyingVoiceQuestion("कौन सा नोट?", { targetLang: "es", supportLang: "hi" }), true);
  assert.equal(isClarifyingVoiceQuestion("أي ملاحظة؟", { targetLang: "es", supportLang: "ar" }), true);
  assert.equal(isExplicitVoiceRefusal("नहीं इसे मत मिटाओ", { supportLang: "hi" }), true);
  assert.equal(isExplicitVoiceRefusal("لا لا تحذفه", { supportLang: "ar" }), true);

  // Multi-select choices and ordinals 6-10 across locales.
  const opts = ["A", "B", "C", "D", "E", "F"];
  assert.deepEqual(resolveVoiceChoiceIndices({ answer: "primo e secondo", supportLang: "it" }, opts), [0, 1]);
  assert.deepEqual(resolveVoiceChoiceIndices({ answer: "un et deux", supportLang: "fr" }, opts), [0, 1]);
  assert.deepEqual(resolveVoiceChoiceIndices({ answer: "पहला और दूसरा", supportLang: "hi" }, opts), [0, 1]);
  assert.deepEqual(resolveVoiceChoiceIndices({ answer: "一番と二番", supportLang: "ja" }, opts), [0, 1]);
  assert.deepEqual(resolveVoiceChoiceIndices({ answer: "第一和第二个", supportLang: "zh" }, opts), [0, 1]);
  assert.equal(resolveVoiceChoiceIndex({ answer: "sesta", supportLang: "it" }, opts), 5);
  assert.equal(resolveVoiceChoiceIndex({ answer: "sixième", supportLang: "fr" }, opts), 5);

  // Delight natural_or_weird across locales.
  assert.equal(resolveVoiceDelightResponse({ variant: "natural_or_weird" }, { answer: "strano" }).nextResponse.choice, false);
  assert.equal(resolveVoiceDelightResponse({ variant: "natural_or_weird" }, { answer: "naturale" }).nextResponse.choice, true);
  assert.equal(resolveVoiceDelightResponse({ variant: "natural_or_weird" }, { answer: "अजीब" }).nextResponse.choice, false);
  assert.equal(resolveVoiceDelightResponse({ variant: "natural_or_weird" }, { answer: "स्वाभाविक" }).nextResponse.choice, true);
});

test("localized follow-ups and refusals do not advance and explicit continuations still do", () => {
  for (const [supportLang, followup, ready] of [
    ["pt", "sim, ajuda", "sim, próxima pergunta"],
    ["it", "sì, aspetta", "sì, prossima domanda"],
    ["fr", "oui, je ne comprends pas", "oui, prochaine question"],
    ["de", "ja, ich verstehe das nicht", "ja, nächste Frage"],
    ["hi", "हाँ, थोड़ा रुको", "हाँ, आगे बढ़ो"],
    ["ar", "نعم، لا أفهم", "نعم، السؤال التالي"],
    ["ja", "はい、まだわかりません", "はい、次の問題"],
    ["zh", "是的，我没听懂", "是的，下一题"],
  ]) {
    assert.equal(isPostAnswerAdvanceConfirmation(followup, { supportLang }), false, followup);
    assert.equal(isPostAnswerAdvanceConfirmation(ready, { supportLang }), true, ready);
  }
  assert.equal(localizedFlashcardRating("oui, difficile", "fr"), "hard");
  assert.equal(localizedFlashcardRating("ja, das war schwer", "de"), "hard");
  assert.equal(localizedFlashcardRating("हाँ, मुश्किल था", "hi"), "hard");
  assert.deepEqual(readLocalizedVoiceCommand("मुझे एक संकेत दीजिए।", "hi"), { kind: "tool", name: "request_hint" });
});

test("multi-select keeps an option containing a conjunction intact", () => {
  for (const [supportLang, left, right, answer] of [
    ["en", "bread", "cheese", "bread and cheese"],
    ["pt", "pão", "queijo", "pão e queijo"],
    ["ja", "自然", "科学", "自然と科学"],
    ["zh", "西班牙", "法国", "西班牙和法国"],
  ]) {
    assert.deepEqual(resolveVoiceChoiceIndices({ answer, supportLang }, [left, right, answer]), [2], answer);
  }
});

test("explicit and negated verdicts take precedence over filler yes and no", () => {
  const question = { variant: "natural_or_weird" };
  for (const [supportLang, answer, choice] of [
    ["en", "yes, it sounds weird", false],
    ["en", "it's not natural", false],
    ["es", "no es raro", true],
    ["it", "non è strano", true],
    ["hi", "अजीब नहीं है", true],
    ["hi", "अस्वाभाविक", false],
    ["ar", "ليست طبيعية", false],
    ["ja", "自然じゃない", false],
    ["zh", "不奇怪", true],
    ["zh", "不自然", false],
  ]) {
    assert.equal(resolveVoiceDelightResponse(question, { answer, supportLang }).nextResponse.choice, choice, answer);
  }
});
