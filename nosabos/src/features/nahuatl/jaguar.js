import { randomSeed } from "./pixelArt.js";
import { celFill, disc, mix, rgba, snap, taper } from "./smoothArt.js";

// The jaguars of Teyollocualoyan, "where the hearts are eaten": the ocelotl
// of the old songs, painted as a real animal, not a cub. A compact, heavy
// body built as one silhouette over a small rig: deep chest, thick neck,
// short powerful legs and big paws, a broad head with a heavy jaw; a coat
// with true rosettes (broken black rings around a darker center, often with
// a dot inside), pale throat and belly, moonlight along the back. Native
// game pixels, facing +x, feet at y = 0, up negative; drawn SIZE larger.
//
// Poses blend: lying like a sphinx with the head up (watching), sitting up
// like a guardian, crouched with the haunches raised (about to spring), the
// leap itself, and standing (the stone jaguar of the throne). `dangle`
// drapes it along a branch. `stone` paints it as the red jaguar throne,
// spotted with jade.
//
// No two are alike: each `seed` lays out its own rosettes and head spots;
// `coat` is gold, pale or black (a black jaguar, its rosettes showing only
// where the moon catches them), `build` runs from slight (−1) to heavy (1),
// and `scar` gives an old male a notched ear and a scarred muzzle.

const SIZE = 1.25;
const PI = Math.PI;
const tau = 2 * PI;
const lerp = (a, b, t) => a + (b - a) * t;
const mixPoint = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

const COATS = {
  gold: {
    lit: "#ffd179", coat: "#cf8f34", shade: "#7b461a", deep: "#58360f", far: "#714618", belly: "#f3e3c2", spot: "#1a1007",
    inside: "#a9662a", rim: "#e8f4cc", rimAlpha: 0.45, sheen: 0.8, nose: "#a8645a", ear: "#221406", iris: ["#f2cf5a", "#a8641a"], hunt: "#fff07a",
  },
  pale: {
    lit: "#ffe7ad", coat: "#dcae5e", shade: "#896336", deep: "#664a22", far: "#86642e", belly: "#f8f0de", spot: "#22160a",
    inside: "#bf8b48", rim: "#eef6d6", rimAlpha: 0.45, sheen: 0.8, nose: "#b8786c", ear: "#2a1a0a", iris: ["#f0dc7a", "#b07a24"], hunt: "#fff490",
  },
  black: {
    lit: "#716d65", coat: "#2a241f", shade: "#1a1512", deep: "#0b0807", far: "#14100d", belly: "#3a3029", spot: "#060403",
    inside: "#342a22", rim: "#b4d4ca", rimAlpha: 0.65, sheen: 0.3, nose: "#2e201c", ear: "#080605", iris: ["#e4ec7a", "#7c8a1e"], hunt: "#f4ff9a",
  },
  stone: {
    lit: "#c8563a", coat: "#a83a26", shade: "#7a2418", deep: "#4e160e", far: "#6a2014", belly: "#b84a30", spot: "#2a8f86",
    inside: "#3fb8a8", rim: "#e89070", rimAlpha: 0, sheen: 0.8, nose: "#6a2014", ear: "#4e160e", iris: null, hunt: null, stone: true,
  },
};

// Each pose: where the parts are. haunch / chest: [cx, cy, rx, ry]; body:
// [cx, cy, rx, ry, angle]; head: [x, y] with `tilt`; fore: elbow, wrist,
// paw; hind: knee, hock, paw; tail: where it leaves the rump, and tailA, the
// direction it runs at five points from root to tip (0 = forward, PI = back,
// PI / 2 = straight down).
const LYING = {
  haunch: [-12, -6.6, 8.6, 6.4], body: [-1, -8, 15, 5.8, 0.02], chest: [9.5, -8.6, 6.8, 6.6], head: [19, -15.6], tilt: -0.06,
  elbow: [11.5, -2.6], wrist: [21, -1.6], paw: [25.5, -1.3],
  knee: [-4.5, -4], hock: [-13, -1.6], hpaw: [-4.6, -1.3],
  tail: [-19.5, -7.5], tailA: [PI - 0.95, PI - 0.55, PI - 0.05, PI + 0.2, PI + 0.85],
};
const SIT = {
  haunch: [-7.5, -7.6, 8.2, 7.4], body: [-1.5, -12.5, 11, 5.6, -0.95], chest: [4.6, -17.4, 6.2, 6.8], head: [11.8, -26], tilt: -0.08,
  elbow: [6.2, -10.5], wrist: [7, -4], paw: [8.2, -1.3],
  knee: [1, -5.4], hock: [-9.2, -2], hpaw: [-0.4, -1.3],
  tail: [-14.6, -3.4], tailA: [1.4, 0.7, 0.1, -0.05, -0.5],
};
const CROUCH = {
  haunch: [-11, -11, 8.6, 7.2], body: [-1, -9.6, 15, 5.6, 0.18], chest: [9.5, -7.2, 6.6, 6.4], head: [19.5, -8.8], tilt: 0.16,
  elbow: [7.6, -4.6], wrist: [12.6, -2.4], paw: [14.4, -1.3],
  knee: [-4.4, -5.6], hock: [-12.4, -2.6], hpaw: [-6.4, -1.3],
  tail: [-18.5, -11.5], tailA: [PI - 0.8, PI - 0.5, PI - 0.15, PI + 0.25, PI + 0.95],
};
const LEAP = {
  haunch: [-12, -9, 7.6, 5.8], body: [0, -9.2, 19, 4.9, 0], chest: [12, -9.6, 6.2, 5.8], head: [23, -12.2], tilt: 0.05,
  elbow: [20, -8.8], wrist: [28, -7.8], paw: [32.6, -7.2],
  knee: [-18, -8.2], hock: [-25.4, -6.6], hpaw: [-30.6, -6],
  tail: [-19, -9.5], tailA: [PI + 0.12, PI + 0.06, PI, PI - 0.08, PI - 0.15],
};
const STAND = {
  haunch: [-12, -14.6, 8.2, 6.6], body: [-1, -15.6, 15, 5.4, 0], chest: [9.5, -15.4, 6.6, 6.6], head: [19.5, -21.4], tilt: -0.05,
  elbow: [10.4, -8.4], wrist: [11.4, -3.2], paw: [12.6, -1.3],
  knee: [-8.6, -8.6], hock: [-13.4, -4.2], hpaw: [-11.4, -1.3],
  tail: [-19.5, -15], tailA: [PI - 0.8, PI - 1.3, PI - 1.35, PI - 0.6, PI + 0.4],
};
const HANG_TAIL = [PI / 2 + 0.45, PI / 2 + 0.12, PI / 2, PI / 2 - 0.15, PI / 2 - 0.6];

