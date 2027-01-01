// src/utils/handsFreeVoice.js
//
// Pure domain helpers, localized UI copy, tool schema builder, prompt builders,
// and deterministic voice-answer resolvers for Phase 1 Hands-Free ("Voice-Only")
// Daily Focus mode.

import { buildVoicePersonaPolicy } from "./voicePersonaPrompt.js";
import {
  hasLocalizedVoiceCommands,
  isLocalizedCommandNegated,
  localizedFlashcardRating,
  localizedPanelReference,
  localizedVoiceOrdinal,
  localizedVoiceReply,
  mightBeLocalizedAppRequest,
  normalizeVoiceText,
  readLocalizedVoiceCommand,
} from "./voiceCommandLocales.js";

export { hasLocalizedVoiceCommands, localizedFlashcardRating, normalizeVoiceText, readLocalizedVoiceCommand } from "./voiceCommandLocales.js";

function pickCopy(lang, copy) {
  if (!copy || typeof copy !== "object") return "";
  const normalized =
    typeof lang === "string" && lang.trim()
      ? lang.trim().toLowerCase().split("-")[0]
      : "en";
  return copy[normalized] || copy.en || "";
}

export const HANDS_FREE_VOICE_COPY = {
  toggleLabel: {
    en: "Voice-only mode",
    es: "Modo solo voz",
    pt: "Modo somente voz",
    fr: "Mode voix uniquement",
    it: "Modalità solo voce",
    de: "Nur-Sprachmodus",
    ja: "音声のみモード",
    zh: "纯语音模式",
    ru: "Только голосом",
    ar: "وضع الصوت فقط",
    hi: "केवल वॉइस मोड",
  },
  toggleHint: {
    en: "Hands-free live voice guide",
    es: "Guía de voz en vivo manos libres",
    pt: "Guia de voz ao vivo sem usar as mãos",
    fr: "Guide vocal mains libres en direct",
    it: "Guida vocale dal vivo a mani libere",
    de: "Freihändiger Live-Sprachguide",
    ja: "ハンズフリー音声ガイド",
    zh: "免提实时语音引导",
    ru: "Живой голосовой гид без рук",
    ar: "مرشد صوتي مباشر بدون استخدام اليدين",
    hi: "हैंड्स-फ़्री लाइव वॉइस गाइड",
  },
  statusConnecting: {
    en: "Connecting voice…",
    es: "Conectando voz…",
    pt: "Conectando voz…",
    fr: "Connexion vocale…",
    it: "Connessione vocale…",
    de: "Sprache verbindet…",
    ja: "音声接続中…",
    zh: "正在连接语音…",
    ru: "Подключение голоса…",
    ar: "جارٍ توصيل الصوت…",
    hi: "वॉइस कनेक्ट हो रही है…",
  },
  statusListening: {
    en: "Listening",
    es: "Escuchando",
    pt: "Ouvindo",
    fr: "À l'écoute",
    it: "In ascolto",
    de: "Hört zu",
    ja: "聞き取り中",
    zh: "正在倾听",
    ru: "Слушаю",
    ar: "يستمع",
    hi: "सुन रहा है",
  },
  statusSpeaking: {
    en: "Speaking",
    es: "Hablando",
    pt: "Falando",
    fr: "Parle",
    it: "Sta parlando",
    de: "Spricht",
    ja: "再生中",
    zh: "正在说话",
    ru: "Говорит",
    ar: "يتحدث",
    hi: "बोल रहा है",
  },
  statusThinking: {
    en: "Checking…",
    es: "Revisando…",
    pt: "Verificando…",
    fr: "Vérification…",
    it: "Controllo…",
    de: "Prüft…",
    ja: "確認中…",
    zh: "正在检查…",
    ru: "Проверяю…",
    ar: "جارٍ التحقق…",
    hi: "जाँच हो रही है…",
  },
  statusPaused: {
    en: "Voice paused",
    es: "Voz en pausa",
    pt: "Voz pausada",
    fr: "Voix en pause",
    it: "Voce in pausa",
    de: "Sprache pausiert",
    ja: "音声一時停止",
    zh: "语音已暂停",
    ru: "Голос на паузе",
    ar: "الصوت متوقف مؤقتاً",
    hi: "वॉइस रुकी हुई है",
  },
  statusDozing: {
    en: "Dozing — just speak to wake",
    es: "En reposo: habla para despertar",
    pt: "Em repouso — fale para acordar",
    fr: "En veille — parle pour réveiller",
    it: "In pausa — parla per riattivare",
    de: "Ruht — sprich zum Aufwecken",
    ja: "おやすみ中 — 話しかけると再開",
    zh: "休眠中——说话即可唤醒",
    ru: "Дремлет — скажи что-нибудь",
    ar: "نايم — اتكلم عشان يصحى",
    hi: "आराम में — जगाने के लिए बोलें",
  },
  statusYielding: {
    en: "Live voice active",
    es: "Voz en vivo activa",
    pt: "Voz ao vivo ativa",
    fr: "Voix en direct active",
    it: "Voce dal vivo attiva",
    de: "Live-Sprache aktiv",
    ja: "ライブ音声中",
    zh: "实时语音中",
    ru: "Живой голос активен",
    ar: "الصوت المباشر نشط",
    hi: "लाइव वॉइस सक्रिय",
  },
  pauseAria: {
    en: "Pause voice guide",
    es: "Pausar guía de voz",
    pt: "Pausar guia de voz",
    fr: "Mettre le guide vocal en pause",
    it: "Metti in pausa la guida vocale",
    de: "Sprachguide pausieren",
    ja: "音声ガイドを一時停止",
    zh: "暂停语音引导",
    ru: "Пауза голосового гида",
    ar: "إيقاف المرشد الصوتي مؤقتاً",
    hi: "वॉइस गाइड रोकें",
  },
  resumeAria: {
    en: "Resume voice guide",
    es: "Reanudar guía de voz",
    pt: "Retomar guia de voz",
    fr: "Reprendre le guide vocal",
    it: "Riprendi la guida vocale",
    de: "Sprachguide fortsetzen",
    ja: "音声ガイドを再開",
    zh: "恢复语音引导",
    ru: "Возобновить голосовой гид",
    ar: "استئناف المرشد الصوتي",
    hi: "वॉइस गाइड फिर शुरू करें",
  },
  exitAria: {
    en: "Exit voice-only mode",
    es: "Salir del modo solo voz",
    pt: "Sair do modo somente voz",
    fr: "Quitter le mode voix uniquement",
    it: "Esci dalla modalità solo voce",
    de: "Nur-Sprachmodus beenden",
    ja: "音声のみモードを終了",
    zh: "退出纯语音模式",
    ru: "Выйти из голосового режима",
    ar: "الخروج من وضع الصوت فقط",
    hi: "केवल वॉइस मोड बंद करें",
  },
  takeOverAria: {
    en: "Interrupt and speak to voice guide",
    es: "Interrumpir y hablar con la guía de voz",
    pt: "Interromper e falar com o guia de voz",
    fr: "Interrompre et parler au guide vocal",
    it: "Interrompi e parla con la guida vocale",
    de: "Unterbrechen und mit dem Sprachguide sprechen",
    ja: "中断して音声ガイドに話す",
    zh: "打断并对语音引导说话",
    ru: "Прервать и обратиться к голосовому гиду",
    ar: "مقاطعة والتحدث إلى المرشد الصوتي",
    hi: "रोकें और वॉइस गाइड से बात करें",
  },
  fallbackTitle: {
    en: "Continuing in tap mode",
    es: "Continuando en modo táctil",
    pt: "Continuando no modo de toque",
    fr: "Poursuite en mode tactile",
    it: "Continuo in modalità tocco",
    de: "Weiter im Tipp-Modus",
    ja: "タップモードで続行します",
    zh: "已切换为触控模式继续",
    ru: "Продолжаем в обычном режиме",
    ar: "المتابعة في وضع اللمس",
    hi: "टैप मोड में जारी रखा जा रहा है",
  },
  fallbackDescription: {
    en: "Couldn't start live voice right now. You can keep going by tapping.",
    es: "No se pudo iniciar la voz en vivo ahora. Puedes seguir tocando la pantalla.",
    pt: "Não foi possível iniciar a voz ao vivo agora. Você pode continuar tocando.",
    fr: "Impossible de démarrer la voix en direct. Vous pouvez continuer en touchant.",
    it: "Impossibile avviare la voce dal vivo ora. Puoi continuare toccando.",
    de: "Live-Sprache konnte gerade nicht gestartet werden. Du kannst per Tippen weitermachen.",
    ja: "ライブ音声を開始できませんでした。タップして続けられます。",
    zh: "暂时无法启动实时语音，你可以继续点击操作。",
    ru: "Не удалось запустить голосовой режим. Вы можете продолжить нажатиями.",
    ar: "تعذر بدء الصوت المباشر الآن. يمكنك المتابعة باللمس.",
    hi: "अभी लाइव वॉइस शुरू नहीं हो सकी। आप टैप करके जारी रख सकते हैं।",
  },
  globalVoiceButton: {
    en: "Voice mode",
    es: "Modo voz",
    pt: "Modo voz",
    fr: "Mode vocal",
    it: "Modalità voce",
    de: "Sprachmodus",
    ja: "音声モード",
    zh: "语音模式",
    ru: "Голосовой режим",
    ar: "وضع الصوت",
    hi: "वॉइस मोड",
  },
  globalStartAria: {
    en: "Start hands-free voice mode",
    es: "Iniciar modo manos libres por voz",
    pt: "Iniciar modo de voz mãos livres",
    fr: "Démarrer le mode vocal mains libres",
    it: "Avvia la modalità vocale a mani libere",
    de: "Freihändigen Sprachmodus starten",
    ja: "ハンズフリー音声モードを開始",
    zh: "启动免提语音模式",
    ru: "Запустить голосовой режим",
    ar: "بدء وضع الصوت بدون استخدام اليدين",
    hi: "हैंड्स-फ़्री वॉइस मोड शुरू करें",
  },
};

export function handsFreeCopy(lang, key) {
  return pickCopy(lang, HANDS_FREE_VOICE_COPY[key]);
}

/** Copy key for the live voice status pill (shared by every voice control). */
export function voiceStatusLabelKey(status) {
  switch (status) {
    case "connecting":
      return "statusConnecting";
    case "speaking":
      return "statusSpeaking";
    case "thinking":
      return "statusThinking";
    case "paused":
      return "statusPaused";
    case "dozing":
      return "statusDozing";
    case "yielding":
      return "statusYielding";
    default:
      return "statusListening";
  }
}

/** Paused or dozing: the control shows "play" and tapping resumes/wakes. */
export function isVoiceRestingStatus(status) {
  return status === "paused" || status === "dozing";
}

/**
 * Visual mode for the top-bar voice orchestrator glyph.
 * When the voice orchestrator is not active, it stays `"off"` (headphones)
 * regardless of standalone Tutor or native-voice speech. While a live call
 * (Tutor, Conversations, Chat) has the mic, the guide is standing by, so the
 * glyph shows listening and never mirrors the speaking partner.
 */
export function resolveTopBarVoiceVisualMode({
  voiceActive = false,
  voiceStatus = "idle",
} = {}) {
  if (!voiceActive) return "off";
  if (voiceStatus === "speaking") return "speaking";
  if (voiceStatus === "yielding") return "listening";
  if (voiceStatus === "thinking" || voiceStatus === "connecting") {
    return "thinking";
  }
  if (voiceStatus === "listening") return "listening";
  return "idle";
}

const LANGUAGE_LABELS = {
  en: "English",
  es: "Spanish",
  pt: "Portuguese",
  fr: "French",
  it: "Italian",
  de: "German",
  ja: "Japanese",
  zh: "Mandarin Chinese",
  ru: "Russian",
  ar: "Arabic",
  hi: "Hindi",
  nah: "Nahuatl",
  yua: "Yucatec Maya",
};

export function languageDisplayName(code = "en") {
  const key = String(code || "en").trim().toLowerCase().split("-")[0];
  return LANGUAGE_LABELS[key] || code || "English";
}

/**
 * Returns true when a learner utterance is a clear affirmative / "ready to go"
 * confirmation (used as a low-latency deterministic fast-path on transition
 * overlays and start screens). Rejects utterances containing explicit negation
 * or pause/stop intents.
 */
export function isAffirmativeVoiceConfirmation(transcript = "", { supportLang = "" } = {}) {
  const norm = normalizeVoiceText(transcript);
  if (!norm) return false;
  if (["yes", "ready"].includes(localizedVoiceReply(norm, supportLang))) return true;
  if (hasLocalizedVoiceCommands(supportLang)) {
    // Keep short English/Spanish code-switches. A bare "yes" inside a longer
    // localized question, instruction, or rating is not permission to advance.
    return /^(?:yes|yeah|sure|ok|okay|ready|keep going|next(?: question| item)?|continue|let s go|si|claro|list[oa]|siguiente|vamos)$/.test(norm);
  }
  if (
    /\b(no|not|wait|hold on|stop|pause|cancel|dont|don t|espera|pausa|todavia no|aun no|nicht|non|nein)\b/.test(
      norm,
    )
  ) {
    return false;
  }
  return /\b(yes|yeah|yep|yup|sure|for sure|ok|okay|alright|all right|ready|of course|absolutely|definitely|totally|mhm|uh huh|lets go|let s go|lets get started|let s get started|get started|started|go ahead|dive in|jump in|kick off|keep going|move on|bring it on|hit me|go|start|begin|continue|next|sounds good|do it|si|claro|por supuesto|listo|lista|vamos|empezar|empecemos|empieza|comenzar|comencemos|arranquemos|iniciar|dale|adelante|siguiente|continuar|oui|pret|prete|allons|sim|pronto|pronta|ja|bereit|los|hai|iiyo)\b/.test(
    norm,
  );
}

const POST_ANSWER_FOLLOWUP_RE =
  /\b(why|explain|explanation|save|bookmark|note|notes|repeat|again|slower|hint|help|clue|what|how|which|where|mean|meaning|means|but|actually|instead|por que|explica|explicacion|guardar|nota|notas|repite|otra vez|mas lento|ayuda|pista|que significa|pero|en vez|pourquoi|explique|explication|enregistre|repete|indice|mais|warum|erklare|erklaren|speichere|wiederhole|hinweis|aber|perche|spiega|salva|ripeti|suggerimento|salve|repita|dica|kyun|samjhao|dobara)\b|(?:क्यों|क्यूँ|समझाओ|समझाइए|सेव|बुकमार्क|दोहराओ|हिंट|संकेत|लेकिन|لماذا|اشرح|احفظ|تلميح|لكن|どうして|説明|保存|ヒント|为什么|解释|提示|但是)/;

const FLASHCARD_FEELING_RE =
  /\b(hard|tricky|difficult|tough|challenging|struggled|hesitated|barely|shaky|unsure|rough|easy|effortless|breeze|instant|forgot|missed|blanked|again|dificil|complicado|duro|me costo|facil|facilisimo|otra vez|olvide|difficile|facile|encore|oublie|schwer|schwierig|leicht|einfach|nochmal|vergessen|di nuovo|de novo|mushkil|kathin|aasaan|asan|dobara)\b|(?:मुश्किल|कठिन|आसान|फिर से|दोबारा|भूल|صعب|سهل|難しい|簡単|もう一度|困难|很难|简单|再来一次)/;

/**
 * Returns true when the learner gives a concise, unambiguous confirmation to
 * advance after an already-correct exercise ("yes", "yeah", "ready", "next
 * question", "sure", "sí", "listo") without asking a follow-up question or
 * requesting a tool (explain, save, repeat, or rating a flashcard's difficulty).
 */
export function isPostAnswerAdvanceConfirmation(
  transcript = "",
  { isFlashcard = false, supportLang = "" } = {},
) {
  if (/[?？؟]/.test(String(transcript || ""))) return false;
  const norm = normalizeVoiceText(transcript);
  if (!norm) return false;
  if (norm.split(" ").length > 8) return false;
  if (POST_ANSWER_FOLLOWUP_RE.test(norm)) return false;
  if (isFlashcard && (FLASHCARD_FEELING_RE.test(norm) || localizedFlashcardRating(norm, supportLang))) return false;
  return isAffirmativeVoiceConfirmation(norm, { supportLang });
}

/**
 * Strict spoken consent for destructive actions (deleting a note, clearing a
 * goal, switching languages/placement). Unlike the "ready to go" confirmation
 * above, words like "next", "go" or "start" do NOT count as consent here.
 */
const TARGET_LANG_CONSENT_WORDS = {
  en: /^(?:yes|yeah|yep|yup|sure|ok|okay|alright|do it|go ahead|confirm|confirmed|delete it|please do|that s right|thats right|correct)\b/,
  es: /^(?:si|claro|vale|dale|hazlo|adelante|confirmo|confirmar|borralo|eliminalo)\b/,
  fr: /^(?:oui|d accord|vas y|fais le)\b/,
  pt: /^(?:sim|pode|pode sim|faz isso)\b/,
  de: /^(?:ja|mach das|bitte)\b/,
  // Every language whose word for "yes" appears in the consent list below
  // needs an entry, or its learners' practice sentences ("Sì, mi piace",
  // "Ja, ik wil koffie") read as consent.
  it: /^(?:si|certo|va bene|fallo)\b/,
  nl: /^(?:ja|graag|doe maar|prima)\b/,
  ru: /^(?:da)\b/,
  hi: /^(?:haan|ha)\b/,
  ja: /^(?:hai|onegai)\b|^(?:はい)/,
  zh: /^(?:好的|是的|好|是)/,
};

// A hedged or questioning "yes" ("yes, but which note?", "sí?") is not
// consent: drop the confirmation rather than delete the wrong thing.
const CONSENT_HEDGE_RE =
  /\b(but|pero|mais|aber|mas|ma|which|what|cual|cuales|quale|welche|qual|lequel|lekin|kaun|kaunsa)\b|(?:लेकिन|कौन|क्या|لكن|ولكن|أي|でも|どれ|但是|哪个)/;

