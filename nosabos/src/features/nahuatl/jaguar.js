import { randomSeed } from "./pixelArt.js";
import { celFill, disc, mix, rgba, snap, vgrad } from "./smoothArt.js";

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
    lit: "#ffce65", coat: "#e89530", shade: "#a34f1d", deep: "#552216", far: "#71351b", belly: "#ffedcb", spot: "#211119",
    inside: "#a9662a", rim: "#e8f4cc", rimAlpha: 0.45, sheen: 0.8, nose: "#a8645a", ear: "#221406", iris: ["#f2cf5a", "#a8641a"], hunt: "#fff07a",
  },
  pale: {
    lit: "#ffedb3", coat: "#edba68", shade: "#b4753d", deep: "#633922", far: "#82502e", belly: "#fff7e3", spot: "#261622",
    inside: "#bf8b48", rim: "#eef6d6", rimAlpha: 0.45, sheen: 0.8, nose: "#b8786c", ear: "#2a1a0a", iris: ["#f0dc7a", "#b07a24"], hunt: "#fff490",
  },
  black: {
    lit: "#657695", coat: "#35415c", shade: "#1c2336", deep: "#0c1023", far: "#11172b", belly: "#8492aa", spot: "#0a0d1e",
    inside: "#2f384e", rim: "#afe9ed", rimAlpha: 0.95, sheen: 0.9, nose: "#615365", ear: "#0b1124", iris: ["#e4ff7a", "#85bf30"], hunt: "#deff68",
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
  haunch: [-11, -11, 8.6, 7.2], body: [-1, -9.6, 15, 5.6, 0.18], chest: [9.5, -7.2, 6.6, 6.4], head: [19.5, -10.8], tilt: 0.04,
  elbow: [7.6, -4.6], wrist: [12.6, -2.4], paw: [14.4, -1.3],
  knee: [-4.4, -5.6], hock: [-12.4, -2.6], hpaw: [-6.4, -1.3],
  tail: [-18.5, -11.5], tailA: [PI - 0.8, PI - 0.5, PI - 0.15, PI + 0.25, PI + 0.95],
};
const LEAP = {
  haunch: [-12, -9, 7.6, 5.8], body: [0, -9.2, 19, 4.9, 0], chest: [12, -9.6, 6.2, 5.8], head: [22, -14.4], tilt: 0.05,
  elbow: [18, -4.4], wrist: [27, -3.8], paw: [32.6, -3.2],
  knee: [-16, -6.2], hock: [-24, -4.8], hpaw: [-29.6, -2.2],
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
  // Broad, uneven crescents stay legible at game scale.
  disc(ctx, c.inside, x, y, r * 0.82, r * 0.68);
  ctx.beginPath();
  for (let k = 0; k < 3; k++) {
    const a = rot + k * tau / 3;
    const end = a + (k === gap % 3 ? 0.86 : 1.72);
    ctx.moveTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.72);
    ctx.ellipse(x, y, r * 0.85, r * 0.72, 0, a, end);
  }
  ctx.lineCap = "round";
  ctx.lineWidth = r * 0.48;
  ctx.strokeStyle = c.spot;
  ctx.stroke();
  if (dots) disc(ctx, c.spot, x, y, r * 0.25, r * 0.2, rot);
}