// Each jaguar's own markings, laid out once per seed: rosettes spaced like
// a real coat (never two touching), solid spots low on the belly, and the
// small spots of the head.
const patterns = new Map();
function patternFor(seed) {
  if (patterns.has(seed)) return patterns.get(seed);
  const rand = randomSeed(51061 + seed * 7919);
  const placed = [];
  const rosettes = [];
  // Parts in the lying pose's frame: center and reach of each.
  const parts = {
    body: { cx: -1, cy: -8, rx: 15, ry: 7.5, fit: (u, v) => (u / 0.95) ** 2 + ((v + 0.05) / 0.72) ** 2 < 1, count: 21 },
    haunch: { cx: -12, cy: -6.6, rx: 8.6, ry: 6.4, fit: (u, v) => (u / 0.82) ** 2 + (v / 0.8) ** 2 < 1, count: 6 },
    chest: { cx: 9.5, cy: -8.6, rx: 6.8, ry: 6.6, fit: (u, v) => (u / 0.8) ** 2 + (v / 0.85) ** 2 < 1 && v < 0.35, count: 4 },
  };
  const minGap = rand(3.5, 4.1);
  for (const [name, part] of Object.entries(parts)) {
    let got = 0;
    for (let tries = 0; tries < 500 && got < part.count; tries++) {
      const u = rand(-1, 1), v = rand(-1, 1);
      if (!part.fit(u, v)) continue;
      const gx = part.cx + u * part.rx, gy = part.cy + v * part.ry;
      if (placed.some(([px, py]) => Math.hypot(px - gx, py - gy) < minGap)) continue;
      placed.push([gx, gy]);
      rosettes.push({ part: name, u, v, size: rand(0.78, 1.18), rot: rand(0, tau), dots: Math.floor(rand(0, 2.6)), gap: Math.floor(rand(0, 5)) });
      got++;
    }
  }
  const spots = Array.from({ length: 12 }, () => [rand(), rand(), rand(0.35, 0.7)]);
  const head = [[-3.8, -3.2, 0.5], [-2.4, -4.4, 0.45], [-0.9, -4.8, 0.42], [0.6, -4.2, 0.4], [2, -4.4, 0.36], [-1.6, -3, 0.5],
    [0, -3.2, 0.4], [1.4, -3.2, 0.34], [-4.8, -1.4, 0.55], [-3.6, 0.4, 0.5], [-5, 1.4, 0.5], [-2.2, 1.6, 0.42]]
    .filter(() => rand() > 0.12)
    .map(([x, y, r]) => [x + rand(-0.4, 0.4), y + rand(-0.3, 0.3), r * rand(0.8, 1.25)]);
  const legs = [rand(0, 0.12), rand(0, 0.12)];
  const out = { rosettes, spots, head, legs };
  patterns.set(seed, out);
  return out;
}

function blendPose(a, b, t) {
  if (t <= 0) return a;
  const out = {};
  for (const key of Object.keys(a)) {
    const va = a[key], vb = b[key];
    out[key] = Array.isArray(va) ? va.map((v, i) => lerp(v, vb[i], t)) : lerp(va, vb, t);
  }
  return out;
}

function ellipsePath(path, cx, cy, rx, ry, angle = 0) {
  path.moveTo(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * rx);
  path.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), angle, 0, tau);
}

function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

// A smooth open line through `pts` (quadratics through the midpoints),
// continuing `path`.
function trace(path, pts, move) {
  if (move) path.moveTo(...pts[0]);
  else path.lineTo(...pts[0]);
  for (let i = 1; i < pts.length - 1; i++) {
    path.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  }
  path.lineTo(...pts.at(-1));
}

