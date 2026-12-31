// The few moments worth counting, sent to Google Analytics. Each one answers a
// question about the app: where people stop, what they come back for, and when
// voice fails them. Add one only if its number would change a decision.
//
// Only the fields listed here are ever sent. Never add names, account keys, or
// anything a learner said or wrote.
export const APP_EVENTS = Object.freeze({
  // source: "invite", "links", "own_key" (signed in with a key they had) or "direct"
  account_created: ["source", "supportLang"],
  onboarding_completed: ["supportLang", "targetLang"],
  // The first task an account ever finishes, in Today's Focus or not.
  first_activity_completed: ["targetLang"],
  // One task of Today's Focus, opened and then finished. Once a day each.
  // step 2 of total 3 = the second one that day.
  focus_task_started: ["mode", "targetLang", "step", "total"],
  focus_task_completed: ["mode", "targetLang", "step", "total"],
  // All of Today's Focus. Once per day and language.
  focus_completed: ["targetLang", "total"],
  paywall_viewed: [],
  // via: "connect" (link Patreon) or "checkout" (Patreon's payment page)
  membership_tapped: ["via", "surface"],
  membership_confirmed: ["via"],
  // problem: mic_blocked, mic_notFound, mic_busy, mic_unsupported, mic_silent,
  // connect_failed, dropped (the call closed by itself) or call_error
  voice_problem: ["problem", "surface"],
  // Sent each time a call hangs up or pauses, with how long it was open.
  voice_call_ended: ["surface", "targetLang", "seconds"],

  // Bitcoin, in order: from learning about it to sending it. Never the balance,
  // an invoice, or whose wallet it is. recipient is a name from our own list.
  bitcoin_intro_completed: ["surface"],
  bitcoin_recipient_chosen: ["recipient", "surface"],
  bitcoin_wallet_created: ["surface"],
  // An invoice was made, then it was paid and the sats arrived.
  bitcoin_deposit_started: ["sats", "surface"],
  bitcoin_deposit_completed: ["sats", "surface"],
  // One per send. Learners send 1 sat each time they earn XP.
  bitcoin_sent: ["sats", "recipient", "surface"],
  // The last sat was sent, so giving stops until they add more.
  bitcoin_ran_out: ["surface"],
});

// Which app on this site a shared feature was used in.
export function appSurface() {
  const path = typeof window === "undefined" ? "" : window.location?.pathname || "";
  if (path.startsWith("/nahuatl")) return "nahuastory";
  if (path.startsWith("/links")) return "links";
  return "piyali";
}

const MAX_TEXT_LENGTH = 40;

// Keeps the listed fields only, as short text or numbers.
export function cleanEventFields(name, fields = {}) {
  const clean = {};
  for (const key of APP_EVENTS[name] || []) {
    const value = fields[key];
    if (typeof value === "number" && Number.isFinite(value)) clean[key] = value;
    else if (typeof value === "string" && value)
      clean[key] = value.slice(0, MAX_TEXT_LENGTH);
  }
  return clean;
}

const isLocalhost = () =>
  ["localhost", "127.0.0.1", "[::1]"].includes(window.location?.hostname);

export function trackEvent(name, fields) {
  if (typeof window === "undefined" || !APP_EVENTS[name]) return;
  const clean = cleanEventFields(name, fields);
  // Our own testing must not count. The console shows what would be sent.
  if (isLocalhost()) {
    console.info("[app-event]", name, clean);
    return;
  }
  // Loaded on demand, so pages without Firebase stay without it.
  void import("../firebaseResources/firebaseResources.js")
    .then((module) => module.logAnalyticsEventWhenIdle(name, clean))
    .catch(() => {
      /* Counting never gets in the way of the app. */
    });
}

const sentKeys = new Set();

// For moments that can be noticed more than once. Lasts for this visit, or for
// good on this device with { forever: true }.
export function trackEventOnce(key, name, fields, { forever = false } = {}) {
  if (typeof window === "undefined" || sentKeys.has(key)) return;
  sentKeys.add(key);
  try {
    const storage = forever ? window.localStorage : window.sessionStorage;
    if (storage.getItem(`appEvent:${key}`)) return;
    storage.setItem(`appEvent:${key}`, "1");
  } catch {
    /* No storage: the set above still covers this page. */
  }
  trackEvent(name, fields);
}

const TODAY_KEY = "appEvents:today";

// Once per day on this device, however often the app is reopened. Only the
// current day is kept.
export function trackEventOncePerDay(key, day, name, fields) {
  if (typeof window === "undefined") return;
  try {
    const saved = JSON.parse(localStorage.getItem(TODAY_KEY));
    const keys = saved?.day === day ? saved.keys : [];
    if (keys.includes(key)) return;
    localStorage.setItem(TODAY_KEY, JSON.stringify({ day, keys: [...keys, key] }));
  } catch {
    trackEventOnce(`${day}:${key}`, name, fields);
    return;
  }
  trackEvent(name, fields);
}

/* Where a new account came from */

const FROM_LINKS_KEY = "account_from_links";

export function rememberAccountFromLinks(npub) {
  try {
    sessionStorage.setItem(FROM_LINKS_KEY, npub);
  } catch {
    /* It will count as "direct". */
  }
}

export function newAccountSource(npub, { hasInvite, usedOwnKey } = {}) {
  if (hasInvite) return "invite";
  try {
    if (sessionStorage.getItem(FROM_LINKS_KEY) === npub) return "links";
  } catch {
    /* No session storage. */
  }
  return usedOwnKey ? "own_key" : "direct";
}

/* Memberships. Patreon is another site, so remember the tap until the answer. */

const MEMBERSHIP_TAP_KEY = "membershipTap";
const MEMBERSHIP_TAP_DAYS = 30;

export function rememberMembershipTap(npub, via, now = Date.now()) {
  try {
    localStorage.setItem(
      MEMBERSHIP_TAP_KEY,
      JSON.stringify({ npub, via, at: now }),
    );
  } catch {
    /* The tap still counts, only its result will not. */
  }
}

// Connecting Patreon without a membership leads on to the payment page. The
// account may not be loaded at that point, so this only updates the tap.
export function rememberMembershipCheckout() {
  try {
    const tap = JSON.parse(localStorage.getItem(MEMBERSHIP_TAP_KEY));
    if (tap) rememberMembershipTap(tap.npub, "checkout", tap.at);
  } catch {
    /* It will count as "connect". */
  }
}

// How this account got here if it tapped a membership button lately, else null.
// Every start of the app confirms members again, so a tap answers only once.
export function takeMembershipTap(npub, now = Date.now()) {
  try {
    const tap = JSON.parse(localStorage.getItem(MEMBERSHIP_TAP_KEY));
    if (!tap || tap.npub !== npub) return null;
    localStorage.removeItem(MEMBERSHIP_TAP_KEY);
    const age = now - tap.at;
    return age < MEMBERSHIP_TAP_DAYS * 24 * 60 * 60 * 1000 ? tap.via : null;
  } catch {
    return null;
  }
}

export function trackMembershipTap(npub, via, surface) {
  rememberMembershipTap(npub, via);
  trackEvent("membership_tapped", { via, surface });
}

export function trackMembershipConfirmed(npub) {
  const via = takeMembershipTap(npub);
  if (via) trackEvent("membership_confirmed", { via });
}
