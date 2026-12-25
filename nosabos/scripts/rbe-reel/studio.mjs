// A headless Chrome whose clock only moves when it's told to. Timers, rAF,
// performance.now, CSS animations and transitions all follow it, so a page
// films at a steady frame rate no matter how slowly it renders.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const CLOCK = `(() => {
  if (window.__clock) return;
  let now = 0;
  const raf = new Map(); let rafSeq = 1;
  const timers = new Map(); let timerSeq = 1;
  const realTimeout = window.setTimeout.bind(window);
  // The same take every time: shuffled answers land in the same places.
  let seed = 7;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  performance.now = () => now;
  const base = Date.now();
  Date.now = () => base + now;
  window.requestAnimationFrame = (cb) => { const id = rafSeq++; raf.set(id, cb); return id; };
  window.cancelAnimationFrame = (id) => { raf.delete(id); };
  window.setTimeout = (fn, ms = 0, ...a) => { const id = timerSeq++; timers.set(id, { at: now + Math.max(0, +ms || 0), fn: typeof fn === "function" ? fn : () => {}, a }); return id; };
  window.clearTimeout = (id) => { timers.delete(id); };
  window.setInterval = (fn, ms = 0, ...a) => { const id = timerSeq++; const every = Math.max(1, +ms || 0); timers.set(id, { at: now + every, fn, a, every }); return id; };
  window.clearInterval = window.clearTimeout;
  // Framer Motion hands fades to the browser's animation engine, which runs on
  // real time. It looks for animate() on Element itself; moved up to Node the
  // method still works, and the fades run on this clock.
  Node.prototype.animate = Element.prototype.animate;
  delete Element.prototype.animate;
  const flush = () => new Promise((resolve) => { const c = new MessageChannel(); c.port1.onmessage = () => resolve(); c.port2.postMessage(0); });
  // CSS animations and transitions run on the document's own timeline.
  // Hold each one and move it by hand, from the moment it's first seen: the
  // time it carries mixes that timeline with this clock.
  const held = new WeakMap();
  const animate = () => {
    for (const a of document.getAnimations?.() ?? []) {
      try {
        if (!held.has(a)) { a.pause(); held.set(a, now); }
        const start = held.get(a);
        if (start === null) continue;
        const end = a.effect?.getComputedTiming?.().endTime ?? Infinity;
        const t = now - start;
        if (Number.isFinite(end) && t >= end) { held.set(a, null); a.finish(); }
        else a.currentTime = t;
      } catch { held.set(a, null); }
    }
  };
  window.__clock = {
    get now() { return now; },
    realTimeout,
    async step(ms) {
      const target = now + ms;
      for (let guard = 0; guard < 5000; guard++) {
        let next = null;
        for (const entry of timers) if (entry[1].at <= target && (!next || entry[1].at < next[1].at)) next = entry;
        if (!next) break;
        const [id, t] = next;
        now = Math.max(now, t.at);
        if (t.every) t.at += t.every; else timers.delete(id);
        try { t.fn(...t.a); } catch (e) { console.error(e); }
        await flush();
      }
      now = target;
      const cbs = [...raf.values()]; raf.clear();
      for (const cb of cbs) { try { cb(now); } catch (e) { console.error(e); } }
      await flush();
      await flush();
      animate();
      await flush();
      return now;
    },
  };
})();`;

export async function openStudio({ width, height, scale = 1, mobile = false, storage = {}, page = null, quiet = false }) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "rbe-reel-chrome-"));
  const proc = spawn(process.env.CHROME || CHROME, [
    "--headless=new",
    "--remote-debugging-pipe",
    `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`,
    "--hide-scrollbars",
    "--mute-audio",
    "--no-first-run",
    "--no-default-browser-check",
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"] });
  proc.stderr.on("data", () => {});
  // A crash mustn't leave a browser running.
  const abandon = () => proc.kill();
  process.once("exit", abandon);
  proc.once("exit", () => process.off("exit", abandon));

  let seq = 0;
  const pending = new Map();
  const listeners = [];
  let buffer = "";
  proc.stdio[4].on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    let end;
    while ((end = buffer.indexOf("\0")) >= 0) {
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      if (message.id && pending.has(message.id)) {
        const { resolve, reject } = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
      } else listeners.forEach((fn) => fn(message));
    }
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      proc.stdio[3].write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + "\0");
    });

  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  listeners.push((message) => {
    if (message.sessionId !== sessionId) return;
    if (message.method === "Fetch.requestPaused") {
      call("Fetch.fulfillRequest", {
        requestId: message.params.requestId,
        responseCode: 200,
        responseHeaders: [{ name: "Content-Type", value: "text/html; charset=utf-8" }],
        body: Buffer.from(page.html).toString("base64"),
      });
    } else if (quiet) {
      // Skip the page's own noise.
    } else if (message.method === "Runtime.exceptionThrown") {
      console.error("page error:", (message.params.exceptionDetails?.exception?.description || message.params.exceptionDetails?.text || "").slice(0, 600));
    } else if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      console.error("console:", message.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
    }
  });
  await call("Runtime.enable");
  await call("Page.enable");
  await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile });
  if (page) await call("Fetch.enable", { patterns: [{ urlPattern: `${page.url}*` }] });
  const seed = Object.entries(storage)
    .map(([key, value]) => `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(value)});`)
    .join("");
  await call("Page.addScriptToEvaluateOnNewDocument", {
    source: `${CLOCK};try{${seed}}catch{}`,
  });

  const studio = {
    call,
    async evaluate(expression) {
      const result = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    },
    goto: (url) => call("Page.navigate", { url }),
    step: (ms) => studio.evaluate(`__clock.step(${ms})`),
    async run(ms, dt = 1000 / 30) {
      for (let t = 0; t < ms - 0.01; t += dt) await studio.step(dt);
    },
    // Real time passes (modules load, fonts arrive) while the clock creeps.
    async until(expression, { tries = 900, ms = 8 } = {}) {
      for (let i = 0; i < tries; i++) {
        if (await studio.evaluate(`Boolean(window.__clock) && Boolean(${expression})`).catch(() => false)) return;
        await studio.evaluate(`window.__clock ? __clock.step(${ms}) : 0`).catch(() => 0);
        await new Promise((resolve) => setTimeout(resolve, 60));
      }
      throw new Error(`Never happened: ${expression}`);
    },
    async shoot(file, quality = 94) {
      const { data } = await call("Page.captureScreenshot", { format: "jpeg", quality, optimizeForSpeed: false });
      fs.writeFileSync(file, Buffer.from(data, "base64"));
    },
    close() {
      // Chrome writes to its profile until it's gone.
      proc.once("exit", () => {
        try {
          fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
        } catch {
          // It's in the system's temp folder, which clears itself.
        }
      });
      proc.kill();
      // An open pipe to a closed browser would keep Node running.
      for (const pipe of proc.stdio) pipe?.destroy();
    },
  };
  return studio;
}
