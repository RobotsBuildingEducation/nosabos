// Films the course's own screens (embedded-sunset's /school) with taps and
// typing, into a folder of JPEGs. Always the whole screen: a camera that closed
// in on the code cut words off at the panel's edges.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openStudio } from "./studio.mjs";
import { frameFor } from "./shapes.mjs";

const FRAME = 1000 / 30;

// A fingertip that shrinks onto the glass and leaves a ring behind.
const FINGER = `(() => {
  const css = document.createElement("style");
  css.textContent = ".lp-tools-tab{display:none!important}";
  document.head.append(css);
  const dot = document.createElement("div");
  dot.style.cssText = "position:fixed;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;z-index:2147483647;pointer-events:none;opacity:0;box-sizing:border-box";
  document.documentElement.append(dot);
  window.__finger = (x, y, down, ring) => {
    const size = ring ? 0.8 + ring * 1.1 : 1.5 - down * 0.7;
    dot.style.transform = "translate(" + x + "px," + y + "px) scale(" + size + ")";
    dot.style.opacity = ring ? 1 - ring : Math.min(1, down * 1.6);
    dot.style.background = ring ? "transparent" : "rgba(255,255,255,.72)";
    dot.style.border = "3px solid rgba(36,28,56,.92)";
  };
})()`;

const LOOP = "for (let i = 1; i <= 3; i++) {\n  placeRung(i);\n}";

const scenes = {
  // Helo asks how many roof sheets the code makes. Read it, tap 3, answer.
  trace: {
    question: 6,
    async play(app) {
      await app.skip(500);
      await app.hold(1.1, 1.75);
      await app.tap("Start|Empezar");
      // The easel rolls in; hurry past the moment it's still blank.
      await app.until(find("3", true), 2, 2);
      await app.hold(1.25);
      await app.tap("3", { exact: true });
      await app.hold(0.45);
      await app.tap("Answer|Responder");
      await app.hold(0.85);
    },
  },
  // Three repeated lines become a loop.
  type: {
    question: 16,
    async play(app) {
      await app.ready(2600);
      await app.click("Start|Empezar");
      await app.ready(2600);
      await app.hold(0.5);
      await app.type(LOOP, 1.4);
      await app.hold(0.25);
      await app.tap("Answer|Responder", { solve: LOOP });
      await app.hold(0.75);
    },
  },
};

// A visible control by its label.
function find(label, exact = false) {
  return `(() => {
    const names = ${JSON.stringify(label)}.split("|");
    const all = [...document.querySelectorAll("button, [role=button], [role=radio], label")].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < innerHeight;
    });
    const text = (el) => (el.innerText || "").replace(/\\s+/g, " ").trim();
    return all.find((el) => ${exact} ? names.some((n) => text(el).replace(/^[A-D] /, "") === n) : names.some((n) => text(el).startsWith(n)));
  })()`;
}

// Where some elements' words are, without the empty space around them.
const wordsIn = (elements) => `(() => {
  const range = document.createRange();
  const boxes = ${elements}.filter(Boolean).flatMap((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), found = [];
    while (walker.nextNode()) if (walker.currentNode.data.trim()) { range.selectNodeContents(walker.currentNode); found.push(...range.getClientRects()); }
    return found;
  });
  if (!boxes.length) return null;
  const left = Math.min(...boxes.map((b) => b.left)), top = Math.min(...boxes.map((b) => b.top));
  return new DOMRect(left, top, Math.max(...boxes.map((b) => b.right)) - left, Math.max(...boxes.map((b) => b.bottom)) - top);
})()`;
const textOf = (element) => wordsIn(`[${element}]`);

