import { getVillageIntroCopy } from "./villageIntroCopy.js";
import { getVillageSpellingsCopy } from "./villageSpellingsCopy.js";

// Standardized modern Nahuatl orthography used across all lessons:
//   k (/k/), kw (/kʷ/), w (/w/), ts (/ts/), s (/s/), j (/h/ saltillo),
//   preserving double ll/tt (tlaxkalli, kwalli, chilli, itta) and consistent
//   pronouns (naja, taja, yaja; short na, ta, ya).
// Proper names (Huitzilin, Xochitl, Xolotl, Weyitatah, Mictecacihuatl, and
// Mictlan realm names) keep their recognized traditional spellings, while
// common vocabulary inside lessons uses standardized spelling.
//
// Each entry categorizes alternatives into three groups:
//   classical — Classical / colonial / traditional spellings
//   modern    — Other modern phonemic or simplified spellings
//   regional  — Regional varieties & everyday spoken forms
const SPELLINGS = {
  introduction: {
    classical: ["tocaitl", "tocatl", "itzcuintzin"],
    modern: ["tokaitl", "itskuintsin", "itzkwintzin"],
    regional: ["tokaj", "notokaj"],
  },
  omitl: {
    classical: ["nicqua omitl", "nitlaqua", "calli", "tlazocamati"],
    modern: ["nikkua omitl", "nitlakua", "nikita", "kali"],
    regional: ["tlasojkamati"],
  },
  centli: {
    classical: ["tiapizmiqui", "quema", "centli"],
    modern: ["tiapizmiki", "kemah", "sentli"],
    regional: ["kena", "ax", "axkana"],
    completed: {
      classical: ["niquilnamiqui", "itlaxcal", "Huitzilin"],
      modern: ["witsilin", "weyitataj"],
      regional: [],
    },
  },
  amatl: {
    classical: ["motlaocol", "mitzyolehua", "ocachi cualli", "ticpiaz", "timozcaltiz", "nimitztlazohtla"],
    modern: ["okachi kwali", "okachi kuali", "nimitstlasojtla", "nimitstlasohtla"],
    regional: ["nimitsiknelia"],
  },
  huitzilin: {
    classical: ["xinechtoca", "nehuatl · tehuatl", "tlein ticchihua nican", "nipaqui"],
    modern: ["naha · taha", "tlen tikchihua nican"],
    regional: ["na · ta", "nejwa · tejwa", "ne · te", "tlake"],
  },
  tepeme: {
    classical: ["yohualli", "centli", "cualli", "axcan", "ihcon", "noihqui"],
    modern: ["yowali", "kwali", "kualli", "sentli", "noihki"],
    regional: ["ama", "axkana", "kiampa"],
  },
  iztepetl: {
    classical: ["nomahuan", "quimatih", "nimitzchihuilih", "huitzilin", "icpatl", "yehuatl", "ohtli", "xiquitta"],
    modern: ["kimatih", "ohtli", "nikinijkuiloaya", "xikita"],
    regional: ["nikchij mopampa", "nikchijki", "yejwa", "ya"],
  },
  itzehecayan: {
    classical: ["nohuehuentzin", "ihcuac", "ceceya", "oniyah", "nitlacuaz", "nican nica"],
    modern: ["ijkuak", "niyah"],
    regional: ["keman", "niyajki", "nikan niitstok"],
  },
  paniecatacoyan: {
    classical: ["ye huallauh", "centli", "ayohtli", "mochiuah", "xiquintoca", "intoca"],
    modern: ["ayohtli", "chili", "mochiwah", "wallaw"],
    regional: ["ya walaw", "wits", "iwan", "intokaj"],
  },
  timiminaloyan: {
    classical: ["cempohualxochitl", "cueponi", "nictemoz", "hueyac ohtli", "niamiquiz", "nicahciz", "nimocuepaz"],
    modern: ["sempowalxochitl", "ohtli", "nikajsis"],
    regional: ["motlapowa", "nikpantis", "niknextis"],
  },
  teocoyocualoyan: {
    classical: ["nimitzilhuih", "quitlatzacuiltiayah", "nicmachtih", "totlahtol", "moaxca"],
    modern: ["kitlatsakuiltiayah", "nimitsilwih", "nikmachtih"],
    regional: ["tlamachtilkalli", "monana", "totlajtoltsin"],
  },
  apochcalolca: {
    classical: ["ticonetzin catca", "ticochia", "nicuicaya", "huehcahua", "macamo polihui"],
    modern: ["nikuikaya", "xikinkuikatili", "ma amo poliwi"],
    regional: ["tikochiyaya", "maka poliwi", "xikinkwikati"],
  },
  chicunamictlan: {
    classical: ["aquin tehuatl", "nihueliti nimocehuiz", "mitzacic", "cecen", "yehuatl ye ciyauhqui", "ma huallauh nohuan", "tihuih"],
    modern: ["mitsajsik", "tiawih", "siawki"],
    regional: ["¿Akin taja?", "¿Akin tejwa?", "siajtok", "ya siajki", "ma wala", "tiyawij"],
  },
};

const ORDER = ["classical", "modern", "regional"];

export function getLessonSpellings(lessonId, language, { completed = false } = {}) {
  const intro = getVillageIntroCopy(language);
  const entry = SPELLINGS[lessonId];
  const notes = getVillageSpellingsCopy(language)[lessonId] || {};
  const extra = completed && entry?.completed ? entry.completed : null;
  const groups = ORDER.map((category) => {
    const items = [...(entry?.[category] || []), ...(extra?.[category] || [])];
    const note = (completed && notes[`${category}Done`]) || notes[category] || "";
    return { category, items, note };
  }).filter((group) => group.items.length > 0);
  return {
    title: intro.alternateSpellings,
    categories: intro.spellingCategories,
    lead: notes.lead || intro.spellingsLead,
    groups,
  };
}
