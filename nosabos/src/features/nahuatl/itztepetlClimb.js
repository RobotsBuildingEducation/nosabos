import { randomSeed } from "./pixelArt.js";
import { celBands, celFill, disc, glow, marigoldBloom, mix, rgba, verticalCel } from "./smoothArt.js";
import { groundLine, levelById } from "./mictlanLevels.js";

// Itztepetl, the mountain of knives. The dead climbed over it on their way
// down, and its blades of obsidian cut them as they went. Its road is no
// level road but a climb (mictlanLevels.js says where the dog's feet go):
// from the landing by the black water it goes up in broken pitches, ledges
// and little drops to the crest where the memory lies, and tips over it.
//
// This paints everything along that climb, smooth, for levelScenery.js to
// bake: the slope rising behind the road and the knives standing on it, the
// road of knapped glass, its broken front lip, the cliff under it falling
// away into mist (the water only at its foot, by the portal), and the great
// knives right in front of the eye. It also tells levelWorld.js where the
// big knives stand, for the light running down their edges and the rags of
// the dead caught on them.

const W = 680;
const H = 360;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// Where the dog's feet go, at x.
export const climbAt = groundLine(levelById.iztepetl);
// The road's back edge sits this far above his feet, its lip this far below.
const BACK = 9;
const LIP = 9;
// Where the trial's field of glass is (where he must not run).
const FIELD = levelById.iztepetl.trial;

function along(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x > pts[i][0]) continue;
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts.at(-1)[1];
}

// The road's front lip: a broken edge, never quite straight.
export const ITZ_LIP = (() => {
  const rand = randomSeed(3301);
  const pts = [];
  for (let x = -8; x <= W + 8; x += rand(3, 7)) pts.push([x, climbAt(x) + LIP + rand(-0.8, 1.8)]);
  return pts;
})();
const lipAt = (x) => along(ITZ_LIP, x);
const backAt = (x) => climbAt(x) - BACK;

// The ridge of the slope behind the road: every other point a tooth.
const RIDGE = (() => {
  const rand = randomSeed(3307);
  const pts = [];
  let k = 0;
  for (let x = -10; x <= W + 10; x += rand(4, 11), k++) {
    pts.push([x, climbAt(x) - BACK - 12 - (k % 2 ? rand(7, 17) : rand(0, 5))]);
  }
  return pts;
})();

// Where the mountain's foot goes down into the water, west of the climb:
// from the lip to below the bottom of the picture. West of it is the water.
export const ITZ_FOOT = [
  [96, lipAt(96)], [104, 298], [101, 306], [112, 318], [109, 327], [122, 338], [119, 347], [132, 357], [129, 368],
];

// ---------------------------------------------------------------- knives

// A knife of obsidian: a long blade knapped to an edge, its two faces meeting
// in a ridge down the middle, each edge scalloped where the flakes came off.
// A knife is { x, base, h, w, lean, bow, flakes, ridge }: rooted at (x,
// base), `h` long, `w` half as wide as its widest, tipped `lean` radians
// from upright (east is +), bowed sideways by `bow`. `side` -1 is its west
// edge, 1 its east edge, 0 its ridge; `u` runs from its root (0) to its tip.
export function knifePoint(k, u, side = 0) {
  const ax = Math.sin(k.lean), ay = -Math.cos(k.lean);
  const nx = -ay, ny = ax;
  const half = k.w * (1 - u) ** 0.85 * Math.min(1, 0.7 + u * 2.5);
  const bend = k.bow * Math.sin(u * Math.PI);
  const cx = k.x + ax * k.h * u + nx * bend;
  const cy = k.base + ay * k.h * u + ny * bend;
  const off = side
    ? side * half * (1 - 0.2 * Math.abs(Math.sin(u * k.flakes * Math.PI + (side > 0 ? 0.9 : 0))))
    : half * k.ridge;
  return [cx + nx * off, cy + ny * off];
}

function makeKnife(rand, x, base, h, w, lean, more = {}) {
  return { x, base, h, w, lean, bow: rand(-0.06, 0.06) * h, flakes: rand(5, 11), ridge: rand(-0.3, 0.15), ...more };
}

function fillPoly(ctx, fill, pts) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