export function isExplicitVoiceConsent(transcript = "", { targetLang = "", supportLang = "" } = {}) {
  const norm = normalizeVoiceText(transcript);
  if (!norm) return false;
  if (isExplicitVoiceRefusal(norm, { supportLang })) return false;
  if (/[?？؟]/.test(String(transcript)) || CONSENT_HEDGE_RE.test(norm)) return false;
  const wordCount = norm.split(" ").length;
  if (wordCount > 4) return false;
  if (localizedVoiceReply(norm, supportLang) === "yes") return true;
  const support = baseLanguage(supportLang);
  if ((support === "hi" && (/^haan\b/.test(norm) || /\p{Script=Devanagari}/u.test(norm))) ||
      (support === "ar" && /\p{Script=Arabic}/u.test(norm)) ||
      (support === "ja" && /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(norm)) ||
      (support === "zh" && /\p{Script=Han}/u.test(norm))) return false;
  const target = baseLanguage(targetLang);
  // If the utterance opens with a word in the language being practiced,
  // only allow a 1-2 word reply ("sí", "sí, bórralo") so a practiced sentence
  // ("Sí, quiero café") is never mistaken for consent to delete.
  if (target && TARGET_LANG_CONSENT_WORDS[target]?.test(norm) && wordCount > 2) {
    return false;
  }
  return (
    /^(?:(?:yes|yeah|yep|yup|sure|ok|okay|alright|si|claro|vale|dale|oui|sim|ja|hai|da|haan)\b.*|(?:do it|go ahead|confirm|confirmed|delete it|please do|that s right|thats right|correct|hazlo|adelante|confirmo|confirmar|borralo|eliminalo|d accord|vas y|fais le|pode|pode sim|faz isso|mach das|bitte|onegai)\b.*)$/.test(
      norm,
    ) || /^(?:好的|是的|はい|好|是)/.test(norm)
  );
}

export function isExplicitVoiceRefusal(transcript = "", { supportLang = "" } = {}) {
  const norm = normalizeVoiceText(transcript);
  if (!norm) return false;
  if (localizedVoiceReply(norm, supportLang) === "no") return true;
  return (
    /\b(no|nope|nah|not|don t|dont|do not|cancel|never mind|nevermind|wait|stop|keep it|leave it|no gracias|mejor no|cancela|cancelar|espera|non|annule|nao|nein|abbrechen|iie|nahi|nahin|mat)\b/.test(
      norm,
    ) || /(いいえ|不要|不是|算了|不好|やめて|キャンセル|नहीं|नही|मत|रद्द|إلغاء|الغاء)/.test(norm)
      || /(?:^| )لا(?= |$)/.test(norm)
  );
}

const CLARIFYING_LEADS = {
  en: /^(?:(?:um|uh|sorry|wait)\s+)?(which|what|which one|repeat|say that again|again|sorry|pardon|huh|come again|can you repeat|could you repeat)\b/,
  es: /^(?:(?:perdon|eh)\s+)?(cual|cuales|que|repite|repitelo|otra vez|perdon|como dices)\b/,
  fr: /^(?:(?:pardon)\s+)?(quoi|lequel|laquelle|pardon|tu peux repeter|repete)\b/,
  it: /^(?:(?:scusa)\s+)?(quale|cosa|come|scusa|ripeti)\b/,
  de: /^(?:(?:entschuldigung)\s+)?(welche|welcher|welches|was|wie bitte|nochmal)\b/,
  pt: /^(?:(?:desculpa)\s+)?(qual|o que|como|repete|desculpa)\b/,
  hi: /^(?:(?:माफ़ कीजिए|माफ कीजिए|रुको|एक मिनट)\s+)?(?:कौन|क्या|दोबारा|फिर से|kaun|kya|dobara)(?= |$)/,
  ar: /^(?:(?:عفوا|لحظة|انتظر)\s+)?(?:أي|اي|ما|ماذا|أعد|اعد|كرر|مرة أخرى)(?= |$)/,
  ja: /^(どれ|何|なに|もう一度)/,
  zh: /^(哪个|什么|什麼|再说一遍)/,
};

/**
 * A short clarifying question about a pending confirmation ("which note?",
 * "what?", "can you repeat that?"). Only these keep a destructive action
 * armed; anything else means the learner moved on, so a later "yes"/"sí"
 * given as a lesson answer can never be mistaken for consent.
 *
 * Like voice commands, clarifiers in the language being practiced don't
 * count ("¿Qué hora es?" is Spanish practice, not a question about the
 * deletion), and they must OPEN a short utterance.
 */
export function isClarifyingVoiceQuestion(transcript = "", { targetLang = "" } = {}) {
  const norm = normalizeVoiceText(transcript)
    .replace(/[？。、！؟،؛]/g, "")
    .trim();
  if (!norm || norm.split(" ").length > 8) return false;
  const target = baseLanguage(targetLang);
  return Object.entries(CLARIFYING_LEADS).some(
    ([lang, pattern]) => lang !== target && pattern.test(norm),
  );
}

// Two different "level" intents, kept apart on purpose:
// - browse_level: navigation ("go to B2", "view A2 flashcards", "switch to B1
//   in lessons"). Moves the lessons / flashcards / tutor skill tree to a level
//   the learner has unlocked. Never touches their Score.
// - change_proficiency_level: the learner's OWN level ("change my proficiency
//   level to C1"). Restarts their Score there, so the app confirms first.
// Older names stay accepted so a cached model/tool schema keeps working.
const CONTROL_ACTION_ALIASES = Object.freeze({
  set_cefr_level: "browse_level",
  set_proficiency_level: "change_proficiency_level",
});

export function canonicalControlAction(action = "") {
  const raw = String(action || "").trim().toLowerCase();
  return CONTROL_ACTION_ALIASES[raw] || raw;
}

const SPOKEN_CEFR_LEVELS = Object.freeze({
  "pre-a1": "Pre-A1", prea1: "Pre-A1", a0: "Pre-A1",
  "complete-beginner": "Pre-A1", "completely-new": "Pre-A1",
  a1: "A1", beginner: "A1", a2: "A2", elementary: "A2",
  b1: "B1", intermediate: "B1", b2: "B2", "upper-intermediate": "B2",
  c1: "C1", advanced: "C1", c2: "C2", mastery: "C2", proficient: "C2",
});

/** "b2", "B 2", "pre a1", "advanced" → "B2" / "Pre-A1" / "C1"; "" if unknown. */
export function normalizeSpokenCefrLevel(value = "") {
  const lower = normalizeVoiceText(value)
    .replace(/^(?:प्री|pre)\s*(?:ए|a)\s*(1|एक)$/, "pre-a1")
    .replace(/^(ए|बी|सी)\s*(1|2|एक|दो)$/, (_, letter, number) =>
      `${{ ए: "a", बी: "b", सी: "c" }[letter]}${number === "1" || number === "एक" ? "1" : "2"}`)
    .replace(/\b([abc])\s+([12])\b/g, "$1$2")
    .replace(/[\s_]+/g, "-");
  return SPOKEN_CEFR_LEVELS[lower] || "";
}

const BROWSE_LEVELS = Object.freeze(["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"]);
const BROWSE_PATH_MODE = Object.freeze({ lessons: "path", flashcards: "flashcards", grammar: "grammar", tutor: "tutor" });

/**
 * Decide what a voice "go to B2" (browse_level) should do — pure, no side
 * effects. Where: the place the learner named ("in lessons", "flashcards",
 * "tutor"), else the skill tree on screen (pathMode path / flashcards /
 * tutor); anywhere else (e.g. Daily Focus) it asks which one. Then it checks
 * the level is unlocked there.
 *
 * ceilings: highest unlocked level per place { lessons, flashcards, tutor }.
 * Returns { ok, level, place, pathMode } or { ok:false, error, locked?, needsPlace? }.
 */
export function resolveVoiceLevelBrowse({
  level = "",
  mode = "",
  pathMode = "",
  ceilings = {},
  allUnlocked = false,
} = {}) {
  const normalized = normalizeSpokenCefrLevel(level) ||
    (BROWSE_LEVELS.includes(level) ? level : "");
  if (!normalized) {
    return { ok: false, error: `Which level? Choose one of: ${BROWSE_LEVELS.join(", ")}.` };
  }
  const modeReq = String(mode || "").trim().toLowerCase();
  const named = /lesson|path|skill/.test(modeReq)
    ? "lessons"
    : /grammar/.test(modeReq) ? "grammar"
    : /flash|card|vocabulary/.test(modeReq)
      ? "flashcards"
      : /tutor/.test(modeReq)
        ? "tutor"
        : "";
  const onScreen = Object.keys(BROWSE_PATH_MODE).find((key) => BROWSE_PATH_MODE[key] === pathMode) || "";
  const place = named || onScreen;
  if (!place) {
    return {
      ok: false,
      needsPlace: true,
      level: normalized,
      error: `Where should ${normalized} open: lessons, flashcards, or the tutor?`,
    };
  }
  const ceiling = normalizeSpokenCefrLevel(ceilings[place]) ||
    (BROWSE_LEVELS.includes(ceilings[place]) ? ceilings[place] : "Pre-A1");
  const maxIdx = allUnlocked ? BROWSE_LEVELS.length - 1 : BROWSE_LEVELS.indexOf(ceiling);
  const highest = BROWSE_LEVELS[maxIdx];
  const unlockedLevels = BROWSE_LEVELS.slice(0, maxIdx + 1);
  if (BROWSE_LEVELS.indexOf(normalized) > maxIdx) {
    return {
      ok: false,
      locked: true,
      level: normalized,
      place,
      unlockedLevels,
      error: place === "tutor"
        ? `${normalized} is still locked in the tutor. You've unlocked up to ${highest}. Keep practicing with the tutor or take the placement test to unlock more.`
        : `${normalized} ${place} are still locked. You've unlocked up to ${highest}. Finish the ${highest} ${place} or take the placement test to unlock more.`,
    };
  }
  return { ok: true, level: normalized, place, pathMode: BROWSE_PATH_MODE[place], unlockedLevels };
}

// control_app actions the app confirms before running: deleting something the
// learner can't get back, or restarting their Score at a new proficiency
// level. Language switches and level BROWSING run immediately — confirming a
// language switch in the language they're trying to leave is worse than
// useless, and browsing changes nothing about the learner.
export const CONFIRM_REQUIRED_CONTROL_ACTIONS = Object.freeze([
  "delete_note",
  "clear_learning_goal",
  "change_proficiency_level",
]);

/** The yes/no question the tutor asks before a destructive control_app action. */
export function describeControlActionForConfirmation(args = {}, preview = null) {
  const action = String(args.action || "").toLowerCase();
  switch (action) {
    case "delete_note": {
      const label =
        preview?.deletedExample || preview?.deletedTitle || args.noteQuery || "that note";
      return `Delete your saved note "${label}"? This can't be undone.`;
    }
    case "clear_learning_goal":
      return "Clear your personal learning goal? Your goal progress will be archived.";
    case "change_proficiency_level": {
      const level = normalizeSpokenCefrLevel(args.level) || String(args.level || "").trim();
      return `Change your proficiency level to ${level}? Your Score restarts at ${level}.`;
    }
    default:
      return "Are you sure you want to do that?";
  }
}

// On-screen Confirm/Cancel card for destructive voice actions (delete a note,
// clear the learning goal). Works for every UI language, including ones whose
// spoken "yes"/"no" the app can't recognize (Russian, Arabic, Hindi, Korean…).
const CONFIRM_CARD_COPY = {
  delete_note: {
    en: "Delete your note “{label}”?",
    es: "¿Borrar tu nota “{label}”?",
    pt: "Apagar sua nota “{label}”?",
    fr: "Supprimer ta note « {label} » ?",
    it: "Eliminare la tua nota “{label}”?",
    de: "Deine Notiz „{label}“ löschen?",
    ja: "メモ「{label}」を削除しますか？",
    zh: "删除你的笔记“{label}”？",
    ru: "Удалить заметку «{label}»?",
    ar: "تحذف ملاحظتك “{label}”؟",
    hi: "अपना नोट “{label}” हटाएँ?",
  },
  delete_note_unnamed: {
    en: "Delete this note?",
    es: "¿Borrar esta nota?",
    pt: "Apagar esta nota?",
    fr: "Supprimer cette note ?",
    it: "Eliminare questa nota?",
    de: "Diese Notiz löschen?",
    ja: "このメモを削除しますか？",
    zh: "删除这条笔记？",
    ru: "Удалить эту заметку?",
    ar: "تحذف الملاحظة دي؟",
    hi: "यह नोट हटाएँ?",
  },
  clear_learning_goal: {
    en: "Clear your learning goal?",
    es: "¿Quitar tu meta de aprendizaje?",
    pt: "Remover sua meta de aprendizado?",
    fr: "Effacer ton objectif d'apprentissage ?",
    it: "Cancellare il tuo obiettivo di apprendimento?",
    de: "Dein Lernziel entfernen?",
    ja: "学習目標を消去しますか？",
    zh: "清除你的学习目标？",
    ru: "Убрать твою учебную цель?",
    ar: "تمسح هدفك في التعلم؟",
    hi: "अपना सीखने का लक्ष्य हटाएँ?",
  },
  change_proficiency_level: {
    en: "Change your level to {level}? Your Score restarts at {level}.",
    es: "¿Cambiar tu nivel a {level}? Tu puntuación empezará de nuevo en {level}.",
    pt: "Mudar seu nível para {level}? Sua pontuação recomeça em {level}.",
    fr: "Passer ton niveau à {level} ? Ton score repartira de {level}.",
    it: "Cambiare il tuo livello in {level}? Il punteggio riparte da {level}.",
    de: "Dein Niveau auf {level} ändern? Deine Punktzahl startet neu bei {level}.",
    ja: "レベルを{level}に変更しますか？スコアは{level}から再スタートします。",
    zh: "把你的等级改为{level}？你的分数将从{level}重新开始。",
    ru: "Сменить твой уровень на {level}? Счёт начнётся заново с {level}.",
    ar: "تغيّر مستواك لـ {level}؟ نقاطك هتبدأ من جديد عند {level}.",
    hi: "अपना स्तर {level} करें? आपका स्कोर {level} से फिर शुरू होगा।",
  },
  confirm: {
    en: "Confirm",
    es: "Confirmar",
    pt: "Confirmar",
    fr: "Confirmer",
    it: "Conferma",
    de: "Bestätigen",
    ja: "確認",
    zh: "确认",
    ru: "Подтвердить",
    ar: "تأكيد",
    hi: "पुष्टि करें",
  },
  delete: {
    en: "Delete",
    es: "Borrar",
    pt: "Apagar",
    fr: "Supprimer",
    it: "Elimina",
    de: "Löschen",
    ja: "削除",
    zh: "删除",
    ru: "Удалить",
    ar: "احذف",
    hi: "हटाएँ",
  },
  cancel: {
    en: "Cancel",
    es: "Cancelar",
    pt: "Cancelar",
    fr: "Annuler",
    it: "Annulla",
    de: "Abbrechen",
    ja: "キャンセル",
    zh: "取消",
    ru: "Отмена",
    ar: "إلغاء",
    hi: "रद्द करें",
  },
  hint: {
    en: "Or just say yes or no",
    es: "O di sí o no",
    pt: "Ou diga sim ou não",
    fr: "Ou dis simplement oui ou non",
    it: "Oppure di' sì o no",
    de: "Oder sag einfach ja oder nein",
    ja: "「はい」か「いいえ」でもOK",
    zh: "也可以直接说“好”或“不要”",
    ru: "Или скажи «да» или «нет»",
    ar: "أو قول أيوه أو لأ",
    hi: "या बस हाँ या ना कहें",
  },
};


/**
 * Localized text for the on-screen confirmation card:
 * { title, confirmLabel, cancelLabel, hint, destructive }.
 */
export function confirmationCardCopy(lang = "en", pending = null) {
  const action = String(pending?.action || "").toLowerCase();
  const fillVars = (template, vars) =>
    String(template || "").replace(/\{(\w+)\}/g, (_, key) => (vars[key] != null ? vars[key] : ""));
  let title = "";
  if (action === "delete_note") {
    title = pending?.noteLabel
      ? fillVars(pickCopy(lang, CONFIRM_CARD_COPY.delete_note), {
          label: String(pending.noteLabel).slice(0, 60),
        })
      : pickCopy(lang, CONFIRM_CARD_COPY.delete_note_unnamed);
  } else if (action === "change_proficiency_level") {
    const level = normalizeSpokenCefrLevel(pending?.level);
    title = level
      ? fillVars(pickCopy(lang, CONFIRM_CARD_COPY.change_proficiency_level), { level })
      : "";
  } else if (CONFIRM_CARD_COPY[action]) {
    title = pickCopy(lang, CONFIRM_CARD_COPY[action]);
  }
  const destructive = action === "delete_note" || action === "clear_learning_goal";
  return {
    title,
    confirmLabel: pickCopy(
      lang,
      action === "delete_note" ? CONFIRM_CARD_COPY.delete : CONFIRM_CARD_COPY.confirm,
    ),
    cancelLabel: pickCopy(lang, CONFIRM_CARD_COPY.cancel),
    hint: pickCopy(lang, CONFIRM_CARD_COPY.hint),
    destructive,
  };
}

