// NahuaStory has its own XP, kept on the account apart from the main app's,
// so playing never counts toward the app's levels, goals or subscription.
// 100 XP per level.
const XP_KEY = "nahuatl-village:story-xp";
const OLD_XP_KEY = "nahuatl-village:xp";
export const XP_PER_LEVEL = 100;

// Each quest pays once, when it's finished: a random 50–100 XP, rolled at
// the moment it's paid. The receipt is "<quest>:learned".
export const QUEST_XP_MIN = 50;
export const QUEST_XP_MAX = 100;
const FINISHED = "learned";

export function rollQuestXp() {
  return QUEST_XP_MIN + Math.floor(Math.random() * (QUEST_XP_MAX - QUEST_XP_MIN + 1));
}

// What a quest at stage has earned: { "omitl:learned": 73 } once it's
// finished, otherwise nothing.
export function questReward(questKey, stage) {
  return stage === FINISHED ? { [`${questKey}:${FINISHED}`]: rollQuestXp() } : {};
}

export function levelOf(xp) {
  const total = Math.max(0, Math.floor(Number(xp) || 0));
  return { total, level: Math.floor(total / XP_PER_LEVEL) + 1, progress: total % XP_PER_LEVEL };
}

// The last XP seen on this device, so the bar paints before the account loads.
export function restoreVillageXp(npub) {
  try {
    const saved = JSON.parse(localStorage.getItem(XP_KEY) || "null");
    return npub && saved?.npub === npub ? Math.max(0, Number(saved.xp) || 0) : 0;
  } catch {
    return 0;
  }
}

export function saveVillageXp(npub, xp) {
  if (!npub) return;
  try {
    localStorage.removeItem(OLD_XP_KEY);
    localStorage.setItem(XP_KEY, JSON.stringify({ npub, xp }));
  } catch {
    // The bar catches up when the account loads.
  }
}

let storeModule;
const loadStore = () => storeModule ||= import("./villageAccountStore.js").catch((error) => {
  storeModule = null;
  throw error;
});

// The receipt per step keeps a replayed step (another device, a cleared
// cache) from paying twice. Resolves to { xp, duplicate }.
export async function awardVillageXp(npub, amount, step) {
  const { awardStoryXp } = await loadStore();
  const { xp, paid } = await awardStoryXp(npub, { [step]: amount });
  return { xp, duplicate: !paid.length };
}

// Pays any step already reached that the account has no receipt for (one
// reached before joining, or before NahuaStory had its own XP). Resolves to
// the account's XP.
export async function settleVillageXp(npub, steps) {
  const { awardStoryXp } = await loadStore();
  return (await awardStoryXp(npub, steps)).xp;
}
