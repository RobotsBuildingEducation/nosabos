// src/utils/tutorLessonsVoice.js
//
// Voice for the Tutor lessons list and its lesson preview, used both while
// the Tutor call is live and while the voice guide has the mic. The list is
// a picker screen, so what the learner says there is about the list: open a
// lesson's preview ("let me see the second lesson", "lesson three", "the
// family one"), start it ("start it", "start the second lesson"), or go back.
import { normalizeSpokenCefrLevel, normalizeVoiceText } from "./handsFreeVoice.js";
import {
  localizedPanelReference,
  localizedPickerIntent,
  localizedVoiceOrdinal,
} from "./voiceCommandLocales.js";

const ORDINALS = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8,
  ninth: 9, tenth: 10, eleventh: 11, twelfth: 12,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  primera: 1, primero: 1, primer: 1, segunda: 2, segundo: 2, tercera: 3, tercero: 3, tercer: 3,
  cuarta: 4, cuarto: 4, quinta: 5, quinto: 5, sexta: 6, sexto: 6, septima: 7, septimo: 7,
  octava: 8, octavo: 8, novena: 9, noveno: 9, decima: 10, decimo: 10,
  uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8,
  nueve: 9, diez: 10, once: 11, doce: 12,
};
const LAST = /^(?:last|final|ultima|ultimo)$/;
const NEXT = /^(?:next|current|siguiente|proxima|proximo|actual)$/;

const LEAD = /^(?:(?:please|ok|okay|alright|all right|yeah|yes|so|hey|um|uh|hmm|actually|wait|now|and|also|then|right|can you|could you|can we|i want to|i d like to|i would like to|i wanna|let s|lets|por favor|vale|bueno|oye|a ver|pues|entonces|espera|ahora|y|puedes|quiero)\s+)*/;
const POLITE_END = /(?: (?:please|now|por favor|ahora|and let me see it|let me see it|i want to see it|show it to me|show me it|let s see it|lets see it))+$/;
const ARTICLE = /^(?:the|a|this|that|my|la|el|esta|este|mi)\s+/;
const LESSON_WORD = /\b(?:lessons?|lecciones?|leccion|ones?)\b/g;

const VERBS = [
  ["start", /^(?:start|begin|do|launch|play|empieza|empezar|comienza|comenzar|inicia|iniciar|haz|hacer)\b/],
  ["preview", /^(?:open up|pull up|bring up|let me (?:see|look at|check|view)|i (?:want|d like|would like|wanna) to (?:see|look at|check|open)|can i (?:see|look at|check|open)|could i (?:see|look at)|show me|show|see|view|look at|check|open|select|pick|choose|go to|take me to|tap|preview|try|dejame ver|quiero ver|puedo ver|muestrame|muestra|ver|mira|abre|abrir|elige|elegir|escoge|selecciona|ve a|ir a|llevame a)\b/],
];
// Levels as speech recognition writes them: "C1", "c 1", "C one", "see one".
const SPOKEN_LEVEL = "(?:pre a ?(?:1|one)|(?:a|b|c|see|sea|bee|be|si)\\s?(?:1|2|one|two|uno|dos))";
const LEVEL_NAMES = /^(?:pre a ?(?:1|one)|(?:a|b|c|see|sea|bee|be|si)\s?(?:1|2|one|two|uno|dos))$/;
const LEVEL_VERB = "(?:(?:move|go|switch|change|jump|skip|head) to|take me to|bring me to|open|show(?: me)?|let me see|i (?:want|d like|wanna) to see|can i see|see|view|look at|check|vamos a|ve a|ir a|cambia a|pasa a|muestrame|muestra|abre|dejame ver|quiero ver|ver)";
const LEVEL_COMMAND = new RegExp(
  `^(?:${LEVEL_VERB} )?(?:the )?(?:(?:level|nivel|lesson|leccion) )?(${SPOKEN_LEVEL}|next level|previous level|the level before|siguiente nivel|nivel siguiente|nivel anterior)(?: (?:level|nivel|lessons?|lecciones))?(?:,? (?:and then|and|then|y luego|luego|y) (.+))?$`,
);
const TRAILING_LEVEL = new RegExp(`^(.+?) (?:in|of|from|at|en|de|del) (?:the )?(?:(?:level|nivel) )?(${SPOKEN_LEVEL})(?: level)?$`);