function strokePath(ctx, pts, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

// A gradient from a knife's root to its tip.
function rootToTip(ctx, k, stops, dim = 0) {
  const [bx, by] = knifePoint(k, 0);
  const [tx, ty] = knifePoint(k, 1);
  const g = ctx.createLinearGradient(bx, by, tx, ty);
  return celBands(g, dim ? stops.map(([at, color]) => [at, mix(color, "#050608", dim)]) : stops);
}

// A sparkle: a soft light with a four-pointed star through it.
function sparkle(ctx, x, y, r, alpha, color = "#dde6ee") {
  glow(ctx, x, y, r * 1.6, color, alpha * 0.6);
  ctx.strokeStyle = rgba("#ffffff", alpha);
  ctx.lineWidth = 0.3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x + r, y);
  ctx.moveTo(x, y - r * 1.3);
  ctx.lineTo(x, y + r * 1.3);
  ctx.stroke();
  disc(ctx, rgba("#ffffff", alpha), x, y, 0.4);
}

// One knife, painted: the face turned from the moon nearly black, the face
// turned to it polished, with the sky's light streaked down it; ripples where
// flakes were struck off; the razor edge lit from the tip down; a glint at
// the tip. `dim` sinks it into the night (far ones); `silhouette` keeps it
// dark but for its rim (the ones right in front of the eye).
function knife(ctx, rand, k, { dim = 0, silhouette = false } = {}) {
  const n = clamp(Math.round(k.h / 3), 12, 46);
  const us = Array.from({ length: n + 1 }, (_, i) => i / n);
  const west = us.map((u) => knifePoint(k, u, -1));
  const east = us.map((u) => knifePoint(k, u, 1));
  const ridge = us.map((u) => knifePoint(k, u, 0));
  const tip = ridge[n];
  const light = 1 - dim;
  fillPoly(ctx, rootToTip(ctx, k, silhouette
    ? [[0, "#020203"], [1, "#0a0c0f"]]
    : [[0, "#020203"], [0.6, "#07090b"], [1, "#181d22"]], dim), [...west, ...ridge.slice().reverse()]);
  fillPoly(ctx, rootToTip(ctx, k, silhouette
    ? [[0, "#040507"], [0.55, "#111519"], [0.85, "#252d35"], [1, "#45525e"]]
    : [[0, "#080a0d"], [0.35, "#181e24"], [0.72, "#3a4550"], [1, "#c4d0da"]], dim), [...ridge, ...east.slice().reverse()]);
  if (!silhouette) {
    // The sky streaked down the polished face, beside the ridge.
    const from = Math.round(n * 0.16), to = Math.round(n * 0.94);
    const streak = [];
    for (let i = from; i <= to; i++) streak.push(ridge[i]);
    for (let i = to; i >= from; i--) {
      const [rx, ry] = ridge[i], [ex, ey] = east[i];
      streak.push([rx + (ex - rx) * 0.4, ry + (ey - ry) * 0.4]);
    }
    fillPoly(ctx, rootToTip(ctx, k, [[0, rgba("#b4c2ce", 0)], [0.55, rgba("#b4c2ce", 0.14 * light)], [1, rgba("#eef4f8", 0.55 * light)]]), streak);
    // Shallow scars where flakes were struck off the lit edge.
    for (let i = 0; i < Math.round(k.h / 16); i++) {
      const u = rand(0.12, 0.8), du = rand(0.02, 0.045);
      const a = knifePoint(k, u - du, 1), b = knifePoint(k, u + du, 1), e = knifePoint(k, u, 1), r = knifePoint(k, u, 0);
      ctx.strokeStyle = rgba("#c4d0da", 0.2 * light);
      ctx.lineWidth = 0.3;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo(e[0] + (r[0] - e[0]) * 0.5, e[1] + (r[1] - e[1]) * 0.5, b[0], b[1]);
      ctx.stroke();
    }
    // The ridge between the faces, catching light toward the tip.
    const ridgeLight = rootToTip(ctx, k, [[0, rgba("#485664", 0)], [0.6, rgba("#667686", 0.45 * light)], [1, rgba("#d8e2ea", 0.9 * light)]]);
    strokePath(ctx, ridge.slice(Math.round(n * 0.12)), ridgeLight, 0.35);
    if (k.crack) {
      // A fracture straight across, where it will break one day.
      const i = Math.round(n * k.crack);
      strokePath(ctx, [west[i], ridge[i + 1] ?? ridge[i], east[Math.min(n, i + 1)]], "#030405", 0.55);
      strokePath(ctx, [west[i], ridge[i + 1] ?? ridge[i], east[Math.min(n, i + 1)]].map(([x, y]) => [x, y - 0.5]), rgba("#8b99a8", 0.48 * light), 0.25);
    }
  }
  // The west edge dark against the night, the east edge a razor of light
  // from the tip down.
  strokePath(ctx, west, silhouette ? rgba("#181e24", 0.9) : rgba("#262f38", 0.9 * light), 0.35);
  const reach = silhouette ? 0.35 : 0.3;
  const razor = east.slice(Math.round(n * reach));
  const [ex, ey] = razor[0];
  const g = ctx.createLinearGradient(tip[0], tip[1], ex, ey);
  g.addColorStop(0, rgba("#ffffff", silhouette ? 0.78 : light));
  g.addColorStop(0.35, rgba("#d8e2ea", (silhouette ? 0.45 : 0.85) * light));
  g.addColorStop(1, rgba("#7c8b99", 0));
  strokePath(ctx, razor, g, silhouette ? 0.7 : 0.5);
  if (k.shine) sparkle(ctx, tip[0], tip[1], 1.8 + k.h * 0.018, k.shine * light);
}

