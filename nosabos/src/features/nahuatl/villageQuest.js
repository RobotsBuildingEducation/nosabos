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
