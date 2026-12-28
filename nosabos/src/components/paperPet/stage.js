import { cropped, paintParts } from "../RPGGame/paper/sheets";
import { DANCE, PETS, dogHead, ghostBody, robotHead } from "../RPGGame/paper/pets";
import { BITS, REACH, feelings } from "./bits";
import { JIGS, JIG_SECONDS, idle } from "./moves";

// Shows a paper pet on a plain canvas. Its sheets are the same drawings the
// game stands up in 3D: here they are laid one over the other and slide apart
// as it turns, which is what a real stack of paper would do seen from far off.

// How far in front of its body each sheet stands, in drawing units.
const DEPTH = { behind: -42, far: -28, body: 0, near: 24, crown: 34, face: 42, fringe: 64, extra: 74 };
const ORDER = Object.keys(DEPTH);
// `fit` evens out their sizes, so every pet fills its frame as well as the rest.
const CAST = {
  dog: { fit: 1, body: PETS.dog.body.draw, neck: PETS.dog.neck, head: dogHead },
  alien: { fit: 1.1, body: PETS.alien.body.draw },
  ghost: { fit: 1.06, body: ghostBody },
  robot: { fit: 1.02, body: PETS.robot.body.draw, neck: PETS.robot.neck, head: robotHead },
  slime: { fit: 1, body: PETS.slime.body.draw },
  axolotl: { fit: 1.08, body: PETS.axolotl.body.draw },
};
// How much of the world the canvas shows, and how far up it the ground is.
const FRAME = { whole: { view: 590, ground: 0.88 }, close: { view: 500, ground: 0.93 } };
const SHADOW = "#33203c";
const SHARP = 2.5;

// ——— Drawings, painted once and shared by every canvas that shows that pet.
const drawings = new Map(), queue = [], keepers = new Map();
function paint(w, h, below, draw, { res, pen }) {
  const sheets = paintParts(w, h, draw, { below, res, pen, seed: 11, bare: 4 });
  return Object.entries(sheets).map(([name, canvas]) => {
    const { kept, x, y } = cropped(canvas, 4);
    return { name, canvas: kept, x: x - w * 50 * res, y: y - (h - below) * 100 * res };
  });
}
const recipe = {
  body: (type, pose, mood, o) => paint(6.8, 5.4, 0.5, (b) => CAST[type].body(b, pose, mood), o),
  head: (type, pose, mood, o) => { const [view, face, flop] = pose.split("/"); return paint(5.4, 4.6, 0.7, (b) => CAST[type].head(b, view, face, mood, Number(flop)), o); },
  bit: (type, name, mood, o) => paint(2.4, 1.8, 0.9, (b) => b.part("extra", () => BITS[name](b), { shade: 0 }), o),
};
// Gives the drawing if there is one. If not it goes on the list, unless `now`.
function drawing(group, kind, type, pose, mood, o, now) {
  const key = `${group}|${kind}|${pose}`, had = drawings.get(key);
  if (had) return had.sheets;
  const job = { sheets: null, run() { if (!job.sheets) job.sheets = recipe[kind](type, pose, mood, o); } };
  drawings.set(key, job);
  if (now) job.run(); else queue.push(job);
  return job.sheets;
}
function keep(group) {
  keepers.set(group, (keepers.get(group) ?? 0) + 1);
  return () => {
    keepers.set(group, keepers.get(group) - 1);
    // It may well be back in a moment, on the next screen
    setTimeout(() => {
      if (keepers.get(group)) return;
      for (const key of [...drawings.keys()]) if (key.startsWith(`${group}|`)) { queue.splice(0, queue.length, ...queue.filter((j) => j !== drawings.get(key))); drawings.delete(key); }
    }, 12000);
  };
}

// ——— One clock for all of them.
const troupe = new Set();
let ticking = 0;
function tick(now) {
  ticking = 0;
  if (!document.hidden) {
    const until = performance.now() + 7;
    do queue.shift()?.run(); while (queue.length && performance.now() < until);
    for (const actor of troupe) if (actor.seen && now - actor.last > actor.pause) { actor.last = now; actor.show(now / 1000); }
  }
  start();
}
function start() { if (!ticking && (queue.length || [...troupe].some((a) => a.seen))) ticking = requestAnimationFrame(tick); }
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });

let figure, cast;
const scratch = (canvas, side) => { const c = canvas ?? document.createElement("canvas"); if (c.width !== side) c.width = c.height = side; return c; };