// A small sliver of glass, too small for ripples: two faces and an edge.
function sliver(ctx, x, y, h, w, lean, light = 1, shadowBase = false) {
  const tx = x + Math.sin(lean) * h, ty = y - Math.cos(lean) * h;
  if (shadowBase) {
    // Dark socket where the blade punches through the walking glass.
    fillPoly(ctx, rgba("#030405", 0.8), [[x - w * 1.15, y + 0.4], [x, y - 0.6], [x + w * 1.15, y + 0.4], [x, y + 1.1]]);
  }
  fillPoly(ctx, "#040507", [[x - w, y], [tx, ty], [x + w * 0.18, y]]);
  const g = celFill(ctx, x, y, tx, ty, "#111519", "#2f3944", mix("#2f3944", "#c8d4de", light * 0.55));
  fillPoly(ctx, g, [[tx, ty], [x + w, y], [x + w * 0.18, y]]);
  strokePath(ctx, [[x - w, y], [tx, ty]], rgba("#1b2128", 0.75 * light), 0.25);
  strokePath(ctx, [[tx, ty], [x + w * 0.65, y - h * 0.3]], rgba("#e4ecf2", 0.7 * light), 0.34);
}

// A broad-rooted obsidian tooth fused straight into the underside of the road
// lip or cliff ledge, tapering sharply down to a rigid point (no pinched root).
function underTooth(ctx, x, y, h, w, lean, dim = 0.25) {
  const light = 1 - dim;
  const tx = x + Math.sin(lean) * h, ty = y + Math.cos(lean) * h;
  const nx = Math.cos(lean), ny = -Math.sin(lean);
  const bx = x, by = y;
  const lx = bx - nx * w, ly = by - ny * w;
  const rx = bx + nx * w, ry = by + ny * w;
  const mx = bx + nx * w * 0.12, my = by + ny * w * 0.12;
  // Shadowed west face, slightly lit east face fading darker toward the tip
  // so it integrates naturally underneath the overhanging road.
  const darkG = ctx.createLinearGradient(bx, by, tx, ty);
  darkG.addColorStop(0, mix("#07090b", "#030405", dim));
  darkG.addColorStop(1, "#030405");
  fillPoly(ctx, darkG, [[lx, ly], [tx, ty], [mx, my]]);
  const litG = ctx.createLinearGradient(bx, by, tx, ty);
  litG.addColorStop(0, mix("#27303a", "#080a0d", dim));
  litG.addColorStop(0.65, mix("#161c22", "#06080a", dim));
  litG.addColorStop(1, mix("#3c4854", "#0a0d11", dim));
  fillPoly(ctx, litG, [[mx, my], [tx, ty], [rx, ry]]);
  // Subtle crisp rim on the upper portion of the lit edge.
  strokePath(ctx, [[rx, ry], [rx + (tx - rx) * 0.55, ry + (ty - ry) * 0.55]], rgba("#8fa0b0", 0.36 * light), 0.35);
  strokePath(ctx, [[mx, my], [mx + (tx - mx) * 0.7, my + (ty - my) * 0.7]], rgba("#4e5d6b", 0.32 * light), 0.25);
}

// ---------------------------------------------------------------- where they stand

