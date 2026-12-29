// One Gemini connection kept waiting for the next line, so a tap only waits for
// Gemini to start speaking. Nothing is sent on it until a line uses it: Google
// bills tokens, not waiting time.
//
// Gemini fixes the voice and instructions when a connection opens, so a waiting
// one only suits lines with the same setup.
const WAIT_MS = 90 * 1000; // Google hangs up after 120 s without a message.
const CONNECT_MS = 5 * 1000; // Still connecting after this: don't count on it.
const RETRY_MS = 30 * 1000;

export function createSpareConnection({ connect }) {
  let spare = null;

  const usable = (line) =>
    !line.failed &&
    Date.now() < line.until &&
    (line.connected ? line.connected.isOpen() : Date.now() < line.startedAt + CONNECT_MS);

  // A connection of the caller's own. line.controller.abort() hangs up.
  const start = (setup) => {
    const controller = new AbortController();
    const line = {
      key: JSON.stringify(setup),
      controller,
      connecting: connect({ ...setup, signal: controller.signal }),
      connected: null,
      failed: false,
      startedAt: Date.now(),
      until: Date.now() + WAIT_MS,
      timer: null,
    };
    line.connecting.then(
      (connected) => { line.connected = connected; },
      () => { line.failed = true; },
    );
    return line;
  };

  const close = () => {
    clearTimeout(spare?.timer);
    spare?.controller.abort();
    spare = null;
  };

  // Leaves a connection waiting for the rest of its time.
  const keep = (line) => {
    close();
    spare = line;
    line.timer = setTimeout(() => { if (spare === line) close(); }, line.until - Date.now());
  };

  // Makes sure one is waiting. A failed one stays as a marker for a while, so
  // a bad network isn't retried on every tap.
  const open = (setup) => {
    if (spare?.key === JSON.stringify(setup)) {
      if (usable(spare)) return;
      if (spare.failed && Date.now() < spare.startedAt + RETRY_MS) return;
    }
    keep(start(setup));
  };

  // The waiting connection, now the caller's, or null.
  const take = (setup) => {
    if (spare?.key !== JSON.stringify(setup) || !usable(spare)) return null;
    const line = spare;
    spare = null;
    clearTimeout(line.timer);
    return line;
  };

  return { start, open, take, keep, close };
}
