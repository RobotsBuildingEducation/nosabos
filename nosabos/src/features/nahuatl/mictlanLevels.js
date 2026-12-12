// Act 2: the levels of Mictlan below Apanohuayan. Huitzilin's memories went
// down ahead of her, the way the words of the dead do; whatever reaches the
// ninth level is gone. One level per drop: the deep portal at the east end of
// Apanohuayan opens onto the next one, the dog passes its trial, finds the
// memory (a note in Nahuatl), and carries it up to Xochitl or Weyitatah.
// Every Nahuatl line here is a DRAFT that needs a speaker check.
//
// Stages per level: locked → active (he's been down) → carrying (the note is
// in his mouth) → learned (delivered). The ending follows the ninth.

export const LEVEL_STAGES = ["locked", "active", "carrying", "learned"];
export const ENDING_STAGES = ["locked", "active", "learned"];

const WIDTH = 680;
// Where the memory lies, near the east end of each level.
export const NOTE_X = 604;
export const NOTE_Y = 281;
// The deep portal back up, at the west end of each level, and the one down
// at the east end of Apanohuayan (it opens onto the next level).
export const UP_PORTAL = { x: 46, y: 323, arrive: 72, face: 1 };
export const DOWN_PORTAL = { x: 652, y: 323, arrive: 626, face: -1 };
// Where the dog's feet go on a level road.
const GROUND = 284;

// Itztepetl isn't flat: past the landing by the water the road climbs the
// mountain of knives in broken pitches of glass, short ledges, and little
// drops where a shelf has sheared off, up to the crest where the memory
// lies, and tips over it. [x, y] where the dog's feet go; straight between.
const ITZTEPETL_CLIMB = [
  [0, 284], [90, 284], [106, 277], [116, 268], [132, 267], [138, 271], [160, 257], [184, 254], [192, 247], [210, 246],
  [217, 250], [241, 235], [267, 233], [274, 238], [284, 229], [302, 221], [324, 219], [330, 223], [354, 209], [382, 206],
  [390, 198], [406, 198], [413, 203], [435, 190], [461, 188], [467, 192], [476, 183], [496, 174], [520, 172], [527, 177],
  [551, 164], [577, 162], [585, 155], [603, 154], [617, 158], [631, 166], [647, 169], [680, 176],
];

