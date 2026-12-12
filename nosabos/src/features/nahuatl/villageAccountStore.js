import { doc, getDoc, runTransaction, setDoc } from "firebase/firestore";
import { database } from "../../firebaseResources/firebaseResources.js";

// NahuaStory keeps its own map on the shared user document, so the other
// apps on the account (and their onboarding) are left as they are.
const userDocument = (npub) => doc(database, "users", npub);

const storyXp = (story) => {
  const xp = Number(story?.xp);
  return Number.isFinite(xp) ? Math.max(0, xp) : 0;
};

// The story map (with NahuaStory's own XP, apart from the main app's), plus
// what it shares with the main app: the Bitcoin recipient it picked, and
// whether it has seen the Bitcoin intro.
export async function readNahuaStory(npub) {
  const snapshot = await getDoc(userDocument(npub));
  if (!snapshot.exists()) return { story: null, xp: 0, identity: "", bitcoinIntro: null };
  const story = snapshot.get("nahuaStory") || null;
  const identity = snapshot.get("identity");
  return {
    story,
    xp: storyXp(story),
    identity: typeof identity === "string" ? identity.trim() : "",
    bitcoinIntro: snapshot.get("bitcoinIntro") || null,
  };
}

// Pays each step's XP once ({ step: amount }), into nahuaStory.xp with a
// receipt per step in nahuaStory.xpReceipts. The main app's XP (and its
// subscription threshold) never sees it. Resolves to the account's XP and the
// steps this call paid.
export function awardStoryXp(npub, steps) {
  const ref = userDocument(npub);
  return runTransaction(database, async (tx) => {
    const snapshot = await tx.get(ref);
    const story = (snapshot.exists() && snapshot.get("nahuaStory")) || {};
    const receipts = story.xpReceipts || {};
    const due = Object.entries(steps).filter(([step, amount]) => !receipts[step] && amount > 0);
    const before = storyXp(story);
    if (!due.length) return { xp: before, paid: [] };
    const now = new Date().toISOString();
    const xp = due.reduce((total, [, amount]) => total + amount, before);
    tx.set(ref, {
      local_npub: npub,
      nahuaStory: { xp, xpReceipts: Object.fromEntries(due.map(([step]) => [step, now])) },
    }, { merge: true });
    return { xp, paid: due.map(([step]) => step) };
  });
}

export function saveNahuaStory(npub, fields) {
  return setDoc(userDocument(npub), { local_npub: npub, nahuaStory: fields }, { merge: true });
}

export function saveWalletCreated(npub) {
  return setDoc(userDocument(npub), { local_npub: npub, createdWallet: true }, { merge: true });
}

export function saveIdentity(npub, identity) {
  return setDoc(userDocument(npub), { local_npub: npub, identity }, { merge: true });
}
