// src/utils/companionMemoryCopy.js
//
// Localized copy for the companion-memory ("companion brain") experience:
// the memory drawer, the manga-like Daily Quest bubble, and the repair
// surface. Kept separate from components so Fast Refresh stays happy, and
// free of react-icons so it can be imported by plain utils too.
import {
  DEFAULT_SUPPORT_LANGUAGE,
  normalizeSupportLanguage,
} from "../constants/languages";
import { getGermanCopy } from "./germanCopy";

// Same resolution rule as plateUiCopy: exact match → German auto-translate →
// English fallback.
export const memoryCopy = (lang, copy) => {
  const normalized = normalizeSupportLanguage(lang, DEFAULT_SUPPORT_LANGUAGE);
  if (copy[normalized]) return copy[normalized];
  if (normalized === "de") return getGermanCopy(copy.en) || copy.en;
  return copy.en;
};

const fill = (template, vars = {}) =>
  String(template || "").replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] != null ? String(vars[key]) : "",
  );

/* -----------------------------------
   Capture summary — "Saved for tomorrow: …"
----------------------------------- */
const SAVED_FOR_TOMORROW = {
  en: "Saved for tomorrow: {concept}",
  es: "Guardado para mañana: {concept}",
  pt: "Guardado para amanhã: {concept}",
  fr: "Gardé pour demain : {concept}",
  it: "Salvato per domani: {concept}",
  de: "Für morgen gemerkt: {concept}",
  ja: "明日のために保存：{concept}",
  zh: "已为明天保存：{concept}",
  ru: "Сохранено на завтра: {concept}",
  ar: "محفوظ لبكرة: {concept}",
  hi: "कल के लिए सहेजा: {concept}",
};

export function companionMemorySummary(lang, concept) {
  return fill(memoryCopy(lang, SAVED_FOR_TOMORROW), { concept });
}

// The line under a menu assistant reply that was saved for review.
export const ASSISTANT_REVIEW_COPY = {
  saved: {
    en: "Saved for review",
    es: "Guardado para repasar",
    pt: "Salvo para revisar",
    fr: "Gardé pour réviser",
    it: "Salvato per il ripasso",
    de: "Zum Wiederholen gemerkt",
    ja: "復習用に保存しました",
    zh: "已保存，稍后复习",
    ru: "Сохранено для повторения",
    ar: "اتحفظ للمراجعة",
    hi: "दोहराने के लिए सहेजा",
  },
  undo: {
    en: "Undo",
    es: "Deshacer",
    pt: "Desfazer",
    fr: "Annuler",
    it: "Annulla",
    de: "Rückgängig",
    ja: "元に戻す",
    zh: "撤销",
    ru: "Отменить",
    ar: "تراجع",
    hi: "वापस लें",
  },
  removed: {
    en: "Removed from review",
    es: "Quitado del repaso",
    pt: "Removido da revisão",
    fr: "Retiré des révisions",
    it: "Tolto dal ripasso",
    de: "Aus der Wiederholung entfernt",
    ja: "復習から外しました",
    zh: "已从复习中移除",
    ru: "Убрано из повторения",
    ar: "اتشال من المراجعة",
    hi: "दोहराने की सूची से हटाया",
  },
};

// Labels for the richer memory card: what the learner answered, the correct
// form, and the companion's improvement tip.
export const MEMORY_CARD_COPY = {
  youSaid: {
    en: "You said",
    es: "Dijiste",
    pt: "Você disse",
    fr: "Tu as dit",
    it: "Hai detto",
    de: "Du sagtest",
    ja: "あなたの答え",
    zh: "你的回答",
    ru: "Ты сказал",
    ar: "إجابتك",
    hi: "आपने कहा",
  },
  correct: {
    en: "Correction",
    es: "Corrección",
    pt: "Correção",
    fr: "Correction",
    it: "Correzione",
    de: "Korrektur",
    ja: "訂正",
    zh: "更正",
    ru: "Исправление",
    ar: "التصحيح",
    hi: "सुधार",
  },
  answer: {
    en: "Answer",
    es: "Respuesta",
    pt: "Resposta",
    fr: "Réponse",
    it: "Risposta",
    de: "Antwort",
    ja: "答え",
    zh: "答案",
    ru: "Ответ",
    ar: "الإجابة",
    hi: "उत्तर",
  },
  // Tag on a weak spot saved because the learner looked at the answer.
  withHelp: {
    en: "With help",
    es: "Con ayuda",
    pt: "Com ajuda",
    fr: "Avec de l'aide",
    it: "Con aiuto",
    de: "Mit Hilfe",
    ja: "ヘルプを使用",
    zh: "看了答案",
    ru: "С подсказкой",
    ar: "بمساعدة",
    hi: "मदद से",
  },
  noAnswer: {
    en: "No answer given",
    es: "Sin respuesta",
    pt: "Sem resposta",
    fr: "Pas de réponse",
    it: "Nessuna risposta",
    de: "Keine Antwort",
    ja: "回答なし",
    zh: "未作答",
    ru: "Нет ответа",
    ar: "بدون إجابة",
    hi: "कोई उत्तर नहीं",
  },
};