// One continuous coat over the joints. Each segment winds the same way
// as its round caps so folded knees and elbows never cut holes in the fur.
function limb(ctx, c, pts, widths, thick, spotShift, claws = 0) {
  const near = spotShift !== null;
  const skin = new Path2D();
  const radii = widths.map(w => w * thick * 0.5);
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i], r = radii[i];
    ellipsePath(skin, x, y, r, r);
    if (!i) continue;
    const [px, py] = pts[i - 1], pr = radii[i - 1];
    const angle = Math.atan2(y - py, x - px);
    const dx = Math.sin(angle), dy = -Math.cos(angle);
    skin.moveTo(px + dx * pr, py + dy * pr);
    skin.lineTo(x + dx * r, y + dy * r);
    skin.lineTo(x - dx * r, y - dy * r);
    skin.lineTo(px - dx * pr, py - dy * pr);
    skin.closePath();
  }
  const [px, py] = pts.at(-1);
  const [sx, sy] = pts[0];
  const base = near ? c.coat : c.far;
  ctx.save();
  ctx.translate(-0.38, 0.42);
  ctx.fillStyle = rgba(c.deep, 0.82);
  ctx.fill(skin);
  ctx.restore();
  ctx.fillStyle = near ? c.shade : c.deep;
  ctx.fill(skin);
  ctx.save();
  ctx.clip(skin);
  ctx.translate(1.1, -0.75);
  ctx.fillStyle = base;
  ctx.fill(skin);
  ctx.restore();
  if (near) {
    disc(ctx, rgba(c.lit, 0.6), sx + 0.7, sy - 1.45, radii[0] * 0.8, 1.45, -0.42);
    for (let i = 0; i < 3; i++) {
      const [x, y] = mixPoint(pts[i], pts[i + 1], 0.45 + spotShift);
      disc(ctx, c.spot, x + 0.54, y, 0.77 - i * 0.1, 0.56);
      if (i < 2) disc(ctx, c.spot, x - 1, y - 0.8, 0.54, 0.46);
    }
    if (!c.stone) rosette(ctx, c, sx, sy - 0.5, 1.36, spotShift * 32, 1, 1);
  }
  // Rounded knuckles, a light sock and three toes gripping the ground.
  const sock = near ? mix(c.coat, c.belly, 0.74) : c.shade;
  disc(ctx, c.deep, px + 1, py + 0.24, 3.15, 1.48);
  disc(ctx, base, px + 0.84, py - 0.32, 3.02, 1.67);
  for (let i = 2; i >= 0; i--) {
    const x = px + 0.2 + i * 1.35, y = py + 0.35 - i * 0.06;
    if (claws > 0.1) {
      ctx.fillStyle = "#fff6d3";
      ctx.beginPath();
      ctx.moveTo(x + 0.3, y);
      ctx.quadraticCurveTo(x + 1.6, y, x + 1 + 1.15 * claws, y + 1.5 * claws);
      ctx.lineTo(x + 0.2, y + 0.8);
      ctx.fill();
    }
    disc(ctx, c.deep, x, y, 1.21, 1.17, -0.24);
    disc(ctx, sock, x - 0.15, y - 0.12, 1.17, 1.09, -0.24);
  }
}

