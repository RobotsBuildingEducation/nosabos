import { P, brush } from "./brush";

// Small signs that hang over things on a map. Their origin is the middle.
// The glass is for whatever can be looked at, the cross for whatever cannot be
// walked through.
export function cross({ ink }) {
  const a = "M-27 -23C-12 -11 8 7 27 25", b = "M25 -28C9 -9 -9 9 -26 27";
  for (const d of [a, b]) ink(d, 25, { tip: 0.9, from: 0, to: 0, again: 0 });
  for (const d of [b, a]) ink(d, 13, { color: P.red, tip: 0.8, from: 0.03, to: 0.03, again: 0 });
}
export function magnifier({ fill, ink, dot }) {
  ink("M14 16L40 42", 20, { tip: 1, from: 0, to: 0 });
  ink("M18 20L40 42", 10, { color: P.coral, tip: 1, from: 0, to: 0 });
  dot(-9, -9, 30, 30, "#0b090c");
  dot(-9, -9, 23, 23, P.sky);
  fill("M-26 -8C-24 -20 -14 -26 -4 -25L-22 -2Z", P.cream, { streaks: false });
}

// Over somebody who has something to ask.
export function bang({ ink, dot }) {
  const d = "M0 -80C1 -62 0 -50 0 -36";
  ink(d, 31, { tip: 0.9, from: 0, to: 0, again: 0 }); dot(0, -13, 15, 14.5, "#0b090c");
  ink(d, 19, { color: P.coral, tip: 0.8, from: 0.03, to: 0.03, again: 0 }); dot(0, -13, 9, 8.6, P.coral);
}
// Over somebody, or something, with a question.
export function query({ ink, dot }) {
  const d = "M-22 -64C-24 -90 23 -94 24 -66C25 -48 1 -50 0 -34";
  ink(d, 29, { tip: 0.95, from: 0, to: 0, again: 0 }); dot(0, -13, 15, 14.5, "#0b090c");
  ink(d, 17, { color: P.blue, tip: 0.85, from: 0.03, to: 0.03, again: 0 }); dot(0, -13, 9, 8.6, P.blue);
}
// Chalked on the floor: something belongs here.
export function ring({ ink }) {
  const n = 9;
  let d = "";
  for (let i = 0; i < n; i++) { const [a, b] = [i, i + 0.66].map((k) => (k / n) * Math.PI * 2), m = (a + b) / 2, at = (t, k = 1) => `${(Math.cos(t) * 72 * k).toFixed(1)} ${(Math.sin(t) * 38 * k).toFixed(1)}`; d += `M${at(a)}Q${at(m, 1.07)} ${at(b)}`; }
  ink(d, 13, { tip: 0.8, again: 0 }); ink(d, 7, { color: P.cream, tip: 0.8, again: 0 });
}

// The small ones on a card, again with their origin in the middle. A speaker,
// and how far the sound has got
export function speaker({ fill, ink }, waves = 2) {
  const horn = "M-44 -15L-24 -16L-1 -37C3 -14 3 14 0 37L-24 17L-44 15Z";
  fill(horn, P.cream, { streaks: false });
  ink(horn, 9, { tip: 0.8, from: 0.02, to: 0.02, again: 0 });
  if (waves > 0) ink("M16 -14C23 -6 23 7 16 15", 9, { tip: 0.7, again: 0 });
  if (waves > 1) ink("M31 -28C46 -11 46 12 31 29", 9, { tip: 0.6, again: 0 });
}
export function mic({ fill, ink }) {
  const head = "M-17 -30C-17 -52 17 -52 17 -30L17 -4C17 17 -17 17 -17 -4Z";
  fill(head, P.coral, { streaks: false });
  ink(head, 9, { tip: 0.8, from: 0.02, to: 0.02, again: 0 });
  ink("M-16 -20L-3 -20M-16 -8L-3 -8", 6, { tip: 0.5, again: 0 });
  ink("M-32 -8C-30 33 30 33 32 -8", 9, { tip: 0.7, again: 0 });
  ink("M0 24L0 44M-19 46L19 45", 9, { tip: 0.7, again: 0 });
}
export function tick({ ink }) {
  const d = "M-30 2C-22 9 -15 19 -9 29C1 5 15 -15 33 -31";
  ink(d, 25, { tip: 0.9, from: 0, to: 0, again: 0 });
  ink(d, 13, { color: P.leaf, tip: 0.8, from: 0.03, to: 0.03, again: 0 });
}