// Puts a pet on a canvas and keeps it moving until told to stop.
export function perform(canvas, { type = "ghost", mood = "happy", dance = false, still = false, close = false } = {}) {
  const { fit, neck, head } = CAST[type] ?? CAST.ghost, { view, ground } = close ? FRAME.close : FRAME.whole, ctx = canvas.getContext("2d");
  const calm = still || mood === "dead" || matchMedia("(prefers-reduced-motion: reduce)").matches, bits = close ? [] : feelings(type, mood), jig = dance && JIGS[type];
  let release = null, group = "", o = null, side = 0, began = null, shown = null, stopped = false;

  const measure = () => {
    const wide = canvas.clientWidth || 96, next = Math.max(32, Math.ceil((wide * Math.min(SHARP, Math.max(1.5, devicePixelRatio || 1))) / 16) * 16);
    if (next === side) return false;
    side = next; canvas.width = canvas.height = side;
    // Drawn small, a pet needs a thicker pen
    o = { res: (side / view) * fit, pen: wide < 60 ? 1.55 : wide < 84 ? 1.25 : 1 };
    release?.(); group = [type, mood, side, close, o.pen].join("|"); release = keep(group); shown = null;
    return true;
  };

  const compose = (s) => {
    const beat = (((s / JIG_SECONDS) % 1) + 1) % 1, n = Math.floor(beat * DANCE);
    const pose = jig ? `dance${n}` : `frontStill${calm ? 0 : Math.floor(s * (mood === "stressed" ? 9 : mood === "happy" ? 5 : 3)) % 4}`;
    const wink = !calm && !jig && s % 4.1 < 0.16 ? "blink" : "open", flop = jig ? Math.round(Math.sin((beat - 0.04) * Math.PI * 8) * 2) : 0;
    const first = !shown || calm;
    const body = drawing(group, "body", type, pose, mood, o, first), top = head ? drawing(group, "head", type, `front/${wink}/${flop}`, mood, o, first) : null;
    if (body && (!head || top)) shown = { body, top, neck: neck?.(pose, mood) };
    const move = jig ? jig(beat) : calm ? (type === "ghost" ? { y: 30 } : {}) : idle(type, mood, s);
    return { x: 0, y: 0, turn: 0, lean: 0, ...move };
  };

  const show = (time) => {
    if (stopped) return;
    began ??= time;
    // Held still, it shows exactly the moment asked for
    const s = calm ? time : Math.max(0, time - began), { x, y, turn, lean } = compose(s), k = o.res, X = side / 2, Y = side * ground;
    if (!shown) return;
    const sin = Math.sin(turn), cos = Math.cos(turn), a = Math.cos(lean), b = Math.sin(lean), px = X + x * k, py = Y - y * k;
    const lay = (g, sheets, at = null) => {
      for (const { name, canvas: c, x: u, y: v } of sheets) {
        g.setTransform(a * cos, b * cos, -b, a, px + a * DEPTH[name] * sin * k, py + b * DEPTH[name] * sin * k);
        if (at) { g.translate(at.x * k, at.y * k); g.rotate(at.r); }
        g.drawImage(c, u, v);
      }
    };
    figure = scratch(figure, side); cast = scratch(cast, side);
    const f = figure.getContext("2d"), d = cast.getContext("2d");
    f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, side, side); f.imageSmoothingQuality = "high";
    const all = [...shown.body.map((c) => [c, null]), ...(shown.top ?? []).map((c) => [c, shown.neck])].sort((p, q) => ORDER.indexOf(p[0].name) - ORDER.indexOf(q[0].name));
    for (const [c, at] of all) lay(f, [c], at);
    // The shadow is the whole figure again, laid down on the ground behind it
    d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = "copy"; d.drawImage(figure, 0, 0);
    d.globalCompositeOperation = "source-in"; d.fillStyle = SHADOW; d.fillRect(0, 0, side, side); d.globalCompositeOperation = "source-over";
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, side, side); ctx.imageSmoothingQuality = "high";
    ctx.globalAlpha = 0.2; ctx.setTransform(1, 0, -0.25, 0.17, 0.25 * Y, Y * 0.83 + side * 0.004); ctx.drawImage(cast, 0, 0);
    ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(figure, 0, 0);
    for (const { bit, at } of bits) {
      const sheets = drawing(group, "bit", type, bit, mood, o, calm), p = at(calm ? s + 0.55 : s);
      if (!sheets || p.k <= 0.02) continue;
      const r = REACH[bit] * k, bx = Math.min(side - r, X + (x + p.x + 90 * sin) * k), by = Math.max(r * (bit === "halo" ? 0.5 : 1), Y + (p.y - y * 0.6) * k);
      ctx.setTransform(p.k * Math.cos(p.r), p.k * Math.sin(p.r), -p.k * Math.sin(p.r), p.k * Math.cos(p.r), bx, by);
      for (const c of sheets) ctx.drawImage(c.canvas, c.x, c.y);
    }
  };

  const actor = { seen: true, last: -1e9, pause: jig ? 14 : 38, show };
  // One still picture of a jig ought to be mid-step
  const opening = calm && jig ? 0.3 : 0;
  measure(); show(opening); began = null;
  const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(() => { if (measure()) show(calm ? opening : began ?? 0); }) : null;
  sizes?.observe(canvas);
  let sight = null;
  if (!calm) {
    if (jig) for (let i = 1; i < DANCE; i += 1) drawing(group, "body", type, `dance${i}`, mood, o);
    sight = typeof IntersectionObserver === "function" ? new IntersectionObserver(([e]) => { actor.seen = e.isIntersecting; start(); }) : null;
    sight?.observe(canvas); troupe.add(actor); start();
  }
  // `show` draws any one moment, for contact sheets
  return Object.assign(() => { stopped = true; troupe.delete(actor); sizes?.disconnect(); sight?.disconnect(); release?.(); }, { show });
}

