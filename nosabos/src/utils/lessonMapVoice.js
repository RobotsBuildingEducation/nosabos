import { detectVoiceNavigationIntent, normalizeVoiceText, readLocalizedVoiceCommand } from "./handsFreeVoice.js";
import { isLocalizedCommandNegated, localizedPickerIntent, localizedVoiceOrdinal } from "./voiceCommandLocales.js";

const UNIT_WORD = "(?:unit|unidad|unidade|unita|unite|einheit|यूनिट|इकाई|الوحدة|وحدة)";
const unitPrefix = new RegExp(`^${UNIT_WORD} `);
const unitScope = new RegExp(`^(.+) (?:in|from|en|de|del|da|du|der|im|em|في) ${UNIT_WORD} (.+)$`);
const hindiUnitScope = /^(?:यूनिट|इकाई) (.+?) (?:में|का|की|के) (.+)$/;
const asianUnitScope = /^(?:(.+?)单元(?:的|里)|(?:ユニット|単元)(.+?)の)(.+)$/;
const numberedUnit = /^(?:(.+?)(?:单元)|(?:ユニット|単元)(.+))$/;
const lessonNoun = /^(?:lesson|leccion|licao|lezione|lecon|lektion|पाठ|लेसन|सबक|الدرس|درس) | (?:lesson|leccion|licao|lezione|lecon|lektion|पाठ|लेसन|सबक)$|(?:の)?レッスン$|(?:课程|课)$/g;

// Resolve against the map the learner is using. Its labels may repeat across units.
export function resolveLessonMapVoiceSelection(transcript = "", { units, selectedUnitId, supportLang } = {}) {
  const text = normalizeVoiceText(transcript);
  if (!text || !units?.length) return null;
  if (isLocalizedCommandNegated(text, supportLang) || readLocalizedVoiceCommand(text, supportLang)?.kind === "navigate") return null;

  const localized = localizedPickerIntent(text, supportLang);
  const body = localized?.object ?? text;
  const command = body.match(/^(open|show(?: me)?|view|preview|start|choose|abre|muestra|inicia|empieza) (.+)$/);
  const action = localized?.action === "start" || /^(start|inicia|empieza)$/.test(command?.[1])
    ? "start"
    : "preview";
  const reference = (command?.[2] || body).replace(/^(?:the|la|el) /, "");

  const scoped = reference.match(unitScope);
  const hindiScoped = reference.match(hindiUnitScope);
  const asianScoped = reference.match(asianUnitScope);
  let lessonReference = reference;
  let unitReference = "";
  if (hindiScoped) {
    [, unitReference, lessonReference] = hindiScoped;
  } else if (scoped) {
    [, lessonReference, unitReference] = scoped;
  } else if (asianScoped) {
    unitReference = asianScoped[1] || asianScoped[2];
    lessonReference = asianScoped[3];
  } else if (unitPrefix.test(reference)) {
    unitReference = reference.replace(unitPrefix, "");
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
      const matches = units.filter((entry) => entry.titles.some((title) => normalizeVoiceText(title) === unitReference));
      if (matches.length > 1) return { action: "clarify", reason: "duplicate_unit" };
      [unit] = matches;
    }
    if (!unit) return { action: "clarify", reason: "unknown_unit" };
    if (!lessonReference) return { action: "unit", unit };
  }

  const target = lessonReference.replace(lessonNoun, "").trim();
  const lessons = unit ? unit.lessons : units.flatMap((entry) => entry.lessons);
  const ordinal = localizedVoiceOrdinal(target, supportLang);
  if (ordinal) {
    const lesson = lessons[ordinal - 1];
    return lesson ? { action, lesson } : { action: "clarify", reason: "unknown_lesson" };
  }
  const matches = lessons.filter((lesson) => lesson.titles.some((title) => normalizeVoiceText(title) === target));
  if (matches.length > 1) return { action: "clarify", reason: "duplicate_lesson" };
  if (matches.length === 1) return { action, lesson: matches[0] };
  if (unitReference || (target && lessonReference !== target)) {
    if (!unitReference && detectVoiceNavigationIntent(text, { supportLang }) === "chat") return null;
    return { action: "clarify", reason: "unknown_lesson" };
  }
  return null;
}