// `trial`: what stands between the dog and the memory (levelTrials.js).
// `readers`: who reads each line of the note when it's delivered: d = the dog
// translates it for Xochitl, x = Xochitl reads it herself, a = Weyitatah
// reads it. `change`: what comes back to life up top once it's delivered.
// `later`: how long since the night she died once it's home (the journey
// through Mictlan takes four years; the time card after each note says so).
export const LEVELS = [
  {
    id: "tepeme", n: 2, name: "Tepeme Monamictiyan", icon: "mountains",
    // The pass is as wide as the two mountains where they meet on the road,
    // and they stand apart long enough to run across it.
    trial: { kind: "clash", from: 188, to: 512, period: 5.8, warn: 0.9, closed: 1.4 },
    note: [
      "Noxochitsin, nochipa ika yowalli nikchiwayaya nextamalli.",
      "Sintli, tenextli, atl.",
      "Monantsin nochipa kinekiyaya itlaxkal san niman, wan ijkon nikilwiyaya:",
      "Amo axkan. Mostla.",
      "Tlen kwalli kineki se yowalli. Ta noijki.",
    ],
    recipient: "xochitl", readers: "ddddd", change: "nixtamal",
    later: { years: 0, months: 3 },
  },
  {
    id: "iztepetl", n: 3, name: "Itztepetl", icon: "obsidian", climb: ITZTEPETL_CLIMB,
    trial: { kind: "slow", from: 226, to: 474, max: 66, watcher: "stone" },
    note: [
      "Amo keman achto nikinijkwiloyaya noxochiwan; san nikinijtsomayaya.",
      "Nomajwan kimatij.",
      "Imajwan nonan kinmachtijkej nomajwan, amo tlen kiijtojkej.",
      "Nimitschiwilij se witsilin ika ikpatl. Ya kimati ojtli.",
      "Xikitta, xikchiwa.",
    ],
    recipient: "xochitl", readers: "ddddd", change: "embroidery",
    later: { years: 0, months: 9 },
  },
  {
    id: "itzehecayan", n: 4, name: "Itzehecayan", icon: "wind",
    trial: { kind: "wind", from: 196, to: 510, period: 3.8, warn: 0.8, gust: 1.7, push: 150, stones: [270, 362, 454] },
    note: [
      "Nowewentsin, nimitsixmati.",
      "Ijkwak timoyolkokowa, amo titlakwa.",
      "Motlakwal seseya itlan tlitl.",
      "Xitlakwa.",
      "Amo kanaj niyajki. Nikan niitstok.",
      "Xitlakwa, ijkon tikilwis Xochi nochi tlen nikmatiyaya.",
    ],
    recipient: "abuelo", readers: "aaaaaa", change: "eats",
    later: { years: 1, months: 0 },
  },
  {
    id: "paniecatacoyan", n: 5, name: "Pancuecuetlacayan", icon: "flags",
    trial: { kind: "words", words: [
      { x: 236, word: "sintli", item: "corn" },
      { x: 322, word: "etl", item: "bean" },
      { x: 408, word: "ayojtli", item: "squash" },
      { x: 494, word: "chilli", item: "chili" },
    ] },
    note: [
      "Nowewentsin, ye walaw kiawitl, wan tomil amo tlen kipiya.",
      "Sintli, etl, ayojtli, chilli.",
      "Sansejko mochiwaj wan mopalewiyaj, ken ta wan na.",
      "Xikintoka.",
      "Wan xikmachti Xochi inintokaj ijkwak tikintoka.",
    ],
    recipient: "abuelo", readers: "aaaaa", change: "beans",
    later: { years: 1, months: 6 },
  },
  {
    id: "timiminaloyan", n: 6, name: "Temiminaloyan", icon: "arrows",
    trial: { kind: "freeze", from: 214, to: 494, period: 4.4, warn: 1.1, volley: 1.5 },
    note: [
      "Ijkwak sempowalxochitl kweponi, niktemos ojtli kampa nochan.",
      "Sempowalxochitl ipan, tlaxkalli itlan.",
      "Noijki xiktlali atl: ojtli weyak, wan niamikis.",
      "Xiktlali se tlawilli, ijkon nikasis tochan.",
      "Ijkon nimokwepas.",
    ],
    recipient: "xochitl", readers: "dxddx", change: "ofrenda",
    later: { years: 2, months: 0 },
  },
  {
    id: "teocoyocualoyan", n: 7, name: "Teyollocualoyan", icon: "jaguar",
    // Jaguars hear a racing heart: running makes it race, walking calms it.
    trial: {
      kind: "stalk", watcher: "jaguar", from: 214, to: 512, calm: 58, rise: 1,
      jaguars: [{ x: 252, y: 258, perch: "grass" }, { x: 374, y: 240, perch: "stone" }, { x: 488, y: 206, perch: "branch" }],
    },
    note: [
      "Xochi, nikneki nimitsilwis se tlamantli tlen amo keman nimitsilwij.",
      "Ipan kaltlamachtiloyan kitlatsakwiltiyayaj monantsin pampa tlajtoyaya ika totlajtol.",
      "Teipan ayok nikmachtij monantsin.",
      "Niknemiliyaya nikmanawiyaya.",
      "Nimoyolkokowa.",
      "Ximomachti, Xochi. Totlajtol noijki moaxka.",
    ],
    recipient: "xochitl", readers: "ddxdxx", change: "slate",
    later: { years: 2, months: 6 },
  },
  {
    id: "apochcalolca", n: 8, name: "Itzmictlan Apochcalocan", icon: "fog",
    trial: { kind: "fog", noteX: 498 },
    note: [
      "Ijkwak tikonetsin katka wan amo tikochiyaya,",
      "nimitspiyaya ipan nomajwan wan nikwikayaya:",
      "Xikochi, xikochi, noxochitsin.",
      "Maski yowalli wejkawa, nikan niitstok.",
      "Se tonalli xikinkwikatili mokonewan, makamo poliwi.",
    ],
    recipient: "xochitl", readers: "xxxxx", change: "lullaby",
    later: { years: 3, months: 3 },
  },
  {
    id: "chicunamictlan", n: 9, name: "Chiconauhmictlan", icon: "rest",
    trial: { kind: "answer" },
    note: [
      "Xochi, axkan niweli nimosewis. Nochi notlajtol mitsasik.",
      "Itskwintsin kinwalikak sejse.",
      "Ya ye siajki.",
      "Xochi, xikmaka se tlaxkalli Itskwintsin.",
      "Teipan xikkawa ma walaw nowan.",
      "Nimitstlasotla.",
    ],
    recipient: "xochitl", readers: "xxxxxx", change: "reveal",
    later: { years: 4, months: 0 },
  },
];