// ——— Out walking on somebody else's canvas: the loading game and the lessons.
const LEAP = [0, 0.45, 0.85, 1, 0.9, 0.6, 0.25, 0];
// Draws one moment with the feet at (0, 0), in the canvas's own units, `unit`
// of them to a drawing unit. `gait` runs from 0 to 1 over two steps.
export function stroll(ctx, { type, dir = "down", gait = 0, walking = false, clock = 0, unit = 0.05 } = {}) {
  const { fit, neck, head } = CAST[type] ?? CAST.ghost, view = dir === "up" ? "back" : dir === "left" || dir === "right" ? "side" : "front", m = ctx.getTransform(), k = Math.hypot(m.a, m.b) * unit * fit;
  // Painted at the size it is seen, or a little over
  const res = Math.max(0.08, Math.ceil(k * 24) / 24), o = { res, pen: 1.45 }, group = `walk|${type}|${res}`, beat = Math.floor((((gait % 1) + 1) % 1) * 8);
  if (walking && !drawings.has(`${group}|ready`)) {
    drawings.set(`${group}|ready`, {});
    for (const v of ["side", "front", "back"]) for (let i = 0; i < 8; i += 1) drawing(group, "body", type, `${v}${i}`, "happy", o);
    start();
  }
  const pose = walking ? `${view}${beat}` : `${view}Still${Math.floor(clock * 4) % 4}`, wink = view !== "back" && clock % 4.1 < 0.14 ? "blink" : "open";
  const now = (kind, name) => drawing(group, kind, type, name, "happy", o) ?? (drawings.get(`${group}|${kind}|${name}`).run(), drawings.get(`${group}|${kind}|${name}`).sheets);
  const body = now("body", pose), top = head ? now("head", `${view}/${wink}/0`) : [], at = neck?.(pose, "happy");
  const up = type === "ghost" ? 32 + Math.sin(clock * 2.4) * 10 : type === "slime" && walking ? LEAP[beat] * 62 : 0, part = (unit * fit) / res;
  ctx.save();
  ctx.fillStyle = "rgba(51, 32, 60, 0.24)";
  ctx.beginPath(); ctx.ellipse(10 * unit, -2 * unit, 158 * unit * (1 - up / 260), 25 * unit * (1 - up / 260), 0, 0, Math.PI * 2); ctx.fill();
  if (dir === "left") ctx.scale(-1, 1);
  ctx.translate(0, -up * unit); ctx.scale(part, part); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  const all = [...body.map((c) => [c, null]), ...top.map((c) => [c, at])].sort((a, b) => ORDER.indexOf(a[0].name) - ORDER.indexOf(b[0].name));
  for (const [c, n] of all) { ctx.save(); if (n) { ctx.translate(n.x * res, n.y * res); ctx.rotate(n.r); } ctx.drawImage(c.canvas, c.x, c.y); ctx.restore(); }
  ctx.restore();
}