// The great knives behind the road, set by hand: [x, length, half-width,
// lean, dimness]. A few at the landing; a stand of them leaning back down
// the first pitches; two crossed over the road like a gate where the field
// of glass begins, a forest of them over the field, another crossed pair
// where it ends; and a crown of the tallest around the crest where the
// memory lies. Empty slope between the stands.
const STANDS = [
  [16, 30, 5, -0.14, 0.45], [58, 22, 4, 0.12, 0.55],
  [110, 46, 7, -0.22, 0.3], [124, 66, 8, -0.34, 0.15], [146, 38, 6, -0.12, 0.4],
  [196, 58, 8, 0.2, 0.3], [210, 40, 6, 0.34, 0.45],
  [232, 106, 11, 0.38, 0], [254, 98, 10, -0.36, 0.05],
  [284, 72, 9, -0.14, 0.2], [298, 94, 10, 0.08, 0.1], [314, 56, 7, 0.28, 0.35],
  [352, 86, 10, -0.22, 0.15], [366, 114, 12, 0.04, 0], [382, 66, 8, 0.32, 0.3],
  [420, 80, 9, -0.28, 0.2], [434, 58, 7, 0.1, 0.4], [446, 100, 11, 0.2, 0.08],
  [468, 98, 10, 0.34, 0.05], [492, 90, 10, -0.32, 0.1],
  [538, 54, 7, -0.18, 0.35], [552, 72, 8, 0.14, 0.25],
  [584, 94, 10, -0.44, 0.15], [595, 112, 11, -0.24, 0.05], [609, 124, 12, -0.05, 0], [623, 114, 12, 0.16, 0.05],
  [637, 98, 11, 0.36, 0.1], [652, 78, 9, 0.52, 0.2], [667, 60, 8, 0.32, 0.3],
];
// The rags of the dead the knives tore off them: on which knife, how far up,
// and what color it was once.
const RAGS = { 232: ["#cbbd9e", 0.62], 298: ["#8a3b3b", 0.55], 366: ["#cbbd9e", 0.7], 446: ["#3d4f7c", 0.58], 492: ["#b08a4a", 0.6], 595: ["#8a3b3b", 0.5], 637: ["#cbbd9e", 0.56] };

export const ITZ_KNIVES = (() => {
  const rand = randomSeed(3313);
  return STANDS.map(([x, h, w, lean, dim], i) => {
    const rag = RAGS[x];
    return makeKnife(rand, x, climbAt(x) - BACK - 11, h, w * 1.35, lean, {
      dim: dim * 0.8, shine: dim <= 0.05 ? 0.85 : 0, crack: i % 4 === 1 ? rand(0.35, 0.6) : 0,
      rag: rag ? { color: rag[0], u: rag[1] } : null, seed: i,
    });
  });
})();

// ---------------------------------------------------------------- the lane

// The slope rising behind the road, faceted like knapped glass, its ridge a
// row of teeth against the night, mist lit behind it.
function slope(ctx) {
  for (const [x, y] of RIDGE) glow(ctx, x, y + 2, 22, "#2e3740", 0.16, 9);
  const under = [];
  for (let x = W + 10; x >= -10; x -= 3) under.push([x, backAt(x) + 4]);
  fillPoly(ctx, "#07090b", [...RIDGE, ...under]);
  const tones = ["#050608", "#0a0c0f", "#111519", "#191f26", "#232c35"];
  for (let i = 0; i < RIDGE.length - 1; i++) {
    const [x0, y0] = RIDGE[i], [x1, y1] = RIDGE[i + 1];
    const mx = (x0 + x1) / 2, foot = backAt(mx) + 3;
    const nx = (x1 + (RIDGE[i + 2]?.[0] ?? x1 + 8)) / 2, nfoot = backAt(nx) + 3;
    // A face running down from the ridge to the road: lit where the ridge
    // drops to the east (it faces the moon), dark where it rises.
    const facing = y1 > y0 ? 3 : 1;
    fillPoly(ctx, slopeFill(ctx, Math.min(y0, y1), foot, tones[facing], tones[Math.max(0, facing - 2)]), [[x0, y0], [x1, y1], [mx, foot]]);
    fillPoly(ctx, slopeFill(ctx, y1, Math.max(foot, nfoot), tones[2], tones[0]), [[mx, foot], [x1, y1], [nx, nfoot]]);
    strokePath(ctx, [[x0, y0], [x1, y1]], y1 > y0 ? rgba("#667686", 0.72) : rgba("#161b20", 0.9), 0.45);
  }
}
function slopeFill(ctx, y0, y1, top, bottom) {
  return verticalCel(ctx, y0, y1, [[0, top], [1, bottom]]);
}