export const LEVEL_IDS = LEVELS.map((level) => level.id);
export const levelById = Object.fromEntries(LEVELS.map((level) => [level.id, level]));
export const isLevel = (place) => Boolean(levelById[place]);

// Where the dog's feet go at x on a level: the same everywhere on a flat
// one, up and down the climb on Itztepetl.
const groundLines = new Map();
export function groundLine(level) {
  const climb = level?.climb;
  if (!climb) return () => GROUND;
  if (!groundLines.has(level.id)) {
    groundLines.set(level.id, (x) => {
      if (x <= climb[0][0]) return climb[0][1];
      for (let i = 1; i < climb.length; i++) {
        const [x1, y1] = climb[i];
        if (x > x1) continue;
        const [x0, y0] = climb[i - 1];
        return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      }
      return climb.at(-1)[1];
    });
  }
  return groundLines.get(level.id);
}

// The layout every level shares (the scene's place shape). `groundAt` is
// there only where the road isn't flat.
export function levelLayout(level) {
  return {
    width: WIDTH,
    height: 360,
    ground: GROUND,
    groundAt: level.climb ? groundLine(level) : null,
    start: UP_PORTAL.arrive,
    hotspots: [],
    zones: [{ end: WIDTH / 2 }, { end: WIDTH }],
    level,
    smooth: true,
  };
}

// Where the memory lies in a level (hidden in the fog on the eighth).
export function noteXOf(level) {
  return level.trial.kind === "fog" ? level.trial.noteX : NOTE_X;
}

// How high it lies: on the road where it is.
export function noteYOf(level) {
  return NOTE_Y + groundLine(level)(noteXOf(level)) - GROUND;
}

// The level the deep portal opens onto: the first one not yet delivered, or
// the last.
export function currentLevel(stages = {}) {
  return LEVELS.find((level) => stages[level.id] !== "learned") || LEVELS.at(-1);
}

export function levelStage(stages, id) {
  return LEVEL_STAGES.includes(stages?.[id]) ? stages[id] : "locked";
}

// How many notes are home: her bundle gets lighter with each.
export function notesHome(stages = {}) {
  return LEVELS.filter((level) => stages[level.id] === "learned").length;
}

// What has come back to life up top.
export function restoredSet(stages = {}, ending = "locked") {
  const set = new Set(LEVELS.filter((level) => stages[level.id] === "learned").map((level) => level.change));
  if (ending !== "locked") set.add("photo");
  return set;
}

// The final scene's Nahuatl lines and Mictecacihuatl's (Eastern Huasteca drafts).
export const MICTECACIHUATL = {
  ask: "¿Akin ta?",
  no: "Axkanaj.",
  place: "Nikan tikpiyas moyeyan.",
  answers: ["Notokaj Xolotl.", "Notokaj Itskwintsin.", "Nikkwa omitl."],
  correct: 1,
};

const LEVELS_KEY = "nahuatl-village:mictlan-levels";
const ENDING_KEY = "nahuatl-village:ending";

export function restoreLevelStages() {
  try {
    const saved = JSON.parse(localStorage.getItem(LEVELS_KEY) || "{}");
    return Object.fromEntries(LEVEL_IDS.map((id) => [id, levelStage(saved, id)]));
  } catch {
    return Object.fromEntries(LEVEL_IDS.map((id) => [id, "locked"]));
  }
}

export function saveLevelStages(stages) {
  try {
    localStorage.setItem(LEVELS_KEY, JSON.stringify(stages));
  } catch {
    // Progress still holds for this visit.
  }
}

export function restoreEnding() {
  try {
    const saved = localStorage.getItem(ENDING_KEY);
    return ENDING_STAGES.includes(saved) ? saved : "locked";
  } catch {
    return "locked";
  }
}

export function saveEnding(stage) {
  try {
    localStorage.setItem(ENDING_KEY, stage);
  } catch {
    // Progress still holds for this visit.
  }
}
