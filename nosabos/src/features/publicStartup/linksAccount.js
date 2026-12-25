// /links and the app are one site, so the app would open already signed in.
// People sign in with their secret key instead (the same step as Robots Building
// Education), so opening the app from /links signs this browser out first.
// The account stays set aside for /links, which would otherwise create a second
// one the next time it needs a key.
const SET_ASIDE_KEY = "links:account";

export function signOutForApp(storage = localStorage) {
  const nsec = storage.getItem("local_nsec");
  const npub = storage.getItem("local_npub");
  if (!npub || !nsec?.startsWith("nsec1")) return false;
  storage.setItem(SET_ASIDE_KEY, JSON.stringify({ nsec, npub }));
  for (const key of ["local_nsec", "local_npub", "uniqueId"])
    storage.removeItem(key);
  return true;
}

// Brings that account back, unless someone has signed in since.
export function recallLinksAccount(storage = localStorage) {
  if (storage.getItem("local_nsec")) return null;
  let account = null;
  try {
    account = JSON.parse(storage.getItem(SET_ASIDE_KEY));
  } catch {
    // Unreadable: treat it as absent.
  }
  if (!account?.nsec || !account?.npub) return null;
  storage.setItem("local_nsec", account.nsec);
  storage.setItem("local_npub", account.npub);
  storage.setItem("uniqueId", account.npub);
  storage.removeItem(SET_ASIDE_KEY);
  return account;
}