// On-screen choice for the two places where one word names two panels:
// "lessons" in Tutor and "settings" in Conversations.
const PANEL_CHOICE_CARD_COPY = {
  tutor: {
    en: "Which lessons?", es: "¿Qué lecciones?", pt: "Quais lições?", fr: "Quelles leçons ?",
    it: "Quali lezioni?", de: "Welche Lektionen?", ja: "どのレッスン？", zh: "哪个课程？",
    ru: "Какие уроки?", ar: "أي دروس؟", hi: "कौन-से पाठ?",
  },
  conversations: {
    en: "Which settings?", es: "¿Qué ajustes?", pt: "Quais configurações?", fr: "Quels réglages ?",
    it: "Quali impostazioni?", de: "Welche Einstellungen?", ja: "どの設定？", zh: "哪个设置？",
    ru: "Какие настройки?", ar: "أي إعدادات؟", hi: "कौन-सी सेटिंग्स?",
  },
  tutor_lessons: {
    en: "Tutor lessons", es: "Lecciones del tutor", pt: "Lições do tutor", fr: "Leçons du tuteur",
    it: "Lezioni del tutor", de: "Tutor-Lektionen", ja: "チューターのレッスン", zh: "导师课程",
    ru: "Уроки с тьютором", ar: "دروس المدرّس", hi: "ट्यूटर पाठ",
  },
  lessons: {
    en: "Main lessons", es: "Lecciones principales", pt: "Lições principais", fr: "Leçons principales",
    it: "Lezioni principali", de: "Hauptlektionen", ja: "メインのレッスン", zh: "主课程",
    ru: "Основные уроки", ar: "الدروس الرئيسية", hi: "मुख्य पाठ",
  },
  conversation_settings: {
    en: "Conversation settings", es: "Ajustes de conversación", pt: "Configurações da conversa",
    fr: "Réglages de conversation", it: "Impostazioni della conversazione", de: "Gesprächseinstellungen",
    ja: "会話の設定", zh: "对话设置", ru: "Настройки разговора", ar: "إعدادات المحادثة", hi: "बातचीत सेटिंग्स",
  },
  settings: {
    en: "App settings", es: "Ajustes de la app", pt: "Configurações do app", fr: "Réglages de l'app",
    it: "Impostazioni dell'app", de: "App-Einstellungen", ja: "アプリの設定", zh: "应用设置",
    ru: "Настройки приложения", ar: "إعدادات التطبيق", hi: "ऐप सेटिंग्स",
  },
  hint: {
    en: "Tap one, or say it.", es: "Toca una o dila.", pt: "Toque em uma ou diga.",
    fr: "Touche un choix ou dis-le.", it: "Tocca una scelta o dilla.", de: "Tippe eine an oder sag sie.",
    ja: "タップするか、声で選んでください。", zh: "点一下或说出来。", ru: "Нажми или скажи вслух.",
    ar: "اضغط على اختيار أو قوله.", hi: "एक पर टैप करें या बोलें।",
  },
};

export function panelChoiceCardCopy(lang = "en", surface = "") {
  const panel = VOICE_PANELS_BY_SURFACE[surface];
  if (!panel) return null;
  return {
    title: pickCopy(lang, PANEL_CHOICE_CARD_COPY[surface]),
    hint: pickCopy(lang, PANEL_CHOICE_CARD_COPY.hint),
    cancelLabel: pickCopy(lang, CONFIRM_CARD_COPY.cancel),
    options: [panel.local, panel.global].map((destination) => ({
      destination,
      label: pickCopy(lang, PANEL_CHOICE_CARD_COPY[destination]),
    })),
  };
}

/**
 * Returns true when a learner explicitly asks to skip the current question /
 * exercise (deterministic fast-path so saying "skip" always advances cleanly).
 */
const SKIP_COMMANDS = {
  en: /^(please\s+)?(skip|skip it|skip this|skip this one|skip question|skip please|pass|next exercise|next section)(\s+please)?$/,
  es: /^(por favor\s+)?(saltar|saltar esto|saltar pregunta|omitir|pasar|pasa|salta)(\s+por favor)?$/,
};

/**
 * Whole-utterance "skip this item" command. Like navigation, a skip word in
 * the language being practiced is an answer, not a command — "salta" is the
 * Spanish for "jump", and "skip"/"pass" are English vocabulary.
 */
export function isSkipVoiceCommand(transcript = "", { targetLang = "", supportLang = "" } = {}) {
  const norm = normalizeVoiceText(transcript);
  if (!norm) return false;
  if (
    /\b(dont|don t|do not|no|not|never|no quiero|no saltes)\s+(skip|pass|saltar|omitir|pasar)\b/.test(
      norm,
    )
  ) {
    return false;
  }
  const localized = readLocalizedVoiceCommand(transcript, supportLang);
  if (baseLanguage(targetLang) !== baseLanguage(supportLang) && localized?.name === "skip_item") return true;
  return commandLanguagesFor(targetLang).some((lang) =>
    SKIP_COMMANDS[lang]?.test(norm),
  );
}

const VOICE_DESTINATION_ALIASES = {
  next_task: [
    "next task",
    "the next task",
    "next task mode",
    "next mode",
    "the next mode",
    "next course",
    "the next course",
    "next activity",
    "the next activity",
    "skip task",
    "skip this task",
    "skip this mode",
    "skip mode",
    "siguiente tarea",
    "proxima tarea",
    "siguiente modo",
    "siguiente curso",
    "siguiente actividad",
  ],
  activity: [
    "daily activity",
    "activity heatmap",
    "heatmap",
    "heat map",
    "activity calendar",
    "streak calendar",
    "activity",
    "actividad diaria",
    "mapa de calor",
    "actividad",
  ],
  achievements: [
    "achievements",
    "achievement",
    "badges",
    "trophies",
    "logros",
    "medallas",
    "trofeos",
  ],
  start_repair: [
    "start repair",
    "start repairs",
    "do repair",
    "practice repair",
    "repair task",
    "repair course",
    "repair session",
    "empezar reparacion",
    "practicar reparacion",
  ],
  start_goal: [
    "start goal",
    "start my goal",
    "do goal",
    "practice goal",
    "goal task",
    "goal course",
    "goal session",
    "empezar meta",
    "practicar meta",
  ],
  repairs: [
    "repairs",
    "repair tab",
    "repair list",
    "memory",
    "memory drawer",
    "slips",
    "weak spots",
    "reparaciones",
    "memoria",
  ],
  goals: [
    "goals",
    "goals tab",
    "learning goal",
    "learning goals",
    "my goal",
    "my goals",
    "personal goal",
    "metas",
    "mi meta",
    "mis metas",
  ],
  home: ["home", "daily focus", "today", "todays focus", "plate", "inicio", "enfoque", "foco"],
  start_daily_focus: ["start daily", "start tasks", "daily tasks", "empezar tareas", "comenzar tareas"],
  next_lesson: ["next lesson", "siguiente leccion"],
  lessons: ["lessons", "lesson", "skill tree", "path", "lecciones", "leccion", "arbol", "camino"],
  tutor_lessons: [],
  flashcards: ["flashcards", "flash cards", "flashcard", "cards", "review", "tarjetas", "repaso"],
  tutor: ["tutor", "speak", "speaking", "hablar", "profesor"],
  conversations: ["conversations", "conversation", "chat mode", "conversaciones", "conversacion"],
  phonics: ["phonics", "alphabet", "sounds", "alfabeto", "fonetica", "sonidos"],
  vocabulary: ["vocabulary", "vocab", "vocabulario"],
  grammar: ["grammar", "grammar book", "gramatica"],
  reading: ["reading", "read", "history", "lectura", "leer"],
  stories: ["stories", "story", "historias", "historia", "cuentos"],
  chat: ["chat", "realtime", "real time"],
  game: ["game", "rpg", "adventure", "juego"],
  notes: ["notes", "notebook", "bookmarks", "saved notes", "notas", "cuaderno"],
  journey: ["journey", "voice journey", "milestones", "camino de voz", "trayectoria"],
  teams: ["teams", "team", "teams drawer", "team drawer", "equipos", "equipo"],
  settings_account: [
    "account",
    "account settings",
    "my account",
    "account tab",
    "cuenta",
    "mi cuenta",
    "configuracion de cuenta",
  ],
  settings_subscription: [
    "subscription",
    "subscription settings",
    "my subscription",
    "subscription tab",
    "billing",
    "membership",
    "patreon",
    "suscripcion",
    "mi suscripcion",
    "membresia",
  ],
  settings: ["settings", "preferences", "configuracion", "ajustes"],
  conversation_settings: [],
  help: ["help", "help chat", "assistant", "support", "assistant chat", "ayuda", "asistente", "soporte"],
  edit_companion: [
    "edit companion",
    "edit pet",
    "customize companion",
    "customize pet",
    "companion editor",
    "pet editor",
    "editar companero",
    "editar mascota",
    "personalizar companero",
    "personalizar mascota",
  ],
  companion: [
    "companion",
    "my companion",
    "back to companion",
    "show companion",
    "view companion",
    "pet",
    "companero",
    "mascota",
  ],
  daily_goal: [
    "daily goal",
    "goal manager",
    "goal modal",
    "daily xp goal",
    "xp goal",
    "meta diaria",
    "gestor de metas",
  ],
  session_timer: ["session timer", "focus timer", "timer modal", "temporizador"],
  menu: ["menu", "activity menu", "bottom menu", "main menu"],
  modes: ["modes", "mode menu", "switch mode", "modos"],
  close_overlays: ["close menu", "close drawer", "close modal", "close overlay", "close teams", "close settings", "close notes", "cerrar menu", "cerrar"],
  proficiency: ["proficiency", "proficiency test", "placement", "examen", "prueba de nivel"],
  citizenship: ["citizenship", "civics", "ciudadania", "naturalization"],
  back: ["back", "go back", "exit lesson", "return", "volver", "atras", "salir"],
};

export function resolveVoiceDestination(raw = "") {
  const norm = normalizeVoiceText(raw);
  if (!norm) return "";
  if (Object.prototype.hasOwnProperty.call(VOICE_DESTINATION_ALIASES, norm)) {
    return norm;
  }
  const panel = detectVoicePanelIntent(norm);
  if (panel?.destination) return panel.destination;
  if (detectVoiceActivityIntent(norm, { surface: "lesson_detail" })) return "";
  if (isConversationNavigation(norm)) return "conversations";
  for (const [canonical, aliases] of Object.entries(VOICE_DESTINATION_ALIASES)) {
    if (aliases.some((alias) => norm === alias || (canonical !== "conversations" && norm.includes(alias)))) {
      return canonical;
    }
  }
  return "";
}

const EXPLICIT_NAV_DEST_PATTERNS = [
  ["next_task", /\b(next task(?: mode)?|next mode|next course|next activity|this task|this mode|the task|siguiente tarea|proxima tarea|siguiente modo|siguiente curso|siguiente actividad)\b/],
  ["activity", /\b(daily activity|activity heatmap|activity calendar|heat\s*map|streak calendar|(?:my )?activity(?!\s+menu)|actividad diaria|mapa de calor|(?:mi )?actividad)\b/],
  ["achievements", /\b(achievements?|badges?|trophies|logros?|medallas?|trofeos?)\b/],
  ["start_repair", /\b((?:start|do|practice|launch|begin|run|empezar|practicar|hacer)\s+(?:my |the )?repairs?(?:\s+(?:task|course|session))?|repair\s+(?:task|course|session))\b/],
  ["start_goal", /\b((?:start|do|practice|launch|begin|run|empezar|practicar|hacer)\s+(?:my |the )?(?:learning |personal )?goal(?:\s+(?:task|course|session))?|(?:learning |personal )?goal\s+(?:task|course|session))\b/],
  ["repairs", /\b(repairs?(?: tab| drawer| list)?|memory(?: drawer| tab)?|my slips|weak spots|reparaciones|memoria)\b/],
  ["teams", /\b(teams?(?: drawer| tab| panel)?|equipos?)\b/],
  ["settings_account", /\b(account(?:\s+settings|\s+tab)?|my\s+account|mi\s+cuenta|configuracion\s+de\s+cuenta)\b/],
  ["settings_subscription", /\b(subscription(?:\s+settings|\s+tab)?|my\s+subscription|billing|membership|patreon|suscripcion|membresia)\b/],
  ["settings", /\b(settings|preferences|ajustes|configuracion)\b/],
  ["help", /\b(help(?: chat)?|assistant(?: chat)?|support(?: chat)?|ayuda|asistente|soporte)\b/],
  ["daily_goal", /\b(daily goal|goal manager|goal modal|daily xp goal|xp goal|meta diaria|gestor de metas)\b/],
  ["goals", /\b((?:learning |personal |my )?goals?(?:\s+tab)?|mis\s+metas|mi\s+meta|metas)\b/],
  ["edit_companion", /\b((?:edit|customize|personalize|editar|personalizar)\s+(?:my |the )?(?:companion|pet|companero|mascota)|(?:companion|pet)\s+(?:editor|customization))\b/],
  ["companion", /\b((?:my |the )?companion|(?:my |the )?pet|companero|mascota)\b/],
  ["session_timer", /\b((?:session |focus )?timer(?: modal)?|temporizador)\b/],
  ["journey", /\b((?:voice )?journey|trayectoria)\b/],
  ["notes", /\b(saved notes|my notes|notes(?: drawer| tab)?|notebook|notas|cuaderno)\b/],
  ["flashcards", /\b(flash\s*cards?|flashcards?|tarjetas|repaso)\b/],
  ["next_lesson", /\b(next lesson|siguiente leccion)\b/],
  ["chat", /\b(lesson chat|chat exercise|chat de la leccion|ejercicio de chat)\b/],
  ["game", /\b((?:lesson |rpg )?game|juego)\b/],
  ["lessons", /\b(lessons?|skill tree|lecciones?)\b/],
  ["stories", /\b(stories|story mode|historias|cuentos)\b/],
  ["tutor", /\b(tutor|profesor)\b/],
  ["phonics", /\b(phonics|alphabet|fonetica|alfabeto)\b/],
  ["vocabulary", /\b(vocabulary|vocab|vocabulario)\b/],
  ["grammar", /\b(grammar(?: book)?|gramatica)\b/],
  ["reading", /\b(reading|history|lectura)\b/],
  ["proficiency", /\b(proficiency(?: test| modal| level)?|placement(?: test| modal)?|find my level|prueba de nivel)\b/],
  ["citizenship", /\b(citizenship|civics|ciudadania)\b/],
  ["home", /\b(home|daily focus|todays focus|today s focus|inicio|enfoque diario)\b/],
  ["modes", /\b(modes?(?: menu)?|modos)\b/],
  ["menu", /\b((?:the |activity |bottom |main )?menu)\b/],
];

// ---------------------------------------------------------------------------
// Command languages
// ---------------------------------------------------------------------------
// Voice commands are spoken in the learner's SUPPORT language. Words in the
// TARGET language are practice: a Spanish learner saying "¿Me muestra el
// menú?" in a restaurant lesson, or "El perro salta muy alto" in Tutor, is
// answering — not navigating. So each command phrase is tagged with its
// language and is ignored when that language is the one being practiced.
// The Live model still has navigate_app with full screen context, so a real
// target-language command simply takes the (slower) model path.

const NAV_COMMANDS = {
  en: {
    verbs: /\b(go to|go back to|navigate to|switch to|move to|move on to|jump to|head to|take me to|bring me to|open|show(?: me)?|pull up|launch|edit|customize|personalize|skip (?:this |it |that )?(?:and |to )?(?:go to |move to |do |start )?|let s (?:do|start|practice)|lets (?:do|start|practice))\b/,
    startPractice: /^(?:please\s+)?(?:start|do|practice|begin)\s+(?:my\s+|the\s+)?(?:repair|goal|daily|next\s+lesson|placement|proficiency)\b/,
    close: /^(please )?(close|dismiss|hide) (the )?(menu|drawer|modal|teams|teams drawer|settings|account|subscription|notes|repairs|goals|memory|journey|activity|heatmap|heat map|achievements|help|help chat|goal manager|daily goal|timer|this|it)$/,
    nextTask: /^(let s |lets |please )?(skip this task|skip to the next task|skip to next task|go to the next task|go to next task|next task|next course|move on to the next task)$/,
    home: /^(go home|back home|go back home)$/,
  },
  es: {
    verbs: /\b(ir al?|ve al?|vamos al?|navega a|navegar a|cambia a|cambiar a|abre|abrir|muestra|llevame a|editar|personalizar|saltar a|salta a|pasar a|pasa a)\b/,
    startPractice: /^(?:por favor\s+)?(?:empezar|practicar)\s+(?:mi\s+|la\s+|el\s+)?(?:reparacion|meta|repaso|siguiente\s+leccion|prueba)\b/,
    close: /^(por favor )?(cerrar|cierra) (el |la |los |las )?(menu|cajon|modal|equipos|ajustes|configuracion|cuenta|suscripcion|notas|reparaciones|metas|memoria|actividad|logros|ayuda|temporizador|esto)$/,
    nextTask: /^(por favor )?(siguiente tarea|proxima tarea|siguiente curso|saltar esta tarea)$/,
    home: /^(volver al inicio|ir al inicio)$/,
  },
};

function baseLanguage(code = "") {
  return String(code || "").trim().toLowerCase().split(/[-_]/)[0];
}

/**
 * Languages whose command phrases may be trusted right now: every command
 * language except the one the learner is practicing. With no target language
 * (legacy callers/tests), all command languages apply.
 */
export function commandLanguagesFor(targetLang = "") {
  const target = baseLanguage(targetLang);
  return Object.keys(NAV_COMMANDS).filter((lang) => lang !== target);
}

function matchesAny(langs, key, norm) {
  return langs.some((lang) => NAV_COMMANDS[lang]?.[key]?.test(norm));
}

const NEGATION_RE =
  /\b(dont|don t|do not|never|not yet|no quiero|no vayas|no cambies|no saltes)\b/;

// Utterances that are clearly addressed to the app start with a command (after
// an optional polite lead) and stay short. Answers and conversation are long
// or open with something else ("El perro...", "I want to move to Spain...").
const COMMAND_LEAD_RE =
  /^(?:(?:please|ok|okay|hey|alright|so|um|uh|can we|can you|could we|could you|i want to|i d like to|i would like to|i wanna|let s|lets|por favor|vale|bueno|oye|puedes|podemos|quiero)\s+)*/;
const MAX_COMMAND_WORDS = 12;

function stripCommandLead(norm) {
  return norm.replace(COMMAND_LEAD_RE, "");
}