/* -----------------------------------
   Drawer copy
----------------------------------- */
export const MEMORY_DRAWER_COPY = {
  title: {
    en: "Memory",
    es: "Memoria",
    pt: "Memória",
    fr: "Mémoire",
    it: "Memoria",
    de: "Gedächtnis",
    ja: "メモリー",
    zh: "记忆",
    ru: "Память",
    ar: "الذاكرة",
    hi: "मेमोरी",
  },
  subtitle: {
    en: "What your companion saved to practice",
    es: "Lo que tu compañero guardó para practicar",
    pt: "O que seu companheiro guardou para praticar",
    fr: "Ce que ton compagnon a gardé à réviser",
    it: "Ciò che il tuo compagno ha salvato da ripassare",
    de: "Was dein Begleiter zum Üben gemerkt hat",
    ja: "あなたの相棒が練習用に保存したもの",
    zh: "你的伙伴为练习保存的内容",
    ru: "Что твой компаньон сохранил для практики",
    ar: "اللي حفظه رفيقك علشان تتمرن عليه",
    hi: "आपके साथी ने अभ्यास के लिए क्या सहेजा",
  },
  empty: {
    en: "Nothing saved yet. When something trips you up, your companion tucks it here for tomorrow.",
    es: "Nada guardado aún. Cuando algo te cueste, tu compañero lo guardará aquí para mañana.",
    pt: "Nada guardado ainda. Quando algo te pegar, seu companheiro guarda aqui para amanhã.",
    fr: "Rien de gardé pour l'instant. Quand quelque chose te bloque, ton compagnon le range ici pour demain.",
    it: "Ancora niente. Quando qualcosa ti mette in difficoltà, il tuo compagno lo salva qui per domani.",
    de: "Noch nichts gemerkt. Wenn dich etwas ins Stolpern bringt, legt es dein Begleiter für morgen hierher.",
    ja: "まだ何もありません。つまずいたことは、相棒が明日のためにここに保存します。",
    zh: "还没有保存内容。当你卡住时，伙伴会把它存到这里，留到明天。",
    ru: "Пока пусто. Когда что-то даётся трудно, компаньон сохранит это здесь на завтра.",
    ar: "لسه مفيش حاجة. لما حاجة تصعّب عليك، رفيقك يحفظها هنا لبكرة.",
    hi: "अभी कुछ सहेजा नहीं गया। जब कुछ कठिन लगेगा, आपका साथी उसे कल के लिए यहाँ रख देगा।",
  },
  todayHeading: {
    en: "Saved today",
    es: "Guardado hoy",
    pt: "Guardado hoje",
    fr: "Gardé aujourd'hui",
    it: "Salvato oggi",
    de: "Heute gemerkt",
    ja: "今日保存した分",
    zh: "今天保存",
    ru: "Сохранено сегодня",
    ar: "اتحفظ النهاردة",
    hi: "आज सहेजा",
  },
  yesterdayHeading: {
    en: "From earlier sessions",
    es: "De sesiones anteriores",
    pt: "De sessões anteriores",
    fr: "Des séances précédentes",
    it: "Dalle sessioni precedenti",
    de: "Aus früheren Einheiten",
    ja: "以前のセッションから",
    zh: "来自之前的学习",
    ru: "С прошлых занятий",
    ar: "من جلسات قبل كده",
    hi: "पिछले सत्रों से",
  },
  showMore: {
    en: "Show {count} more",
    es: "Mostrar {count} más",
    pt: "Mostrar mais {count}",
    fr: "Afficher {count} de plus",
    it: "Mostra altri {count}",
    de: "{count} weitere anzeigen",
    ja: "さらに{count}件を表示",
    zh: "再显示 {count} 条",
    ru: "Показать ещё {count}",
    ar: "اعرض {count} كمان",
    hi: "{count} और दिखाएँ",
  },
  weekHeading: {
    en: "This week",
    es: "Esta semana",
    pt: "Esta semana",
    fr: "Cette semaine",
    it: "Questa settimana",
    de: "Diese Woche",
    ja: "今週",
    zh: "本周",
    ru: "На этой неделе",
    ar: "الأسبوع ده",
    hi: "इस हफ़्ते",
  },
  statRepaired: {
    en: "Repaired",
    es: "Reparados",
    pt: "Reparados",
    fr: "Réparés",
    it: "Ripassati",
    de: "Aufgefrischt",
    ja: "リペア",
    zh: "已修复",
    ru: "Повторено",
    ar: "اتراجعت",
    hi: "मरम्मत",
  },
  statLockedIn: {
    en: "Locked in",
    es: "Dominados",
    pt: "Fixados",
    fr: "Acquis",
    it: "Fissati",
    de: "Verankert",
    ja: "定着",
    zh: "已记牢",
    ru: "Закреплено",
    ar: "اتثبتت",
    hi: "पक्के",
  },
  statReopened: {
    en: "Back in practice",
    es: "De vuelta a práctica",
    pt: "De volta à prática",
    fr: "Retour à l'entraînement",
    it: "Di nuovo in pratica",
    de: "Wieder im Training",
    ja: "練習に戻った",
    zh: "重新练习",
    ru: "Снова в практике",
    ar: "رجعت للتمرين",
    hi: "फिर से अभ्यास में",
  },
  savedNotesHeading: {
    en: "Notes",
    es: "Notas",
    pt: "Notas",
    fr: "Notes",
    it: "Note",
    de: "Notizen",
    ja: "メモ",
    zh: "笔记",
    ru: "Заметки",
    ar: "الملاحظات",
    hi: "नोट्स",
  },
};

