import { doc, getDoc, setDoc } from "firebase/firestore";
import { database } from "../../firebaseResources/firebaseResources.js";

// NahuaStory keeps its own map on the shared user document, so the other
// apps on the account (and their onboarding) are left as they are.
const userDocument = (npub) => doc(database, "users", npub);

// The story map, plus what NahuaStory shares with the main app: the
// account's Nahuatl XP and the Bitcoin recipient it picked.
export async function readNahuaStory(npub) {
  const snapshot = await getDoc(userDocument(npub));
  if (!snapshot.exists()) return { story: null, xp: 0, identity: "" };
  const xp = Number(snapshot.get("progress.languageXp.nah"));
  const identity = snapshot.get("identity");
  return {
    story: snapshot.get("nahuaStory") || null,
    xp: Number.isFinite(xp) ? Math.max(0, xp) : 0,
    identity: typeof identity === "string" ? identity.trim() : "",
  };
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
