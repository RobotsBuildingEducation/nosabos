const QUEST_KEY = "nahuatl-village:xochitl-introduction";

export function introductionLine(name) {
  return `Piyalli, notokaj ${name}!`;
}

export function restoreFirstQuest() {
  try {
    const status = localStorage.getItem(QUEST_KEY);
    return status === "active" || status === "learned" ? status : "locked";
  } catch {
    return "locked";
  }
}

export function saveFirstQuest(status) {
  try {
    localStorage.setItem(QUEST_KEY, status);
  } catch {
    // The quest can still be played in this visit.
  }
}

// The first walk (drag to move, Xochitl, the portal) is done once the dog
// has been through a portal; it's also kept on the account.
const FIRST_WALK_KEY = "nahuatl-village:first-walk";

export function restoreFirstWalkDone() {
  try {
    return localStorage.getItem(FIRST_WALK_KEY) === "done";
  } catch {
    return false;
  }
}

export function saveFirstWalkDone(done = true) {
  try {
    if (done) localStorage.setItem(FIRST_WALK_KEY, "done");
    else localStorage.removeItem(FIRST_WALK_KEY);
  } catch {
    // It just shows again on the next visit.
  }
}

// Only jump to the new thank-you material after seeing the core lesson.
// This is reading progress, separate from quest completion and rewards.
export const BONE_LESSON = ["lines", "blocks", "intransitive", "magnet", "general", "pointer", "warning", "swap"];

export function boneReviewStart(seen) {
  return BONE_LESSON.find((id) => !seen.has(id)) || "thanks";
}

// Quest two: bring Xolotl a bone. It doesn't wait on quest one.
const BONE_KEY = "nahuatl-village:xolotl-bone";
export const BONE_STAGES = ["locked", "active", "carrying", "learned"];

export function restoreBoneQuest() {
  try {
    const status = localStorage.getItem(BONE_KEY);
    return BONE_STAGES.includes(status) ? status : "locked";
  } catch {
    return "locked";
  }
}

export function saveBoneQuest(status) {
  try {
    localStorage.setItem(BONE_KEY, status);
  } catch {
    // The quest can still be played in this visit.
  }
}

// Quest three: gather corn for Abuelo. Three ears lie at the edge of his
// milpa; which ones the dog has picked up is kept on this device.
const CORN_KEY = "nahuatl-village:abuelo-corn";
const EARS_KEY = "nahuatl-village:abuelo-corn-ears";
export const CORN_STAGES = ["locked", "active", "carrying", "learned"];

export function restoreCornQuest() {
  try {
    const status = localStorage.getItem(CORN_KEY);
    return CORN_STAGES.includes(status) ? status : "locked";
  } catch {
    return "locked";
  }
}

export function saveCornQuest(status) {
  try {
    localStorage.setItem(CORN_KEY, status);
  } catch {
    // The quest can still be played in this visit.
  }
}

export function restoreCornEars() {
  try {
    const ears = JSON.parse(localStorage.getItem(EARS_KEY) || "[]");
    return Array.isArray(ears) ? ears.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

export function saveCornEars(ears) {
  try {
    localStorage.setItem(EARS_KEY, JSON.stringify(ears));
  } catch {
    // The ears stay picked up for this visit.
  }
}

// Quest four: Huitzilin's note. Once the first three quests are done,
// Xochitl shows the dog a note her grandmother left her that she can't read.
// Reading it starts the quest; decoding it comes later in the story.
const NOTE_KEY = "nahuatl-village:huitzilin-note";
export const NOTE_STAGES = ["locked", "active", "learned"];

export function restoreNoteQuest() {
  try {
    const status = localStorage.getItem(NOTE_KEY);
    return NOTE_STAGES.includes(status) ? status : "locked";
  } catch {
    return "locked";
  }
}

export function saveNoteQuest(status) {
  try {
    localStorage.setItem(NOTE_KEY, status);
  } catch {
    // The quest can still be played in this visit.
  }
}

// Quest five: follow the hummingbird. It leaves Huitzilin's shawl once her
// note is read, leads the dog down through Itzcuintlan (where it comes
// alive) to Apanohuayan, the river crossing, and to her.
const BIRD_KEY = "nahuatl-village:hummingbird";
export const BIRD_STAGES = ["locked", "active", "awake", "open", "learned"];

export function restoreBirdQuest() {
  try {
    const status = localStorage.getItem(BIRD_KEY);
    return BIRD_STAGES.includes(status) ? status : "locked";
  } catch {
    return "locked";
  }
}

export function saveBirdQuest(status) {
  try {
    localStorage.setItem(BIRD_KEY, status);
  } catch {
    // The quest can still be played in this visit.
  }
}