export const MEMORY_STATUS_COPY = {
  captured: {
    en: "Saved for tomorrow",
    es: "Guardado para mañana",
    pt: "Guardado para amanhã",
    fr: "Gardé pour demain",
    it: "Salvato per domani",
    de: "Für morgen gemerkt",
    ja: "明日のために保存",
    zh: "为明天保存",
    ru: "Сохранено на завтра",
    ar: "محفوظ لبكرة",
    hi: "कल के लिए सहेजा",
  },
  queued_for_repair: {
    en: "Lined up to repair",
    es: "Listo para reparar",
    pt: "Pronto para reparar",
    fr: "Prêt à réparer",
    it: "Pronto da rinforzare",
    de: "Zum Auffrischen bereit",
    ja: "リペア予定",
    zh: "待修复",
    ru: "В очереди на повтор",
    ar: "جاهز للمراجعة",
    hi: "मरम्मत के लिए तैयार",
  },
  used_in_quest: {
    en: "In today's focus",
    es: "En el enfoque de hoy",
    pt: "No foco de hoje",
    fr: "Dans le focus du jour",
    it: "Nel focus di oggi",
    de: "Im heutigen Fokus",
    ja: "今日のフォーカスに登場",
    zh: "在今日重点中",
    ru: "В фокусе дня",
    ar: "في تركيز اليوم",
    hi: "आज के फ़ोकस में",
  },
  reinforced: {
    en: "Repaired",
    es: "Reparado",
    pt: "Reparado",
    fr: "Réparé",
    it: "Rinforzato",
    de: "Aufgefrischt",
    ja: "リペア済み",
    zh: "已修复",
    ru: "Повторено",
    ar: "اتراجع",
    hi: "मरम्मत हो गई",
  },
  locked_in: {
    en: "Locked in for good",
    es: "Ya lo dominas",
    pt: "Fixado de vez",
    fr: "Acquis pour de bon",
    it: "Fissato per sempre",
    de: "Sitzt jetzt fest",
    ja: "しっかり定着",
    zh: "已牢牢记住",
    ru: "Закреплено навсегда",
    ar: "اتثبتت خلاص",
    hi: "पक्का हो गया",
  },
  check_due: {
    en: "Follow-up check due",
    es: "Toca control",
    pt: "Checagem pendente",
    fr: "Vérification à faire",
    it: "Controllo da fare",
    de: "Nachkontrolle fällig",
    ja: "定着チェックの時間",
    zh: "该做巩固检查了",
    ru: "Пора проверить",
    ar: "وقت المراجعة",
    hi: "जाँच का समय",
  },
  reopened: {
    en: "Slipped again — back in practice",
    es: "Se escapó otra vez: de vuelta a práctica",
    pt: "Escapou de novo — de volta à prática",
    fr: "Encore raté — retour à l'entraînement",
    it: "Sfuggito di nuovo — torna in pratica",
    de: "Wieder gestolpert — zurück ins Üben",
    ja: "もう一度練習へ",
    zh: "又忘了——重新练习",
    ru: "Снова ошибка — обратно в практику",
    ar: "وقعت تاني — راجعة للتمرين",
    hi: "फिर फिसला — वापस अभ्यास में",
  },
};

export function memoryStatusLabel(lang, status) {
  return memoryCopy(lang, MEMORY_STATUS_COPY[status] || MEMORY_STATUS_COPY.captured);
}

const CHECK_IN_DAYS = {
  en: "Follow-up check in {days} days",
  es: "Control en {days} días",
  pt: "Checagem em {days} dias",
  fr: "Vérification dans {days} jours",
  it: "Controllo tra {days} giorni",
  de: "Nachkontrolle in {days} Tagen",
  ja: "{days}日後に定着チェック",
  zh: "{days}天后巩固检查",
  ru: "Проверка через {days} дн.",
  ar: "مراجعة بعد {days} أيام",
  hi: "{days} दिन में दोबारा जाँच",
};

const CHECK_TOMORROW = {
  en: "Follow-up check tomorrow",
  es: "Control mañana",
  pt: "Checagem amanhã",
  fr: "Vérification demain",
  it: "Controllo domani",
  de: "Nachkontrolle morgen",
  ja: "明日、定着チェック",
  zh: "明天巩固检查",
  ru: "Проверка завтра",
  ar: "مراجعة بكرة",
  hi: "कल दोबारा जाँच",
};

// "Repaired" now tells the learner when the follow-up check happens.
export function memoryCheckLabel(lang, days) {
  if (!Number.isFinite(days) || days <= 0) {
    return memoryCopy(lang, MEMORY_STATUS_COPY.check_due);
  }
  if (days === 1) return memoryCopy(lang, CHECK_TOMORROW);
  return fill(memoryCopy(lang, CHECK_IN_DAYS), { days });
}

const WEEKLY_RECAP = {
  en: "This week you repaired {repaired} and locked in {lockedIn} for good.",
  es: "Esta semana reparaste {repaired} y fijaste {lockedIn} para siempre.",
  pt: "Esta semana você reparou {repaired} e fixou {lockedIn} de vez.",
  fr: "Cette semaine, tu as réparé {repaired} points et en as ancré {lockedIn} pour de bon.",
  it: "Questa settimana hai ripassato {repaired} punti e ne hai fissati {lockedIn} per sempre.",
  de: "Diese Woche hast du {repaired} aufgefrischt und {lockedIn} dauerhaft verankert.",
  ja: "今週は{repaired}個をリペアして、{lockedIn}個がしっかり定着したよ。",
  zh: "本周你修复了{repaired}个，并牢牢记住了{lockedIn}个。",
  ru: "На этой неделе ты повторил {repaired} и закрепил {lockedIn} навсегда.",
  ar: "الأسبوع ده راجعت {repaired} وثبّت {lockedIn} خلاص.",
  hi: "इस हफ़्ते आपने {repaired} की मरम्मत की और {lockedIn} को पक्का कर लिया।",
};