// A jaguar rosette: a broken ring of black blotches around a darker
// center, often a dot or two inside.
function rosette(ctx, c, x, y, r, rot, dots, gap) {
  if (c.stone) {
    // The throne's jade discs, each with a polished highlight.
    disc(ctx, mix(c.spot, "#0e3a34", 0.4), x + 0.15, y + 0.2, r * 0.62);
    disc(ctx, c.spot, x, y, r * 0.58);
    disc(ctx, c.inside, x - r * 0.18, y - r * 0.2, r * 0.22);
    return;
  }
  disc(ctx, c.inside, x, y, r * 0.78, r * 0.62, rot);
  ctx.fillStyle = c.spot;
  for (let k = 0; k < 5; k++) {
    if (k === gap && r > 1.4) continue;
    const a = rot + k * 1.257 + ((k * 13) % 5) * 0.06;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.82, r * 0.42, r * 0.19, a + PI / 2, 0, tau);
    ctx.fill();
  }
  if (dots) disc(ctx, c.spot, x + r * 0.12, y - r * 0.05, r * 0.2);
  if (dots > 1) disc(ctx, c.spot, x - r * 0.22, y + r * 0.18, r * 0.15);
}

// A leg as tapering segments through its joints, rounded at each joint,
// ending in a big round paw with its toes marked.
function limb(ctx, fill, pts, widths, paw, toes, spotColor, spotShift = -1) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const mx = (x0 + x1) / 2 + (y1 - y0) * 0.06, my = (y0 + y1) / 2 - (x1 - x0) * 0.06;
    taper(ctx, fill, x0, y0, mx, my, x1, y1, widths[i], widths[i + 1]);
    disc(ctx, fill, x1, y1, widths[i + 1] / 2);
  }
  const [px, py] = pts.at(-1);
  disc(ctx, paw, px + 0.9, py + 0.1, 2.9, 1.55);
  if (toes) {
    ctx.strokeStyle = rgba(toes, 0.55);
    ctx.lineWidth = 0.3;
    for (const dx of [0.4, 1.5, 2.6]) {
      ctx.beginPath();
      ctx.moveTo(px + dx, py + 0.5);
      ctx.lineTo(px + dx + 0.3, py + 1.4);
      ctx.stroke();
    }
  }
  if (spotShift >= 0) {
    for (const u0 of [0.22, 0.42, 0.66]) {
      const u = u0 + spotShift;
      const i = Math.min(pts.length - 2, Math.floor(u * (pts.length - 1)));
      const f = u * (pts.length - 1) - i;
      const [sx, sy] = mixPoint(pts[i], pts[i + 1], f);
      disc(ctx, spotColor, sx + 0.4, sy, 0.55, 0.45);
    }
  }
}

// The tail: a chain of short segments from the rump. Its root holds the
// pose; a slow wave travels down it, growing toward the tip, which every few
// seconds flicks up and curls (quicker and sharper when the cat is tense).
// Hanging from a branch it swings like a rope; in the air it streams out
// behind. Lying or sitting, it rests along the ground.
function drawTail(ctx, c, p, t, { crouch, leap, dangle, seed, alive, grounded, thick }) {
  const n = 22, length = 21;
  const ctrl = p.tailA;
  const angleAt = (u) => {
    const f = u * (ctrl.length - 1);
    const i = Math.min(ctrl.length - 2, Math.floor(f));
    return lerp(ctrl[i], ctrl[i + 1], f - i);
  };
  const moving = alive * (1 - leap);
  const freq = lerp(0.8, 2.2, crouch);
  const amp = moving * lerp(0.16, 0.26, crouch) * (1 - dangle);
  const reach = lerp(1.5, 2.6, crouch);
  const period = lerp(4.8 + (seed % 3) * 0.7, 1.6, crouch);
  const since = ((t + seed * 1.31) % period) / lerp(0.55, 0.35, crouch);
  const flick = since < 1 ? Math.sin(since * PI) * Math.sin(since * PI) : 0;
  const bend = (u) =>
    Math.sin(t * freq - u * 2.4 + seed * 1.7) * amp * u ** reach +
    flick * moving * lerp(0.7, 1.1, crouch) * Math.max(0, (u - 0.6) / 0.4) ** 2 +
    dangle * alive * (Math.sin(t * 1.05 + seed) * 0.1 * (0.35 + u) + Math.sin(t * 2.3 + seed * 2) * 0.05 * u * u) +
    leap * alive * Math.sin(t * 8 - u * 4) * 0.05 * u;
  const pts = [[p.tail[0], p.tail[1]]];
  const step = length / n;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const a = angleAt(u) + bend(u);
    const [x0, y0] = pts[i];
    let x = x0 + Math.cos(a) * step, y = y0 + Math.sin(a) * step;
    if (grounded && y > -1.5) {
      // On the ground it lies along the ground instead of going through it.
      const dx = Math.cos(a);
      y = -1.5;
      x = x0 + (dx < 0 ? -1 : 1) * step * Math.max(Math.abs(dx), 0.8);
    }
    pts.push([x, y]);
  }
  const m = pts.length;
  const width = (i) => lerp(3.5, 2.1, i / (m - 1)) * thick;
  const norms = pts.map((_, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  });
  const side = (s) => pts.map(([x, y], i) => [x + norms[i][0] * width(i) * 0.5 * s, y + norms[i][1] * width(i) * 0.5 * s]);
  const shape = new Path2D();
  trace(shape, side(1), true);
  const [tx, ty] = pts[m - 1];
  const ta = Math.atan2(norms[m - 1][1], norms[m - 1][0]);
  shape.arc(tx, ty, width(m - 1) / 2, ta, ta - PI, true);
  trace(shape, side(-1).reverse(), false);
  shape.closePath();
  ctx.fillStyle = c.coat;
  ctx.fill(shape);
  ctx.save();
  ctx.clip(shape);
  // Shade on the underside, moonlight along the top.
  const offset = (dx, dy) => pts.map(([x, y], i) => [x + dx * width(i), y + dy * width(i)]);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const line = (list, color, w) => {
    const path = new Path2D();
    trace(path, list, true);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke(path);
  };
  line(offset(-0.15, 0.55), c.shade, 2.2 * thick);
  line(offset(0.1, -0.5), rgba(c.lit, c.sheen), 0.9);
  // Spots near the root, then rings, then the black tip.
  for (let i = 2; i < m * 0.55; i += 2) {
    const [x, y] = pts[i];
    const s = (i % 4 ? 1 : -1) * 0.25 * width(i);
    disc(ctx, c.spot, x + norms[i][0] * s, y + norms[i][1] * s, 0.75, 0.55, Math.atan2(norms[i][0], -norms[i][1]));
  }
  for (let i = Math.round(m * 0.58); i < m - 3; i += 3) {
    const [x, y] = pts[i], w = width(i);
    ctx.strokeStyle = c.spot;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(x - norms[i][0] * w, y - norms[i][1] * w);
    ctx.lineTo(x + norms[i][0] * w + (pts[i + 1][0] - x) * 0.4, y + norms[i][1] * w + (pts[i + 1][1] - y) * 0.4);
    ctx.stroke();
  }
  line(pts.slice(m - 3), c.spot, width(m - 1) + 1);
  ctx.restore();
}