// The road of knapped glass: plates of it, each tipped a little, polished
// where they're flat enough to hold the sky, dark on the pitches, with gaps,
// cracks and razor obsidian blades erupting along its surface and edges.
function road(ctx, rand) {
  fillPoly(ctx, "#050608", [...Array.from({ length: 140 }, (_, i) => {
    const x = -8 + (i / 139) * (W + 16);
    return [x, backAt(x)];
  }), ...ITZ_LIP.slice().reverse()]);
  const tones = ["#090b0e", "#0e1216", "#14191e", "#1b2229", "#232b34"];
  for (let x0 = -8; x0 < W + 8; ) {
    const x1 = x0 + rand(7, 17);
    const steep = (climbAt(x1) - climbAt(x0)) / (x1 - x0);
    const flat = clamp(1 - Math.abs(steep) * 2.2, 0, 1);
    const tone = tones[clamp(Math.round(flat * 3 + rand(-0.6, 1.4)), 0, 4)];
    const top = [];
    for (let x = x0; x <= x1 + 0.01; x += 1.5) top.push([x, backAt(x) + 0.6]);
    const lip = [];
    for (let x = x1; x >= x0 - 0.01; x -= 1.5) lip.push([x, lipAt(x) - 0.4]);
    const mx = (x0 + x1) / 2;
    const g = celFill(ctx, mx - 2, backAt(mx), mx + 2, lipAt(mx),
      mix(tone, "#98a8b8", 0.12 + flat * 0.28), tone, mix(tone, "#040507", 0.65));
    fillPoly(ctx, g, [...top, ...lip]);
    // The sky held in a flat plate, along its back.
    if (flat > 0.4) strokePath(ctx, top.map(([x, y]) => [x, y + 1.4]), rgba("#c2ceda", 0.18 + flat * 0.22), 0.45);
    // The gap to the next plate, its edge catching the light.
    const lean = rand(-5, 5);
    strokePath(ctx, [[x1, backAt(x1) + 0.5], [x1 + lean, lipAt(x1 + lean) - 0.5]], "#030405", 0.6);
    strokePath(ctx, [[x1 + 0.6, backAt(x1) + 1], [x1 + lean + 0.6, lipAt(x1 + lean) - 1.5]], rgba("#6b7b8b", 0.45), 0.3);
    x0 = x1;
  }
  // Cracks run across the glass.
  for (let i = 0; i < 34; i++) {
    let x = rand(0, W), y = climbAt(x) + rand(-6, 6);
    const pts = [[x, y]];
    for (let k = 0; k < 4; k++) {
      x += rand(-4, 4);
      y = clamp(y + rand(-2, 2), backAt(x) + 1, lipAt(x) - 1);
      pts.push([x, y]);
    }
    strokePath(ctx, pts, rgba("#030405", 0.85), 0.4);
  }
  // Tall razor blades standing along the road's back edge, thickest over the field.
  for (let x = -4; x < W + 4; x += rand(2.5, 6.5)) {
    const inField = x > FIELD.from - 24 && x < FIELD.to + 24;
    const h = rand(inField ? 6 : 4, inField ? 15.5 : 9.5);
    sliver(ctx, x, backAt(x) + 2, h, h * rand(0.22, 0.34), rand(-0.38, 0.38), rand(0.35, 1), true);
  }
  // Dangerous obsidian shards erupting through the walking area itself,
  // sharpest and densest across the glass field where running breaks them.
  const fieldShards = [];
  for (let x = -2; x < W + 2; x += rand(4.5, 10)) {
    const inField = x > FIELD.from - 18 && x < FIELD.to + 18;
    if (!inField && rand() < 0.28) continue;
    const count = inField ? (rand() < 0.55 ? 2 : 1) : 1;
    for (let k = 0; k < count; k++) {
      const sx = x + rand(-2.5, 2.5);
      const sy = rand(backAt(sx) + 3.2, lipAt(sx) - 1.8);
      const h = rand(inField ? 4.5 : 3.2, inField ? 9.5 : 6.2);
      const lean = rand(-0.48, 0.48);
      fieldShards.push([sx, sy, h, h * rand(0.2, 0.32), lean, rand(0.55, 1), inField && rand() < 0.14]);
    }
  }
  // Draw back-to-front so nearer shards naturally overlap farther ones.
  fieldShards.sort((a, b) => a[1] - b[1]);
  for (const [sx, sy, h, w, lean, light, glint] of fieldShards) {
    sliver(ctx, sx, sy, h, w, lean, light, true);
    if (glint) {
      const tx = sx + Math.sin(lean) * h, ty = sy - Math.cos(lean) * h;
      sparkle(ctx, tx, ty, 1.35, 0.65, "#dce6ef");
    }
  }
  // The broken lip, catching the light along its edge, with sharp obsidian
  // teeth jutting up off it (below his feet).
  for (let i = 1; i < ITZ_LIP.length; i++) {
    const [x0, y0] = ITZ_LIP[i - 1], [x1, y1] = ITZ_LIP[i];
    strokePath(ctx, [[x0, y0 - 0.5], [x1, y1 - 0.5]], rgba("#96a6b6", rand(0.4, 0.9)), 0.5);
  }
  for (let x = -4; x < W + 4; x += rand(3.5, 8.5)) {
    const inField = x > FIELD.from - 20 && x < FIELD.to + 20;
    const h = rand(inField ? 4.2 : 3.2, inField ? 9.5 : 6.8);
    sliver(ctx, x, lipAt(x) + 1.2, h, h * rand(0.25, 0.36), rand(-0.42, 0.42), rand(0.4, 1), true);
  }
  // The field of glass glitters sharply across the floor.
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 120; i++) {
    const inField = i < 82;
    const x = inField ? rand(FIELD.from, FIELD.to) : rand(0, W);
    const y = rand(backAt(x) + 1, lipAt(x) - 1);
    const alpha = rand(0.28, inField ? 0.9 : 0.55);
    glow(ctx, x, y, rand(1.1, 2.2), "#c2d0dc", alpha * 0.4);
    disc(ctx, rgba(i % 3 ? "#dde6ee" : "#ffffff", alpha), x, y, rand(0.16, 0.3));
  }
  ctx.globalCompositeOperation = "source-over";
}

