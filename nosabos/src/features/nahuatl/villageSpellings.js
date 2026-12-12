import { getVillageIntroCopy } from "./villageIntroCopy.js";

// One word from the lesson, in the game's spelling and in the orthography
// used by the Chicontepec course. These are spelling pairs, never synonyms.
const SPELLINGS = {
  introduction: "notokaj ↔ notōcah",
  omitl: "kalli ↔ calli",
  centli: "kena ↔ quēna",
  amatl: "tikpiyas ↔ ticpiyaz",
  huitzilin: "tikchiwa ↔ ticchīhua",
  tepeme: "nikchiwayaya ↔ nicchīhuayaya",
  iztepetl: "nomaj ↔ nomāh",
  itzehecayan: "nikan ↔ nicān",
  paniecatacoyan: "wan ↔ huan",
  timiminaloyan: "nochan ↔ nochān",
  teocoyocualoyan: "totlajtol ↔ totlahtōl",
  apochcalolca: "nikan ↔ nicān",
  chicunamictlan: "notokaj ↔ notōcah",
  ending: "noijki ↔ noihqui",
};

export function getLessonSpellings(id, language) {
  const { alternateSpellings: title, spellingsLead: lead } = getVillageIntroCopy(language);
  const pair = SPELLINGS[id];
  return pair && { title, lead, pair };
}
