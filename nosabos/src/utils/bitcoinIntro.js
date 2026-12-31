import { useSyncExternalStore } from "react";
import { bitcoinRecipientName } from "../constants/bitcoinRecipients.js";
import { appSurface, trackEvent } from "./appEvents.js";

// The Bitcoin intro is shown once per account, across the language app and
// NahuaStory. The user document keeps users/{npub}.bitcoinIntro, and this
// device remembers it too, so finishing it in one place hides it everywhere
// at once.
const STORAGE_KEY = "bitcoin-intro-seen";
const listeners = new Set();
let revision = 0;

const storageKey = (npub) => `${STORAGE_KEY}:${npub || "guest"}`;

function seenOnDevice(npub) {
  try {
    return localStorage.getItem(storageKey(npub)) === "1";
  } catch {
    return false;
  }
}

// Whether a user document says the account has seen it (also NahuaStory's
// earlier flag in its own map).
export function seenInDocument(userDocument) {
  return (
    userDocument?.bitcoinIntro?.completed === true ||
    userDocument?.nahuaStory?.bitcoinIntro?.completed === true
  );
}

// This device now knows the account has seen it.
export function rememberBitcoinIntro(npub) {
  try {
    localStorage.setItem(storageKey(npub), "1");
  } catch {
    // The account's own flag still holds.
  }
  revision += 1;
  for (const listener of listeners) listener();
}

export function countBitcoinRecipient(npub) {
  trackEvent("bitcoin_recipient_chosen", {
    recipient: bitcoinRecipientName(npub),
    surface: appSurface(),
  });
}

// Finishing the last step: remembered here and on the account. source names
// the app it was finished in.
export function markBitcoinIntroSeen(npub, source) {
  rememberBitcoinIntro(npub);
  trackEvent("bitcoin_intro_completed", { surface: appSurface() });
  if (!npub) return;
  void Promise.all([
    import("firebase/firestore"),
    import("../firebaseResources/firebaseResources"),
  ])
    .then(([{ doc, setDoc }, { database }]) =>
      setDoc(
        doc(database, "users", npub),
        {
          local_npub: npub,
          bitcoinIntro: { completed: true, completedAt: new Date().toISOString(), source },
        },
        { merge: true },
      ),
    )
    .catch((error) => console.warn("Could not record the Bitcoin intro", error));
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getRevision = () => revision;

// Whether this account has seen the intro, on this device or per its user
// document (documentSeen).
export function useBitcoinIntroSeen(npub, documentSeen = false) {
  useSyncExternalStore(subscribe, getRevision, getRevision);
  return documentSeen || seenOnDevice(npub);
}