const WEEKLY_RECAP_REPAIRED_ONLY = {
  en: "This week you repaired {repaired} — a few follow-up checks will lock them in.",
  es: "Esta semana reparaste {repaired}; unos controles más y quedarán fijos.",
  pt: "Esta semana você reparou {repaired} — algumas checagens vão fixá-los.",
  fr: "Cette semaine, tu as réparé {repaired} points — quelques vérifications vont les ancrer.",
  it: "Questa settimana hai ripassato {repaired} punti: qualche controllo li fisserà.",
  de: "Diese Woche hast du {repaired} aufgefrischt — ein paar Nachkontrollen verankern sie.",
  ja: "今週は{repaired}個をリペアしたよ。定着チェックでしっかり固めよう。",
  zh: "本周你修复了{repaired}个——几次巩固检查就能记牢。",
  ru: "На этой неделе ты повторил {repaired} — пара проверок закрепит их.",
  ar: "الأسبوع ده راجعت {repaired} — كام مراجعة متابعة وهيثبتوا.",
  hi: "इस हफ़्ते आपने {repaired} की मरम्मत की — कुछ जाँचें इन्हें पक्का कर देंगी।",
};

/**
 * One companion sentence summarizing the week's memory work, or "" when there
 * is nothing worth celebrating yet. `repaired` counts every slip the learner
 * worked through (first repairs + passed checks).
 */
export function memoryWeeklyRecapSentence(lang, stats = {}) {
  const lockedIn = Math.max(0, Number(stats.lockedIn) || 0);
  const repaired = Math.max(0, Number(stats.repaired) || 0) + lockedIn;
  if (lockedIn > 0) {
    return fill(memoryCopy(lang, WEEKLY_RECAP), { repaired, lockedIn });
  }
  if (repaired >= 2) {
    return fill(memoryCopy(lang, WEEKLY_RECAP_REPAIRED_ONLY), { repaired });
  }
  return "";
}

const LOCKED_IN_TOAST = {
  en: "Locked in for good: {concept}",
  es: "Ya lo dominas: {concept}",
  pt: "Fixado de vez: {concept}",
  fr: "Acquis pour de bon : {concept}",
  it: "Fissato per sempre: {concept}",
  de: "Sitzt jetzt fest: {concept}",
  ja: "しっかり定着：{concept}",
  zh: "已牢牢记住：{concept}",
  ru: "Закреплено: {concept}",
  ar: "اتثبتت خلاص: {concept}",
  hi: "पक्का हो गया: {concept}",
};

export function lockedInToastText(lang, { concept = "", count = 1 } = {}) {
  const label = concept || "";
  const extra = count > 1 ? ` (+${count - 1})` : "";
  return `${fill(memoryCopy(lang, LOCKED_IN_TOAST), { concept: label })}${extra}`;
}

/* -----------------------------------
   Manga-like Daily Quest bubble
----------------------------------- */
const BUBBLE_LEAD_REPAIR = {
  en: "Yesterday “{concept}” felt a little shaky, so I lined up a quick repair first.",
  es: "Ayer “{concept}” se sintió un poco flojo, así que preparé una reparación rápida primero.",
  pt: "Ontem “{concept}” ficou meio inseguro, então preparei um reparo rápido primeiro.",
  fr: "Hier, « {concept} » était un peu hésitant, alors j'ai prévu une petite réparation d'abord.",
  it: "Ieri “{concept}” era un po' incerto, così ho preparato prima un veloce ripasso.",
  de: "Gestern saß „{concept}“ noch nicht ganz, also habe ich zuerst eine kurze Auffrischung eingeplant.",
  ja: "昨日は「{concept}」が少しあやしかったので、まず軽くリペアを用意したよ。",
  zh: "昨天“{concept}”有点不稳，所以我先安排了一个快速修复。",
  ru: "Вчера «{concept}» давалось нелегко, поэтому я приготовил быстрый повтор.",
  ar: "إمبارح “{concept}” كانت لسه مش ثابتة، فجهّزت مراجعة سريعة الأول.",
  hi: "कल “{concept}” थोड़ा कच्चा लगा, इसलिए मैंने पहले एक त्वरित मरम्मत रखी है।",
};

const BUBBLE_LEAD_REPAIR_EARLIER = {
  en: "A few days ago “{concept}” felt a little shaky, so I lined up a quick repair first.",
  es: "Hace unos días “{concept}” se sintió un poco flojo, así que preparé una reparación rápida primero.",
  pt: "Há alguns dias “{concept}” ficou meio inseguro, então preparei um reparo rápido primeiro.",
  fr: "Il y a quelques jours, « {concept} » était un peu hésitant, alors j'ai prévu une petite réparation d'abord.",
  it: "Qualche giorno fa “{concept}” era un po' incerto, così ho preparato prima un veloce ripasso.",
  de: "Vor ein paar Tagen saß „{concept}“ noch nicht ganz, also habe ich zuerst eine kurze Auffrischung eingeplant.",
  ja: "数日前「{concept}」が少しあやしかったので、まず軽くリペアを用意したよ。",
  zh: "几天前“{concept}”有点不稳，所以我先安排了一个快速修复。",
  ru: "Несколько дней назад «{concept}» давалось нелегко, поэтому я приготовил быстрый повтор.",
  ar: "من كام يوم “{concept}” كانت مهزوزة شوية، فجهزت مراجعة سريعة الأول.",
  hi: "कुछ दिन पहले “{concept}” थोड़ा कमज़ोर लगा, इसलिए मैंने पहले एक त्वरित मरम्मत रखी है।",
};