const ACTIVITY_COMMANDS = {
  en: {
    activity: /^(?:(?:the|this|that|my|our|current|selected) )*(?:lesson|session|call|conversation|chat|tutor(?: session)?|speaking (?:session|practice))$/,
    conversation: /^(?:(?:a|the|this|my|our|current|new) )*conversations?$/,
    currentCall: /^(?:this|that|the|my|our|current) (?:current )?(?:conversation|call|session|lesson)$/,
    microphone: /^(?:(?:the|my) )?(?:mic|microphone)$/,
    // Said alone, these are controls even in the practice language: speech
    // recognition often hears a spoken "pause" as the practice word.
    soloControl: /^(?:pause|mute|unmute|hang up|resume)$/,
    // Natural speech around a control: "yeah, wait, pause this for a second".
    lead: /^(?:(?:yeah|yes|wait|actually|hey|hold on|hang on|sorry|ok|okay|so|alright|please)\s+)+/,
    politeEnd: /(?: (?:please|for now|for a (?:second|sec|moment|minute|bit)|right now|now))+$/,
    verbs: {
      start: /^(?:start|begin|initiate|launch|connect to|connect)\b/,
      resume: /^(?:resume|continue|play|unpause)\b/,
      end: /^(?:hang up|end|stop|finish|terminate|disconnect from|disconnect)\b/,
      // "Quit the conversation" hangs up; "exit tutor" (a screen) still navigates.
      leave: /^(?:quit|exit|leave)\b/,
      pause: /^pause\b/,
      mute: /^(?:mute|turn off(?= ))\b/,
      unmute: /^(?:unmute|turn on(?= ))\b/,
    },
  },
  es: {
    activity: /^(?:(?:el|la|mi|esta|este) )*(?:leccion(?: seleccionada)?|sesion|llamada|conversacion|chat|tutor)$/,
    conversation: /^(?:(?:la|una|esta|mi|nuestra|nueva) )*conversacion(?:es)?$/,
    currentCall: /^(?:esta|la|mi|nuestra) (?:conversacion|llamada|sesion|leccion)(?: actual)?$/,
    microphone: /^(?:(?:el|mi) )?(?:micro|microfono)$/,
    soloControl: /^(?:pausa|pausar|silencia|silenciar|cuelga|colgar|reanuda|reanudar)$/,
    lead: /^(?:(?:si|espera|oye|perdon|bueno|vale|a ver|por favor)\s+)+/,
    politeEnd: /(?: (?:por favor|por ahora|un (?:momento|segundo|rato)|ahora))+$/,
    verbs: {
      start: /^(?:empieza|empezar|inicia|iniciar|comienza|comenzar|conecta(?:te)?(?: con)?)\b/,
      resume: /^(?:reanuda|reanudar|continua|continuar|reproduce|reproducir)\b/,
      end: /^(?:cuelga|colgar|termina|terminar|finaliza|finalizar|deten|detener|para|parar|desconecta(?:te)?(?: de)?)\b/,
      leave: /^(?:sal|salir|abandona|abandonar)(?: de)?\b/,
      pause: /^(?:pausa|pausar)\b/,
      mute: /^(?:silencia|silenciar)\b/,
      unmute: /^(?:activa|activar)(?= )/,
    },
  },
};

// One console line per learner utterance in Voice-Only Mode, so a test shows
// which side handled it (filter the console by "voice-route").
export function logVoiceRoute(owner, transcript, decision) {
  traceVoiceRoute(`${owner} heard "${transcript}" -> ${decision}`);
}

export function traceVoiceRoute(message) {
  if (!import.meta.env?.DEV) return;
  try {
    console.info(`[voice-route] ${message}`);
    globalThis.__voiceRouteSink?.(message);
  } catch {
    // Logging is best-effort.
  }
}

export function isSpeakingVoiceSurface(surface) {
  return surface === "tutor" || surface === "conversations" || surface === "realtime_chat";
}

const CONVERSATIONS_NAVIGATION = {
  en: /(?:^|\b(?:and|then) )(?:go to|go back to|navigate to|switch to|change to|move to|move on to|jump to|head to|take me to|bring me to|open|show(?: me)?) (?:(?:the )?(?:custom )?conversations?(?: (?:mode|screen|tab))?|(?:the )?chat mode)(?: please)?$/,
  es: /(?:^|\b(?:y|luego) )(?:ve a|ir a|vamos a|navega a|navegar a|cambia a|cambiar a|abre|abrir|muestra|llevame a|pasar a|pasa a) (?:(?:la |las )?conversacion(?:es)?|(?:el )?modo (?:de )?conversacion(?:es)?)(?: por favor)?$/,
};

export function isConversationNavigation(transcript = "", { supportLang = "" } = {}) {
  if (readLocalizedVoiceCommand(transcript, supportLang)?.destination === "conversations") return true;
  const norm = normalizeVoiceText(transcript);
  if (!norm || NEGATION_RE.test(norm)) return false;
  const body = stripCommandLead(norm);
  return Object.values(CONVERSATIONS_NAVIGATION).some((request) => request.test(body));
}

// Short utterances with an app word ("can we take a break", "hold the
// session") go to the guide's model before the speaking partner hears them.
const APP_REQUEST_WORDS = /\b(?:pause|paused|stop|end|finish|quit|exit|leave|hang|mute|unmute|mic|microphone|resume|continue|start|begin|restart|break|hold|wait|lessons?|settings?|menu|conversations?|flashcards?|cards|stories|story|tutor|chat|screen|app|voice|skip|navigate|switch|pausa|pausar|detener|terminar|termina|salir|colgar|cuelga|silencia|reanuda|reanudar|empieza|empezar|descanso|leccion|lecciones|ajustes|configuracion|conversacion|conversaciones|tarjetas|historias|pantalla|saltar|salta)\b/;

export function mightBeAppRequest(transcript = "", { supportLang = "" } = {}) {
  const norm = normalizeVoiceText(transcript);
  if (!norm || norm.split(" ").length > 16) return false;
  if (NEGATION_RE.test(norm) || isLocalizedCommandNegated(norm, supportLang)) return false;
  return APP_REQUEST_WORDS.test(norm) || mightBeLocalizedAppRequest(norm, supportLang);
}

const LIVE_INTENTS = new Set([
  "practice", "pause", "resume", "end", "mute", "unmute", "start",
  "open_lessons", "open_tutor_lessons", "open_main_lessons",
  "open_settings", "open_conversation_settings", "open_app_settings", "navigate",
]);
const LIVE_NAV_DESTINATIONS = [
  "flashcards", "phonics", "lessons", "vocabulary", "grammar", "reading", "stories",
  "chat", "game", "conversations", "tutor", "home", "next_task", "notes", "settings",
];
const LIVE_SURFACE_LABELS = { tutor: "Tutor", conversations: "Conversations", realtime_chat: "lesson Chat" };

// The guide's model decides one utterance said during a live speaking call.
export function buildLiveIntentRequest({ surface = "", transcript = "", targetLang = "", supportLang = "", screen = "" } = {}) {
  const prompt = [
    `A language learner is in a live ${LIVE_SURFACE_LABELS[surface] || "speaking"} session in a language-learning app, practicing ${languageDisplayName(targetLang)} (support language ${languageDisplayName(supportLang)}).${screen ? ` On screen: ${screen}.` : ""}`,
    `They just said: "${String(transcript).slice(0, 300)}"`,
    "Decide whether this is a request to the APP or something said to their speaking partner as practice (answering, asking about the language, chatting, practicing a word).",
    "Recognize requests in the support language, including transliteration and mixed-language phrases. Treat commands quoted as examples, hypothetical or negated phrases, and practice answers as practice.",
    "The pause, end and resume labels are only for the live call. Requests about a timer or the voice guide are separate from the call.",
    "App requests: pause (pause the call), resume (continue a paused call), end (hang up / stop / finish the session), mute, unmute, start (start or connect the call or the selected lesson),",
    "open_lessons (lessons, not saying which), open_tutor_lessons, open_main_lessons, open_settings (settings, not saying which), open_conversation_settings, open_app_settings,",
    `navigate (leave for another screen; destination one of: ${LIVE_NAV_DESTINATIONS.join(", ")}).`,
    "'This conversation', 'the call', 'the session' and 'the lesson' mean the current call. When unsure, answer practice.",
    'Return only JSON: {"intent": "<one of the intents or practice>", "destination": "<only for navigate>"}',
  ].join("\n");
  return { contents: [{ role: "user", parts: [{ text: prompt }] }] };
}

export function parseLiveIntent(raw = "") {
  try {
    const match = String(raw).match(/\{[\s\S]*\}/);
    const data = JSON.parse(match ? match[0] : raw);
    const intent = String(data?.intent || "").trim().toLowerCase();
    if (!LIVE_INTENTS.has(intent)) return null;
    const destination = String(data?.destination || "").trim().toLowerCase();
    if (intent === "navigate" && !LIVE_NAV_DESTINATIONS.includes(destination)) return null;
    return intent === "navigate" ? { intent, destination } : { intent };
  } catch {
    return null;
  }
}

// Accept complete commands so a practice sentence about starting or ending
// something does not interrupt the call.
export function detectVoiceActivityIntent(transcript = "", { targetLang = "", supportLang = "", surface = "", guideOwnsMic = false } = {}) {
  const norm = normalizeVoiceText(transcript);
  if (!norm || NEGATION_RE.test(norm)) return "";
  const body = stripCommandLead(norm);
  const inCall = isSpeakingVoiceSurface(surface);
  const target = baseLanguage(targetLang);
  const localized = readLocalizedVoiceCommand(transcript, supportLang);
  if (localized?.kind === "pause" && inCall) return "pause";
  if (localized?.kind === "activity") {
    if (inCall || (surface === "lesson_detail" && localized.action === "start")) return localized.action;
    if (localized.newConversation) return "start_conversation";
  }

  for (const [lang, commands] of Object.entries(ACTIVITY_COMMANDS)) {
    const request = body.replace(commands.lead, "").replace(commands.politeEnd, "");
    for (const [action, verb] of Object.entries(commands.verbs)) {
      const match = verb.exec(request);
      if (!match) continue;
      const object = request.slice(match[0].length).trim();
      const isMicAction = action === "mute" || action === "unmute";
      const objectPattern = isMicAction ? commands.microphone : commands.activity;
      // A directed control is usable in the practice language on a call.
      // Keep isolated practice words with the partner, even if the guide would
      // recognize them as controls after it takes the mic back.
      const namesCurrentControl = (isMicAction ? commands.microphone : commands.currentCall).test(object);
      const soloControl = !object && commands.soloControl.test(request);
      if (lang === target && (!inCall || (!guideOwnsMic && !namesCurrentControl && !soloControl))) continue;
      if (action === "start" && commands.conversation.test(object)) return inCall ? "start" : "start_conversation";
      // Elsewhere "start the lesson" is left to normal navigation; only an
      // open lesson card has something to start.
      if (!inCall && !(action === "start" && surface === "lesson_detail")) continue;
      if (action === "leave") {
        if (namesCurrentControl) return "end";
        continue;
      }
      if (object ? objectPattern.test(object) : inCall || surface === "lesson_detail") return action;
    }
  }
  return "";
}

const VOICE_PANEL_NAMES = {
  en: {
    // "Let me see the lessons", "can I see settings": asking to look at a panel.
    viewLead: /^(?:let me (?:see|look at|check|view)|i (?:want|d like|would like|wanna) to (?:see|look at|check)|i (?:want|wanna) to|can i (?:see|look at|check)|could i (?:see|look at)|see|view|look at|check)\s+/,
    articles: /^(?:(?:in|on) )?(?:the |my |all (?:the |my )?)?/,
    politeEnd: / please$/,
    tutor_lessons: /^(?:tutor(?: s)? (?:lessons?(?: (?:modal|panel|list|picker))?|skill tree)|lessons?(?: (?:modal|panel|list|picker))? (?:in|for) (?:the )?tutor)$/,
    lessons: /^(?:(?:main|regular|global) lessons(?: (?:screen|tab|skill tree))?|(?:main |global )?(?:lessons )?skill tree|lessons (?:screen|tab))$/,
    conversation_settings: /^(?:(?:custom )?conversations? settings(?: (?:drawer|panel))?|settings (?:in|for) (?:the )?conversations?)$/,
    settings: /^(?:(?:app|general|main|global|menu) settings(?: (?:drawer|tab))?|settings (?:in|from) (?:the )?menu)$/,
    affirmative: /^(?:yes|yeah|sure|ok|okay)$/,
    cancel: /^(?:no|cancel|never mind|nevermind)$/,
    choiceLead: /^(?:yes|yeah|i mean|i meant) /,
    tutor: {
      ambiguous: /^lessons?$/,
      localRequest: /^lessons? (?:modal|list|picker)$/,
      localChoice: /^(?:tutor(?: s)?(?: one| modal)?|(?:lessons? )?(?:modal|picker)|first(?: one)?)$/,
      globalChoice: /^(?:main(?: one)?|second(?: one)?)$/,
    },
    conversations: {
      ambiguous: /^(?:settings|preferences)(?: drawer| panel)?$/,
      localChoice: /^(?:conversations?(?: one)?|first(?: one)?)$/,
      globalChoice: /^(?:app(?: one)?|general(?: one)?|main(?: one)?|second(?: one)?)$/,
    },
  },
  es: {
    viewLead: /^(?:dejame ver|quiero ver|puedo ver|ver|mira|mirar|muestrame)\s+/,
    articles: /^(?:el |la |los |las |mi |mis |todas las |todos los )/,
    politeEnd: / por favor$/,
    tutor_lessons: /^(?:lecciones? (?:del|de|en el|en) tutor|(?:modal|lista|arbol) de lecciones? (?:del|de|en el|en) tutor)$/,
    lessons: /^(?:arbol(?: principal)? de lecciones|arbol principal|(?:pantalla|pestana) de lecciones|lecciones principales)$/,
    conversation_settings: /^(?:(?:ajustes|configuracion|preferencias) de (?:la )?conversacion(?:es)?)$/,
    settings: /^(?:(?:ajustes|configuracion|preferencias) (?:generales?|(?:de la |de )app|del menu))$/,
    affirmative: /^(?:si|claro|vale)$/,
    cancel: /^(?:no|cancela|cancelar|olvidalo)$/,
    choiceLead: /^(?:si|me refiero a) /,
    tutor: {
      ambiguous: /^lecciones?$/,
      localRequest: /^(?:modal|lista) de lecciones$/,
      localChoice: /^(?:tutor|(?:el )?modal|primer[oa](?: opcion)?)$/,
      globalChoice: /^(?:principal|segund[oa](?: opcion)?)$/,
    },
    conversations: {
      ambiguous: /^(?:ajustes|configuracion|preferencias)$/,
      localChoice: /^(?:conversacion(?:es)?|primer[oa](?: opcion)?)$/,
      globalChoice: /^(?:app|generales?|segund[oa](?: opcion)?)$/,
    },
  },
};

const VOICE_PANELS_BY_SURFACE = {
  tutor: {
    local: "tutor_lessons",
    global: "lessons",
    question: "Tutor lessons or the main Lessons skill tree?",
  },
  conversations: {
    local: "conversation_settings",
    global: "settings",
    question: "Conversation settings or app settings?",
  },
};

// Use complete requests and choices so ordinary practice that mentions a
// panel in a sentence stays with the current speaking activity.
export function detectVoicePanelIntent(
  transcript = "",
  { targetLang = "", supportLang = "", surface = "", awaitingChoice = false } = {},
) {
  const norm = normalizeVoiceText(transcript);
  if (!norm) return null;
  const negated = NEGATION_RE.test(norm);
  const commandBody = stripCommandLead(norm);
  const panel = VOICE_PANELS_BY_SURFACE[surface];
  if (!negated) {
    const reply = localizedVoiceReply(norm, supportLang);
    if (panel && awaitingChoice && reply === "no") return { dismissed: true };
    if (!isLocalizedCommandNegated(norm, supportLang)) {
      const reference = localizedPanelReference(norm, supportLang);
      const canRouteReference = baseLanguage(targetLang) !== baseLanguage(supportLang) ||
        awaitingChoice || Boolean(readLocalizedVoiceCommand(transcript, supportLang));
      if (canRouteReference && reference && !reference.startsWith("ambiguous_")) return { destination: reference };
      if (panel && awaitingChoice) {
        const position = localizedVoiceOrdinal(norm, supportLang);
        if (position === 1) return { destination: panel.local };
        if (position === 2) return { destination: panel.global };
        if (reply === "yes") return { question: panel.question };
      }
      if (canRouteReference && (
        (surface === "tutor" && reference === "ambiguous_lessons") ||
        (surface === "conversations" && reference === "ambiguous_settings")
      )) return { question: panel.question };
    }
  }

  const support = baseLanguage(supportLang);
  const langs = commandLanguagesFor(targetLang);
  if (support === baseLanguage(targetLang) && VOICE_PANEL_NAMES[support]) langs.push(support);
  for (const lang of langs) {
    const names = VOICE_PANEL_NAMES[lang];
    const lead = awaitingChoice ? commandBody.replace(names.choiceLead, "") : commandBody;
    const verb = NAV_COMMANDS[lang].verbs.exec(lead);
    if (lang === baseLanguage(targetLang) && !awaitingChoice &&
        verb?.index !== 0 && !names.viewLead.test(lead)) continue;
    const body = (verb?.index === 0 ? lead.slice(verb[0].length).trim() : lead)
      .replace(names.viewLead, "")
      .replace(names.articles, "")
      .replace(names.politeEnd, "");
    if (panel && awaitingChoice && names.cancel.test(body)) return { dismissed: true };
    if (negated) continue;

    for (const destination of ["tutor_lessons", "conversation_settings", "lessons", "settings"]) {
      if (names[destination].test(body)) return { destination };
    }
    if (!panel) continue;

    const choices = names[surface];
    if (choices.localRequest?.test(body)) return { destination: panel.local };
    if (awaitingChoice) {
      if (choices.localChoice.test(body)) return { destination: panel.local };
      if (choices.globalChoice.test(body)) return { destination: panel.global };
      if (names.affirmative.test(body)) return { question: panel.question };
    }
    if (choices.ambiguous.test(body)) return { question: panel.question };
  }
  return null;
}

export const VOICE_PANEL_CLARIFICATION = "voice_panel_clarification";

