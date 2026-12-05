import { doc, getDoc, setDoc } from "firebase/firestore";
import { database } from "../../firebaseResources/firebaseResources.js";

// NahuaStory keeps its own map on the shared user document, so the other
// apps on the account (and their onboarding) are left as they are.
const userDocument = (npub) => doc(database, "users", npub);

export async function readNahuaStory(npub) {
  const snapshot = await getDoc(userDocument(npub));
  return snapshot.exists() ? snapshot.get("nahuaStory") || null : null;
}

export function saveNahuaStory(npub, fields) {
  return setDoc(userDocument(npub), { local_npub: npub, nahuaStory: fields }, { merge: true });
}
