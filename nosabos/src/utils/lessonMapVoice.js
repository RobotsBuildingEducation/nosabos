import { detectVoiceNavigationIntent, normalizeVoiceText, readLocalizedVoiceCommand } from "./handsFreeVoice.js";
import { isLocalizedCommandNegated, localizedPickerIntent, localizedVoiceOrdinal } from "./voiceCommandLocales.js";

const UNIT_WORD = "(?:unit|unidad|unidade|unita|unite|einheit|यूनिट|इकाई|الوحدة|وحدة)";
const BASE_NEGATION = /^(?:(?:please|por favor|i|we) )*(?:don t|dont|do not|not|never|no|ni|nunca)\b/;
const unitPrefix = new RegExp(`^${UNIT_WORD} `);
const unitSuffix = new RegExp(`^(.+?) ${UNIT_WORD}$`);
const unitScope = new RegExp(`^(.+) (?:in|from|en|de|del|da|du|der|im|em|في) ${UNIT_WORD} (.+)$`);
const hindiUnitScope = /^(?:यूनिट|इकाई) (.+?) (?:में|का|की|के) (.+)$/;
const hindiOrdinalUnitScope = /^(.+?) (?:यूनिट|इकाई) (?:में|का|की|के) (.+)$/;
const asianUnitScope = /^(?:(.+?)单元(?:的|里)?|(?:ユニット|単元)(.+?)の)(.+)$/;
const numberedUnit = /^(?:(.+?)(?:单元)|(?:ユニット|単元)(.+))$/;
const lessonNoun = /^(?:lesson|leccion|licao|lezione|lecon|lektion|पाठ|लेसन|सबक|الدرس|درس|レッスン) | (?:lesson|leccion|licao|lezione|lecon|lektion|पाठ|लेसन|सबक)$|^レッスン|(?:の)?レッスン$|(?:课程|课)$/g;

function matchByTitle(items, target, allowPartial = false) {
  if (!target) return [];
  const exact = items.filter((item) => item.titles.some((title) => normalizeVoiceText(title) === target));
  if (exact.length || !allowPartial || target.length < 3) return exact;
  return items.filter((item) => item.titles.some((title) => {
    const normTitle = normalizeVoiceText(title);
    return normTitle.includes(target);
  }));
}

// Resolve against the map the learner is using. Its labels may repeat across units.
export function resolveLessonMapVoiceSelection(transcript = "", { units, selectedUnitId, supportLang } = {}) {
  const text = normalizeVoiceText(transcript);
  if (!text || !units?.length) return null;
  if (BASE_NEGATION.test(text) || isLocalizedCommandNegated(text, supportLang)) return null;
  if (readLocalizedVoiceCommand(text, supportLang)?.kind === "navigate") return null;

  const navDest = detectVoiceNavigationIntent(text, { supportLang });
  if (navDest === "next_lesson") return null;

  const localized = localizedPickerIntent(text, supportLang);
  const body = localized?.object ?? text;
  const command = body.match(/^(open|show(?: me)?|view|preview|start|choose|abre|muestra|inicia|empieza) (.+)$/);
  const directed = Boolean(localized?.directed || localized?.action === "start" || command);
  const action = localized?.action === "start" || /^(start|inicia|empieza)$/.test(command?.[1])
    ? "start"
    : "preview";
  const reference = (command?.[2] || body).replace(/^(?:the|la|el|los|las|le|les|il|lo|der|die|das|o|a) /, "");

  const scoped = reference.match(unitScope);
  const hindiScoped = reference.match(hindiUnitScope);
  const hindiOrdinalScoped = reference.match(hindiOrdinalUnitScope);
  const asianScoped = reference.match(asianUnitScope);
  let lessonReference = reference;
  let unitReference = "";
  if (hindiScoped) {
    [, unitReference, lessonReference] = hindiScoped;
  } else if (hindiOrdinalScoped) {
    [, unitReference, lessonReference] = hindiOrdinalScoped;
  } else if (scoped) {
    [, lessonReference, unitReference] = scoped;
  } else if (asianScoped) {
    unitReference = asianScoped[1] || asianScoped[2];
    lessonReference = asianScoped[3];
  } else if (unitPrefix.test(reference)) {
    unitReference = reference.replace(unitPrefix, "");
    lessonReference = "";
  } else if (unitSuffix.test(reference)) {
    unitReference = reference.match(unitSuffix)[1];
    lessonReference = "";
  } else {
    const unitMatch = reference.match(numberedUnit);
    if (unitMatch) {
      unitReference = unitMatch[1] || unitMatch[2];
      lessonReference = "";
    }
  }

  let unit = units.find((entry) => entry.id === selectedUnitId);
  if (unitReference) {
    const number = localizedVoiceOrdinal(unitReference, supportLang);
    if (number) unit = units[number - 1];
    else {
      const matches = matchByTitle(units, unitReference, directed);
      if (matches.length > 1) return { action: "clarify", reason: "duplicate_unit" };
      [unit] = matches;
    }
    if (!unit) return { action: "clarify", reason: "unknown_unit" };
    if (!lessonReference) return { action: "unit", unit };
  }

  const target = lessonReference.replace(lessonNoun, "").trim();
  const scopedLessons = unit ? unit.lessons : units.flatMap((entry) => entry.lessons);
  const allLessons = units.flatMap((entry) => entry.lessons);
  const ordinal = localizedVoiceOrdinal(target, supportLang);
  if (ordinal) {
    const lesson = scopedLessons[ordinal - 1];
    return lesson ? { action, lesson } : { action: "clarify", reason: "unknown_lesson" };
  }
  let matches = matchByTitle(scopedLessons, lessonReference);
  if (!matches.length) matches = matchByTitle(scopedLessons, target);
  if (!matches.length && !unitReference && unit) {
    matches = matchByTitle(allLessons, lessonReference);
    if (!matches.length) matches = matchByTitle(allLessons, target);
  }
  if (!matches.length && navDest && navDest !== "lessons") return null;
  if (!matches.length && directed) {
    matches = matchByTitle(scopedLessons, target, true);
    if (!matches.length && !unitReference && unit) matches = matchByTitle(allLessons, target, true);
  }
  if (matches.length > 1) return { action: "clarify", reason: "duplicate_lesson" };
  if (matches.length === 1) return { action, lesson: matches[0] };
  if (unitReference || (target && lessonReference !== target && !navDest)) {
    return { action: "clarify", reason: "unknown_lesson" };
  }
  return null;
}