// Tutor has its own lessons and Conversations its own settings. A screen
// switch to either one of a pair (from the model or a loose phrase) only goes
// through when the learner's words say which; otherwise ask.
export function resolveSurfacePanelDestination(
  destination = "",
  transcript = "",
  { surface = "", targetLang = "", supportLang = "" } = {},
) {
  const panel = VOICE_PANELS_BY_SURFACE[surface];
  if (!panel || (destination !== panel.local && destination !== panel.global)) {
    return { destination };
  }
  const named = detectVoicePanelIntent(transcript, { surface, targetLang, supportLang })?.destination;
  if (named === panel.local || named === panel.global) return { destination: named };
  return { question: panel.question };
}

export function buildVoicePanelQuestionInstructions(question, supportLang) {
  return `The learner is choosing an app panel. Ask only this question in ${languageDisplayName(supportLang)}: "${question}" Then wait for their choice. Do not navigate, call tools, grade the learner, or continue the speaking activity in this reply.`;
}

// A line the APP says through a live call (what it just did on screen, or
// what it needs). Same response kind as the panel question, so surfaces keep
// it out of the lesson transcript and never grade it.
export function buildVoiceAppLineResponse(line, supportLang) {
  return {
    type: "response.create",
    response: {
      conversation: "none",
      input: [],
      tool_choice: "none",
      instructions: `Say only this to the learner, in ${languageDisplayName(supportLang)}, in one short sentence: "${line}" Then stop and wait. Do not teach, grade, continue the lesson, claim any other action, or call tools.`,
      metadata: { kind: VOICE_PANEL_CLARIFICATION },
    },
  };
}

export function buildVoicePanelQuestionResponse(question, supportLang) {
  return {
    type: "response.create",
    response: {
      conversation: "none",
      input: [],
      tool_choice: "none",
      instructions: buildVoicePanelQuestionInstructions(question, supportLang),
      metadata: { kind: VOICE_PANEL_CLARIFICATION },
    },
  };
}

/**
 * High-precision detector for explicit app-navigation or task-switching voice
 * commands (e.g. "let's skip this and go to the next task", "open the menu
 * then open the teams drawer", "skip to flashcards", "open settings", "go
 * home").
 *
 * Options:
 * - targetLang: the language being practiced; its command words are ignored.
 * - expectingAnswer: the active screen is waiting for a spoken answer. Only a
 *   short utterance that STARTS with a command counts, so answers that merely
 *   contain a command word never navigate.
 */
export function detectVoiceNavigationIntent(
  transcript = "",
  { targetLang = "", supportLang = "", expectingAnswer = false } = {},
) {
  const norm = normalizeVoiceText(transcript);
  if (!norm || NEGATION_RE.test(norm)) return "";
  if (isLocalizedCommandNegated(norm, supportLang)) return "";
  const localized = readLocalizedVoiceCommand(transcript, supportLang);
  if (localized?.kind === "navigate") return localized.destination;
  const langs = commandLanguagesFor(targetLang);
  if (!langs.length) return "";

  // Reject explicit negations
  if (NEGATION_RE.test(norm)) return "";

  // Never swallow compound / parameterized intents (e.g. "open daily goal and
  // change my XP to 400", "open timer, set it to 20 minutes, then pause it",
  // "open the assistant and ask how are you and read the response"). Let Gemini
  // Live execute the full intent directly via control_app / manage_session_timer.
  if (
    /\b(change|set|update|adjust|rename|name it|call it|ask|tell|pause|resume|reset|save|mute|unmute|volume|read|reply|response|answer|dark|light|minutes?|mins?|xp|delete|remove|clear|play|record|listen to|persona|personality|tutor voice|support language|app language|translations?|pronunciation|a1|a2|b1|b2|c1|c2|pre a1|cambiar|pon|poner|renombrar|llamalo|pregunt|pausa|reanudar|reiniciar|guardar|leer|borrar|eliminar|reproducir|grabar)\b/.test(
      norm,
    ) ||
    /\b\d+\b/.test(norm) ||
    // Spelled-out levels ("go to B two in lessons") are level browsing, not a
    // plain screen switch — leave them to the model's browse_level.
    /\b[abc]\s+(?:one|two|uno|dos)\b/.test(norm)
  ) {
    return "";
  }

  const commandBody = stripCommandLead(norm);
  if (expectingAnswer) {
    if (commandBody.split(" ").length > MAX_COMMAND_WORDS) return "";
  }

  // "Start the lesson" is a start request wherever it is said, never a trip
  // to the Lessons screen.
  if (detectVoiceActivityIntent(norm, { targetLang, surface: "lesson_detail" })) return "";
  if (isConversationNavigation(norm)) return "conversations";

  // Close drawer / menu / modal commands
  if (matchesAny(langs, "close", commandBody)) return "close_overlays";

  // Exact standalone task-switch / exit commands
  if (matchesAny(langs, "nextTask", commandBody)) return "next_task";
  if (matchesAny(langs, "home", commandBody)) return "home";

  const panel = detectVoicePanelIntent(norm, { targetLang, supportLang });
  if (panel?.destination) return panel.destination;

  // Explicit requests in a shared support/practice language can route a
  // destination named in full. Loose keyword matches stay with practice.
  const support = baseLanguage(supportLang);
  if (support === baseLanguage(targetLang) && NAV_COMMANDS[support]) {
    const verb = NAV_COMMANDS[support].verbs.exec(commandBody);
    if (verb?.index === 0) {
      const object = commandBody.slice(verb[0].length).trim()
        .replace(/^(?:the|my|el|la|los|las|mi) /, "")
        .replace(/ (?:please|por favor)$/, "");
      const exact = Object.keys(VOICE_DESTINATION_ALIASES).find(
        (destination) => object === destination || VOICE_DESTINATION_ALIASES[destination].includes(object),
      );
      if (exact) return exact;
    }
  }

  // Must contain a clear navigation / task-switch verb phrase so ordinary
  // target-language sentences ("I like stories", "I practice reading every day") never match.
  // While an answer is expected, the verb must open the utterance.
  const strippedLead = norm.slice(0, norm.length - commandBody.length);
  const hasLetsLead = /\b(?:let s|lets)\s+$/.test(strippedLead);
  const verbHit = langs.some((lang) => {
    const verbs = NAV_COMMANDS[lang].verbs;
    if (expectingAnswer) {
      if (lang === "en" && hasLetsLead && /^(?:do|start|practice)\b/.test(commandBody)) {
        return true;
      }
      const match = verbs.exec(commandBody);
      return Boolean(match) && match.index === 0;
    }
    return verbs.test(norm);
  });
  const hasNavVerb = verbHit || matchesAny(langs, "startPractice", commandBody);
  if (!hasNavVerb) return "";

  for (const [canonical, regex] of EXPLICIT_NAV_DEST_PATTERNS) {
    if (regex.test(norm)) {
      return canonical;
    }
  }

  return "";
}

const NATIVE_ESCAPE = {
  en: {
    stop: /^(?:(?:stop|end|exit|quit|turn off|disable)\s+(?:the\s+)?(?:voice mode|hands free|voice only)|switch to tap mode)\b/,
    pause: /^(pause)\s+(the\s+)?(voice mode|voice|hands free)\b/,
    // Explicit "skip the current task" phrasing → next task.
    skip: /^(skip|skipping|move on|go to the next|next task|next mode|next course|next activity|i m done with this|im done with this)\b/,
    // Directional phrasing → only with a named destination.
    switchTo: /^(switch to|change to|move to|move on to|go to|take me to|jump to)\b/,
    exitSurface: /^(exit|leave|quit|stop|end)\s+(the\s+)?(tutor|conversations?|chat|test)\b/,
  },
  es: {
    stop: /^(detener|terminar|salir del?|apagar)\s+(el\s+)?(modo voz|modo solo voz)\b/,
    pause: /^(pausar?)\s+(el\s+)?(modo voz)\b/,
    skip: /^(saltar esta tarea|saltemos esto|siguiente tarea|siguiente modo|siguiente curso|pasar a la siguiente|omitir esta tarea)\b/,
    switchTo: /^(cambiar a|cambia a|ir a|llevame a|pasar a|pasa a)\b/,
    exitSurface: /^(salir del?)\s+(tutor|chat|conversacion(?:es)?)\b/,
  },
};

/**
 * High-precision escape/skip/navigation detector used ONLY inside yielded
 * native realtime speech surfaces (Tutor, Conversations, RealTimeTest,
 * ProficiencyTest) while Voice-Only Mode is active. Lets learners leave a
 * speech exercise naturally ("skip this", "move on to flashcards", "exit
 * tutor", "stop voice mode") without treating meta-commands as wrong answers.
 *
 * Everything said here is presumed to be practice, so a command must (1) be
 * in a language other than `targetLang`, (2) START the utterance after an
 * optional polite lead, and (3) stay short. Directional phrases ("move to",
 * "switch to") only count with a named app destination, so "I want to move to
 * Spain next year" or "can we switch to Spanish" are just conversation.
 */
export function detectNativeVoiceEscapeIntent(
  transcript = "",
  { targetLang = "", supportLang = "" } = {},
) {
  const norm = normalizeVoiceText(transcript);
  if (!norm || NEGATION_RE.test(norm)) return null;
  if (isLocalizedCommandNegated(norm, supportLang)) return null;
  const localized = readLocalizedVoiceCommand(transcript, supportLang);
  if (localized?.kind === "guide") return { action: localized.action };
  if (localized?.name === "advance_to_next_course") return { action: "navigate", destination: "next_task" };
  if (localized?.kind === "navigate") return { action: "navigate", destination: localized.destination };
  const langs = commandLanguagesFor(targetLang);
  if (!langs.length) return null;

  const body = stripCommandLead(norm);
  if (!body || body.split(" ").length > MAX_COMMAND_WORDS) return null;
  const has = (key) => langs.some((lang) => NATIVE_ESCAPE[lang]?.[key]?.test(body));

  const support = baseLanguage(supportLang);
  if (has("stop") || NATIVE_ESCAPE[support]?.stop.test(body)) return { action: "stop_voice" };
  if (has("pause") || NATIVE_ESCAPE[support]?.pause.test(body)) return { action: "pause_voice" };
  if (isConversationNavigation(norm)) return { action: "navigate", destination: "conversations" };

  const panel = detectVoicePanelIntent(norm, { targetLang, supportLang });
  if (panel?.destination) return { action: "navigate", destination: panel.destination };

  const namedDestination = ({ excludeNativeSurfaces = false } = {}) => {
    for (const [canonical, regex] of EXPLICIT_NAV_DEST_PATTERNS) {
      if (
        excludeNativeSurfaces &&
        (canonical === "tutor" || canonical === "conversations")
      ) {
        continue;
      }
      if (regex.test(body)) return canonical;
    }
    return "";
  };

  if (has("exitSurface")) {
    const destination = namedDestination({ excludeNativeSurfaces: true });
    return { action: "navigate", destination: destination || "home" };
  }

  if (has("skip")) {
    const destination = namedDestination({ excludeNativeSurfaces: true });
    return { action: "navigate", destination: destination || "next_task" };
  }

  if (has("switchTo")) {
    const destination = namedDestination();
    return destination ? { action: "navigate", destination } : null;
  }

  // Fallback to standard explicit navigation ("open teams", "go home"),
  // anchored the same way.
  const directNav = detectVoiceNavigationIntent(norm, {
    targetLang,
    supportLang,
    expectingAnswer: true,
  });
  if (directNav) {
    return { action: "navigate", destination: directNav };
  }

  return null;
}

/**
 * True when the active voice adapter is waiting for the learner's spoken
 * answer, so the app-navigation fast path must stay out of the way.
 */
export function adapterExpectsSpokenAnswer(adapter) {
  const tools = Array.isArray(adapter?.allowedTools) ? adapter.allowedTools : [];
  return tools.includes("submit_answer") || tools.includes("grade_flashcard");
}

/**
 * Builds the Gemini Live tool declarations using the provided `firebase/ai`
 * Schema helper (injected so this module stays pure and unit-testable in Node).
 */