// pose: { crouch, sit, leap, stand, snarl, yawn, rest, dangle, look, seed,
// coat, build, scar, stone, size } (0–1 each but look −1..1, build −1..1,
// seed, coat, and size, a multiplier); glow: a sprite for the eyeshine.
export function drawJaguar(ctx, x, y, facing, t, pose = {}, glow = null) {
  const crouch = clamp(pose.crouch || 0, 0, 1);
  const leapAmount = clamp(pose.leap || 0, 0, 1);
  const stand = clamp(pose.stand || 0, 0, 1);
  const sit = clamp(pose.sit || 0, 0, 1);
  const snarl = clamp(pose.snarl || 0, 0, 1);
  const yawn = clamp(pose.yawn || 0, 0, 1);
  const rest = clamp(pose.rest || 0, 0, 1);
  const dangle = clamp(pose.dangle || 0, 0, 1);
  const build = clamp(pose.build || 0, -1, 1);
  const seed = pose.seed || 0;
  const c = pose.stone ? COATS.stone : COATS[pose.coat] || COATS.gold;
  const alive = c.stone ? 0 : 1;
  const marks = patternFor(seed);
  let p = blendPose(blendPose(blendPose(blendPose(LYING, STAND, stand), SIT, sit), CROUCH, crouch), LEAP, leapAmount);
  if (p === LYING) p = { ...LYING };
  if (dangle > 0) {
    // Draped over a branch: the body sags onto it, the near legs hang limp,
    // slightly bent, the far ones are tucked out of sight, the tail hangs.
    const sag = 2.6 * dangle;
    p = {
      ...p,
      body: [p.body[0], p.body[1] + sag, p.body[2], p.body[3], p.body[4] * (1 - dangle)],
      haunch: [p.haunch[0], p.haunch[1] + sag * 0.8, p.haunch[2], p.haunch[3]],
      chest: [p.chest[0], p.chest[1] + sag, p.chest[2], p.chest[3]],
      head: [p.head[0], p.head[1] + sag * 0.6],
      elbow: mixPoint(p.elbow, [12.4, 1.6], dangle), wrist: mixPoint(p.wrist, [11.2, 7.4], dangle), paw: mixPoint(p.paw, [12.2, 11.4], dangle),
      knee: mixPoint(p.knee, [-10.4, 2.6], dangle), hock: mixPoint(p.hock, [-13, 7.8], dangle), hpaw: mixPoint(p.hpaw, [-11.6, 12], dangle),
      tail: mixPoint(p.tail, [-19, -5], dangle), tailA: p.tailA.map((a, i) => lerp(a, HANG_TAIL[i], dangle)),
    };
  }
  // Resting, the chin sinks and the eyes half close; yawning, the head
  // lifts.
  p.head = [p.head[0] - 0.6 * rest - 0.4 * yawn, p.head[1] + 3.4 * rest - 1.2 * yawn];
  p.tilt += 0.2 * rest;
  // Build: a heavy cat is deeper through the chest and haunch.
  p.haunch = [p.haunch[0], p.haunch[1], p.haunch[2] * (1 + 0.05 * build), p.haunch[3] * (1 + 0.06 * build)];
  p.chest = [p.chest[0], p.chest[1], p.chest[2] * (1 + 0.07 * build), p.chest[3] * (1 + 0.08 * build)];
  p.body = [p.body[0], p.body[1], p.body[2] * (1 - 0.03 * build), p.body[3] * (1 + 0.1 * build), p.body[4]];
  const thick = 1 + 0.08 * build;

  const breath = Math.sin(t * (1.4 + (seed % 5) * 0.08) + seed) * 0.35 * (1 - leapAmount) * alive;
  const [bx, by0, brx, bry, bangle] = p.body;
  const by = by0 - breath;
  const [hx0, hy0, hrx, hry] = p.haunch;
  const [cx0, cy0, crx, cry] = p.chest;
  const cy = cy0 - breath * 0.5;
  const shoulder = [cx0 + 0.4, cy - cry * 0.2];
  const hip = [hx0 + 0.6, hy0 + 0.4];
  const head = [p.head[0], p.head[1] - breath * 0.6];
  const tailInFront = sit * (1 - crouch) * (1 - leapAmount) > 0.5;
  const tailArgs = { crouch, leap: leapAmount, dangle, seed, alive, grounded: dangle < 0.5 && leapAmount < 0.5, thick };

  ctx.save();
  ctx.translate(snap(ctx, x), snap(ctx, y));
  const size = SIZE * (pose.size || 1);
  ctx.scale(facing * size, size);
  if (dangle < 0.5 && leapAmount < 0.5) {
    const shadow = ctx.createRadialGradient(0, 0.6, 0, 0, 0.6, 24);
    shadow.addColorStop(0, "rgba(2,8,4,0.55)");
    shadow.addColorStop(1, "rgba(2,8,4,0)");
    ctx.fillStyle = shadow;
    ctx.save();
    ctx.scale(1, 0.1);
    ctx.beginPath();
    ctx.arc(0, 6, 24, 0, tau);
    ctx.fill();
    ctx.restore();
  }

  // Far legs in shadow, behind everything.
  const farShift = [-3.2, 0.2];
  const shiftAll = (pts) => pts.map(([px, py]) => [px + farShift[0], py + farShift[1]]);
  if (dangle < 0.5) {
    limb(ctx, c.far, shiftAll([shoulder, p.elbow, p.wrist, p.paw]), [5.6, 3.8, 2.6, 2.6].map((w) => w * thick), c.far, null, c.deep);
    limb(ctx, c.far, shiftAll([hip, p.knee, p.hock, p.hpaw]), [6.6, 4.4, 2.6, 2.5].map((w) => w * thick), c.far, null, c.deep);
  }
  if (!tailInFront) drawTail(ctx, c, p, t, tailArgs);

  // The body as one silhouette: haunch, barrel, chest and thick neck.
  const neckTop = [head[0] - 4.2, head[1] - 2.4 - build * 0.4];
  const neckLow = [head[0] - 1.4, head[1] + 4.2 + build * 0.6];
  const sil = new Path2D();
  ellipsePath(sil, hx0, hy0, hrx, hry);
  ellipsePath(sil, bx, by, brx, bry, bangle);
  ellipsePath(sil, cx0, cy, crx, cry);
  sil.moveTo(cx0 - crx * 0.4, cy - cry * 0.85);
  sil.quadraticCurveTo(cx0 + 1, cy - cry - 1.4, neckTop[0], neckTop[1]);
  sil.lineTo(neckLow[0], neckLow[1]);
  sil.quadraticCurveTo(cx0 + crx * 0.9, cy + 1, cx0 + crx * 0.5, cy + cry * 0.7);
  sil.closePath();
  const top = Math.min(hy0 - hry, by - bry, cy - cry, neckTop[1]);
  const bottom = Math.max(hy0 + hry, by + bry, cy + cry);
  // Moonlight along the back: the silhouette, lifted, in the rim color,
  // shows as a fine edge above the coat.
  if (alive) {
    ctx.save();
    ctx.translate(0.15, -0.4);
    ctx.fillStyle = rgba(c.rim, c.rimAlpha);
    ctx.fill(sil);
    ctx.restore();
  }
  ctx.fillStyle = celFill(ctx, 1, top, 0, bottom, c.lit, c.coat, c.shade);
  ctx.fill(sil);
  ctx.save();
  ctx.clip(sil);
  // Pale belly and throat, softly edged, along the underside of the barrel.
  ctx.save();
  ctx.translate(bx + Math.cos(bangle) * 2 - Math.sin(bangle) * bry * 0.95, by + Math.sin(bangle) * 2 + Math.cos(bangle) * bry * 0.95);
  ctx.rotate(bangle);
  const belly = ctx.createRadialGradient(0, 0, 1, 0, 0, brx * 1.05);
  belly.addColorStop(0, c.belly);
  belly.addColorStop(0.55, rgba(c.belly, 0.85));
  belly.addColorStop(1, rgba(c.belly, 0));
  ctx.fillStyle = belly;
  ctx.scale(1, 0.32);
  ctx.beginPath();
  ctx.arc(0, 0, brx * 1.05, 0, tau);
  ctx.fill();
  ctx.restore();
  disc(ctx, rgba(c.belly, 0.9), cx0 + crx * 0.45, cy + cry * 0.35, crx * 0.42, cry * 0.55, -0.4);
  // Muscle: the shoulder blade and the top of the haunch catch the light;
  // the flank falls into shade behind the foreleg.
  disc(ctx, rgba(c.lit, 0.45), shoulder[0] - 1.2, cy - cry * 0.45, crx * 0.55, cry * 0.4, -0.5);
  disc(ctx, rgba(c.lit, 0.35), hx0 + 1, hy0 - hry * 0.45, hrx * 0.6, hry * 0.35, 0.2);
  disc(ctx, rgba(c.deep, 0.35), cx0 - crx * 0.9, cy + cry * 0.3, 2.4, cry * 0.7);
  // Rosettes, smaller toward the spine and the belly.
  const ca = Math.cos(bangle), sa = Math.sin(bangle);
  for (const [i, r] of marks.rosettes.entries()) {
    if (c.stone && i % 2) continue;
    let rx, ry;
    if (r.part === "haunch") [rx, ry] = [hx0 + r.u * hrx, hy0 + r.v * hry];
    else if (r.part === "chest") [rx, ry] = [cx0 + r.u * crx, cy + r.v * cry];
    else {
      const lx = r.u * brx, ly = r.v * bry * 1.3;
      [rx, ry] = [bx + lx * ca - ly * sa, by + lx * sa + ly * ca];
    }
    rosette(ctx, c, rx, ry, (1.75 - Math.abs(r.v) * 0.45) * r.size, r.rot, r.dots, r.gap);
  }
  // A line of dark dashes down the spine.
  for (let k = 0; k < 7; k++) {
    const u = k / 6;
    const sx = lerp(hx0 - 2, cx0 - 2, u);
    const sy = lerp(hy0 - hry + 1.2, cy - cry + 1.2, u) + Math.sin(u * PI) * (by - bry - lerp(hy0 - hry, cy - cry, 0.5)) * 0.9;
    disc(ctx, c.spot, sx, sy, 1, 0.5, Math.atan2(cy - hy0, cx0 - hx0));
  }
  // Small solid spots low on the belly.
  for (const [u, v, s] of marks.spots) {
    const along = lerp(-0.7, 0.7, u) * brx, down = bry * (0.55 + v * 0.35);
    disc(ctx, rgba(c.spot, 0.85), bx + along * ca - down * sa, by + along * sa + down * ca, s, s * 0.8);
  }
  // The jungle's green light from below.
  if (alive) {
    ctx.fillStyle = vgrad(ctx, bottom - 5, bottom, [[0, "rgba(30,80,40,0)"], [1, "rgba(30,80,40,0.28)"]]);
    ctx.fillRect(-60, bottom - 5, 120, 5);
  }
  ctx.restore();

  // Near legs, heavy and spotted, with big round paws.
  const legTone = celFill(ctx, 1, top, 0, 0, c.lit, c.coat, c.shade);
  const pawTone = mix(c.coat, c.belly, 0.55);
  limb(ctx, legTone, [hip, p.knee, p.hock, p.hpaw], [7.4, 4.8, 2.9, 2.8].map((w) => w * thick), pawTone, c.shade, c.spot, marks.legs[0]);
  limb(ctx, legTone, [shoulder, p.elbow, p.wrist, p.paw], [6.6, 4.4, 3, 3].map((w) => w * thick), pawTone, c.shade, c.spot, marks.legs[1]);
  disc(ctx, rgba(c.lit, 0.4), shoulder[0] - 0.4, shoulder[1] - 0.6, 2.6, 1.6, -0.6);
  if (tailInFront) drawTail(ctx, c, p, t, tailArgs);

  drawHead(ctx, c, head, p.tilt, t, { snarl, yawn, rest, crouch, seed, look: pose.look || 0, glow, alive, build, scar: pose.scar, marks });
  ctx.restore();
}