// The cliff under the road: the mountain's body, all faces of black glass,
// falling away into mist; cohesive obsidian blades jutting upward from the
// cliff strata, broad-rooted teeth fused under each pitch's lip, and cracks
// faintly lit from inside.
function cliff(ctx, rand) {
  const region = [...ITZ_LIP.filter(([x]) => x >= ITZ_FOOT[0][0]), [W + 10, H + 10], ...ITZ_FOOT.slice().reverse()];
  ctx.save();
  fillPoly(ctx, "#050608", region);
  ctx.clip();
  // Fracture lines running down from the lip; the faces between them split
  // into facets, zipped from one line to the next.
  const lines = [];
  for (let x = ITZ_FOOT[0][0] - 24; x < W + 40; x += rand(16, 30)) {
    let px = x, py = lipAt(x) - 2;
    const pts = [[px, py]];
    while (py < H + 10) {
      py += rand(12, 26);
      px += rand(-9, 9);
      pts.push([px, py]);
    }
    lines.push(pts);
  }
  const tones = ["#020203", "#040507", "#07090b", "#0b0e11", "#101419", "#161c22", "#1f2730", "#2d3742"];
  for (let s = 0; s < lines.length - 1; s++) {
    const a = lines[s], b = lines[s + 1];
    const lit = rand() < 0.3;
    let i = 0, j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      const stepA = j >= b.length - 1 || (i < a.length - 1 && a[i + 1][1] < b[j + 1][1]);
      const tri = stepA ? [a[i], a[i + 1], b[j]] : [a[i], b[j + 1], b[j]];
      if (stepA) i++;
      else j++;
      const cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
      const lift = clamp(1 - (cy - lipAt(tri[0][0])) / 120, 0, 1);
      const level = clamp(Math.round((lit ? 3 : 1) + lift * 1.6 + rand(-1.2, 1.2) + (rand() < 0.05 ? 3 : 0)), 0, 7);
      const top = Math.min(tri[0][1], tri[1][1], tri[2][1]), bottom = Math.max(tri[0][1], tri[1][1], tri[2][1]);
      const g = verticalCel(ctx, top, bottom, [[0, tones[Math.min(7, level + 1)]], [1, tones[Math.max(0, level - 1)]]]);
      fillPoly(ctx, g, tri);
      // Stars held in the polished faces.
      if (level >= 4 && rand() < 0.35) {
        const [x, y] = tri[Math.floor(rand(0, 3))];
        const px = (x * 2 + (tri[0][0] + tri[1][0] + tri[2][0]) / 3) / 3, py = (y * 2 + cy) / 3;
        glow(ctx, px, py, 1.8, "#b8c6d2", 0.28);
        disc(ctx, rgba("#e4ecf2", rand(0.4, 0.85)), px, py, 0.26);
      }
    }
  }
  // The fracture lines: lit where they face the moon.
  for (const pts of lines) {
    const lit = rand() < 0.5;
    strokePath(ctx, pts, lit ? rgba("#485664", 0.38) : rgba("#020203", 0.88), lit ? 0.35 : 0.6);
  }
  // Conchoidal ripples on the bigger faces.
  for (let i = 0; i < 14; i++) {
    const x = rand(ITZ_FOOT[0][0] + 20, W), y = lipAt(x) + rand(10, 90);
    ctx.strokeStyle = rgba("#485664", rand(0.14, 0.28));
    ctx.lineWidth = 0.3;
    const r = rand(3, 7), turn = rand(-0.6, 0.6);
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath();
      ctx.ellipse(x, y, r * k * 0.6, r * k * 0.42, turn, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  }
  // Two old cracks, faintly lit from inside the mountain.
  ctx.globalCompositeOperation = "lighter";
  for (const x of [322, 566]) {
    let px = x, py = lipAt(x) + 2;
    const pts = [[px, py]];
    for (let k = 0; k < 7; k++) {
      px += rand(-5, 5);
      py += rand(5, 10);
      pts.push([px, py]);
    }
    strokePath(ctx, pts, rgba("#5a6978", 0.08), 2.4);
    strokePath(ctx, pts, rgba("#8fa0b0", 0.28), 0.35);
  }
  ctx.globalCompositeOperation = "source-over";
  // Obsidian blades erupting from lower cliff ledges at cohesive upward/angled
  // lines matching the background and foreground spires (never floating sideways).
  const jutting = randomSeed(3319);
  for (const x of [156, 212, 268, 336, 398, 456, 518, 578, 638]) {
    const inField = x > FIELD.from && x < FIELD.to;
    const count = Math.floor(jutting(2, inField ? 5 : 4));
    for (let i = 0; i < count; i++) {
      const kx = x + jutting(-14, 14);
      const depth = jutting(36, 98);
      const base = lipAt(kx) + depth;
      // Follow the same upward fanned rhythm as the mountain crown; slight
      // slant back/forward with the climb keeps the strata coherent.
      const lean = jutting(-0.42, 0.32);
      const h = jutting(22, inField ? 52 : 40);
      const w = h * jutting(0.14, 0.2);
      // Dark mound behind each spire's root so it emerges cleanly out of the cliff.
      fillPoly(ctx, rgba("#030405", 0.72), [
        [kx - w * 1.6, base + 4], [kx - w * 0.6, base - 3], [kx + w * 0.7, base - 2], [kx + w * 1.7, base + 4],
      ]);
      knife(ctx, jutting, makeKnife(jutting, kx, base, h, w, lean, { bow: jutting(-0.02, 0.02) * h, shine: 0 }),
        { dim: clamp(0.28 + (depth / 120) * 0.42, 0.28, 0.72) });
    }
  }
  // Under the overhanging lip, broad-rooted obsidian teeth taper straight down
  // along the cliff face — fused into the underside rather than dangling needles.
  const climb = levelById.iztepetl.climb;
  for (let i = 1; i < climb.length; i++) {
    const [x0, y0] = climb[i - 1], [x1, y1] = climb[i];
    const slope = (y1 - y0) / (x1 - x0);
    if (slope > -0.35) continue;
    const count = x1 - x0 > 55 ? 4 : 3;
    for (let k = 0; k < count; k++) {
      const x = x0 + (x1 - x0) * jutting(0.12, 0.92);
      const h = jutting(10, 26);
      const w = Math.max(2.6, h * jutting(0.2, 0.28));
      // Lean slightly into the direction the cliff falls away (down-left).
      const lean = jutting(-0.22, -0.02);
      underTooth(ctx, x, lipAt(x) - 1.5, h, w, lean, jutting(0.18, 0.36));
    }
  }
  // Mist rising from below, deeper toward the bottom.
  const mist = ctx.createLinearGradient(0, 230, 0, H);
  mist.addColorStop(0, rgba("#080a0d", 0));
  mist.addColorStop(0.55, rgba("#101419", 0.52));
  mist.addColorStop(1, rgba("#1b2128", 0.88));
  ctx.fillStyle = mist;
  ctx.fillRect(0, 230, W + 10, H - 230 + 10);
  for (let x = 90; x < W + 40; x += 34) glow(ctx, x + rand(-8, 8), H - rand(6, 22), 46, "#323d48", 0.16, 12);
  ctx.restore();
  // The foot's edge, where it goes into the water, lit along its face.
  strokePath(ctx, ITZ_FOOT, rgba("#667686", 0.55), 0.5);
}