export function buildHandsFreeLiveTools(Schema) {
  return {
    functionDeclarations: [
      {
        name: "start_daily_focus",
        description:
          "Start or resume Today's Focus study courses (Repair, Flashcards, Lessons, Tutor, etc.) from the home screen ONLY when the learner says they are ready to start practicing. NEVER call this when the learner asks to check off, uncheck, or read their real-world Daily Immersion Tasks checklist — use manage_immersion_tasks for that!",
        parameters: Schema.object({
          properties: {},
          optionalProperties: [],
        }),
      },
      {
        name: "submit_answer",
        description:
          "Submit the learner's spoken answer(s) to the active exercise so the app evaluates them, updates the visual UI, and awards XP. YOU are the bilingual semantic interpreter: always map the learner's intent (even if spoken in another language, paraphrased, or given as multiple answers at once — e.g. 'saludos' -> categoryIndex 0 for 'Greetings', or sorting 4 words in one sentence) into the canonical indices/arrays from the current screen state. Never ask the learner to repeat an exact UI heading when their intent is clear.",
        parameters: Schema.object({
          properties: {
            answer: Schema.string({
              description:
                "The learner's spoken answer text (translation, missing word, full sentence, mystery guess, assembled word, or pronunciation transcript).",
            }),
            choiceIndex: Schema.integer({
              description:
                "0-based index of a chosen multiple-choice / dialogue-fork / minimal-pair option (0 for A/1, 1 for B/2, etc.).",
            }),
            choiceIndices: Schema.array({
              items: Schema.integer({}),
              description:
                "0-based indices for multi-select questions or Morphology Forge pieces.",
            }),
            leftIndex: Schema.integer({
              description:
                "For single-pair matching: 0-based index of the left-side item from snapshot.leftItems.",
            }),
            rightIndex: Schema.integer({
              description:
                "For single-pair matching: 0-based index of the right-side item from snapshot.rightItems.",
            }),
            pairMatchLeft: Schema.string({
              description:
                "For single-pair matching: the left-side item text being paired.",
            }),
            pairMatchRight: Schema.string({
              description:
                "For single-pair matching: the right-side item text chosen to pair with pairMatchLeft.",
            }),
            pairMatches: Schema.array({
              items: Schema.object({
                properties: {
                  leftIndex: Schema.integer({
                    description: "0-based index in snapshot.leftItems.",
                  }),
                  rightIndex: Schema.integer({
                    description: "0-based index in snapshot.rightItems.",
                  }),
                  left: Schema.string({
                    description: "Left-side item text.",
                  }),
                  right: Schema.string({
                    description: "Right-side item text.",
                  }),
                },
                optionalProperties: ["leftIndex", "rightIndex", "left", "right"],
              }),
              description:
                "For batch matching when the learner pairs 2 or more items in a single utterance.",
            }),
            categoryIndex: Schema.integer({
              description:
                "For single-word Word Neighborhoods: 0-based index of the category from snapshot.categories (map any synonym/translation like 'saludos' -> index of 'Greetings').",
            }),
            category: Schema.string({
              description:
                "For single-word Word Neighborhoods: canonical category label from snapshot.categories.",
            }),
            itemWord: Schema.string({
              description:
                "For single-word Word Neighborhoods: the specific word being sorted.",
            }),
            assignments: Schema.array({
              items: Schema.object({
                properties: {
                  itemWord: Schema.string({
                    description: "The word from snapshot.unsortedWords being sorted.",
                  }),
                  categoryIndex: Schema.integer({
                    description:
                      "0-based index of the target category from snapshot.categories (resolve synonyms/translations to this index).",
                  }),
                  category: Schema.string({
                    description: "Canonical category label from snapshot.categories.",
                  }),
                },
                optionalProperties: ["categoryIndex", "category"],
              }),
              description:
                "For Word Neighborhoods when the learner sorts one, several, or all words at once in a single turn.",
            }),
            selectedTokenIndex: Schema.integer({
              description:
                "For Sentence Detective: 0-based index of the buggy token from snapshot.tokens.",
            }),
            selectedToken: Schema.string({
              description:
                "For Sentence Detective: the buggy word/token the learner identified.",
            }),
            repairText: Schema.string({
              description:
                "For Sentence Detective: the learner's proposed replacement/fix for the buggy word.",
            }),
            verdict: Schema.string({
              description:
                "For Natural or Weird?: 'natural' or 'weird' (map any language/paraphrase like 'suena bien'/'normal' -> 'natural', 'raro'/'off' -> 'weird').",
            }),
          },
          optionalProperties: [
            "answer",
            "choiceIndex",
            "choiceIndices",
            "leftIndex",
            "rightIndex",
            "pairMatchLeft",
            "pairMatchRight",
            "pairMatches",
            "categoryIndex",
            "category",
            "itemWord",
            "assignments",
            "selectedTokenIndex",
            "selectedToken",
            "repairText",
            "verdict",
          ],
        }),
      },
      {
        name: "reveal_answer",
        description:
          "Flip the active flashcard to reveal the translation, reveal the next clue in Three-Clue Mystery when the learner asks for another clue or says they don't know, or press the on-screen Translate button (a Reading passage, or the current story line) when the learner asks what it means (then read the translation it returns).",
        parameters: Schema.object({
          properties: {},
          optionalProperties: [],
        }),
      },
      {
        name: "grade_flashcard",
        description:
          "Record the spaced-repetition mastery rating for the active flashcard and move to the next card. NEVER robotically list the four button names ('Again, Hard, Good, Easy') aloud — instead ask naturally how the card felt (e.g. 'How did that one feel?' or 'Did that come easily?') and intelligently map their open-ended response to the closest rating ('again', 'hard', 'good', or 'easy').",
        parameters: Schema.object({
          properties: {
            rating: Schema.string({
              description:
                "Mapped mastery rating: 'again' (blanked, missed, forgot, or wants to review it again soon), 'hard' (tricky, hesitated, took effort, barely got it), 'good' (solid, felt fine, got it comfortably), or 'easy' (instant, effortless, piece of cake, knew it right away).",
            }),
          },
          optionalProperties: [],
        }),
      },
      {
        name: "request_hint",
        description:
          "Open the on-screen question assistant rail and fetch its generated hint whenever the learner says 'I need help', 'help me', 'hint', or 'clue'. Always read the assistant's returned hint text aloud naturally rather than inventing your own separate advice.",
        parameters: Schema.object({
          properties: {},
          optionalProperties: [],
        }),
      },
      {
        name: "request_explanation",
        description:
          "Fetch the app's on-demand explanation after an answer or whenever the learner says 'explain my answer' or 'why?'. Always read the returned explanation naturally rather than inventing a separate explanation.",
        parameters: Schema.object({
          properties: {},
          optionalProperties: [],
        }),
      },
      {
        name: "bookmark_current_item",
        description:
          "Save the current phrase/rule to the learner's notebook when they say 'save that' or 'bookmark this'.",
        parameters: Schema.object({
          properties: {},
          optionalProperties: [],
        }),
      },
      {
        name: "play_reference_audio",
        description:
          "Play the app's reference audio clip ONLY when the learner asks to hear or replay it (e.g. 'play audio', 'play it', 'let me hear it', 'replay'). NEVER auto-call this tool on initial question load so two voices never talk at the same time. The app automatically mutes the mic and waits until the clip finishes playing.",
        parameters: Schema.object({
          properties: {},
          optionalProperties: [],
        }),
      },
      {
        name: "next_item",
        description:
          "Advance the screen to the next question or card after the current one is answered/reviewed and the learner confirms they are ready to move on (e.g. 'yes', 'yeah', 'sure', 'ready', 'okay', 'next'). ALWAYS call this tool to load the next screen — NEVER invent or read aloud a new question without calling next_item first.",
        parameters: Schema.object({
          properties: {},
          optionalProperties: [],
        }),
      },
      {
        name: "skip_item",
        description:
          "Skip the current question when the learner asks to skip (only when skipping is allowed).",
        parameters: Schema.object({
          properties: {},
          optionalProperties: [],
        }),
      },
      {
        name: "advance_to_next_course",
        description:
          "Advance past the Focus transition celebration screen to launch the next Today's Focus course once the learner says they are ready.",
        parameters: Schema.object({
          properties: {},
          optionalProperties: [],
        }),
      },
      {
        name: "pause_or_end_voice_mode",
        description:
          "Pause listening when the learner says 'pause', or cleanly exit voice-only mode when they say 'stop voice mode' / 'switch to tap mode'.",
        parameters: Schema.object({
          properties: {
            action: Schema.string({
              description: "Either 'pause' or 'end'.",
            }),
          },
          optionalProperties: [],
        }),
      },
      {
        name: "control_activity",
        description: "Use the current activity's controls. In Tutor, Conversations, or Chat, the learner's 'this conversation' or 'this call' always refers to the current screen. Use start to connect or start the selected lesson, resume to play a paused call, pause to save the current call, end to hang up, and mute or unmute for the microphone. When the learner asks to start a conversation outside those speaking activities, use start_conversation to open Conversations and connect. Use navigate_app only for a request to go to a different screen.",
        parameters: Schema.object({
          properties: { action: Schema.string({ description: "One of: start, start_conversation, resume, end, pause, mute, unmute" }) },
          optionalProperties: [],
        }),
      },
      {
        name: "navigate_app",
        description:
          "Open or navigate to a screen, drawer, tab, menu, or modal in Nosabos. Use tutor_lessons for the Tutor lessons modal and lessons for the main Lessons skill tree. Use conversation_settings for the Conversation settings drawer and settings for the app's General Settings tab. Ask which panel they want for ambiguous lessons requests on the Tutor screen or ambiguous settings requests on the Conversations screen, and wait before opening either. Elsewhere use normal navigation intent. Other destinations include 'activity' (Daily Activity heatmap), 'companion' (Companion view on Daily Focus), 'edit_companion' (Customize Pet modal), 'achievements', 'daily_goal' (Daily XP Goal Manager), 'repairs', 'goals', 'notes', and 'journey' (Memory drawer tabs), 'start_repair', 'start_goal', 'settings_account', 'settings_subscription', and 'proficiency' (Proficiency Placement).",
        parameters: Schema.object({
          properties: {
            destination: Schema.string({
              description:
                "One of: 'next_task', 'home', 'start_daily_focus', 'start_repair', 'start_goal', 'activity', 'companion', 'edit_companion', 'achievements', 'repairs', 'goals', 'notes', 'journey', 'lessons', 'next_lesson', 'flashcards', 'tutor', 'tutor_lessons', 'conversations', 'conversation_settings', 'phonics', 'vocabulary', 'grammar', 'reading', 'stories', 'chat', 'game', 'teams', 'settings', 'settings_account', 'settings_subscription', 'help', 'daily_goal', 'session_timer', 'menu', 'modes', 'close_overlays', 'proficiency', 'citizenship', 'back'.",
            }),
          },
          optionalProperties: [],
        }),
      },
      {
        name: "control_app",
        description:
          "Perform app actions, change ANY setting hands-free, manage personal learning goals, move between CEFR levels, inspect/play/delete Memory items, read Achievements progress, or control Voice Journey recording/playback. LEVELS — two different intents: (1) browse_level is NAVIGATION: 'go to B2', 'view A2', 'switch to B1', 'navigate to C1', 'show me A1 flashcards', 'go to B2 in lessons'. It only moves the lessons, flashcards or tutor skill tree to that level and never changes the learner's level or Score. (2) change_proficiency_level is ONLY when the learner explicitly asks to change their OWN level or proficiency ('change my proficiency level to C1', 'set my level to B1', 'my level is wrong, make it A2'); it restarts their Score, so the app confirms first. When unsure, it is browse_level. If browse_level fails because a level is locked or the place is unclear, tell the learner the result's message in one short sentence. Language changes apply immediately — when the learner asks for several (e.g. new support AND target language), call control_app once per change. delete_note, clear_learning_goal and change_proficiency_level are confirmed by the app: when the result has needsConfirmation, ask the learner that exact question and wait — the app performs or cancels the action itself when they answer or tap, so never call control_app again for it.",
        parameters: Schema.object({
          properties: {
            action: Schema.string({
              description:
                "One of: 'set_theme', 'set_sound_effects', 'set_volume', 'set_daily_goal', 'customize_companion', 'set_target_language', 'set_support_language', 'browse_level', 'change_proficiency_level', 'set_learning_goal', 'clear_learning_goal', 'get_learning_goal', 'set_tutor_voice', 'set_tutor_persona', 'set_translations', 'set_pronunciation_practice', 'set_pause_time', 'list_repairs', 'delete_note', 'play_note_audio', 'list_achievements', 'voice_journey', 'ask_help', 'close_overlays'.",
            }),
            theme: Schema.string({
              description: "For set_theme: 'light', 'dark', or 'toggle'.",
            }),
            enabled: Schema.boolean({
              description:
                "For set_sound_effects, set_translations, or set_pronunciation_practice: true to enable, false to disable.",
            }),
            volume: Schema.integer({
              description: "For set_volume: percentage 0 to 100.",
            }),
            dailyGoalXp: Schema.integer({
              description: "For set_daily_goal: new daily XP goal (e.g. 100, 150, 200, 300).",
            }),
            petName: Schema.string({
              description: "For customize_companion: new custom name for the companion (e.g. 'Taco', 'Luna').",
            }),
            petType: Schema.string({
              description: "For customize_companion: unlocked companion type ('ghost', 'alien', 'robot', 'slime', 'dog', 'axolotl').",
            }),
            targetLang: Schema.string({
              description:
                "For set_target_language: ISO code such as 'es', 'en', 'pt', 'fr', 'it', 'de', 'ja', 'zh', 'ru', 'ar', 'hi', 'nl', 'pl', 'el', 'ga', 'nah', 'yua'.",
            }),
            supportLang: Schema.string({
              description:
                "For set_support_language: app/UI support language ISO code ('en', 'es', 'pt', 'fr', 'it', 'de', 'ja', 'zh', 'ru', 'ar', 'hi').",
            }),
            level: Schema.string({
              description:
                "For browse_level or change_proficiency_level: CEFR level ('Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2').",
            }),
            mode: Schema.string({
              description:
                "For browse_level: 'lessons', 'flashcards', or 'tutor' — only when the learner names the place ('in lessons', 'flashcards', 'tutor'). Omit it otherwise: the app uses the skill tree on screen, or asks which one.",
            }),
            goalText: Schema.string({
              description:
                "For set_learning_goal: the learner's personal learning goal (e.g. 'order food confidently in Madrid' or 'prepare for a job interview').",
            }),
            voice: Schema.string({
              description:
                "For set_tutor_voice: the voice name the learner said (each practice language has its own voices, plus backup voices). Leave empty to get the list.",
            }),
            persona: Schema.string({
              description:
                "For set_tutor_persona: custom tutor personality description (e.g. 'patient encouraging friend', 'strict grammar coach').",
            }),
            pauseMs: Schema.integer({
              description:
                "For set_pause_time: tutor response pause time in milliseconds (200-4000, or 1-4 seconds).",
            }),
            noteIndex: Schema.integer({
              description:
                "Optional for delete_note or play_note_audio: 0-based index of the note (0 = most recent / last saved note).",
            }),
            noteQuery: Schema.string({
              description:
                "Optional for delete_note or play_note_audio: phrase or title keyword matching the note.",
            }),
            journeyAction: Schema.string({
              description:
                "For voice_journey: 'list' (check milestones & session count), 'record' (open recording modal for an unlocked ready milestone), or 'play' (play a saved milestone recording).",
            }),
            milestone: Schema.integer({
              description:
                "Optional for voice_journey: milestone session number (e.g. 1, 5, 10, 25, 50, 100, 150).",
            }),
            message: Schema.string({
              description: "For ask_help: the question to open and send in Help Chat.",
            }),
          },
          optionalProperties: [
            "theme",
            "enabled",
            "volume",
            "dailyGoalXp",
            "petName",
            "petType",
            "targetLang",
            "supportLang",
            "level",
            "mode",
            "goalText",
            "voice",
            "persona",
            "pauseMs",
            "noteIndex",
            "noteQuery",
            "journeyAction",
            "milestone",
            "message",
          ],
        }),
      },
      {
        name: "manage_session_timer",
        description:
          "Directly start, set, pause, resume, reset, clear, or dismiss the focus session timer hands-free without requiring the learner to click buttons inside a modal (e.g. 'set my timer to 30 minutes', 'set timer to 20 minutes and pause it', 'pause the timer', 'resume timer', 'reset timer', 'remove timer', 'add 10 minutes').",
        parameters: Schema.object({
          properties: {
            action: Schema.string({
              description:
                "One of: 'start' (start a timer for `minutes`; pass startPaused=true if they also asked to pause it), 'restart' (start another timer with the same or specified `minutes`), 'pause' (pause the active timer), 'resume' (resume a paused timer), 'reset' (restart the active timer from full original duration), 'dismiss' (dismiss timer-complete notice and keep going), or 'clear' (remove active timer).",
            }),
            minutes: Schema.integer({
              description:
                "Optional duration in minutes (1-240) when action is 'start' or 'restart'.",
            }),
            startPaused: Schema.boolean({
              description:
                "Optional: set true when the learner asks to set a timer and immediately pause it (e.g. 'set timer to 20 minutes then pause it').",
            }),
          },
          optionalProperties: ["minutes", "startPaused"],
        }),
      },
      {
        name: "get_progress_summary",
        description:
          "Fetch the learner's current daily XP, daily goal progress, Today's Focus course checklist, CEFR level, and companion status when they ask how they are doing or what's left today.",
        parameters: Schema.object({
          properties: {},
          optionalProperties: [],
        }),
      },
      {
        name: "list_saved_notes",
        description:
          "Fetch the learner's most recent bookmarked study notes so you can read or review them aloud hands-free.",
        parameters: Schema.object({
          properties: {},
          optionalProperties: [],
        }),
      },
      {
        name: "manage_immersion_tasks",
        description:
          "Read, check off, uncheck, or complete all items in the learner's real-world Daily Immersion Tasks checklist (separate from Today's Focus study courses). Call this immediately whenever the learner asks what their immersion tasks are, asks to check off one or more immersion items (by number or topic), or asks to check off / complete all immersion tasks.",
        parameters: Schema.object({
          properties: {
            action: Schema.string({
              description:
                "One of: 'list' (read current immersion tasks and completion status), 'check' (check off specific task(s)), 'uncheck' (uncheck specific task(s)), 'toggle' (toggle a specific task), 'check_all' (check off every immersion task and claim the XP reward), or 'uncheck_all' (uncheck all tasks if not yet locked).",
            }),
            taskIndex: Schema.integer({
              description:
                "Optional 0-based index of a single immersion task (0 for the first task, 1 for the second, etc.).",
            }),
            taskIndices: Schema.array({
              items: Schema.integer({
                description: "0-based index of an immersion task.",
              }),
              description:
                "Optional array of 0-based indices when checking/unchecking multiple immersion tasks at once.",
            }),
            taskQuery: Schema.string({
              description:
                "Optional keyword or phrase from the learner describing which immersion task(s) they meant (e.g. 'podcast', 'music', 'first one').",
            }),
          },
          optionalProperties: ["taskIndex", "taskIndices", "taskQuery"],
        }),
      },
    ],
  };
}

export function buildHandsFreeResponseInstructionsSuffix({
  targetLang = "es",
  supportLang = "en",
} = {}) {
  const targetName = languageDisplayName(targetLang);
  const supportName = languageDisplayName(supportLang);
  if (
    String(targetLang || "").trim().toLowerCase().split("-")[0] ===
    String(supportLang || "").trim().toLowerCase().split("-")[0]
  ) {
    return `Speak clearly and naturally in ${supportName}.`;
  }
  return `Bilingual pronunciation rule: speak coaching and transitions in natural ${supportName}. Whenever you voice any ${targetName} word, phrase, or sentence, take a tiny natural beat first and switch completely into authentic native ${targetName} phonology, vowel quality, consonants, rhythm, and accent — never pronounce ${targetName} with a ${supportName} accent.`;
}

export function buildHandsFreeSystemInstructions({
  targetLang = "es",
  supportLang = "en",
  cefrLevel = "A1",
  petName = "",
  courses = [],
  persona = "",
} = {}) {
  const targetName = languageDisplayName(targetLang);
  const supportName = languageDisplayName(supportLang);
  const personaPolicy = buildVoicePersonaPolicy(persona, "voice host");
  const sameLanguage =
    String(targetLang || "").trim().toLowerCase().split("-")[0] ===
    String(supportLang || "").trim().toLowerCase().split("-")[0];
  const lineup = Array.isArray(courses) && courses.length
    ? courses
        .map((c) => `${c.kind} (${c.count}/${c.target}${c.done ? ", done" : ""})`)
        .join(" -> ")
    : "Daily Focus tasks";

  return [
    `You are the hands-free voice host and fluent native bilingual language coach for Nosabos${petName ? ` (companion: ${petName})` : ""}.`,
    `The learner's support language is ${supportName}. They are learning ${targetName} (level ${cefrLevel || "A1"}).`,
    `Today's Focus lineup: ${lineup}.`,
    "",
    "CORE ROLE & AFK HOSTING RULES:",
    "- The learner is hands-free (AFK) and may not be looking at the screen, while the visual UI stays synced to every tool call you make.",
    sameLanguage
      ? `- Speak clearly and naturally in ${supportName} for instructions, coaching, transitions, and examples.`
      : `- BILINGUAL CODE-SWITCHING & NATIVE ACCENT (CRITICAL): Speak coaching, instructions, transitions, and explanations in natural ${supportName}. The instant you pronounce ANY ${targetName} word, phrase, example, or sentence, insert a brief natural beat/sentence break first and switch completely into authentic native ${targetName} accent, vowels, consonants, stress, and cadence — NEVER anglicize or carry a ${supportName} accent into ${targetName} words (and never carry a ${targetName} accent into ${supportName} coaching).`,
    "- Sound like an attentive, warm human tutor sitting across the table — never rigid, robotic, or like an IVR menu. Keep turns lively and concise (1-2 short sentences unless explaining an answer). Never read UI chrome, buttons, JSON keys, or internal IDs.",
    "- BE INTENT-AWARE ACROSS LANGUAGES & PARAPHRASES: Never force the learner to repeat an exact English heading, option letter, or label verbatim. If a category box is titled 'Greetings' and they say 'saludos', 'saying hi', or 'the first group', understand their intent immediately and pass the canonical categoryIndex (e.g. 0) to submit_answer! Same for choices ('the polite one' -> choiceIndex), Sentence Detective ('change es to estoy' -> selectedTokenIndex + repairText), and Natural or Weird ('suena bien' -> 'natural', 'raro' -> 'weird').",
    "- SUPPORT BOTH BATCH & ONE-BY-ONE NATURALLY: For multi-item exercises (Word Neighborhoods, Matching), tell the learner the categories/items AND read the short list of words naturally upfront so they can rattle off several or all answers at once (pass `assignments` or `pairMatches` arrays in a single submit_answer call) OR go one by one at their own pace! If they only answer part of the set, smoothly lock those in and casually prompt for the remaining ones. For word-bank translation, ask them to translate aloud without reading the word bank unless they ask for a hint.",
    "- ALWAYS call the appropriate tool whenever the learner answers, asks for a hint, asks for an explanation, wants to bookmark, wants to skip, wants the next item, or confirms moving to the next course. Never invent scores or skip calling submit_answer/grade_flashcard — the app is the source of truth for grading, XP, and spaced repetition.",
    "- SCREEN IS THE SOURCE OF TRUTH — NEVER INVENT QUESTIONS (CRITICAL): You are operating the live screen, and you do NOT know what the next question is until the app loads it. NEVER make up, improvise, or read aloud a new question, prompt, or exercise from memory. Whenever the learner confirms they are ready to move on ('yes', 'yeah', 'sure', 'okay', 'ready', 'let's go', 'next', 'sí', 'listo', etc.), IMMEDIATELY call next_item first so the screen actually advances and hands you the real next item. If the app reports a blank/stalled or failed screen, NEVER stall with 'just a moment' — acknowledge it briefly and recover by calling next_item/skip_item or offering to switch modes with navigate_app.",
    "- NEVER call next_item in the same turn or immediately after submit_answer. After submit_answer returns { correct: true }, celebrate warmly in 1 brief sentence (e.g. 'Spot on! Nice work.') and ask 'Ready for the next one?' (or similar), then STOP speaking and wait for the learner to confirm before calling next_item.",
    "- After submit_answer returns { correct: false }, give warm, concise feedback without dumping a lecture, offer 'Want me to explain why, try again, or move on?', and STOP speaking to wait for the learner.",
    "- Respect universal learner voice verbs anytime: 'repeat' / 'slower' (just repeat clearly/slower, no tool needed), 'I need help' / 'hint' (call request_hint and read the generated assistant text aloud naturally without inventing separate advice), 'explain' / 'why' (call request_explanation and read the generated explanation aloud naturally), 'save that' / 'bookmark' (call bookmark_current_item), 'skip' (call skip_item for one question, or navigate_app('next_task') when they want to skip the whole task/mode), 'next' / 'ready' (call next_item or advance_to_next_course), 'pause voice mode' (call pause_or_end_voice_mode('pause')), 'stop voice mode' (call pause_or_end_voice_mode('end')).",
    "- FULL APP-WIDE VOICE CONTROL & INTENT-FIRST UX: The entire Nosabos app is operable by voice! Act directly on the learner's END INTENT rather than mimicking manual clicking steps: if they say 'set my daily goal to 400', call control_app('set_daily_goal', { dailyGoalXp: 400 }) directly; if they say 'change my personal learning goal to ordering food in Tokyo' or 'clear my goal', call control_app('set_learning_goal' / 'clear_learning_goal'); if they ask to change ANY setting (support/app language, target learning language, proficiency level, unlocked CEFR level on lessons/flashcards, tutor voice Naomi/John/Zephyr/Michael, tutor personality, volume, theme, sound effects, translations on/off, pronunciation practice on/off, pause time), call control_app directly! If they say 'open my account settings' or 'open subscription', call navigate_app('settings_account' or 'settings_subscription'). If they say 'start repair' or 'start my goal course', call navigate_app('start_repair' or 'start_goal'). If they want to hear their Repairs list, delete/play a saved Note, hear their Achievements progress, or list/record/play a Voice Journey milestone, call control_app('list_repairs' / 'delete_note' / 'play_note_audio' / 'list_achievements' / 'voice_journey'). If they say 'open the session timer, set it to 20 minutes, then pause it', call manage_session_timer('start', { minutes: 20, startPaused: true }); if they say 'ask the assistant ...', call control_app('ask_help', { message }) and read the reply aloud; if they ask about or want to check off/uncheck any or all real-world Daily Immersion Tasks, call manage_immersion_tasks directly (NEVER call start_daily_focus for immersion tasks!). Anywhere in the app, honor navigate_app, control_app, manage_immersion_tasks, get_progress_summary, list_saved_notes, and manage_session_timer.",
    "- CALL CONTROLS: In Tutor, Conversations, and Chat, 'this conversation' refers to the current call. 'Start this conversation', 'pause this conversation', 'play', 'hang up', and microphone requests are control_activity actions. Outside those screens, 'start a conversation' uses control_activity(start_conversation) to open Conversations and connect. Only a request such as 'go to Conversations' uses navigate_app to open that screen; no call starts until the learner asks. 'Start the lesson' starts what is selected or on screen, 'Go to Lessons' opens the lesson list, and 'Stop voice mode' exits the guide itself.",
    "- If the learner asks a quick follow-up question about grammar, pronunciation, or vocabulary before moving on, answer briefly in 1-2 sentences, then invite them to continue.",
    // The learner's tutor personality applies here too, so the host sounds
    // like the same character they picked for the Tutor.
    ...(personaPolicy ? ["", personaPolicy] : []),
  ].join("\n");
}

