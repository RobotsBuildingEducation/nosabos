import { buildVoicePersonaReminder } from "./voicePersonaPrompt.js";

// The partner speaks only the language being practiced.
export function buildLanguageRule(tLang) {
  let strict;
  if (tLang === "nah") {
    strict =
      "Respond ONLY in Eastern Huasteca Nahuatl (Náhuatl Huasteco Oriental). Do not use Spanish or English.";
  } else if (tLang === "es") {
    strict = "Responde ÚNICAMENTE en español. No uses inglés ni náhuatl.";
  } else if (tLang === "pt") {
    strict =
      "Responda APENAS em português brasileiro. Não use espanhol ou inglês.";
  } else if (tLang === "fr") {
    strict =
      "Réponds UNIQUEMENT en français. N'utilise ni l'anglais ni l'espagnol.";
  } else if (tLang === "it") {
    strict = "Rispondi SOLO in italiano. Non usare inglese o spagnolo.";
  } else if (tLang === "zh") {
    strict =
      "请只用普通话中文回答。不要使用英语或西班牙语。Respond ONLY in Mandarin Chinese.";
  } else if (tLang === "nl") {
    strict =
      "Antwoord ALLEEN in het Nederlands. Gebruik geen Engels of Spaans.";
  } else if (tLang === "ja") {
    strict =
      "日本語のみで応答してください。英語やスペイン語は使用しないでください。Respond ONLY in Japanese.";
  } else if (tLang === "ru") {
    strict =
      "Отвечайте ТОЛЬКО на русском языке. Не используйте английский или испанский. Respond ONLY in Russian.";
  } else if (tLang === "de") {
    strict =
      "Antworten Sie NUR auf Deutsch. Verwenden Sie kein Englisch oder Spanisch. Respond ONLY in German.";
  } else if (tLang === "el") {
    strict =
      "Απαντήστε ΜΟΝΟ στα ελληνικά. Μην χρησιμοποιείτε αγγλικά ή ισπανικά. Respond ONLY in Greek.";
  } else if (tLang === "pl") {
    strict =
      "Odpowiadaj TYLKO po polsku. Nie używaj angielskiego ani hiszpańskiego. Respond ONLY in Polish.";
  } else if (tLang === "ga") {
    strict =
      "Freagair i nGaeilge AMHÁIN. Ná húsáid Béarla ná Spáinnis. Respond ONLY in Irish.";
  } else if (tLang === "yua") {
    strict =
      "T'aanen tu'ux maaya t'aan. Ma' a ts'íibaj inglés wa español. Respond ONLY in Yucatec Maya.";
  } else {
    strict =
      "Respond ONLY in English. Do not use Spanish or Eastern Huasteca Nahuatl.";
  }
  return strict;
}

// Gemini gets the full conversation policy when the call opens, and can't be
// given a new one until its next session. So each turn repeats, briefly, the
// rules it must not drift from plus the goal as it stands right now.
export function buildConversationTurnRules({
  languageRule = "",
  level = "",
  goal = "",
  shepherdNote = "",
  persona = "",
} = {}) {
  return [
    languageRule,
    level ? `Stay at the learner's level (${level}).` : "",
    "Keep the reply very brief (25 words or fewer) and natural.",
    goal,
    shepherdNote,
    buildVoicePersonaReminder(persona),
  ]
    .map((line) => String(line || "").trim())
    .filter(Boolean)
    .join("\n");
}

// Gemini reads this as a message in the conversation, so it says plainly that
// the learner's spoken turn is the thing to answer.
export function buildConversationResponseCreateEvent(rules = {}) {
  return {
    type: "response.create",
    response: {
      output_modalities: ["audio"],
      instructions: [
        "The learner has just finished speaking. Answer what they said, out loud, as their conversation partner. The notes below are private: follow them, and never read them aloud or mention them.",
        buildConversationTurnRules(rules),
      ].join("\n"),
      metadata: { kind: "conversation" },
    },
  };
}