const BUBBLE_LEAD_VERIFY = {
  en: "Remember “{concept}”? You repaired it a few days ago — let's do a quick check to see if it stuck.",
  es: "¿Recuerdas “{concept}”? Lo reparaste hace unos días; hagamos un control rápido para ver si se quedó.",
  pt: "Lembra de “{concept}”? Você reparou há alguns dias — vamos fazer uma checagem rápida para ver se ficou.",
  fr: "Tu te souviens de « {concept} » ? Tu l'as réparé il y a quelques jours — petite vérification pour voir si c'est resté.",
  it: "Ti ricordi “{concept}”? L'hai ripassato qualche giorno fa: facciamo un controllo veloce per vedere se è rimasto.",
  de: "Weißt du noch, „{concept}“? Du hast es vor ein paar Tagen aufgefrischt — kurze Kontrolle, ob es sitzt.",
  ja: "「{concept}」を覚えてる？数日前にリペアしたね。定着したか、さっとチェックしよう。",
  zh: "还记得“{concept}”吗？你几天前修复过它——快速检查一下有没有记住。",
  ru: "Помнишь «{concept}»? Ты повторял это несколько дней назад — быстро проверим, закрепилось ли.",
  ar: "فاكر “{concept}”؟ راجعتها من كام يوم — يلا نعمل فحص سريع نشوف لو ثبتت.",
  hi: "“{concept}” याद है? आपने कुछ दिन पहले इसकी मरम्मत की थी — चलो जल्दी से जाँचें कि यह पक्का हुआ या नहीं।",
};

const BUBBLE_LEAD_REPAIR_MULTI = {
  en: "I saved a few tricky bits for you — a quick repair warms up “{concept}” first, then the rest of today’s focus moves you forward.",
  es: "Te guardé varias cositas difíciles; una reparación rápida calienta primero con “{concept}” y el resto del enfoque de hoy te hace avanzar.",
  pt: "Guardei algumas partes difíceis para você; um reparo rápido aquece primeiro com “{concept}” e o resto do foco de hoje te faz avançar.",
  fr: "J'ai gardé quelques passages délicats pour toi — une réparation rapide échauffe « {concept} » d'abord, puis le reste du focus du jour te fait avancer.",
  it: "Ho salvato per te un paio di punti ostici: un veloce ripasso scalda prima “{concept}”, poi il resto del focus di oggi ti porta avanti.",
  de: "Ich habe ein paar knifflige Stellen für dich gemerkt — eine kurze Auffrischung wärmt zuerst mit „{concept}“ auf, der Rest des heutigen Fokus bringt dich voran.",
  ja: "難しかったところをいくつか保存しておいたよ。まずはクイックリペアで「{concept}」を温めて、残りのフォーカスで先へ進もう。",
  zh: "我为你存了几个棘手的地方——先用一个快速修复热身“{concept}”，今日重点的其余部分继续带你前进。",
  ru: "Я сохранил для тебя пару сложных моментов — быстрый повтор сначала разомнёт «{concept}», а остальной фокус дня поведёт тебя дальше.",
  ar: "حفظتلك كذا حاجة صعبة؛ مراجعة سريعة تسخّن بـ “{concept}” الأول، وباقي تركيز اليوم يوديك لقدام.",
  hi: "मैंने आपके लिए कुछ मुश्किल चीज़ें सहेजीं — पहले एक त्वरित मरम्मत “{concept}” से वार्मअप कराएगी, फिर आज का बाकी फ़ोकस आपको आगे बढ़ाएगा।",
};

const BUBBLE_WELCOME = {
  en: "Hi! I'm your learning companion. I'll remember what you struggle with so we can review it the next day. Ready for today’s focus?",
  es: "¡Hola! Soy tu compañero de aprendizaje. Recordaré lo que te cueste para que podamos repasarlo al día siguiente. ¿Empezamos con el enfoque de hoy?",
  pt: "Oi! Sou seu companheiro de aprendizado. Vou lembrar do que você achar difícil para podermos revisar no dia seguinte. Vamos começar com o foco de hoje?",
  fr: "Salut ! Je suis ton compagnon d'apprentissage. Je retiendrai ce qui te pose problème pour qu'on puisse le revoir le lendemain. Prêt pour le focus du jour ?",
  it: "Ciao! Sono il tuo compagno di studio. Ricorderò ciò che ti mette in difficoltà così potremo ripassarlo il giorno dopo. Pronto per il focus di oggi?",
  de: "Hi! Ich bin dein Lernbegleiter. Ich merke mir, womit du Schwierigkeiten hast, damit wir es am nächsten Tag wiederholen können. Bereit für den heutigen Fokus?",
  ja: "やあ！ぼくはきみの学習バディ。苦手なところを覚えておいて、次の日にいっしょに復習できるようにするよ。今日のフォーカスを始めよう！",
  zh: "嗨！我是你的学习伙伴。我会记住你觉得困难的地方，这样我们第二天就能一起复习。准备好开始今日重点了吗？",
  ru: "Привет! Я твой помощник в учёбе. Я запомню, что даётся тебе с трудом, чтобы мы могли повторить это на следующий день. Начнём фокус дня?",
  ar: "أهلاً! أنا رفيقك في التعلّم. هفتكر الحاجات اللي بتصعب عليك علشان نراجعها مع بعض تاني يوم. جاهز لتركيز اليوم؟",
  hi: "नमस्ते! मैं आपका लर्निंग साथी हूँ। आपको जिन चीज़ों में कठिनाई होती है, मैं उन्हें याद रखूँगा ताकि हम अगले दिन उन्हें दोहरा सकें। आज का फ़ोकस शुरू करें?",
};