// Cempasuchil left on the ledges by others who climbed before.
function offerings(ctx, rand) {
  for (const x of [36, 178, 324, 458, 572]) {
    const y = backAt(x) + 3;
    for (let i = 0; i < 5; i++) {
      const a = rand(-Math.PI, 0);
      fillPoly(ctx, i % 2 ? "#d9771f" : "#f49b2a", [[x + Math.cos(a) * 3, y + 1], [x + Math.cos(a) * 6, y + Math.sin(a) * 1.5], [x + Math.cos(a) * 4, y + 2]]);
    }
    marigoldBloom(ctx, x - 1.5, y, 2.2, "#f49b2a");
    marigoldBloom(ctx, x + 1.8, y + 0.8, 1.8, "#e07a24");
  }
}

// Everything along the climb, over the level's bank and water.
export function paintClimbLane(ctx) {
  const rand = randomSeed(3323);
  const far = ITZ_KNIVES.filter((k) => k.dim >= 0.25);
  const near = ITZ_KNIVES.filter((k) => k.dim < 0.25);
  // The far knives rise from behind the ridge; the slope hides their roots.
  for (const k of far) knife(ctx, rand, k, { dim: k.dim });
  slope(ctx);
  // Lesser knives standing on the slope just behind the road.
  const lesser = randomSeed(3329);
  for (let x = 4; x < W - 2; x += lesser(8, 20)) {
    const inField = x > FIELD.from - 10 && x < FIELD.to + 10;
    const crest = x > 570;
    if (!inField && !crest && lesser() < 0.45) continue;
    const h = lesser(10, inField || crest ? 34 : 22);
    const base = backAt(x) - lesser(1, 7);
    knife(ctx, lesser, makeKnife(lesser, x, base, h, h * lesser(0.12, 0.18), lesser(-0.5, 0.5), { shine: lesser() < 0.08 ? 0.6 : 0 }),
      { dim: lesser(0, 0.3) });
  }
  for (const k of near) knife(ctx, rand, k, { dim: k.dim });
  // Shards heaped at the roots of the near ones.
  for (const k of near) {
    for (let i = 0; i < 6; i++) {
      const h = rand(3, 8);
      sliver(ctx, k.x + rand(-k.w * 1.6, k.w * 1.6), k.base + rand(0, 3), h, h * 0.4, rand(-0.7, 0.7), rand(0.2, 0.9));
    }
  }
  road(ctx, rand);
  offerings(ctx, rand);
  cliff(ctx, rand);
}