// The tail: a chain of short segments from the rump. Its root holds the
// pose; a slow wave travels down it, growing toward the tip, which every few
// seconds flicks up and curls (quicker and sharper when the cat is tense).
// Hanging from a branch it swings like a rope; in the air it streams out
// behind. Lying or sitting, it rests along the ground.
function drawTail(ctx, c, p, t, { crouch, leap, dangle, seed, alive, grounded, thick }) {
  const n = 22, length = 22 * (1 - 0.82 * p.front);
  const ctrl = p.tailA;
  const angleAt = (u) => {
    const f = u * (ctrl.length - 1);
    const i = Math.min(ctrl.length - 2, Math.floor(f));
    return lerp(ctrl[i], ctrl[i + 1], f - i);
  };
  const moving = alive * (1 - leap);
  // Crossfade two clocks. Changing the frequency of an absolute clock
  // directly would make the tail jump as the heartbeat rises.
  const wave = (freq, period, duration) => {
    const since = ((t + seed * 1.31) % period) / duration;
    const flick = since < 1 ? Math.sin(since * PI) ** 2 : 0;
    return u => Math.sin(t * freq - u * 2.4 + seed * 1.7) * 0.24 * u ** 1.5 +
      flick * Math.max(0, (u - 0.48) / 0.52) ** 2;
  };
  const calmWave = wave(0.92, 4.8 + (seed % 3) * 0.7, 0.55);
  const tenseWave = wave(4, 1.3, 0.35);
  const bend = (u) =>
    moving * (1 - dangle) * lerp(calmWave(u), tenseWave(u), crouch) +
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
      x = x0 + step * clamp(dx * 2, -1, 1);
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

// Pose weights come from jaguarMotion or a fixed pose for scenery and
// icons. Pitch is in radians and nod is in the rig’s local coordinates.
export function drawJaguar(ctx, x, y, facing, t, pose = {}, glow = null) {
  const crouch = clamp(pose.crouch || 0, 0, 1);
  const leapAmount = clamp(pose.leap || 0, 0, 1);
  const stand = clamp(pose.stand || 0, 0, 1);
  const sit = clamp(pose.sit || 0, 0, 1);
  const snarl = clamp(pose.snarl || 0, 0, 1);
  const yawn = clamp(pose.yawn || 0, 0, 1);
  const rest = clamp(pose.rest || 0, 0, 1);
  const dangle = clamp(pose.dangle || 0, 0, 1);
  // Lying over the branch, the cat can look around before its hind
  // feet have pulled up enough to pivot the whole body.
  const gaze = clamp(pose.front || 0, 0, 1);
  const front = gaze * (1 - dangle) ** 2;
  const alert = clamp(pose.alert || 0, 0, 1);
  const reach = clamp(pose.reach || 0, 0, 1);
  const swipe = clamp(pose.swipe || 0, 0, 1);
  const load = clamp(pose.load || 0, 0, 1);
  const build = clamp(pose.build || 0, -1, 1);
  const seed = pose.seed || 0;
  const c = pose.stone ? COATS.stone : COATS[pose.coat] || COATS.gold;
  const alive = c.stone ? 0 : 1;
  const marks = patternFor(seed);
  const base = blendPose(blendPose(LYING, STAND, stand), SIT, sit);
  let p = blendPose(blendPose(base, CROUCH, crouch), LEAP, leapAmount);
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
  // Tuck the hocks before the forepaws come down, and drive the
  // shoulders forward while the rear feet are still planted.
  const tuck = pose.tuck || 0;
  p.hpaw = mixPoint(p.hpaw, [-7, -4], tuck);
  p.hock = mixPoint(p.hock, [-15, -7.5], tuck);
  p.knee = mixPoint(p.knee, [-4, -8], tuck);
  const swing = Math.sin(t * 1.85 + seed) * dangle * alive;
  p.wrist = [p.wrist[0] + reach * 2 + swing, p.wrist[1] - reach * 2];
  p.paw = [p.paw[0] + reach * 4 + swing * 2, p.paw[1] - reach * 3.8];
  p.hpaw[0] += swing * 1.1;
  p.chest = [p.chest[0] - load * 2, p.chest[1] + load * 1.4, ...p.chest.slice(2)];
  p.haunch = [p.haunch[0] - load * 1.4, p.haunch[1] + load * 2.1, ...p.haunch.slice(2)];
  p.tail = [p.tail[0] - load, p.tail[1] + load * 2];
  p.head = [p.head[0] - load * 2.6, p.head[1] + load * 1.6 - alert * 1.6 - snarl * 1.5 + (pose.nod || 0)];
  p.tilt += (pose.pitch || 0) - snarl * 0.19;
  // Rotate through a chest-on stance as the dog passes underneath.
  p.front = front;
  if (front) {
    p.chest[0] *= 1 - front;
    p.haunch[0] *= 1 - front;
    p.body = [...p.body];
    p.body[0] *= 1 - front;
    p.body[2] = lerp(p.body[2], 6, front);
    p.body[4] *= 1 - front;
    p.head[0] *= 1 - front;
    p.tail[0] *= 1 - front;
    p.elbow = mixPoint(p.elbow, [4.4 + 1.8 * leapAmount, p.elbow[1]], front);
    p.wrist = mixPoint(p.wrist, [4 + 3.2 * leapAmount, p.wrist[1]], front);
    p.paw = mixPoint(p.paw, [3.1 + 5.2 * leapAmount, p.paw[1] + 1.8 * leapAmount], front);
    p.knee = mixPoint(p.knee, [-5.7, p.knee[1]], front);
    p.hock = mixPoint(p.hock, [-6, p.hock[1]], front);
    p.hpaw = mixPoint(p.hpaw, [-6, p.hpaw[1] - 1.2], front);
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
  const shoulder = [cx0 + 0.4 + front * 3, cy - cry * 0.2];
  const hip = [hx0 + 0.6 - front * 4, hy0 + 0.4];
  const head = [p.head[0], p.head[1] - breath * 0.6];
  const tailInFront = sit * (1 - crouch) * (1 - leapAmount) > 0.5 && front < 0.5;
  const tailArgs = { crouch, leap: leapAmount, dangle, seed, alive, grounded: dangle < 0.5 && leapAmount < 0.5, thick };

  ctx.save();
  ctx.translate(snap(ctx, x), snap(ctx, y));
  const size = SIZE * (pose.size || 1);
  ctx.scale(facing * size, size);
  if (dangle < 0.5 && !pose.airborne && leapAmount < 0.5) {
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
  const arm = [shoulder, p.elbow, p.wrist, p.paw];
  const farFore = arm.map(([x, y], i) => [
    lerp(x + i * (1.8 - 3.8 * leapAmount - 3.3 * reach), -4.6, front),
    y - i * (0.24 + leapAmount * 0.85) + reach * i * 1.25,
  ]);
  const farHind = [hip, p.knee, p.hock, p.hpaw].map(([x, y], i) => [
    lerp(x - i * (1.85 - 4.8 * leapAmount), 5, front), y - i * (0.26 + leapAmount * 0.8),
  ]);
  // The far paws stay on the branch as the near ones hang over its edge.
  if (dangle) {
    for (const leg of [farFore, farHind]) {
      for (const joint of leg) joint[1] = lerp(joint[1], Math.min(-2, joint[1]), dangle);
    }
  }
  limb(ctx, c, farHind, [6.6, 4.6, 3.1, 2.8], thick, null);
  if (front <= 0.54) limb(ctx, c, farFore, [5.8, 4.2, 3, 2.8], thick, null, leapAmount);
  if (!tailInFront) drawTail(ctx, c, p, t, tailArgs);

  // The crown, nape and throat share the same contour as the torso.
  const face = headAndNeck(head, p.tilt, gaze, build, yawn, cx0, cy, crx, cry, hx0, hy0 - hry);
  const sil = new Path2D();
  ellipsePath(sil, hx0, hy0, hrx, hry);
  ellipsePath(sil, bx, by, brx, bry, bangle);
  ellipsePath(sil, cx0, cy, crx, cry);
  // Connect the hips and shoulder blades with a continuous dorsal line.
  sil.moveTo(hx0, hy0 - hry);
  sil.bezierCurveTo(hx0 + 6, hy0 - hry, cx0 - 8, cy - cry, cx0, cy - cry);
  sil.lineTo(cx0, cy);
  sil.lineTo(hx0, hy0);
  sil.closePath();
  sil.addPath(face.neck, face.matrix);
  sil.addPath(face.outline, face.matrix);
  const top = Math.min(hy0 - hry, by - bry, cy - cry);
  const bottom = Math.max(hy0 + hry, by + bry, cy + cry);
  // Moonlight along the back: the silhouette, lifted, in the rim color,
  // shows as a fine edge above the coat.
  if (alive) {
    ctx.save();
    ctx.translate(0, 0.55);
    ctx.fillStyle = "#120f1b";
    ctx.fill(sil);
    ctx.translate(0.15, -1.12);
    ctx.fillStyle = rgba(c.rim, c.rimAlpha);
    ctx.fill(sil);
    ctx.restore();
  }
  ctx.fillStyle = celFill(ctx, 1, top, 0, bottom, c.lit, c.coat, c.shade);
  ctx.fill(sil);
  ctx.save();
  ctx.clip(sil);
  // Pale fur along the underside of the barrel.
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
    const scale = r.part === "body" ? 1 - front : 1;
    if (scale > 0.12) rosette(ctx, c, rx, ry, (1.75 - Math.abs(r.v) * 0.45) * r.size * scale, r.rot, r.dots, r.gap);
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
  // Under the jaw the lighter fur continues behind the forelegs.
  ctx.save();
  applyHeadTransform(ctx, face.matrix);
  ctx.fillStyle = mix(c.belly, c.shade, 0.18);
  ctx.fill(face.bib);
  const stretch = clamp((cy - head[1] - 3) / 4, 0, 1) * (1 - front);
  for (const [i, [x, y]] of face.markings.entries()) {
    const r = (0.7 - i * 0.08) * stretch;
    if (r > 0.1) disc(ctx, c.spot, x + 0.38, y + 0.98, r, r * 0.73, -0.48);
  }
  ctx.restore();
  // The jungle's green light from below.
  if (alive) {
    ctx.fillStyle = vgrad(ctx, bottom - 5, bottom, [[0, "rgba(30,80,40,0)"], [1, "rgba(30,80,40,0.28)"]]);
    ctx.fillRect(-60, bottom - 5, 120, 5);
  }
  ctx.restore();

  // Near legs, heavy and spotted, with big round paws.
  limb(ctx, c, [hip, p.knee, p.hock, p.hpaw], [8.8, 5.7, 3.4, 3], thick, marks.legs[0]);
  const widths = [7.6, 5.2, 3.6, 3.2];
  if (front > 0.54) {
    // As the shoulders turn, the other leg clears the chest. Swing it
    // out from behind the leading leg instead of showing a third paw.
    const turn = (front - 0.54) / 0.46;
    ctx.save();
    ctx.scale(-1, 1);
    limb(ctx, c, arm.map(([x, y]) => [lerp(-x + 1.8, x, turn), y]), widths, thick, marks.legs[1], leapAmount);
    ctx.restore();
  }
  // The far paw stays planted as the near arm sweeps down and out.
  if (swipe) {
    arm[1] = mixPoint(p.elbow, [15, -9], swipe);
    arm[2] = mixPoint(p.wrist, [23, -5], swipe);
    arm[3] = mixPoint(p.paw, [27, -3], swipe);
  }
  limb(ctx, c, arm, widths, thick, marks.legs[1], Math.max(leapAmount, reach, swipe));
  if (tailInFront) drawTail(ctx, c, p, t, tailArgs);

  drawHead(ctx, c, face, t, {
    front: gaze, alert, snarl, yawn, rest, crouch, seed, look: pose.look || 0, glow, alive, scar: pose.scar, marks,
  });
  ctx.restore();
}

function applyHeadTransform(ctx, { a, b, c, d, e, f }) {
  ctx.transform(a, b, c, d, e, f);
}

// Map the shoulder into the moving head’s coordinates so the contour
// can run all the way from the back, over the brow and under the chin.
// Both the base coat and the markings use this exact curve.
function headAndNeck([hx, hy], tilt, front, build, yawn, cx, cy, rx, ry, rumpX, rumpY) {
  const side = 1 - front;
  const scale = 1.04 + build * 0.06;
  const angle = (tilt - yawn * 0.32) * side;
  const a = scale * Math.cos(angle), b = scale * Math.sin(angle);
  const matrix = new DOMMatrix([a, b, -b, a, hx - 1.3 * side, hy]);
  const inverse = matrix.inverse();
  const local = (x, y) => [
    inverse.a * x + inverse.c * y + inverse.e,
    inverse.b * x + inverse.d * y + inverse.f,
  ];
  // Start tangent to the midpoint of the dorsal Bézier. As the cat sits
  // up, the neck inherits the slope of the spine.
  const midX = (rumpX + cx) / 2 - 0.75, midY = (rumpY + cy - ry) / 2;
  const nape = local(midX, midY);
  const shoulder = local(midX + (cx - rumpX - 7) * 0.38, midY + (cy - ry - rumpY) * 0.38);
  const breast = local(cx + 0.58 * rx, cy + 0.72 * ry);
  const throat = local(cx + 1.09 * rx, cy + 0.25 * ry);
  const cheek = 5.1 + build * 0.44;
  const crest = [-7.2 - side * 4.6, -3.64 + 1.54 * side];
  const crown = [-4.45, -5.38];
  const neck = new Path2D();
  neck.moveTo(...nape);
  neck.bezierCurveTo(...shoulder, ...crest, ...crown);
  neck.quadraticCurveTo(1, -4, 3.6, cheek - 0.3);
  neck.bezierCurveTo(-0.14, cheek + 0.72, ...throat, ...breast);
  neck.quadraticCurveTo(...local(cx, cy + ry * 0.4), ...nape);
  neck.closePath();

  const outline = new Path2D();
  outline.moveTo(...crown);
  outline.bezierCurveTo(-1.5, -7.04, 3.75, -6.56, 5.85, -4.05);
  outline.bezierCurveTo(6.82, -2.9, 7.48, -0.9, 7.53, 0.78);
  outline.bezierCurveTo(7.65, 3.22, 5.45, cheek, 3.05, cheek);
  outline.bezierCurveTo(0.15, cheek + 0.7, -3.6, cheek + 0.55, -5.9, 3.75);
  outline.bezierCurveTo(-7.52, 2.7, -7.72 - 1.35 * side, 1.15, -7.53 - 1.6 * side, -0.21);
  outline.quadraticCurveTo(-7.2 - side * 0.9, -3.85, ...crown);
  outline.closePath();

  const bib = new Path2D();
  bib.moveTo(-4.9, 2.1);
  bib.quadraticCurveTo(-2.6, 5, ...local(cx - 0.21 * rx, cy));
  bib.quadraticCurveTo(...local(cx, cy + ry * 1.15), ...breast);
  bib.quadraticCurveTo(throat[0] + 2.5, throat[1], 4.7, 3);
  bib.closePath();
  // Smaller spots follow the same curve, from the shoulders to the ear.
  const markings = [0.47, 0.59].map(u => {
    const v = 1 - u;
    return nape.map((p, i) => v ** 3 * p + 3 * v * u * (v * shoulder[i] + u * crest[i]) + u ** 3 * crown[i]);
  });
  return { matrix, outline, neck, bib, markings };
}

const BROW_LIGHT = new Path2D("M-12 -9H9V-2.4 Q5 -4.3 2 -3.87 Q-1 -3.35 -4 -3.87 Q-7 -4.4 -10 -1Z");
const CHEEK_SHADE = new Path2D("M-9.6 -0.8 C-7.9 -0.7 -6.7 -2.5 -4 -1.6 C0 0.05 2 0.8 7.7 -1.4 L9 9 H-5 Q-4.6 4.2 -7.68 2.15 Q-6.86 2.31 -6.3 2.01 Q-7.96 1.82 -9.02 0.54 Q-8.08 0.81 -7.36 0.56 Q-8.9 0.44 -9.6 -0.8Z");
const CHEEK_FUR = new Path2D("M8 1.6 C4.4 2.6 0 1.6 -3.8 2.52 Q-4.9 2.83 -6.36 2.08 Q-5.86 2.85 -4.62 3.11 L-5.86 3.16 Q-4.8 4.18 -3.72 4.31 L-4.9 4.42 Q-3.1 6.2 0 6.8 L8 7Z");

// The muzzle and brow turn across the skull. At the middle of a turn
// both eyes face out of the scene and the paws brace under the chest.
function drawHead(ctx, c, face, t, { front, alert, snarl, yawn, rest, crouch, seed, look, glow, alive, scar, marks }) {
  const side = 1 - front;
  const open = Math.max(snarl, yawn);
  const ink = "#130e19";
  const pale = c.belly;
  const focus = Math.max(alert * 0.6, crouch, snarl);
  ctx.save();
  const { matrix, outline } = face;
  applyHeadTransform(ctx, matrix);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  function patch(color, points, stroke = 0) {
    const path = new Path2D();
    curvePath(path, points);
    if (stroke) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = stroke;
      ctx.stroke(path);
    }
    ctx.fillStyle = color;
    ctx.fill(path);
    return path;
  }

  function ear(x, near) {
    const flick = ((t + seed * 0.67 + (near ? 0 : 0.14)) % 3.8) / 0.34;
    const twitch = flick < 1 ? Math.sin(flick * PI) * 0.58 * alive : 0;
    ctx.save();
    ctx.translate(x, -4.3);
    ctx.scale(near ? 1 : -1, 1);
    ctx.rotate(-0.28 - snarl * 1.05 - crouch * 0.32 + alert * 0.2 - twitch);
    const shape = new Path2D("M-2 1 Q-3 -3.7 -0.6 -3.9 Q2.1 -4.1 2.1 1Z");
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = rgba(c.rim, c.rimAlpha);
    ctx.stroke(shape);
    ctx.fillStyle = c.ear;
    ctx.fill(shape);
    disc(ctx, pale, -1.22, -2.05, 0.67, 1.13, 0.18);
    disc(ctx, near ? c.nose : c.shade, 0.56, -1.1, 1, 1.96, -0.3);
    if (near && scar) patch(c.coat, [[-1.8, -2.7], [0, -2], [-1.8, -1.5]]);
    ctx.restore();
  }
  ear(2.2 + 3.4 * front, false);
  ear(-4.5 - front, true);

  // Only the underside casts a shadow. Leave the back of the cheek
  // open to the shoulder, with short tufts swept back from the muzzle.
  ctx.save();
  ctx.translate(0, 0.46);
  ctx.clip(outline);
  ctx.fillStyle = rgba(c.deep, 0.35);
  ctx.beginPath();
  ctx.ellipse(0.4, 4.2, 5.4, 2.4, 0, 0, tau);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.clip(outline);
  ctx.fillStyle = c.coat;
  ctx.fill(outline);
  ctx.fillStyle = c.lit;
  ctx.fill(BROW_LIGHT);
  ctx.fillStyle = c.shade;
  ctx.fill(CHEEK_SHADE);
  ctx.fillStyle = pale;
  ctx.fill(CHEEK_FUR);
  for (const [dx, dy, r] of marks.head) {
    disc(ctx, c.spot, dx - front * 0.8, dy, r * 1.24, r);
    if (front > 0.3 && dx < -1) disc(ctx, c.spot, -dx + front * 0.8, dy, r * front, r * front);
  }
  for (const [x, y, r] of [[-6.9, -2.36, 0.63], [-7.6, -0.6, 0.83], [-6.56, 0.56, 0.46]]) {
    disc(ctx, c.spot, x, y, r, r * 0.72, -0.43);
  }
  ctx.restore();

  // Keep the rear hinge fixed as the lower lip descends.
  const mx = 5.5 * side;
  const drop = Math.max(yawn * 5, snarl * 3.9);
  const chin = mx - side * drop * 0.38;
  const jaw = 3.94 + drop;
  const mw = 3.7 + front * 0.45;
  const chinEdge = new Path2D();
  chinEdge.moveTo(mx + mw, 1.9);
  chinEdge.bezierCurveTo(mx + mw + 0.46, 3.6, chin + 3.58, jaw + 1.42, chin + 1.1, jaw + 1.64);
  const jawline = new Path2D(chinEdge);
  jawline.bezierCurveTo(chin - 2.9, jaw + 2.13, mx - mw - 1.3, 5.3, mx - mw - 1, 2.35);
  jawline.closePath();
  ctx.fillStyle = pale;
  ctx.fill(jawline);
  chinEdge.bezierCurveTo(chin - 0.68, jaw + 1.94, chin - 2.46, jaw + 1.26, chin - 2.84, jaw + 0.64);
  ctx.lineWidth = 0.38;
  ctx.strokeStyle = rgba(ink, side);
  ctx.stroke(chinEdge);
  patch(ink, [[mx - mw, 2.21], [mx + mw, 2], [chin + 2.8, jaw - 0.53], [chin, jaw], [chin - 2.7, jaw - 0.48]]);
  if (open > 0.05) {
    disc(ctx, "#8e293e", chin, jaw - 0.9, 2.68, 0.87 * open);
    disc(ctx, "#fc8181", chin + side * 0.38, jaw - 0.65, 1.87, 0.48 * open);
    for (const sign of [-1, 1]) {
      const x = chin + sign * 2.48;
      patch("#fffbe0", [[x - 0.49, jaw - 0.35], [x, jaw - 0.35 - 1.65 * open], [x + 0.46, jaw - 0.28]]);
    }
  }
  const nose = 8.35 * side;
  patch(c.coat, [[mx - 2, 1.1], [3.8 * side - 1.8, -3.5], [5.4 * side + 0.5, -3.4],
    [nose + 1.5, -0.2], [mx + mw, 2.2], [mx, 2.8]]);
  if (scar) {
    ctx.strokeStyle = rgba(pale, 0.86);
    ctx.lineWidth = 0.36;
    for (const k of [0, 0.84]) {
      ctx.beginPath();
      ctx.moveTo(2.7 * side + k, -5.5);
      ctx.lineTo(-1 + k - front * 2, 1.65);
      ctx.stroke();
    }
  }

  const blinkTime = (t + seed * 0.91) % 4.1;
  const blink = alive && focus < 0.5 && blinkTime < 0.18 ? Math.sin(blinkTime * PI / 0.18) : 0;
  const squint = Math.max(0.06, (1 - blink) * (1 - yawn * 0.95) * (1 - rest * 0.58) * (1 - snarl * 0.2));
  function eye(x, far) {
    ctx.save();
    ctx.translate(x, -1.45);
    ctx.scale(far ? -clamp((front - 0.18) * 2, 0, 1) : 1, 1);
    ctx.rotate((focus * 0.18 + 0.14) * squint);
    patch(pale, [[-2.4, -0.9], [1.8, -0.1], [0.8, 1.46], [-0.8, 1.35]]);
    patch(c.spot, [[-1.35, -0.3], [-3.1, 0.66], [-4, 0.51], [-3.25, 1.07], [-1, 0.48]]);
    patch(ink, [[1.7, 0], [1.55, 1.15], [0.5, 2.05], [0.8, 1.16]]);
    if (alive && glow && squint > 0.25) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha *= squint * (0.3 + focus * 0.7);
      ctx.drawImage(glow, -4.5, -4.5, 9, 9);
      ctx.restore();
    }
    ctx.scale(1, squint);
    const lid = patch(alive ? c.iris[1] : c.inside, [[-2.1, -0.64], [-0.4, -0.94], [1.76, -0.13], [0.74, 0.9], [-0.98, 0.69]], 1.12 / Math.max(0.4, squint));
    ctx.clip(lid);
    if (alive) {
      disc(ctx, focus > 0.44 ? c.hunt : c.iris[0], 0, 0.28, 1.64, 1.05);
      const pupil = side * clamp(look, -1, 1) * 0.63;
      disc(ctx, ink, pupil, 0, 0.54, 0.86);
      disc(ctx, "#ffffff", pupil - 0.43, -0.41, 0.3);
    }
    ctx.restore();
  }
  if (front > 0.18) eye(lerp(7.1, 3.2, front), true);
  eye(lerp(3.46, -3.2, front), false);

  // Whisker pads lift away from the canines during the snarl.
  for (const sign of [1, -1]) {
    const x = mx + sign * 1.69;
    const y = 2.16 - snarl * 0.46;
    if (open > 0.06) {
      const fx = mx + sign * 2.46;
      patch("#fffbe5", [[fx - 0.77, y], [fx + 0.73, y], [fx - 0.42 * sign, y + 1.3 + open * 2.65]], 0.28);
    }
    disc(ctx, pale, x, y, 2.32, 1.62, sign * -0.22);
    for (let k = 0; k < 3; k++) disc(ctx, c.spot, x + (k - 1) * 0.85, y + (k % 2) * 0.6, 0.23);
    if (alive && (sign < 0 || front > 0.5)) {
      ctx.strokeStyle = "rgba(255,250,236,0.65)";
      ctx.lineWidth = 0.16;
      for (const k of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, y + k * 0.32);
        ctx.quadraticCurveTo(x + sign * 4, y + k, x + sign * 7.8, y + 2.5 + k * 1.8);
        ctx.stroke();
      }
    }
  }
  // The lip line remains visible as the jaw closes.
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.33;
  ctx.beginPath();
  const lip = 3.35 - 0.46 * snarl;
  ctx.moveTo(mx - 3.28, lip + 0.08);
  ctx.quadraticCurveTo(mx - 1.7, lip + 0.69, mx, lip);
  ctx.quadraticCurveTo(mx + 1.7, lip + 0.69, mx + 3.28, lip + 0.08);
  ctx.stroke();
  patch(ink, [[nose - 1.72, -0.01], [nose + 1.65, -0.14], [nose + 1.32, 0.84], [nose, 1.65], [nose - 1.45, 0.86]]);
  disc(ctx, c.nose, nose, 0.28, 1.34, 0.48);
  if (snarl) {
    for (const k of [0, 1]) disc(ctx, rgba(c.deep, snarl), nose - side * (1 + k * 0.7), -0.86 - k * 0.72, 1.15, 0.24, -0.31 * side);
  }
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