// "C one" / "see 1" -> "C1"; "next level" -> "+1"; "previous level" -> "-1".
export function normalizeSpokenTutorLevel(raw = "") {
  const text = normalizeVoiceText(raw);
  if (/^(?:next level|siguiente nivel|nivel siguiente)$/.test(text)) return "+1";
  if (/^(?:previous level|the level before|nivel anterior)$/.test(text)) return "-1";
  if (!LEVEL_NAMES.test(text)) return "";
  const pre = /^pre/.test(text);
  const letter = pre ? "a" : ({ see: "c", sea: "c", si: "c", bee: "b", be: "b" }[text.split(/\s|\d/)[0]] || text[0]);
  const number = /(?:2|two|dos)$/.test(text) ? "2" : "1";
  return pre ? "Pre-A1" : `${letter.toUpperCase()}${number}`;
}

// Naming the list that's already open ("Tutor lessons", "in Tutor lessons").
const LIST_ITSELF = /^(?:(?:in|on|at|the|my|open|show me|go to|back to|en|las|mis|abre) )*(?:tutor(?: s)? )?(?:lessons?|lecciones?(?: del tutor)?)(?: (?:list|lista|modal))?$/;
// "Start it", "start that lesson", "let's do this one" on an open preview.
const PREVIEW_ITSELF = /^(?:(?:it|this|that)(?: one| lesson)?|the (?:selected |current )?lesson|(?:esta|esa)(?: leccion)?|la leccion)$/;

const CLOSE_PREVIEW = /^(?:close(?: (?:it|this|that|the (?:lesson|preview|card)))?|go back|back|cancel|never mind|nevermind|not this one|another one|cierra(?:lo)?|cerrar|atras|regresa|volver|vuelve|cancela|cancelar|otra)$/;
const CLOSE_LIST = /^(?:close(?: (?:it|this|the (?:lessons?|list|lesson list|tutor lessons)))?|go back|back|exit|done|never mind|nevermind|cierra(?:lo)?|cerrar(?: (?:las lecciones|la lista))?|atras|volver|salir|listo)$/;

const STOPWORDS = new Set([
  "the", "and", "for", "with", "your", "you", "our", "this", "that", "start", "see", "let",
  "los", "las", "del", "con", "una", "por", "para", "esta", "este",
]);
const contentWords = (text) => text.split(" ").filter((word) => word.length > 2 && !STOPWORDS.has(word));

function titleScore(object, title) {
  if (!object || !title) return 0;
  if (object === title) return 1;
  if (title.includes(object) || object.includes(title)) {
    if (!contentWords(object).length) return 0;
    return Math.min(object.length, title.length) / Math.max(object.length, title.length) + 0.2;
  }
  const words = new Set(contentWords(object));
  const titleWords = contentWords(title);
  if (!words.size || !titleWords.length) return 0;
  const overlap = titleWords.filter((word) => words.has(word)).length;
  return overlap / Math.max(titleWords.length, words.size);
}

// Which lesson does the spoken object name? Returns a list index or -1.
function findTutorLessonReference(object = "", lessons = [], supportLang = "") {
  const text = normalizeVoiceText(object).replace(ARTICLE, "").trim();
  if (!text || !lessons.length) return -1;
  const bare = text.replace(LESSON_WORD, " ").replace(/\b(?:number|numero|no)\b/g, " ")
    .replace(/\s+/g, " ").trim();
  if (/^\d+$/.test(bare)) {
    const n = Number(bare);
    return n >= 1 && n <= lessons.length ? n - 1 : -1;
  }
  if (Object.prototype.hasOwnProperty.call(ORDINALS, bare)) {
    const n = ORDINALS[bare];
    return n <= lessons.length ? n - 1 : -1;
  }
  const localizedNumber = localizedVoiceOrdinal(text, supportLang);
  if (localizedNumber > 0) return localizedNumber <= lessons.length ? localizedNumber - 1 : -1;
  if (LAST.test(bare)) return lessons.length - 1;
  if (NEXT.test(bare)) {
    return lessons.findIndex((lesson) => lesson.status === "available" || lesson.status === "in_progress");
  }
  if (!bare) return -1;
  let best = -1;
  let bestScore = 0;
  let tied = false;
  lessons.forEach((lesson, index) => {
    for (const title of lesson.titles || []) {
      const score = titleScore(bare, normalizeVoiceText(title));
      if (score > bestScore) {
        bestScore = score;
        best = index;
        tied = false;
      } else if (score > 0 && score === bestScore && best !== index) {
        tied = true;
      }
    }
  });
  if (bestScore < 0.5) return -1;
  return tied ? -2 : best;
}

/**
 * Reads one utterance on the Tutor lessons list / lesson preview.
 * Returns { action: "preview" | "start", index } (index -1 = the open
 * preview), { action: "close_preview" | "close_list" }, or null.
 */