export async function filmApp({ origin, scene, out, width, height, outWidth, outHeight, language = "en", every = 1 }) {
  const { question, play } = scenes[scene];
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const studio = await openStudio({
    width, height, scale: outWidth / width, mobile: true, quiet: true,
    storage: { userLanguage: language },
  });
  let n = 0;
  let finger = null;
  const shoot = async (rate = 1) => {
    if (finger) {
      const { x, y } = finger;
      const { down, ring } = finger.next();
      await studio.evaluate(`__finger(${x}, ${y}, ${down}, ${ring})`);
      if (ring >= 1) finger = null;
    }
    await studio.step(FRAME * rate);
    if (n % every === 0) await studio.shoot(path.join(out, `${String(n).padStart(5, "0")}.jpg`), 90);
    n += 1;
  };
  const where = async (label, exact) => {
    const at = await studio.evaluate(`(() => { const el = ${find(label, exact)}; if (!el) return null; const r = el.getBoundingClientRect(); const words = ${textOf("el")}; return ${Boolean(exact)} ? { x: Math.min(r.right - 24, words.right + 30), y: r.top + r.height / 2 } : { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    if (!at) {
      const seen = await studio.evaluate(`[...document.querySelectorAll("button")].map((b) => b.innerText.trim()).join(" | ")`);
      throw new Error(`No control named ${label}. On screen: ${seen}`);
    }
    return at;
  };
  const press = async ({ x, y }) => {
    for (const type of ["mousePressed", "mouseReleased"])
      await studio.call("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
  };
  const app = {
    ready: (ms) => studio.run(ms, 40),
    skip: (ms) => studio.run(ms, 40),
    async hold(seconds, rate = 1) {
      for (let i = 0; i < Math.round(seconds * 30); i++) await shoot(rate);
    },
    // Films until something is true, for at most `seconds`.
    async until(expression, seconds, rate = 1) {
      for (let i = 0; i < seconds * 30; i++) {
        if (await studio.evaluate(`Boolean(${expression})`)) return;
        await shoot(rate);
      }
    },
    click: async (label) => press(await where(label)),
    async tap(label, { exact = false, solve = "" } = {}) {
      const at = await where(label, exact);
      let i = 0;
      finger = { ...at, next: () => { i += 1; return i <= 7 ? { down: i / 7, ring: 0 } : { down: 1, ring: Math.min(1, (i - 7) / 9) }; } };
      for (let k = 0; k < 7; k++) await shoot();
      // Typed answers go to the course's tutor. The preview passes the
      // authored answer without one, so what was typed becomes that answer.
      if (solve) await studio.evaluate(`import("/src/utility/content.jsx").then(({ steps }) => { steps[${JSON.stringify(language)}][${question}].question.answer = ${JSON.stringify(solve)}; __solve(); return true; })`);
      else await press(at);
    },
    // Replaces the starter code, a few characters per frame.
    async type(text, seconds) {
      const editor = await studio.evaluate(`(() => {
        const area = [...document.querySelectorAll("textarea, .cm-content, [contenteditable=true]")].find((el) => el.getBoundingClientRect().width > 100);
        if (!area) return null;
        area.focus();
        area.select?.();
        return area.tagName + "." + area.className;
      })()`);
      if (!editor) throw new Error("No code editor on screen.");
      for (let k = 0; k < 6; k++) await shoot();
      const frames = Math.round(seconds * 30);
      let sent = 0;
      for (let i = 1; i <= frames; i++) {
        const upTo = Math.round((text.length * i) / frames);
        if (upTo > sent) await studio.call("Input.insertText", { text: text.slice(sent, upTo) });
        sent = upTo;
        await shoot();
      }
    },
  };
  try {
    await studio.goto(`${origin}/school?q=${question}&note=off`);
    await studio.until("window.__school");
    await studio.evaluate(FINGER);
    // The card that follows an answer loads on demand, slower than the film's
    // held clock runs. Have it ready.
    await studio.evaluate('import("/src/components/ConversationReview/ConversationReview.jsx").then(() => true)');
    const lettered = await studio.evaluate(`Promise.all([400, 500, 700].map((weight) => document.fonts.load(weight + ' 16px "Rubik"')))
      .then((sets) => sets.every((faces) => faces.length), () => false)`);
    if (!lettered) throw new Error("The app's font didn't load.");
    await play(app);
    return n;
  } finally {
    studio.close();
  }
}

// node film-app.mjs <scene> <out> [phone|tablet|desktop] [every] [en|es]
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [scene, out, shape = "desktop", every = "1", language = "en"] = process.argv.slice(2);
  const began = Date.now();
  const frames = await filmApp({ origin: process.env.ORIGIN || "http://localhost:4445", scene, out, language, every: Number(every), ...frameFor(shape) });
  console.log(scene, shape, language, frames, "frames", ((Date.now() - began) / 1000).toFixed(1) + "s");
}