const BUBBLE_WELCOME_GOAL = {
  en: "Hi! I'm your learning companion. I'll shape your daily practice around your goal — “{goal}” — and remember what you struggle with so we can review it the next day. Ready for today’s focus?",
  es: "¡Hola! Soy tu compañero de aprendizaje. Adaptaré tu práctica diaria a tu meta —“{goal}”— y recordaré lo que te cueste para que podamos repasarlo al día siguiente. ¿Empezamos con el enfoque de hoy?",
  pt: "Oi! Sou seu companheiro de aprendizado. Vou adaptar sua prática diária à sua meta — “{goal}” — e lembrar do que você achar difícil para revisarmos no dia seguinte. Vamos começar o foco de hoje?",
  fr: "Salut ! Je suis ton compagnon d'apprentissage. J'adapterai ta pratique quotidienne à ton objectif — « {goal} » — et je retiendrai ce qui te pose problème pour qu'on puisse le revoir le lendemain. Prêt pour le focus du jour ?",
  it: "Ciao! Sono il tuo compagno di studio. Adatterò la pratica quotidiana al tuo obiettivo — “{goal}” — e ricorderò ciò che ti mette in difficoltà per ripassarlo il giorno dopo. Pronto per il focus di oggi?",
  de: "Hi! Ich bin dein Lernbegleiter. Ich richte deine tägliche Übung an deinem Ziel „{goal}“ aus und merke mir, womit du Schwierigkeiten hast, damit wir es am nächsten Tag wiederholen können. Bereit für den heutigen Fokus?",
  ja: "やあ！ぼくはきみの学習バディ。毎日の練習を「{goal}」という目標に合わせて、苦手なところも覚えておくから、次の日にいっしょに復習できるよ。今日のフォーカスを始めよう！",
  zh: "嗨！我是你的学习伙伴。我会围绕你的目标“{goal}”安排每日练习，并记住你觉得困难的地方，方便第二天一起复习。准备好开始今日重点了吗？",
  ru: "Привет! Я твой помощник в учёбе. Я буду строить ежедневные занятия вокруг твоей цели — «{goal}» — и запоминать трудные моменты, чтобы мы повторили их на следующий день. Начнём фокус дня?",
  ar: "أهلاً! أنا رفيقك في التعلّم. هظبط تمرينك اليومي على هدفك — “{goal}” — وهفتكر الحاجات اللي بتصعب عليك علشان نراجعها تاني يوم. جاهز لتركيز اليوم؟",
  hi: "नमस्ते! मैं आपका लर्निंग साथी हूँ। मैं आपके रोज़ के अभ्यास को आपके लक्ष्य — “{goal}” — के अनुसार बनाऊँगा और मुश्किल चीज़ों को याद रखूँगा ताकि हम अगले दिन उन्हें दोहरा सकें। आज का फ़ोकस शुरू करें?",
};

const BUBBLE_LEAD_FRESH = {
  en: "Fresh start today — nothing left over from yesterday. Let's keep the streak going.",
  es: "Hoy empezamos frescos, sin pendientes de ayer. Sigamos la racha.",
  pt: "Hoje começamos do zero, sem pendências de ontem. Vamos manter a sequência.",
  fr: "On repart à neuf aujourd'hui, rien d'hier. Continuons la série.",
  it: "Oggi si riparte freschi, niente di ieri. Teniamo viva la serie.",
  de: "Heute starten wir frisch — nichts von gestern offen. Halten wir die Serie am Laufen.",
  ja: "今日はまっさら、昨日の宿題はなし。連続記録を伸ばそう。",
  zh: "今天全新开始，没有昨天的遗留。继续保持连胜吧。",
  ru: "Сегодня начинаем с чистого листа — ничего со вчера. Продолжим серию.",
  ar: "النهاردة بداية جديدة، مفيش حاجة من إمبارح. نكمّل السلسلة.",
  hi: "आज नई शुरुआत — कल का कुछ बाकी नहीं। चलो स्ट्रीक बनाए रखें।",
};

export const COMPANION_SPEAKER_FALLBACK = {
  en: "Your companion",
  es: "Tu compañero",
  pt: "Seu companheiro",
  fr: "Ton compagnon",
  it: "Il tuo compagno",
  de: "Dein Begleiter",
  ja: "あなたの相棒",
  zh: "你的伙伴",
  ru: "Твой компаньон",
  ar: "رفيقك",
  hi: "आपका साथी",
};

const BUBBLE_PLAN_LABEL = {
  en: "Today's focus",
  es: "Enfoque de hoy",
  pt: "Foco de hoje",
  fr: "Focus du jour",
  it: "Focus di oggi",
  de: "Heutiger Fokus",
  ja: "今日のフォーカス",
  zh: "今日重点",
  ru: "Фокус дня",
  ar: "تركيز اليوم",
  hi: "आज का फ़ोकस",
};

