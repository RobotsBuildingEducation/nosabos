import { getVillageIntroCopy } from "./villageIntroCopy.js";
import { getVillageSpellingsCopy } from "./villageSpellingsCopy.js";

// One word from each lesson in the game's spelling and in the orthography used
// by the Chicontepec course (spelling pairs, never synonyms), paired with
// categorized variants and thoughtful Classical Nahuatl bridge footnotes so
// learners can also read older texts and transfer to Central or other dialects.
const SPELLINGS = {
  introduction: {
    pair: "notokaj ↔ notōcah",
    classical: ["tocaitl", "notoca", "itzcuintzin", "ximopanolti", "cualli tonalli"],
    modern: ["piyali", "notoka", "itskuintsin"],
    regional: ["notoka", "ken tikaj", "ximopanolti"],
  },
  omitl: {
    pair: "kalli ↔ calli",
    classical: ["nicnequi ce omitl", "niccua omitl", "nitlacua", "calli", "tlazohcamati"],
    modern: ["nikkua omitl", "nitlakua", "nikita", "kali", "tlasojkamati"],
    regional: ["tlasojkamati", "tlasokamati"],
  },
  centli: {
    pair: "kena ↔ quēna",
    classical: ["tiapizmiqui", "quema", "centli", "niquilnamiqui", "itlaxcal", "nocoltzin"],
    modern: ["tiapizmiki", "kema", "witsilin", "weyitataj"],
    regional: ["kema", "sentli", "ax", "axkana", "nokoltsin"],
  },
  amatl: {
    pair: "tikpiyas ↔ ticpiyaz",
    classical: ["motlaocol", "mitzyolehua", "ocachi cualli", "ticpiyaz", "intla", "timozcaltiz", "nimitztlazohtla"],
    modern: ["okachi kwali", "okachi kuali", "nimitstlasojtla", "nimitstlasohtla"],
    regional: ["tla", "nimitsiknelia"],
  },
  huitzilin: {
    pair: "tikchiwa ↔ ticchīhua",
    classical: ["xinechtoca", "nehuatl · tehuatl", "quema", "tlein ticchihua nican", "nipaqui", "notlahtol"],
    modern: ["naja · taja", "tlen tikchihua nican", "notlahtol"],
    regional: ["naja · taja", "nejwa · tejwa", "nej · tej", "tlake"],
  },
  tepeme: {
    pair: "nikchiwayaya ↔ nicchīhuayaya",
    classical: ["nicchihuaya", "centli", "ihuan", "ahmo axcan", "tehuatl", "noihqui", "yohualli"],
    modern: ["nikchiwaya", "yowali", "kwali", "noihki"],
    regional: ["taja", "axkana ama", "kiampa", "sentli", "iwan"],
  },
  iztepetl: {
    pair: "nomaj ↔ nomāh",
    classical: ["noma", "noxochi", "oquinmachtihqueh", "oquihtohqueh", "onimitzchihuilih", "yehuatl", "ohtli"],
    modern: ["nomawan", "kimatih", "ohtli", "xikita"],
    regional: ["yaja", "nikchij mopampa", "yejwa", "okijtojkej"],
  },
  itzehecayan: {
    pair: "nikan ↔ nicān",
    classical: ["nohuehuentzin", "ihcuac", "timoyollococoa", "ceceya", "oniyah", "nican nicah", "nicmatia", "nitlacuaz"],
    modern: ["ijkuak", "niitztok", "nimoyolkokoa"],
    regional: ["keman", "oniyaj", "nikan nikaj"],
  },
  paniecatacoyan: {
    pair: "wan ↔ huan",
    classical: ["ye huallauh", "centli", "ihuan", "ayohtli", "tehuatl ihuan nehuatl", "xictoca", "intoca"],
    modern: ["ayohtli", "chili", "mochiwah", "intokaj"],
    regional: ["wala", "wits", "taja wan naja", "sentli", "iwan", "tejwa iwan nejwa"],
  },
  timiminaloyan: {
    pair: "nochan ↔ nochān",
    classical: ["cempohualxochitl", "cueponi", "nictemoz", "ihuan", "niamiquiz", "nicahciz", "nimocuepaz"],
    modern: ["sempoalxochitl", "ohtli", "nikahsis"],
    regional: ["nikajsis", "iwan", "motlapowa", "nikpantis", "niknextis"],
  },
  teocoyocualoyan: {
    pair: "totlajtol ↔ totlahtōl",
    classical: ["onimitzilhuih", "quitlatzacuiltiayah", "ipampa", "aoc", "onicmachtih", "totlahtol", "nimoyollococoa"],
    modern: ["kitlatsakuiltiayah", "nimitsilwih", "nikmachtih", "nimoyolkokoa"],
    regional: ["tlamachtilkalli", "monana", "ipampa", "onikmachtij"],
  },
  apochcalolca: {
    pair: "nikan ↔ nicān",
    classical: ["ticonetzin catca", "ihuan", "ticochia", "nicuicaya", "macihui", "nican nicah", "macamo polihui"],
    modern: ["tikochiya", "nikuikaya", "xikinkuikatili", "ma amo poliwi"],
    regional: ["maka poliwi", "iwan", "nikan nikaj"],
  },
  chicunamictlan: {
    pair: "notokaj ↔ notōcah",
    classical: ["aquin tehuatl", "nihueliti nimocehuiz", "omitzahcic", "oquinhualicac", "yehuatl ye ociyauh", "ma huallauh"],
    modern: ["siawki", "hualau", "mitsahsic"],
    regional: ["¿Akin taja?", "siajtok", "ma wala", "¿Akin tejwa?", "niweliti", "omitsajsik"],
  },
  ending: {
    pair: "noijki ↔ noihqui",
    classical: ["nimitzchiaya", "noihqui nehuatl", "nimitztlazohtla", "tihuih", "tlami"],
    modern: ["noihki", "tiawih", "nimitstlasojtla"],
    regional: ["noijki naja", "tiyowij", "noijki nejwa", "ma tiyakan"],
  },
};

const ORDER = ["classical", "modern", "regional"];

export function getLessonSpellings(id, language) {
  const entry = SPELLINGS[id];
  if (!entry) return null;
  const intro = getVillageIntroCopy(language);
  const notes = getVillageSpellingsCopy(language)[id] || {};
  const groups = ORDER.map((category) => ({
    category,
    items: entry[category] || [],
    note: notes[category] || "",
  })).filter((group) => group.items.length > 0);
  return {
    title: intro.spellingsTitle || intro.alternateSpellings,
    pairTitle: intro.alternateSpellings,
    lead: intro.spellingsLead,
    pair: entry.pair,
    categories: intro.spellingCategories,
    groups,
  };
}