export function resolveTutorLessonsVoiceCommand(
  transcript = "",
  options = {},
) {
  const whole = readTutorLessonsCommand(transcript, options);
  if (whole) return whole;
  // Several sentences or clauses in one transcript ("Let's start that lesson.
  // Tutor lessons, let's start it."): the latest one that is a command wins.
  const parts = String(transcript || "").split(/[.?!;,।॥]+/).map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  for (let index = parts.length - 1; index >= 0; index -= 1) {
    const command = readTutorLessonsCommand(parts[index], options);
    if (command) return command;
  }
  return null;
}

function readTutorLessonsCommand(transcript = "", { lessons = [], previewOpen = false, supportLang = "" } = {}) {
  const norm = normalizeVoiceText(transcript);
  if (!norm) return null;
  const body = norm.replace(LEAD, "").replace(POLITE_END, "").trim();
  if (!body) return null;

  const localized = readLocalizedTutorLesson(body, lessons, previewOpen, supportLang);
  if (localized) return localized;

  if (previewOpen && CLOSE_PREVIEW.test(body)) return { action: "close_preview" };
  if (!previewOpen && CLOSE_LIST.test(body)) return { action: "close_list" };
  if (LIST_ITSELF.test(body)) return { action: "already_open" };
  if (previewOpen && /^(?:go|let s go|lets go|vamos|dale)$/.test(body)) return { action: "start", index: -1 };

  // "Move to C1", "next level", "C1 and let me see the second lesson".
  const levelCommand = LEVEL_COMMAND.exec(body);
  if (levelCommand) {
    const level = normalizeSpokenTutorLevel(levelCommand[1]);
    if (level) return { action: "level", level, then: levelCommand[2] || "" };
  }
  // "Let me see the second lesson in C1".
  const trailingLevel = TRAILING_LEVEL.exec(body);
  if (trailingLevel) {
    const level = normalizeSpokenTutorLevel(trailingLevel[2]);
    if (level) return { action: "level", level, then: trailingLevel[1] };
  }

  for (const [action, verb] of VERBS) {
    const match = verb.exec(body);
    if (!match) continue;
    const object = body.slice(match[0].length).trim();
    // "Start it" / "start this lesson" on an open preview.
    if (action === "start" && previewOpen && (!object || PREVIEW_ITSELF.test(object))) {
      return { action: "start", index: -1 };
    }
    const index = findTutorLessonReference(object, lessons, supportLang);
    if (index === -2) return { action: "ambiguous" };
    if (index !== -1) return { action, index };
  }

  // The list is waiting for a pick: "lesson three", "the second one", or a
  // lesson's own title said on its own.
  const index = findTutorLessonReference(body, lessons, supportLang);
  if (index === -2) return { action: "ambiguous" };
  if (index === -1) return null;
  const named = /^(?:(?:the|la|el) )?(?:(?:lesson|leccion|number|numero) )?\S+(?: (?:lesson|leccion|one))?$/.test(body);
  const titled = (lessons[index].titles || []).some((title) => titleScore(body.replace(ARTICLE, ""), normalizeVoiceText(title)) >= 0.8);
  return named || titled ? { action: "preview", index } : null;
}

function readLocalizedTutorLesson(body, lessons, previewOpen, supportLang) {
  const intent = localizedPickerIntent(body, supportLang);
  if (!intent) return null;
  if (intent.action === "close") return { action: previewOpen ? "close_preview" : "close_list" };
  if (localizedPanelReference(body, supportLang) === "tutor_lessons") return { action: "already_open" };
  const { action, object } = intent;
  if (action === "preview") {
    if (/^(?:अगला (?:लेवल|स्तर)|agla level)$/.test(object)) return { action: "level", level: "+1", then: "" };
    if (/^(?:पिछला (?:लेवल|स्तर)|pichla level)$/.test(object)) return { action: "level", level: "-1", then: "" };
    const level = normalizeSpokenCefrLevel(object.replace(/^(?:स्तर|लेवल|niveau|livello|nivel|stufe|المستوى) | (?:स्तर|लेवल|niveau|livello|nivel|stufe|المستوى)$|レベル|级/g, "").trim());
    if (level && (intent.directed || object !== body || /(?:स्तर|लेवल)/.test(body))) {
      return { action: "level", level, then: "" };
    }
  }
  if (action === "start" && previewOpen && !object) return { action, index: -1 };
  const ordinal = localizedVoiceOrdinal(object, supportLang);
  const index = ordinal ? ordinal - 1 : findTutorLessonReference(object, lessons, supportLang);
  if (index === -2) return { action: "ambiguous" };
  const entry = lessons[index];
  if (!entry) return null;
  const namesLesson = entry.titles?.some((title) => normalizeVoiceText(title) === object);
  if (ordinal || namesLesson || intent.directed || action === "start") return { action, index };
  return null;
}
