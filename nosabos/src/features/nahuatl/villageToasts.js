// The village's own toasts. Shared hooks call villageToast() the way they'd
// call Chakra's toast(), and the open codex page shows them: a page is a
// modal <dialog> in the top layer, so a toast outside it would sit under the
// backdrop. With no page open, the village itself shows them.
const MAX_TOASTS = 3;
const SETTLE_MS = 400;
const LEAVE_MS = 180;
// A toast with less than this left when a realm title comes up just goes.
const KEEP_MS = 1500;

// On phones the toasts drop under the HUD row, onto the realm title's spot,
// so while a title is up they wait.
export const TOASTS_ON_BANNER = "(max-width: 1140px)";

let toasts = [];
let pages = 0;
let nextId = 1;
let snapshot = { toasts, pages };
// Held for a realm title: the toasts waiting for it to go, in order.
let held = 0;
let waiting = [];
const listeners = new Set();
const timers = new Map();

function emit() {
  snapshot = { toasts, pages };
  for (const listener of listeners) listener();
}

function update(id, fields) {
  toasts = toasts.map((toast) => (toast.id === id ? { ...toast, ...fields } : toast));
  emit();
}

function clearTimers(id) {
  for (const timer of timers.get(id) || []) window.clearTimeout(timer);
  timers.delete(id);
}

// `elapsed`: how long it was already up before stepping aside for a title,
// so its fuse picks up where it left off.
function show({ id, title, description, status, duration, elapsed = 0 }) {
  toasts = toasts.filter((toast) => toast.id !== id);
  for (const old of toasts.slice(0, Math.max(0, toasts.length - MAX_TOASTS + 1))) clearTimers(old.id);
  toasts = [...toasts.slice(-(MAX_TOASTS - 1)), {
    id, title, description, status, duration, born: Date.now() - elapsed,
    settled: false, leaving: false,
  }];
  emit();
  const own = [window.setTimeout(() => update(id, { settled: true }), SETTLE_MS)];
  if (duration !== null) own.push(window.setTimeout(() => dismissToast(id), duration - elapsed));
  timers.set(id, own);
}

export function subscribeToasts(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function toastSnapshot() {
  return snapshot;
}

// Takes Chakra's toast options: title, description, status and duration.
export function villageToast({ title, description, status = "info", duration = 3000 } = {}) {
  const toast = { id: nextId++, title, description, status, duration: duration ?? null };
  if (held) waiting.push(toast);
  else show(toast);
  return toast.id;
}

export function dismissToast(id) {
  if (waiting.some((toast) => toast.id === id)) {
    waiting = waiting.filter((toast) => toast.id !== id);
    return;
  }
  if (!toasts.some((toast) => toast.id === id && !toast.leaving)) return;
  clearTimers(id);
  update(id, { leaving: true });
  window.setTimeout(() => {
    toasts = toasts.filter((toast) => !(toast.id === id && toast.leaving));
    emit();
  }, LEAVE_MS);
}

// A realm title has the screen (phones only): new toasts wait, and the ones
// up step aside to come back after it, unless they're nearly done. One that
// only just arrived (a level's first hint, sent on the way in) goes without
// a leaving flash.
export function holdToastsForBanner() {
  held += 1;
  if (held === 1) {
    const now = Date.now();
    // id → "now" (taken off at once) or "leave" (the usual leaving fade).
    const aside = new Map();
    for (const toast of toasts) {
      if (toast.leaving) continue;
      const elapsed = now - toast.born;
      const keep = toast.duration === null || toast.duration - elapsed >= KEEP_MS;
      clearTimers(toast.id);
      if (keep) waiting.push({ ...toast, elapsed });
      aside.set(toast.id, keep && elapsed < SETTLE_MS ? "now" : "leave");
    }
    if (aside.size) {
      toasts = toasts
        .filter((toast) => aside.get(toast.id) !== "now")
        .map((toast) => (aside.get(toast.id) === "leave" ? { ...toast, leaving: true } : toast));
      emit();
      window.setTimeout(() => {
        toasts = toasts.filter((toast) => !(aside.get(toast.id) === "leave" && toast.leaving));
        emit();
      }, LEAVE_MS);
    }
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    held -= 1;
    if (held) return;
    const next = waiting;
    waiting = [];
    for (const toast of next) show(toast);
  };
}

// A codex page takes the toasts while it's open.
export function holdToasts() {
  pages += 1;
  emit();
  return () => {
    pages -= 1;
    emit();
  };
}