// What the game itself is worked with: the way out, the menu, and which way to go
export function away({ ink }) {
  const a = "M-25 -26C-9 -10 9 7 26 25", b = "M26 -27C10 -9 -9 8 -27 27";
  for (const d of [a, b]) ink(d, 23, { tip: 0.9, from: 0, to: 0, again: 0 });
  for (const d of [a, b]) ink(d, 11, { color: P.cream, tip: 0.85, from: 0.02, to: 0.02, again: 0 });
}
// The backpack, for what one is carrying
export function pack({ fill, ink }) {
  const line = { tip: 0.85, from: 0.01, to: 0.01, again: 0 };
  ink("M-13 -37C-15 -56 14 -57 13 -38", 8, { tip: 0.9, again: 0 });
  for (const d of ["M-30 7C-46 5 -47 35 -31 37Z", "M31 6C46 5 47 34 31 37Z"]) { fill(d, P.red, { streaks: false }); ink(d, 7.5, line); }
  const sack = "M-32 -8C-33 -51 32 -52 32 -9C35 10 35 28 32 41C12 46 -12 46 -32 42C-35 27 -35 9 -32 -8Z";
  fill(sack, P.coral, { streaks: false }); ink(sack, 8, line);
  const pocket = "M-18 13L18 12L18 32C7 35 -7 35 -18 33Z";
  fill(pocket, P.mustard, { streaks: false }); ink(pocket, 6.5, line);
  ink("M-31 -11C-13 -1 13 -1 31 -12", 7, { tip: 0.7, again: 0 }); ink("M0 -10L0 3", 11, { tip: 0.9, from: 0, to: 0, again: 0 });
}
export function gear({ fill, ink, dot }) {
  let d = "";
  for (let i = 0; i < 8; i++) for (const [t, r] of [[-0.3, 31], [-0.2, 45], [0.2, 46], [0.3, 32]]) { const a = ((i + t) / 8) * Math.PI * 2 + 0.12; d += `${d ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }
  fill(`${d}Z`, P.pale, { streaks: false });
  ink(`${d}Z`, 8, { tip: 0.8, from: 0.01, to: 0.01, again: 0 });
  dot(0, 0, 15, 14, "#0b090c"); dot(1, 0, 8.5, 8, P.cream);
}
export function pointer({ fill, ink }) {
  const d = "M0 -41L31 33L1 17L-31 34Z";
  fill(d, P.coral, { streaks: false });
  ink(d, 11, { tip: 0.85, from: 0.01, to: 0.01, again: 0 });
}
export function tune({ ink, dot }) {
  ink("M-15 27L-13 -30C4 -28 18 -35 31 -40L30 15", 9, { tip: 0.85, from: 0, to: 0, again: 0 });
  ink("M-13 -17C4 -16 18 -22 30 -27", 8, { tip: 0.7, again: 0 });
  for (const [x, y] of [[-25, 29], [20, 18]]) { dot(x, y, 15, 12, "#0b090c"); dot(x - 1, y - 1, 8, 6, P.coral); }
}
export function chat({ fill, ink, dot }) {
  const d = "M-42 -8C-43 -36 40 -40 42 -8C43 20 6 24 -9 20L-27 39L-25 15C-36 11 -42 4 -42 -8Z";
  fill(d, P.sky, { streaks: false });
  ink(d, 8, { tip: 0.8, from: 0.02, to: 0.02, again: 0 });
  for (const x of [-20, 0, 20]) dot(x, -7, 5, 5, "#0b090c");
}
export function padlock({ fill, ink, dot }) {
  ink("M-18 -4C-22 -46 22 -47 18 -4", 11, { tip: 0.9, again: 0 });
  const d = "M-29 -7L28 -8L30 34L-28 36Z";
  fill(d, P.mustard, { streaks: false }); ink(d, 9, { tip: 0.85, from: 0.02, to: 0.02, again: 0 });
  dot(0, 13, 6, 8, "#0b090c");
}
const STAR = "M1 -44C6 -31 10 -21 15 -14C26 -14 36 -12 45 -9C37 -1 29 7 23 14C25 25 28 35 29 43C19 38 9 33 1 28C-9 33 -19 38 -28 42C-27 32 -25 22 -22 13C-30 6 -38 -2 -45 -10C-34 -13 -24 -14 -14 -15C-9 -24 -4 -34 1 -44Z";
// Earned, or still only dotted in
export function star({ fill, ink }, got = true) {
  if (!got) { fill(STAR, "#fffaf0", { streaks: false }); return ink(dashes(POINTS, 24), 5, { color: P.plumMid, tip: 0.9, again: 0 }); }
  fill(STAR, P.mustard, { streaks: false });
  fill("M-3 -31C-8 -20 -12 -13 -17 -8L-34 -5C-20 -2 -8 -8 -3 -31Z", P.cream, { streaks: false });
  ink(STAR, 8.5, { tip: 0.85, from: 0.01, to: 0.01, again: 0 });
}
// An outline as short pieces with gaps between them, along a ring of points
function dashes(points, n, part = 0.58) {
  const ring = [...points, points[0]], far = [0];
  for (let i = 1; i < ring.length; i++) far.push(far[i - 1] + Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]));
  const total = far.at(-1), at = (s) => { const i = Math.max(1, far.findIndex((f) => f >= s)), t = (s - far[i - 1]) / (far[i] - far[i - 1]); return ring[i].map((v, k) => (ring[i - 1][k] + (v - ring[i - 1][k]) * t).toFixed(1)).join(" "); };
  return Array.from({ length: n }, (_, i) => `M${at((i / n) * total)}L${at(((i + part / 2) / n) * total)}L${at(((i + part) / n) * total)}`).join("");
}
const POINTS = [[1, -44], [15, -14], [45, -9], [23, 14], [29, 43], [1, 28], [-28, 42], [-22, 13], [-45, -10], [-14, -15]];
const HOOP = Array.from({ length: 28 }, (_, i) => [Math.cos((i / 28) * Math.PI * 2) * 45, Math.sin((i / 28) * Math.PI * 2) * 44]);

// One place on the stamp card. `kind` is what belongs there, "ask" or "errand",
// and `how` what became of it: nothing yet, "now", "star" for right the first
// time, "tick" for right in the end, or "skip".
const ROUND = "M0 -45C28 -46 46 -24 45 1C44 28 24 46 -1 45C-28 44 -46 25 -45 -1C-44 -27 -25 -44 0 -45Z";
export function stampOf(kind, how) {
  return (b) => {
    const { fill, ink, dot } = b, faint = { color: "#4b32559e", tip: 0.8, again: 0 };
    const parcel = (o) => { ink("M-22 -9L22 -10L21 22L-21 23Z", 6, { ...o, from: 0.01, to: 0.01 }); ink("M0 -9L0 22M0 -11C-20 -29 -20 -9 0 -10C19 -29 20 -10 0 -10", 5, o); };
    const asks = (o, c) => { ink("M-12 -12C-13 -28 14 -29 13 -12C13 0 1 -2 0 10", 7.5, o); dot(0, 21, 4.6, 4.6, c); };
    if (!how || how === "now") {
      if (how) { fill(ROUND, "#fbe3ae", { streaks: false }); ink(ROUND, 8, { tip: 0.8, from: 0.02, to: 0.02, again: 0 }); } else ink(dashes(HOOP, 11), 4.5, faint);
      const o = how ? { tip: 0.8, again: 0 } : faint;
      return kind === "errand" ? parcel(o) : asks(o, how ? "#0b090c" : "#4b32559e");
    }
    if (how === "skip") { ink(dashes(HOOP, 11), 4.5, faint); return ink("M-18 1C-6 -2 6 3 18 0", 7, faint); }
    const color = kind === "errand" ? P.coral : how === "star" ? P.deep : P.leafDeep, light = { color: P.cream, tip: 0.8, again: 0 };
    // Pressed on by hand, so the rim is a little loose
    fill(ROUND, color, { streaks: false });
    ink("M2 -37C23 -37 37 -20 37 1C36 22 20 37 -1 37C-23 36 -37 20 -37 -2C-36 -22 -20 -36 -2 -37", 2.6, light);
    if (kind === "errand") parcel(light);
    else if (how === "star") b.at(0, 2, 0, () => fill(STAR, P.mustard, { streaks: false }), 0.62);
    else ink("M-17 2C-12 6 -8 12 -5 17C1 3 9 -8 19 -16", 9, light);
  };
}

// Paints one of them in the middle of a square canvas on the page.
export function stamp(canvas, draw, size = 96) {
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.translate(size / 2, size / 2);
  ctx.scale(size / 120, size / 120);
  draw(brush(ctx, 4, { loose: 0.6 }));
}
