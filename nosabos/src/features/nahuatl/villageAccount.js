const ACCOUNT_KEY = "nahuatl-village:account";
const QUEST_ORDER = ["locked", "active", "learned"];

// Who joined NahuaStory on this device, and how. The village opens with the
// welcome until the account on this device has joined.
export function restoreVillageAccount() {
  try {
    const saved = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || "null");
    return saved?.npub && saved.npub === localStorage.getItem("local_npub") ? saved : null;
  } catch {
    return null;
  }
}

export function saveVillageAccount(account) {
  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
  } catch {
    // The account still works for this visit.
  }
}

// Progress never moves backwards when a device and an account meet.
export function furthestQuest(a, b, order = QUEST_ORDER) {
  return order[Math.max(order.indexOf(a), order.indexOf(b), 0)];
}

let store;
function loadStore() {
  return store ||= import("./villageAccountStore.js").catch((error) => {
    store = null;
    throw error;
  });
}

export async function readStoryProgress(npub) {
  return (await loadStore()).readNahuaStory(npub);
}

export function saveStoryProgress(npub, fields) {
  void loadStore().then((module) => module.saveNahuaStory(npub, fields))
    .catch((error) => console.warn("Could not save NahuaStory progress", error));
}

// The app records that the account made a wallet; so does the village.
export function saveWalletCreated(npub) {
  void loadStore().then((module) => module.saveWalletCreated(npub))
    .catch((error) => console.warn("Could not record the new wallet", error));
}

// The educator every XP award sends a sat to, shared with the main app.
export function saveBitcoinRecipient(npub, identity) {
  void loadStore().then((module) => module.saveIdentity(npub, identity))
    .catch((error) => console.warn("Could not save the Bitcoin recipient", error));
}