const BUBBLE_CLEARED = {
  en: "Today’s focus cleared — yesterday's tricky bits feel stronger now. Proud of you.",
  es: "Enfoque de hoy completado: lo difícil de ayer ya se siente más firme. Orgulloso de ti.",
  pt: "Foco de hoje concluído: o difícil de ontem já está mais firme. Orgulhoso de você.",
  fr: "Focus du jour terminé — les points délicats d'hier sont plus solides. Fier de toi.",
  it: "Focus di oggi completato: i punti ostici di ieri ora reggono meglio. Fiero di te.",
  de: "Heutiger Fokus geschafft — die kniffligen Stellen von gestern sitzen jetzt besser. Stolz auf dich.",
  ja: "今日のフォーカス達成！昨日の難所がしっかりしてきたね。えらい！",
  zh: "今日重点完成——昨天的难点现在更稳了。为你骄傲。",
  ru: "Фокус дня выполнен — вчерашние трудности стали увереннее. Горжусь тобой.",
  ar: "خلص تركيز اليوم — صعوبات إمبارح بقت أمتن. فخور بيك.",
  hi: "आज का फ़ोकस पूरा हो गया — कल की कठिन बातें अब और पक्की लग रही हैं। आप पर गर्व है।",
};

/**
 * Compose the companion's quest note. Deterministic + localized (no AI needed),
 * but the shape leaves room for an AI-enriched `long` later. `taskList` is the
 * already-localized, comma-joined course labels from the caller.
 * Returns { short, long }.
 */
export function buildQuestBubble({
  lang,
  leadKind = "fresh",
  concept = "",
  goal = "",
  taskList = "",
  cleared = false,
}) {
  if (cleared) {
    const text = memoryCopy(lang, BUBBLE_CLEARED);
    return { short: text, long: text };
  }

  let leadTpl;
  if (leadKind === "welcome") leadTpl = BUBBLE_WELCOME;
  else if (leadKind === "welcomeGoal") leadTpl = BUBBLE_WELCOME_GOAL;
  else if (leadKind === "repair") leadTpl = BUBBLE_LEAD_REPAIR;
  else if (leadKind === "repairEarlier") leadTpl = BUBBLE_LEAD_REPAIR_EARLIER;
  else if (leadKind === "verify") leadTpl = BUBBLE_LEAD_VERIFY;
  else if (leadKind === "repairMulti") leadTpl = BUBBLE_LEAD_REPAIR_MULTI;
  else leadTpl = BUBBLE_LEAD_FRESH;

  const short = fill(memoryCopy(lang, leadTpl), { concept, goal });
  const planLabel = memoryCopy(lang, BUBBLE_PLAN_LABEL);
  // The welcome stays short — the course rows are listed right below it, so
  // appending the task list there is redundant and makes the balloon tall.
  const long =
    taskList && !["welcome", "welcomeGoal"].includes(leadKind)
      ? `${short} ${planLabel}: ${taskList}.`
      : short;
  return { short, long };
}