// The head, in profile: a broad skull with a flat brow sloping into a deep,
// blunt muzzle, heavy jowls and a strong chin; small round ears set back on
// the crown, black behind; an amber eye with a round pupil. Snarling, the
// ears flatten, the muzzle wrinkles and the lower jaw drops on the fangs;
// yawning, the eyes shut and the jaw gapes.
// The brow overhangs the eye; the lower cheek turns down into the whisker pad.
const cheekShadow = new Path2D("M-7 -2 Q-5 -0.5 -3.8 -1 Q-3 -2.3 -1.7 -2.6 Q-2.5 -0.5 -1 0.9 Q0.6 2.2 2.8 1.5 Q4.2 0.8 5 1.3 Q6.5 2.4 10.9 1.5 L11 7 L-7 7Z");
const browLight = new Path2D("M-6 -4 Q-1.5 -7.5 2.7 -5.4 L8.7 -2.3 Q6.5 -2.3 5 -3.3 Q3.6 -4.2 2 -3.9 Q0.4 -4.3 -1 -3.8 Q-3 -2.9 -4 -3.1Z");

function drawHead(ctx, c, [hx, hy], tilt, t, { snarl, yawn, rest, crouch, seed, look, glow, alive, build, scar, marks }) {
  ctx.save();
  ctx.translate(hx - 1.2, hy + 0.4);
  ctx.rotate(tilt - yawn * 0.3);
  const headScale = 1 + build * 0.07;
  ctx.scale(headScale, headScale);
  const open = Math.max(snarl, yawn);
  const ear = (ex, ey, near) => {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(-0.35 - snarl * 0.9 - yawn * 0.3);
    ctx.scale(1, 1 - snarl * 0.4);
    const shape = new Path2D();
    shape.moveTo(-1.7, 0.8);
    shape.quadraticCurveTo(-2, -2.2, 0, -2.5);
    if (near && scar) {
      // An old fight took a notch out of it.
      shape.quadraticCurveTo(1.2, -2.4, 1.55, -1.7);
      shape.lineTo(0.9, -1.15);
      shape.lineTo(1.75, -0.55);
      shape.quadraticCurveTo(1.85, 0.1, 1.7, 0.8);
    } else {
      shape.quadraticCurveTo(2, -2.2, 1.7, 0.8);
    }
    shape.closePath();
    ctx.fillStyle = near ? vgrad(ctx, -2.5, 0.8, [[0, c.coat], [1, c.shade]]) : c.far;
    ctx.fill(shape);
    if (near) {
      // The dark back of the ear shows along its rear edge; pale fur inside.
      ctx.save();
      ctx.clip(shape);
      disc(ctx, c.ear, -1.6, -0.8, 1.1, 2.6, 0.2);
      disc(ctx, rgba(c.belly, 0.7), 0.6, -0.4, 0.7, 1.1, 0.3);
      ctx.restore();
    }
    ctx.restore();
  };
  ear(-4.2, -4.4, false);
  // The lower jaw, hinged at the corner of the mouth, and the open mouth
  // between the jaws.
  const drop = Math.max(snarl * 0.42, yawn * 0.85);
  const hinge = [3, 3.4];
  if (open > 0.05) {
    const front = [hinge[0] + Math.cos(drop) * 6.8 + Math.sin(drop) * 0.7, hinge[1] + Math.sin(drop) * 6.8 - Math.cos(drop) * 0.7];
    ctx.fillStyle = "#3a0a0c";
    ctx.beginPath();
    ctx.moveTo(hinge[0] - 0.6, hinge[1] - 0.8);
    ctx.lineTo(9.9, 2.2);
    ctx.quadraticCurveTo(front[0] + 1.2, (2.2 + front[1]) / 2, front[0], front[1]);
    ctx.closePath();
    ctx.fill();
  }
  ctx.save();
  ctx.translate(hinge[0], hinge[1]);
  ctx.rotate(drop);
  if (open > 0.05) {
    // The tongue, curling up at the front in a yawn; the lower fang.
    disc(ctx, "#b0485a", 3.4, -0.9, 2.4, 0.6);
    if (yawn > 0.2) disc(ctx, "#c45a6a", 5.4, -1.4, 1.1, 0.7, -0.5);
    ctx.fillStyle = "#fffaf0";
    ctx.beginPath();
    ctx.moveTo(4.8, -0.6);
    ctx.lineTo(5.3, -2.6);
    ctx.lineTo(5.8, -0.6);
    ctx.closePath();
    ctx.fill();
  }
  const jaw = new Path2D();
  jaw.moveTo(-1, -0.6);
  jaw.lineTo(6.8, -0.6);
  jaw.quadraticCurveTo(7.4, 0.6, 6.4, 1.8);
  jaw.quadraticCurveTo(3.4, 3.2 + build * 0.4, 0, 2.2 + build * 0.4);
  jaw.quadraticCurveTo(-2.2, 1.2, -1, -0.6);
  ctx.fillStyle = vgrad(ctx, -1, 3, [[0, c.coat], [1, c.shade]]);
  ctx.fill(jaw);
  ctx.save();
  ctx.clip(jaw);
  disc(ctx, c.belly, 4, 1.9, 3.2, 0.9);
  ctx.restore();
  ctx.restore();
  // The head itself, down to the upper lip; a heavy male's jowls hang lower.
  const jowl = build * 0.7;
  const outline = [
    [-5.4, 3.2 + jowl * 0.5], [-6.4, -0.6], [-5.4, -4], [-2.4, -5.9], [1.6, -5.6], [5.2, -4], [8.2, -2.4], [10.1, -1.1], [10.6, 0.4],
    [10.2, 1.8], [8.6, 3.2], [5.6, 3.6 + jowl * 0.3], [2.4, 4.6 + jowl], [-1.6, 5 + jowl],
  ];
  const headPath = new Path2D();
  curvePath(headPath, outline);
  if (alive) {
    ctx.save();
    ctx.translate(0.12, -0.4);
    ctx.fillStyle = rgba(c.rim, c.rimAlpha);
    ctx.fill(headPath);
    ctx.restore();
  }
  ctx.fillStyle = c.coat;
  ctx.fill(headPath);
  ctx.save();
  ctx.clip(headPath);
  ctx.fillStyle = c.shade;
  ctx.fill(cheekShadow);
  ctx.fillStyle = c.lit;
  ctx.fill(browLight);
  // Pale upper lip and whisker pad, the throat, the fur under the eye.
  const pad = ctx.createRadialGradient(8.4, 2.2, 0.2, 8.4, 2.2, 3);
  pad.addColorStop(0, c.belly);
  pad.addColorStop(0.7, rgba(c.belly, 0.85));
  pad.addColorStop(1, rgba(c.belly, 0));
  ctx.fillStyle = pad;
  ctx.fillRect(4, -1, 8, 6);
  disc(ctx, rgba(c.belly, 0.75), -2, 4.6 + jowl, 3.6, 1.4);
  // The bridge of the nose catches the light.
  ctx.strokeStyle = rgba(c.lit, 0.7);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(4.6, -3.8);
  ctx.quadraticCurveTo(7.4, -2.6, 9.6, -1);
  ctx.stroke();
  // Spots: small and packed on the forehead, a broken line back from the
  // eye, rows of dots on the whisker pad.
  for (const [dx, dy, r] of marks.head) disc(ctx, c.spot, dx, dy, r, r * 0.85);
  ctx.strokeStyle = rgba(c.spot, 0.85);
  ctx.lineWidth = 0.45;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(2.6, -1.2);
  ctx.quadraticCurveTo(0.6, -0.2, -1.4, -0.4);
  ctx.stroke();
  for (let row = 0; row < 3; row++) for (let k = 0; k < 3; k++) disc(ctx, rgba(c.spot, 0.7), 7.4 + k * 0.8 - row * 0.2, 1.3 + row * 0.55, 0.16);
  // An old scar across the muzzle.
  if (scar) {
    ctx.strokeStyle = rgba(c.belly, 0.75);
    ctx.lineWidth = 0.3;
    for (const k of [0, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(5.4 + k, -4.2 + k * 0.2);
      ctx.quadraticCurveTo(6.4 + k, -2.6, 6.8 + k, -0.8);
      ctx.stroke();
    }
  }
  // Snarling, the muzzle wrinkles.
  if (snarl > 0.05) {
    ctx.strokeStyle = rgba(c.deep, 0.85 * snarl);
    ctx.lineWidth = 0.4;
    for (const k of [0, 1, 2]) {
      ctx.beginPath();
      ctx.moveTo(6.6 + k * 0.9, -2.2 + k * 0.5);
      ctx.quadraticCurveTo(7.2 + k * 0.9, -1.6 + k * 0.5, 7.4 + k * 0.9, -0.8 + k * 0.5);
      ctx.stroke();
    }
  }
  ctx.restore();
  // The dark line of the lips, and the upper fangs over the open jaw.
  ctx.strokeStyle = "#2a1810";
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(10.1, 1.6);
  ctx.quadraticCurveTo(9.2, 3, 7.8, 3.3);
  ctx.quadraticCurveTo(6, 3.4, 4.2, 3.4);
  ctx.stroke();
  if (open > 0.05) {
    ctx.fillStyle = "#fffaf0";
    for (const [fx, len] of [[8.6, 1.9], [5.4, 1.1]]) {
      ctx.beginPath();
      ctx.moveTo(fx - 0.45, 3.1);
      ctx.quadraticCurveTo(fx - 0.2, 3.4 + len * open, fx + 0.1, 3.4 + len * open * 1.1);
      ctx.quadraticCurveTo(fx + 0.3, 3.8, fx + 0.45, 3.1);
      ctx.closePath();
      ctx.fill();
    }
  }
  // The nose.
  ctx.fillStyle = c.nose;
  ctx.beginPath();
  ctx.moveTo(9.2, -0.9);
  ctx.quadraticCurveTo(10.9, -0.9, 10.6, 0.5);
  ctx.quadraticCurveTo(10.2, 1.3, 9.6, 1.1);
  ctx.quadraticCurveTo(9.1, 0.2, 9.2, -0.9);
  ctx.fill();
  disc(ctx, rgba("#000000", 0.5), 10.2, 0.6, 0.35, 0.25);
  ear(-1.8, -5.2, true);
  // Whiskers.
  if (alive) {
    ctx.strokeStyle = "rgba(255,250,236,0.5)";
    ctx.lineWidth = 0.18;
    for (const [ty, bend] of [[0.8, -0.6], [1.8, 0], [2.8, 0.8]]) {
      ctx.beginPath();
      ctx.moveTo(8.6, 1.8);
      ctx.quadraticCurveTo(11.6, 1.6 + ty * 0.5 + bend * 0.3, 14, ty + bend);
      ctx.stroke();
    }
  }
  // The eye: an amber iris, a round pupil, a glint; in the dark of the
  // jungle it shines.
  const ex = 4.5, ey = -2.1;
  if (glow && alive && yawn < 0.4) {
    const alpha = ctx.globalAlpha;
    const gw = glow.w * 0.55, gh = glow.h * 0.55;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = alpha * Math.min(1, 0.25 + crouch * 0.5 + snarl * 0.3) * (1 - rest * 0.6);
    ctx.drawImage(glow, ex - gw / 2, ey - gh / 2, gw, gh);
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = "source-over";
  }
  const blink = alive && (t * 0.37 + seed * 0.71) % 6 > 5.86 && snarl < 0.5;
  const squint = blink ? 0.12 : Math.max(0.1, (1 - snarl * 0.4) * (1 - yawn * 0.92) * (1 - rest * 0.55));
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(-0.22);
  const eye = new Path2D();
  eye.moveTo(-1.7, 0.2);
  eye.quadraticCurveTo(-0.1, -1.35, 1.7, -0.2);
  eye.quadraticCurveTo(0.1, 1.2, -1.7, 0.2);
  // Pale fur rims the eye; a dark line runs back from its corner.
  ctx.save();
  ctx.scale(1.25, 1.35);
  ctx.fillStyle = rgba(c.belly, alive ? 0.85 : 0.4);
  ctx.fill(eye);
  ctx.restore();
  ctx.strokeStyle = rgba(c.spot, 0.9);
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(-1.6, 0.25);
  ctx.quadraticCurveTo(-2.8, 0.6, -3.6, 1.4);
  ctx.stroke();
  ctx.scale(1, squint);
  if (alive) {
    const iris = ctx.createRadialGradient(-0.1, -0.25, 0.1, 0, 0, 1.2);
    iris.addColorStop(0, crouch > 0.5 || snarl > 0.3 ? c.hunt : c.iris[0]);
    iris.addColorStop(1, c.iris[1]);
    ctx.fillStyle = iris;
  } else {
    ctx.fillStyle = c.inside;
  }
  ctx.fill(eye);
  ctx.save();
  ctx.clip(eye);
  disc(ctx, alive ? "#0c0804" : c.spot, clamp(look, -1, 1) * 0.5, -0.05, 0.4 + crouch * 0.2 + snarl * 0.1);
  disc(ctx, "rgba(255,255,255,0.9)", -0.4 + clamp(look, -1, 1) * 0.4, -0.45, 0.24);
  ctx.restore();
  ctx.strokeStyle = "#1a0e06";
  ctx.lineWidth = 0.4 / Math.max(0.3, squint);
  ctx.stroke(eye);
  ctx.restore();
  ctx.restore();
}

// A closed smooth curve through `pts` (Catmull-Rom), added to `path`.
function curvePath(path, pts) {
  const n = pts.length;
  const at = (i) => pts[(i + n) % n];
  path.moveTo(...pts[0]);
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    path.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  path.closePath();
}