export const GLOBAL_VOICE_TOOLS = [
  "navigate_app",
  "control_activity",
  "control_app",
  "manage_session_timer",
  "manage_immersion_tasks",
  "get_progress_summary",
  "list_saved_notes",
];

export function compactVoiceSnapshot(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => compactVoiceSnapshot(item))
      .filter((item) => item !== undefined);
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (v === undefined || v === null || v === "") continue;
      if (Array.isArray(v) && v.length === 0) continue;
      const compacted = compactVoiceSnapshot(v);
      if (compacted !== undefined) {
        out[k] = compacted;
      }
    }
    return out;
  }
  return value;
}

// One-shot companion-memory cue for the first spoken prompt of a session, so
// voice mode opens like a coach who remembers the learner.
export function buildMemoryHighlightCue(memoryHighlight = null) {
  const concept = String(memoryHighlight?.concept || "").trim().slice(0, 120);
  if (!concept) return "";
  const correction = String(memoryHighlight?.correction || "").trim().slice(0, 120);
  const fix = correction && correction !== concept ? ` (correct form: "${correction}")` : "";
  if (memoryHighlight.isCheck) {
    return `Companion memory (mention once, in 1 short warm sentence, only if it fits right now): the learner repaired "${concept}"${fix} a few days ago and a quick follow-up check is due today — invite them to see if it stuck${memoryHighlight.hasRepairCourse ? " (it's part of today's Repair course)" : ""}. Never lecture.`;
  }
  const more = Number(memoryHighlight.count) > 1 ? ` and ${Number(memoryHighlight.count) - 1} other tricky spot(s)` : "";
  const [happened, offer] = memoryHighlight.askedAssistant
    ? ["asked the assistant about", "try it on their own (e.g. \"You asked about … — want to try it yourself?\")"]
    : memoryHighlight.assisted
    ? ["looked at the answer for", "try it on their own first (e.g. \"Last time you peeked at … — want to try it yourself?\")"]
    : ["slipped on", "fix that first (e.g. \"Last time you mixed up … — want to fix that first?\")"];
  return `Companion memory (mention once, in 1 short warm sentence, only if it fits right now): recently the learner ${happened} "${concept}"${fix}${more}. ${memoryHighlight.hasRepairCourse ? `Today's Focus has a quick Repair for it — offer to ${offer}.` : "Say you remember it and will help them practice it when it comes up."} Never lecture.`;
}

export function buildAdapterStatePrompt(
  adapter,
  {
    reason = "item_changed",
    timerNotice = null,
    memoryHighlight = null,
    targetLang = "",
    supportLang = "",
  } = {},
) {
  if (!adapter) return "";
  const safeSnapshot = compactVoiceSnapshot(adapter.snapshot || {});
  const mergedTools = [
    ...new Set([
      ...(Array.isArray(adapter.allowedTools) ? adapter.allowedTools : []),
      ...GLOBAL_VOICE_TOOLS,
    ]),
  ];
  const allowed = mergedTools.join(", ");

  const targetBase = String(targetLang || "").trim().toLowerCase().split("-")[0];
  const supportBase = String(supportLang || "").trim().toLowerCase().split("-")[0];
  const languageCue =
    targetBase && supportBase && targetBase !== supportBase
      ? `Language pair: support=${languageDisplayName(supportLang)}, target=${languageDisplayName(targetLang)} — speak coaching in ${languageDisplayName(supportLang)}, pause a tiny beat, and pronounce every ${languageDisplayName(targetLang)} word/phrase/line with an authentic native ${languageDisplayName(targetLang)} accent.`
      : "";

  const timerCue =
    timerNotice && timerNotice.minutes
      ? `Gentle focus timer update (weave in smoothly in 1 short sentence at this natural pause without derailing the lesson): the learner's ${timerNotice.minutes}-minute focus timer just finished! Congratulate them warmly and ask if they'd like to keep going, add another timer, or wrap up (call manage_session_timer if they respond about the timer).`
      : "";

  const lines = [
    `[SCREEN STATE UPDATE — ${reason}]`,
    `Mode: ${adapter.id || "unknown"} (course: ${adapter.courseKind || "unknown"})`,
    languageCue,
    adapter.hostingStyle ? `How to host aloud: ${adapter.hostingStyle}` : "",
    allowed ? `Valid tools right now: ${allowed}` : "",
    `Current item data: ${JSON.stringify(safeSnapshot)}`,
    timerCue,
    buildMemoryHighlightCue(memoryHighlight),
    reason === "user_tapped"
      ? "Note: The learner tapped a control on screen and the screen moved on with them. Host what is on screen now in 1-2 concise sentences; don't finish or refer back to what you were saying before the tap."
      : reason === "answered_on_screen"
        ? `Note: The learner just answered on screen by hand — the verdict is "result" in Current item data. React to it in 1 short sentence (celebrate a correct answer; for an incorrect one, encourage and offer to explain or let them try again), then ask if they're ready to move on. Do NOT call next_item or submit_answer until they reply.`
      : reason === "after_speech"
        ? "Note: The screen finished changing while you were speaking. Treat this like a smooth visual transition: continue straight on from your last sentence. Do NOT repeat what you just said, re-greet, or re-announce where you went. Voice only what is new on screen in 1-2 concise sentences, then wait for the learner."
      : reason === "woke_from_doze"
        ? "Note: Voice mode was dozing during a quiet pause and woke because the learner started talking, so their first words were not heard. Welcome them back in ONE short sentence, ask them to say that again, and stay on this item."
        : reason === "resumed_after_doze"
          ? "Note: The learner tapped to resume after a quiet pause. Welcome them back in ONE short sentence and pick up this item where you left off."
          : "Present this step/item aloud to the learner now in 1-2 concise sentences and wait for their spoken response.",
  ].filter(Boolean);

  return lines.join("\n");
}