/* -----------------------------------
   Repair surface copy
----------------------------------- */
export const REPAIR_COPY = {
  courseLabel: {
    en: "Repair",
    es: "Reparar",
    pt: "Reparar",
    fr: "Réparer",
    it: "Ripasso",
    de: "Auffrischen",
    ja: "リペア",
    zh: "修复",
    ru: "Повтор",
    ar: "مراجعة",
    hi: "मरम्मत",
  },
  title: {
    en: "Quick repair",
    es: "Reparación rápida",
    pt: "Reparo rápido",
    fr: "Réparation rapide",
    it: "Ripasso veloce",
    de: "Kurze Auffrischung",
    ja: "クイックリペア",
    zh: "快速修复",
    ru: "Быстрый повтор",
    ar: "مراجعة سريعة",
    hi: "त्वरित मरम्मत",
  },
  intro: {
    en: "Let's make your recent tricky bits automatic.",
    es: "Hagamos automático lo que te costó estos días.",
    pt: "Vamos tornar automático o que foi difícil nos últimos dias.",
    fr: "Rendons automatiques tes points délicats récents.",
    it: "Rendiamo automatici i punti ostici di questi giorni.",
    de: "Machen wir deine kniffligen Stellen der letzten Tage automatisch.",
    ja: "最近の難所を自然に出せるようにしよう。",
    zh: "把最近的难点变成自然反应。",
    ru: "Сделаем недавние трудности автоматическими.",
    ar: "خلّينا نخلي الصعوبات اللي فاتت تطلع تلقائي.",
    hi: "चलो हाल की मुश्किल बातों को सहज बना दें।",
  },
  reveal: {
    en: "Show answer",
    es: "Mostrar respuesta",
    pt: "Mostrar resposta",
    fr: "Voir la réponse",
    it: "Mostra risposta",
    de: "Antwort zeigen",
    ja: "答えを見る",
    zh: "显示答案",
    ru: "Показать ответ",
    ar: "اظهر الإجابة",
    hi: "उत्तर दिखाएँ",
  },
  notYet: {
    en: "Not yet",
    es: "Todavía no",
    pt: "Ainda não",
    fr: "Pas encore",
    it: "Non ancora",
    de: "Noch nicht",
    ja: "まだ",
    zh: "还没有",
    ru: "Пока нет",
    ar: "لسه",
    hi: "अभी नहीं",
  },
  checkBadge: {
    en: "Follow-up check",
    es: "Control de repaso",
    pt: "Checagem de retorno",
    fr: "Vérification de suivi",
    it: "Controllo di richiamo",
    de: "Nachkontrolle",
    ja: "定着チェック",
    zh: "巩固检查",
    ru: "Контрольная проверка",
    ar: "مراجعة متابعة",
    hi: "दोबारा जाँच",
  },
  gotIt: {
    en: "I've got it",
    es: "Ya lo tengo",
    pt: "Já entendi",
    fr: "Je l'ai",
    it: "Ce l'ho",
    de: "Sitzt",
    ja: "できた",
    zh: "我会了",
    ru: "Понял",
    ar: "فهمتها",
    hi: "समझ गया",
  },
  next: {
    en: "Next",
    es: "Siguiente",
    pt: "Próximo",
    fr: "Suivant",
    it: "Avanti",
    de: "Weiter",
    ja: "次へ",
    zh: "下一个",
    ru: "Далее",
    ar: "التالي",
    hi: "अगला",
  },
  done: {
    en: "Repair complete!",
    es: "¡Reparación completa!",
    pt: "Reparo concluído!",
    fr: "Réparation terminée !",
    it: "Ripasso completato!",
    de: "Auffrischung abgeschlossen!",
    ja: "リペア完了！",
    zh: "修复完成！",
    ru: "Повтор завершён!",
    ar: "خلصت المراجعة!",
    hi: "मरम्मत पूरी!",
  },
  yourAnswerLabel: {
    en: "You said",
    es: "Dijiste",
    pt: "Você disse",
    fr: "Tu as dit",
    it: "Hai detto",
    de: "Du sagtest",
    ja: "あなたの答え",
    zh: "你的回答",
    ru: "Ты ответил",
    ar: "إنت قلت",
    hi: "आपने कहा",
  },
  answerLabel: {
    en: "Answer",
    es: "Respuesta",
    pt: "Resposta",
    fr: "Réponse",
    it: "Risposta",
    de: "Antwort",
    ja: "答え",
    zh: "答案",
    ru: "Ответ",
    ar: "الإجابة",
    hi: "उत्तर",
  },
  promptLabel: {
    en: "Remember this",
    es: "Recuerda esto",
    pt: "Lembre-se disto",
    fr: "Souviens-toi de ça",
    it: "Ricorda questo",
    de: "Merke dir das",
    ja: "これを思い出して",
    zh: "记住这个",
    ru: "Вспомни это",
    ar: "افتكر ده",
    hi: "इसे याद रखें",
  },
  // Repair focus banner (shown in the routed live engine)
  focusLabel: {
    en: "Repair focus",
    es: "Enfoque de repaso",
    pt: "Foco do reparo",
    fr: "Objectif de révision",
    it: "Focus del ripasso",
    de: "Auffrischungs-Fokus",
    ja: "リペアの焦点",
    zh: "复习重点",
    ru: "Фокус повтора",
    ar: "محور المراجعة",
    hi: "मरम्मत का फोकस",
  },
  focusHint: {
    en: "Practice this to clear today's repair.",
    es: "Practica esto para completar el repaso de hoy.",
    pt: "Pratique isto para concluir o reparo de hoje.",
    fr: "Entraîne-toi là-dessus pour valider la révision du jour.",
    it: "Allenati su questo per completare il ripasso di oggi.",
    de: "Übe das, um die heutige Auffrischung abzuschließen.",
    ja: "これを練習すると今日のリペアが完了するよ。",
    zh: "练习这个就能完成今天的复习。",
    ru: "Потренируй это, чтобы закрыть сегодняшний повтор.",
    ar: "اتمرّن على ده علشان تخلّص مراجعة النهاردة.",
    hi: "आज की मरम्मत पूरी करने के लिए इसका अभ्यास करें।",
  },
  focusExit: {
    en: "Skip repair",
    es: "Omitir repaso",
    pt: "Pular reparo",
    fr: "Passer la révision",
    it: "Salta il ripasso",
    de: "Auffrischung überspringen",
    ja: "リペアをスキップ",
    zh: "跳过复习",
    ru: "Пропустить повтор",
    ar: "تخطّي المراجعة",
    hi: "मरम्मत छोड़ें",
  },
  focusDone: {
    en: "Repair complete — nice work!",
    es: "Repaso completo, ¡bien hecho!",
    pt: "Reparo concluído, mandou bem!",
    fr: "Révision terminée, beau travail !",
    it: "Ripasso completato, ottimo lavoro!",
    de: "Auffrischung abgeschlossen — super!",
    ja: "リペア完了、よくできました！",
    zh: "复习完成，做得好！",
    ru: "Повтор завершён — отличная работа!",
    ar: "خلصت المراجعة — شغل جامد!",
    hi: "मरम्मत पूरी — बढ़िया काम!",
  },
  // Keep a repaired item past its 2-day life by saving it as a permanent note.
  saveNote: {
    en: "Save to notes",
    es: "Guardar en notas",
    pt: "Salvar nas notas",
    fr: "Enregistrer dans les notes",
    it: "Salva nelle note",
    de: "In Notizen speichern",
    ja: "ノートに保存",
    zh: "保存到笔记",
    ru: "Сохранить в заметки",
    ar: "احفظ في الملاحظات",
    hi: "नोट्स में सहेजें",
  },
  saved: {
    en: "Saved to notes",
    es: "Guardado en notas",
    pt: "Salvo nas notas",
    fr: "Enregistré dans les notes",
    it: "Salvato nelle note",
    de: "In Notizen gespeichert",
    ja: "ノートに保存しました",
    zh: "已保存到笔记",
    ru: "Сохранено в заметки",
    ar: "اتحفظ في الملاحظات",
    hi: "नोट्स में सहेजा गया",
  },
};

export function repairCopy(lang, key) {
  return memoryCopy(lang, REPAIR_COPY[key] || { en: "" });
}
