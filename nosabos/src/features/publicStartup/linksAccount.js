// /links quietly prepares an account, and the app is on the same site, so the app
// would open already signed in and skip its landing page. Opening it from /links
// sets that account aside first. "Create account" on the landing page picks it up
// again, so nobody ends up with two, and nobody has to copy a key to get in.
const SET_ASIDE_KEY = "links:account";

// Whether this browser's account has already been set up in the app (App.jsx
// saves this when onboarding is done). It opens signed in.
export function isSetUpInApp(storage = localStorage) {
  const npub = storage.getItem("local_npub");
  return Boolean(npub && storage.getItem(`onboardingCompleted:${npub}`));
}

export function signOutForApp(storage = localStorage) {
  const nsec = storage.getItem("local_nsec");
  const npub = storage.getItem("local_npub");
  if (!npub || !nsec?.startsWith("nsec1")) return false;
  storage.setItem(SET_ASIDE_KEY, JSON.stringify({ nsec, npub }));
  for (const key of ["local_nsec", "local_npub", "uniqueId"])
    storage.removeItem(key);
  try {
    // It may have been used on another page since, so it is no longer brand new.
    sessionStorage.removeItem("new_registration_npub");
  } catch {
    // No session storage: nothing to forget.
  }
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