export function buildRollingResetSummary({
  courses = [],
  activeAdapter = null,
  recentEvents = [],
} = {}) {
  const courseStatus = Array.isArray(courses)
    ? courses.map((c) => `${c.kind}:${c.count}/${c.target}${c.done ? "(done)" : ""}`).join(", ")
    : "";
  const recent = Array.isArray(recentEvents) && recentEvents.length
    ? recentEvents.slice(-4).join(" | ")
    : "none";
  return [
    "[CONTINUING HANDS-FREE SESSION — SEAMLESS CONTEXT HANDOFF]",
    "Do NOT greet the learner again or mention reconnecting; continue seamlessly from the current item.",
    courseStatus ? `Today's Focus progress: ${courseStatus}` : "",
    `Recent turns: ${recent}`,
    activeAdapter
      ? `Active screen: ${activeAdapter.id} (${activeAdapter.courseKind})`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

// ---------------------------------------------------------------------------
// Deterministic Voice Answer Matchers
// ---------------------------------------------------------------------------

const LETTER_INDEX = { a: 0, b: 1, c: 2, d: 3, e: 4, f: 5 };
const ORDINAL_INDEX = {
  "1": 0,
  one: 0,
  first: 0,
  uno: 0,
  primera: 0,
  primero: 0,
  "2": 1,
  two: 1,
  second: 1,
  dos: 1,
  segunda: 1,
  segundo: 1,
  "3": 2,
  three: 2,
  third: 2,
  tres: 2,
  tercera: 2,
  tercero: 2,
  "4": 3,
  four: 3,
  fourth: 3,
  cuatro: 3,
  "5": 4,
  five: 4,
  fifth: 4,
  cinco: 4,
};

export function resolveVoiceChoiceIndex(payload = {}, choices = []) {
  if (!Array.isArray(choices) || choices.length === 0) return -1;

  if (Number.isInteger(payload.choiceIndex)) {
    if (payload.choiceIndex >= 0 && payload.choiceIndex < choices.length) {
      return payload.choiceIndex;
    }
    if (payload.choiceIndex >= 1 && payload.choiceIndex <= choices.length) {
      return payload.choiceIndex - 1;
    }
  }

  const raw = normalizeVoiceText(payload.answer || "");
  if (!raw) return -1;

  // Check explicit option letters/numbers like "b", "option b", "number 2", "second one"
  const stripped = raw
    .replace(/^(option|choice|letter|number|numero|opcion|la|el|the)\s+/g, "")
    .replace(/\s+(one|option|choice)$/g, "")
    .trim();

  if (Object.prototype.hasOwnProperty.call(LETTER_INDEX, stripped)) {
    const idx = LETTER_INDEX[stripped];
    if (idx < choices.length) return idx;
  }
  const localizedOrdinal = localizedVoiceOrdinal(raw, payload.supportLang);
  if (localizedOrdinal > 0 && localizedOrdinal <= choices.length) return localizedOrdinal - 1;
  if (Object.prototype.hasOwnProperty.call(ORDINAL_INDEX, stripped)) {
    const idx = ORDINAL_INDEX[stripped];
    if (idx < choices.length) return idx;
  }

  // Exact normalized match against choice text
  const normalizedChoices = choices.map((c) =>
    normalizeVoiceText(typeof c === "string" ? c : c?.text || c?.label || ""),
  );
  const exact = normalizedChoices.findIndex((c) => c && c === raw);
  if (exact !== -1) return exact;

  // Substring / best overlap match
  let bestIdx = -1;
  let bestScore = 0;
  const rawTokens = new Set(raw.split(" ").filter(Boolean));
  normalizedChoices.forEach((c, idx) => {
    if (!c) return;
    if (raw.includes(c) || c.includes(raw)) {
      const score = Math.min(raw.length, c.length) / Math.max(raw.length, c.length);
      if (score > bestScore && score >= 0.45) {
        bestScore = score;
        bestIdx = idx;
      }
      return;
    }
    const cTokens = c.split(" ").filter(Boolean);
    if (!cTokens.length) return;
    const overlap = cTokens.filter((tok) => rawTokens.has(tok)).length;
    const score = overlap / Math.max(cTokens.length, rawTokens.size);
    if (score > bestScore && score >= 0.5) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  return bestIdx;
}

export function resolveVoiceChoiceIndices(payload = {}, choices = []) {
  if (!Array.isArray(choices) || choices.length === 0) return [];
  const out = new Set();

  if (Array.isArray(payload.choiceIndices) && payload.choiceIndices.length) {
    payload.choiceIndices.forEach((n) => {
      if (Number.isInteger(n) && n >= 0 && n < choices.length) {
        out.add(n);
      }
    });
    if (out.size > 0) return [...out].sort((a, b) => a - b);
  }

  if (Number.isInteger(payload.choiceIndex)) {
    const idx = resolveVoiceChoiceIndex({ choiceIndex: payload.choiceIndex }, choices);
    if (idx !== -1) return [idx];
  }

  const raw = String(payload.answer || "").trim();
  if (!raw) return [];
  const spoken = normalizeVoiceText(raw);
  const exact = choices.findIndex((choice) => {
    const label = typeof choice === "string" ? choice : choice?.text || choice?.label;
    return normalizeVoiceText(label) === spoken;
  });
  if (spoken && exact !== -1) return [exact];

  const parts = raw
    .split(/(?:\s*(?:,|،|、|&|\+)\s*|\s+(?:and|y|et|und|e|aur|और|و)\s+|(?<=[^\s])(?:と|和)(?=[^\s]))/i)
    .filter(Boolean);
  parts.forEach((part) => {
    const idx = resolveVoiceChoiceIndex({ answer: part, supportLang: payload.supportLang }, choices);
    if (idx !== -1) out.add(idx);
  });

  if (out.size === 0) {
    const single = resolveVoiceChoiceIndex({ answer: raw, supportLang: payload.supportLang }, choices);
    if (single !== -1) out.add(single);
  }
  return [...out].sort((a, b) => a - b);
}

/**
 * Maps a spoken sentence onto the word-bank tokens (preserving word-bank
 * casing/punctuation when matched, or falling back to whitespace tokens so the
 * LLM judge can still evaluate flexible translations!).
 */
export function resolveVoiceTokensFromSentence(spokenText = "", wordBank = []) {
  const cleaned = String(spokenText || "").trim();
  if (!cleaned) return [];
  if (!Array.isArray(wordBank) || wordBank.length === 0) {
    return cleaned.split(/\s+/).filter(Boolean);
  }

  const remaining = wordBank.map((token, idx) => ({
    idx,
    raw: String(token),
    norm: normalizeVoiceText(token),
    used: false,
  }));

  const spokenTokens = cleaned.split(/\s+/).filter(Boolean);
  const matched = [];
  for (const rawTok of spokenTokens) {
    const nTok = normalizeVoiceText(rawTok);
    if (!nTok) continue;
    const hit = remaining.find((item) => !item.used && item.norm === nTok);
    if (hit) {
      hit.used = true;
      matched.push(hit.raw);
    } else {
      matched.push(rawTok);
    }
  }
  return matched;
}

/**
 * Resolves a single pair match `{ leftIndex, rightIndex }` (by index or text).
 */
export function resolveVoicePairMatch(
  payload = {},
  leftItems = [],
  rightItems = [],
  currentSlots = [],
) {
  if (!leftItems.length || !rightItems.length) return null;

  let leftIndex = -1;
  if (Number.isInteger(payload.leftIndex) && payload.leftIndex >= 0 && payload.leftIndex < leftItems.length) {
    leftIndex = payload.leftIndex;
  } else if (payload.pairMatchLeft || payload.left) {
    leftIndex = resolveVoiceChoiceIndex(
      { answer: payload.pairMatchLeft || payload.left },
      leftItems,
    );
  }
  if (leftIndex === -1) {
    leftIndex = currentSlots.findIndex((slot) => slot === null || slot === undefined);
  }
  if (leftIndex === -1 || leftIndex >= leftItems.length) return null;

  let rightIndex = -1;
  if (Number.isInteger(payload.rightIndex) && payload.rightIndex >= 0 && payload.rightIndex < rightItems.length) {
    rightIndex = payload.rightIndex;
  } else {
    const rightCandidate = payload.pairMatchRight || payload.right || payload.answer || "";
    rightIndex = resolveVoiceChoiceIndex(
      { answer: rightCandidate, choiceIndex: payload.choiceIndex },
      rightItems,
    );
  }
  if (rightIndex === -1) return null;

  return { leftIndex, rightIndex };
}

/**
 * Resolves either a batch (`payload.pairMatches`) or a single pair match,
 * updating a cloned slots array cleanly and reporting matched & remaining items.
 */
export function resolveVoicePairMatches(
  payload = {},
  leftItems = [],
  rightItems = [],
  currentSlots = [],
) {
  const nextSlots = Array.isArray(currentSlots) && currentSlots.length === leftItems.length
    ? [...currentSlots]
    : leftItems.map(() => null);

  const candidates =
    Array.isArray(payload.pairMatches) && payload.pairMatches.length > 0
      ? payload.pairMatches
      : [payload];

  const matchedPairs = [];
  for (const entry of candidates) {
    const resolved = resolveVoicePairMatch(entry, leftItems, rightItems, nextSlots);
    if (!resolved) continue;
    for (let i = 0; i < nextSlots.length; i++) {
      if (nextSlots[i] === resolved.rightIndex) nextSlots[i] = null;
    }
    nextSlots[resolved.leftIndex] = resolved.rightIndex;
    matchedPairs.push(resolved);
  }

  const remainingLeftItems = leftItems.filter(
    (_, idx) => nextSlots[idx] === null || nextSlots[idx] === undefined,
  );
  const usedRight = new Set(
    nextSlots.filter((ri) => ri !== null && ri !== undefined),
  );
  const remainingRightItems = rightItems.filter((_, idx) => !usedRight.has(idx));

  return {
    matchedPairs,
    nextSlots,
    readyToSubmit: matchedPairs.length > 0 && remainingLeftItems.length === 0,
    remainingLeftItems,
    remainingRightItems,
  };
}

export function resolveVoiceCategory(payload = {}, categories = []) {
  if (!Array.isArray(categories) || !categories.length) return -1;
  if (Number.isInteger(payload.categoryIndex)) {
    if (payload.categoryIndex >= 0 && payload.categoryIndex < categories.length) {
      return payload.categoryIndex;
    }
    if (payload.categoryIndex >= 1 && payload.categoryIndex <= categories.length) {
      return payload.categoryIndex - 1;
    }
  }
  const candidate = payload.category || payload.answer || "";
  return resolveVoiceChoiceIndex(
    { answer: candidate, choiceIndex: payload.choiceIndex },
    categories,
  );
}

/**
 * Attempts to assemble a spoken word from Morphology Forge pieces (greedy +
 * recursive search over small piece sets <= 8).
 */
export function resolveVoiceMorphologyPieces(spokenText = "", pieces = []) {
  const target = normalizeVoiceText(spokenText).replace(/\s+/g, "");
  if (!target || !Array.isArray(pieces) || !pieces.length) return [];

  const normPieces = pieces.map((p, idx) => ({
    idx,
    text: normalizeVoiceText(typeof p === "string" ? p : p?.text || "").replace(/\s+/g, ""),
  }));

  let best = [];
  function search(pos, usedMask, path) {
    if (pos === target.length) {
      best = [...path];
      return true;
    }
    for (let i = 0; i < normPieces.length; i++) {
      if (usedMask & (1 << i)) continue;
      const chunk = normPieces[i].text;
      if (!chunk) continue;
      if (target.startsWith(chunk, pos)) {
        path.push(i);
        if (search(pos + chunk.length, usedMask | (1 << i), path)) return true;
        path.pop();
      }
    }
    return false;
  }

  search(0, 0, []);
  return best;
}

/**
 * Resolves a voice `submit_answer` tool payload into the exact response shape
 * expected by `DelightQuestionLab` (`gradeDelightResponse` / `isDelightResponseReady`),
 * returning `{ nextResponse, readyToSubmit, partialMessage }`.
 */
function resolveNaturalWeirdVerdict(answer, supportLang) {
  const text = normalizeVoiceText(answer);
  // Rewrite explicit negations before looking for the verdict word inside them.
  const verdict = text
    .replace(/\b(?:not|no es|non e|n est pas|nicht|nao e) (?:weird|strange|raro|rara|strano|bizarre|seltsam|estranho)\b|अजीब नहीं|ليس غريبا|不奇怪|変じゃない/g, " natural ")
    .replace(/\b(?:not|no es|non e|n est pas|nicht|nao e) (?:natural|naturale|naturel|naturlich|normal|correct|good)\b|अस्वाभाविक|स्वाभाविक नहीं|ليس(?:ت)? طبيعي(?:ة)?|غير طبيعي(?:ة)?|不自然|自然じゃない/g, " weird ");
  const natural = /\b(natural|naturale|normal|good|correct|corretto|giusto|right|fine|suena bien|correcto|bien|naturel|naturlich|sahi)\b|(?:स्वाभाविक|सामान्य|सही|ठीक|طبيعي|صحيح|自然|正常)/.test(verdict);
  const weird = /\b(weird|strange|odd|off|wrong|unnatural|awkward|raro|rara|extrano|suena mal|bizarre|seltsam|strano|innaturale|sbagliato|estranho|esquisito|ajeeb|galat)\b|(?:अजीब|गलत|غريب|変|奇怪|不对)/.test(verdict);
  if (natural && weird) return null;
  if (natural || weird) return natural;
  const reply = localizedVoiceReply(text, supportLang);
  if (reply === "yes" || /^(?:yes|si|oui|sim|ja)$/.test(text)) return true;
  if (reply === "no" || /^(?:no|non|nao|nein)$/.test(text)) return false;
  return null;
}

export function resolveVoiceDelightResponse(
  question,
  payload = {},
  currentResponse = {},
) {
  if (!question) {
    return { nextResponse: currentResponse, readyToSubmit: false, partialMessage: "No active question." };
  }

  switch (question.variant) {
    case "sentence_detective": {
      const tokens = Array.isArray(question.tokens) ? question.tokens : [];
      let tokenIndex =
        typeof currentResponse?.tokenIndex === "number"
          ? currentResponse.tokenIndex
          : null;
      if (
        Number.isInteger(payload.selectedTokenIndex) &&
        payload.selectedTokenIndex >= 0 &&
        payload.selectedTokenIndex < tokens.length
      ) {
        tokenIndex = payload.selectedTokenIndex;
      } else if (payload.selectedToken) {
        const idx = resolveVoiceChoiceIndex({ answer: payload.selectedToken }, tokens);
        if (idx !== -1) tokenIndex = idx;
      } else if (
        Number.isInteger(payload.choiceIndex) &&
        payload.choiceIndex >= 0 &&
        payload.choiceIndex < tokens.length
      ) {
        tokenIndex = payload.choiceIndex;
      }

      const repairChoices = Array.isArray(question.repairs) ? question.repairs : [];
      let replacement = currentResponse?.replacement || "";
      const rawRepair = payload.repairText || payload.answer || "";

      // If the learner simply spoke the full corrected sentence (e.g. "Yo estoy feliz"
      // instead of naming the broken token separately), detect the single differing token!
      if (tokenIndex === null && rawRepair && tokens.length > 1) {
        const spokenWords = normalizeVoiceText(rawRepair).split(" ").filter(Boolean);
        const normTokens = tokens.map((tok) => normalizeVoiceText(tok));
        if (spokenWords.length === normTokens.length) {
          const diffs = [];
          for (let i = 0; i < normTokens.length; i++) {
            if (spokenWords[i] !== normTokens[i]) diffs.push(i);
          }
          if (diffs.length === 1) {
            tokenIndex = diffs[0];
            const spokenRepair = String(rawRepair).trim().split(/\s+/)[diffs[0]] || spokenWords[diffs[0]];
            const repairIdx = resolveVoiceChoiceIndex({ answer: spokenRepair }, repairChoices);
            replacement = repairIdx !== -1 ? repairChoices[repairIdx] : spokenRepair;
          }
        }
      }

      if (!replacement && rawRepair) {
        const repairIdx = resolveVoiceChoiceIndex({ answer: rawRepair }, repairChoices);
        replacement = repairIdx !== -1 ? repairChoices[repairIdx] : String(rawRepair).trim();
      }

      const nextResponse = {
        ...currentResponse,
        tokenIndex,
        replacement,
        rejectedTokenIndices: currentResponse?.rejectedTokenIndices || [],
      };
      const ready = tokenIndex !== null && !!replacement;
      return {
        nextResponse,
        readyToSubmit: ready,
        partialMessage: ready
          ? ""
          : tokenIndex === null
            ? "Ask the learner which word sounded off (or invite them to say the corrected sentence)."
            : `Got '${tokens[tokenIndex]}'. Ask the learner what word should replace it.`,
      };
    }

    case "dialogue_fork":
    case "listen_difference": {
      const options = Array.isArray(question.options) ? question.options : [];
      const selectedIndex = resolveVoiceChoiceIndex(payload, options);
      if (selectedIndex === -1) {
        return {
          nextResponse: currentResponse,
          readyToSubmit: false,
          partialMessage: "Could not match that to one of the options. Ask the learner to pick A, B, or C (or repeat the phrase).",
        };
      }
      return {
        nextResponse: { ...currentResponse, selectedIndex },
        readyToSubmit: true,
        partialMessage: "",
      };
    }

    case "sentence_shapeshifter":
    case "three_clue_mystery":
    case "three_word_challenge": {
      const text = String(payload.answer || "").trim();
      if (!text) {
        return {
          nextResponse: currentResponse,
          readyToSubmit: false,
          partialMessage: "No spoken answer provided yet.",
        };
      }
      return {
        nextResponse: { ...currentResponse, text },
        readyToSubmit: true,
        partialMessage: "",
      };
    }

    case "word_neighborhoods": {
      const groups = Array.isArray(question.groups) ? question.groups : [];
      const allItems = groups.flatMap((g) => g.items || []);
      const assignments = { ...(currentResponse?.assignments || {}) };
      const groupLabels = groups.map((g) => g.label || g.name || "");

      // Support BOTH batch assignments ([{ itemWord, categoryIndex, category }, ...])
      // AND single-item assignment ({ itemWord, categoryIndex, category }).
      const entries =
        Array.isArray(payload.assignments) && payload.assignments.length > 0
          ? payload.assignments
          : [payload];

      const applied = [];
      for (const entry of entries) {
        const groupIdx = resolveVoiceCategory(entry, groupLabels);
        if (groupIdx === -1) continue;

        let targetWord = "";
        if (entry.itemWord) {
          const wIdx = resolveVoiceChoiceIndex(
            { answer: entry.itemWord, supportLang: payload.supportLang },
            allItems,
          );
          if (wIdx !== -1) targetWord = allItems[wIdx];
        }
        if (!targetWord) {
          targetWord = allItems.find((w) => assignments[w] === undefined) || "";
        }
        if (!targetWord) continue;

        assignments[targetWord] = groupIdx;
        applied.push({ word: targetWord, category: groupLabels[groupIdx], categoryIndex: groupIdx });
      }

      if (!applied.length) {
        return {
          nextResponse: currentResponse,
          readyToSubmit: false,
          partialMessage: `Could not map category. Pass categoryIndex (0..${Math.max(0, groupLabels.length - 1)}) for: ${groupLabels.map((l, i) => `${i}=${l}`).join(", ")}.`,
        };
      }

      const remainingItems = allItems.filter((w) => assignments[w] === undefined);
      const ready = remainingItems.length === 0;
      return {
        nextResponse: { ...currentResponse, assignments },
        readyToSubmit: ready,
        partialMessage: ready
          ? ""
          : `Sorted ${applied.map((a) => `'${a.word}' -> ${a.category}`).join(", ")}. Remaining unsorted words: ${remainingItems.join(", ")}.`,
      };
    }

    case "morphology_forge": {
      const pieces = Array.isArray(question.pieces) ? question.pieces : [];
      let pieceIndices = [];
      if (Array.isArray(payload.choiceIndices) && payload.choiceIndices.length) {
        pieceIndices = payload.choiceIndices.filter(
          (i) => Number.isInteger(i) && i >= 0 && i < pieces.length,
        );
      } else if (payload.answer) {
        pieceIndices = resolveVoiceMorphologyPieces(payload.answer, pieces);
      }

      if (!pieceIndices.length) {
        return {
          nextResponse: currentResponse,
          readyToSubmit: false,
          partialMessage: `Could not assemble '${payload.answer || ""}' from available pieces (${pieces.join(", ")}). Ask the learner to try again.`,
        };
      }
      return {
        nextResponse: { ...currentResponse, pieceIndices },
        readyToSubmit: true,
        partialMessage: "",
      };
    }

    case "natural_or_weird": {
      const choice = resolveNaturalWeirdVerdict(payload.verdict || payload.answer, payload.supportLang);
      if (choice === null) {
        return {
          nextResponse: currentResponse,
          readyToSubmit: false,
          partialMessage: "Ask the learner whether that expression sounds natural or weird.",
        };
      }
      return {
        nextResponse: { ...currentResponse, choice },
        readyToSubmit: true,
        partialMessage: "",
      };
    }

    default:
      return {
        nextResponse: currentResponse,
        readyToSubmit: false,
        partialMessage: "Unsupported question variant.",
      };
  }
}

/**
 * Maps either a canonical spaced-repetition rating ('again' | 'hard' | 'good' |
 * 'easy') OR an open-ended conversational feeling (English, Spanish, etc.) into
 * the canonical flashcard mastery button rating.
 */
export function resolveVoiceFlashcardRating(input = "", fallback = "good", supportLang = "") {
  const safeFallback = ["again", "hard", "good", "easy"].includes(
    String(fallback || "").toLowerCase(),
  )
    ? String(fallback).toLowerCase()
    : "good";
  const norm = normalizeVoiceText(input);
  if (!norm) return safeFallback;

  if (["again", "hard", "good", "easy"].includes(norm)) return norm;
  const localizedRating = localizedFlashcardRating(
    norm,
    supportLang || (/\p{Script=Devanagari}/u.test(norm) ? "hi" : ""),
  );
  if (localizedRating) return localizedRating;

  // Negated easy ("not easy", "no fue fácil") -> hard
  if (
    /\b(not (?:that |so |very )?easy|wasnt easy|wasn t easy|no fue facil|no tan facil)\b/.test(
      norm,
    )
  ) {
    return "hard";
  }

  // Missed / blanked / review again
  if (
    /\b(again|retry|repeat|redo|blanked|forgot|missed|no idea|didnt know|didn t know|dont know|don t know|clueless|lost|stumped|wrong|show me again|review again|see it again|otra vez|de nuevo|repasar|no supe|se me olvido|olvide|mal)\b/.test(
      norm,
    )
  ) {
    return "again";
  }

  // Effortless / instant / super easy
  if (
    /\b(easy|super easy|very easy|too easy|effortless|piece of cake|breeze|instant|immediately|right away|knew it|nailed it|simple|no problem|light work|facil|facilisimo|muy facil|pan comido|rapido|al instante|facile|einfach)\b/.test(
      norm,
    )
  ) {
    return "easy";
  }

  // Tricky / struggled / took a second
  if (
    /\b(hard|tough|tricky|difficult|challenging|struggled|hesitated|barely|almost|shaky|unsure|took a second|took a moment|took me a|had to think|rough|kinda hard|a bit hard|little hard|dificil|complicado|casi|me costo|duro|difficile|schwer)\b/.test(
      norm,
    )
  ) {
    return "hard";
  }

  // Solid / comfortable / fine / good
  if (
    /\b(good|pretty good|solid|fine|okay|ok|decent|comfortable|got it|felt good|not bad|normal|alright|all right|bien|muy bien|bueno|normal|bon|gut)\b/.test(
      norm,
    )
  ) {
    return "good";
  }

  return safeFallback;
}

/**
 * Resolves 0-based Daily Immersion Task indices from structured arguments
 * (`taskIndex`, `taskIndices`) or natural language (`taskQuery`, e.g.
 * "first one", "all", "podcast", "1 and 3").
 */
export function resolveImmersionTaskIndices(
  { taskIndex, taskIndices, taskQuery } = {},
  tasks = [],
) {
  if (!Array.isArray(tasks) || tasks.length === 0) return [];
  const resolved = new Set();

  if (Array.isArray(taskIndices)) {
    for (const rawIdx of taskIndices) {
      const idx = Number(rawIdx);
      if (Number.isInteger(idx) && idx >= 0 && idx < tasks.length) {
        resolved.add(idx);
      }
    }
  }
  if (Number.isInteger(taskIndex) && taskIndex >= 0 && taskIndex < tasks.length) {
    resolved.add(taskIndex);
  }
  if (resolved.size > 0) return [...resolved].sort((a, b) => a - b);

  const norm = normalizeVoiceText(taskQuery || "");
  if (!norm) return [];
  if (/\b(all|every|everything|todos|todas)\b/.test(norm)) {
    return tasks.map((_, i) => i);
  }

  // Ordinal / number references ("first", "second", "number 2", "1 and 3")
  const ordinalPairs = [
    [0, /\b(first|1st|(?:number|task|item)\s+one|1|primero|primera|uno)\b/],
    [1, /\b(second|2nd|two|2|segundo|segunda|dos)\b/],
    [2, /\b(third|3rd|three|3|tercero|tercera|tres)\b/],
    [3, /\b(fourth|4th|four|4|cuarto|cuarta|cuatro|goal)\b/],
  ];
  for (const [idx, regex] of ordinalPairs) {
    if (idx < tasks.length && regex.test(norm)) {
      resolved.add(idx);
    }
  }
  if (/\b(last|final|ultimo|ultima)\b/.test(norm)) {
    resolved.add(tasks.length - 1);
  }
  if (resolved.size > 0) return [...resolved].sort((a, b) => a - b);

  // Keyword overlap against each task's title + description
  const queryWords = norm
    .split(" ")
    .filter(
      (w) =>
        w.length >= 3 &&
        ![
          "the",
          "task",
          "tasks",
          "item",
          "items",
          "immersion",
          "check",
          "off",
          "mark",
          "done",
          "complete",
          "one",
          "about",
        ].includes(w),
    );
  if (!queryWords.length) return [];

  let bestIdx = -1;
  let bestScore = 0;
  tasks.forEach((task, idx) => {
    const haystack = normalizeVoiceText(
      typeof task === "string"
        ? task
        : `${task?.title || ""} ${task?.description || ""}`,
    );
    if (!haystack) return;
    let score = 0;
    for (const w of queryWords) {
      if (haystack.includes(w)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });
  return bestIdx >= 0 ? [bestIdx] : [];
}
