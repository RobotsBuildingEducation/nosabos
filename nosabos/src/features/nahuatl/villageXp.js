// NahuaStory XP is the account's Nahuatl XP in the main app: the same award,
// the same 100 XP per level.
const XP_KEY = "nahuatl-village:xp";
export const XP_PER_LEVEL = 100;
const XP_LANGUAGE = "nah";

// Each quest step pays out once, the moment it's reached.
export const QUEST_STEP_XP = {
  introduction: { active: 5, learned: 20 },
  omitl: { active: 5, carrying: 10, learned: 20 },
};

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
    localStorage.setItem(XP_KEY, JSON.stringify({ npub, xp }));
  } catch {
    // The bar catches up when the account loads.
  }
}

let xpModule;
const loadXp = () => xpModule ||= import("../../utils/utils.js").catch((error) => {
  xpModule = null;
  throw error;
});

// The receipt key keeps a replayed step (another device, a cleared cache)
// from paying twice.
export async function awardVillageXp(npub, amount, step) {
  const { awardXp } = await loadXp();
  return awardXp(npub, amount, XP_LANGUAGE, { source: "nahuaStory", idempotencyKey: `nahuaStory:${step}` });
}