// ---------------------------------------------------------------- in front

// How low the dog can be standing when a foreground thing at x (in the
// front layer's own coordinates, 1.35x the camera) passes in front of him,
// on any width of screen: the lowest of where he might be.
function dogBehind(fx) {
  return Math.max(...[fx, (fx + 29) / 1.35, (fx + 47) / 1.35, (fx + 87) / 1.35].map((x) => climbAt(clamp(x, 0, W))));
}

// Great knives right in front of the eye, nearer than the road, dark but for
// their razor edges: low where the dog walks low, towering where he has
// climbed high, never over him.
export function paintClimbFront(ctx, width) {
  const rand = randomSeed(3331);
  for (const fx of [26, 150, 262, 372, 480, 590, 700, 806, 912, 990]) {
    if (fx > width) break;
    const count = Math.floor(rand(2, 4));
    for (let i = 0; i < count; i++) {
      const x = fx + (i ? rand(-22, 22) : 0);
      const lean = i ? rand(-0.5, 0.5) : rand(-0.18, 0.18);
      const room = (H + 6 - (dogBehind(x + Math.sin(lean) * 40) + 30)) / Math.cos(lean);
      const h = Math.min(room, (i ? rand(0.45, 0.75) : rand(0.85, 1)) * 190);
      if (h < 16) continue;
      knife(ctx, rand, makeKnife(rand, x, H + 8, h, h * rand(0.13, 0.19), lean, { shine: i ? 0 : 0.45 }), { silhouette: true });
    }
  }
}

// Where the front layer has to start for its tallest knives.
export const CLIMB_FRONT_TOP = 150;
