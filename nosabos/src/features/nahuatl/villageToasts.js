// The village's own toasts. Shared hooks call villageToast() the way they'd
// call Chakra's toast(), and the open codex page shows them: a page is a
// modal <dialog> in the top layer, so a toast outside it would sit under the
// backdrop. With no page open, the village itself shows them.
const MAX_TOASTS = 3;
const SETTLE_MS = 400;
const LEAVE_MS = 180;

let toasts = [];
let pages = 0;
let nextId = 1;
let snapshot = { toasts, pages };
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

export function subscribeToasts(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function toastSnapshot() {
  return snapshot;
}

// Takes Chakra's toast options: title, description, status and duration.
export function villageToast({ title, description, status = "info", duration = 3000 } = {}) {
  const id = nextId++;
  for (const old of toasts.slice(0, Math.max(0, toasts.length - MAX_TOASTS + 1))) clearTimers(old.id);
  toasts = [...toasts.slice(-(MAX_TOASTS - 1)), {
    id, title, description, status, duration: duration ?? null, born: Date.now(), settled: false, leaving: false,
  }];
  emit();
  const own = [window.setTimeout(() => update(id, { settled: true }), SETTLE_MS)];
  if (duration !== null) own.push(window.setTimeout(() => dismissToast(id), duration));
  timers.set(id, own);
  return id;
}

export function dismissToast(id) {
  if (!toasts.some((toast) => toast.id === id && !toast.leaving)) return;
  clearTimers(id);
  update(id, { leaving: true });
  window.setTimeout(() => {
    toasts = toasts.filter((toast) => toast.id !== id);
    emit();
  }, LEAVE_MS);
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
