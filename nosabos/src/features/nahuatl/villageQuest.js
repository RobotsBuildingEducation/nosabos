const QUEST_KEY = "nahuatl-village:xochitl-introduction";

export function introductionLine(name) {
  return `Piyali, notoka ${name}!`;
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
