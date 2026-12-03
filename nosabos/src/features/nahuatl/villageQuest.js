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
