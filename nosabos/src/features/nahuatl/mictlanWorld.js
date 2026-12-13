import { inkScenery } from "./celScenery.js";
import { band, blit, randomSeed, surface, viewW } from "./pixelArt.js";
import { descents, drawDeepPortal, drawRipplePortal, portals } from "./villageQuestProps.js";
import { many } from "./villageDetail.js";
import {
  bankStone, blade, blob, celBands, celFill, clamp, createSmoothTufts, curveThrough, disc, flame, frac, glow, glowSprite,
  horizontalCel, leaf, makeNoise, marigoldBloom, mix, paintCelSky, paintCelWater, papelPicado, pawPrint,
  reflectSmooth, rgba, roundQuad, snap, spiderLily, stamp, swayWater, taper, tau, verticalCel,
} from "./smoothArt.js";

// Itzcuintlan, the place of the dogs, in Mictlan under the village. It is
// night here, but a black sun is up. The roots of the world tree hang down
// out of the sky, a trail of marigolds runs from the river to Xolotl's
// ofrenda, and the petals fall upward. Nobody here finds any of this strange.
// Painted smooth at the screen's own resolution (`smooth: true`).
export const mictlan = {
  width: 760,
  height: 360,
  ground: 284,
  start: 112,
  hotspots: [{ id: "ofrenda", x: 640, y: 196, reach: 34 }],
  zones: [{ end: 360 }, { end: 760 }],
  smooth: true,
};

const W = mictlan.width;
const H = mictlan.height;
// The split in the mountains and the black sun inside it sit far enough west
// that a phone's narrow view still passes them; both move at PEAKS parallax so
// the sun always shows through the gap.
const SUN = { x: 154, y: 78 };
const GAP = 156;
// The split clashes shut once every CLASH seconds: it stands open CLASH_OPEN
// of them, rumbles and pulls back for CLASH_WIND, slams in CLASH_SLAM, stays
// shut, grinding, for CLASH_SHUT, and spends the rest slowly parting.
const CLASH = 8;
const CLASH_OPEN = 2.4;
const CLASH_WIND = 1.3;
const CLASH_SLAM = 0.15;
const CLASH_SHUT = 1.5;
const SKY = 0.12;
const PEAKS = 0.25;
const ROOT_PARALLAX = 0.62;
const MAX_BAKE = 4;
const ROOTS = [[38, 118], [146, 84], [262, 142], [404, 72], [516, 126], [626, 96], [724, 136]];
const CANDLES = [
  [618, 236], [624, 236], [656, 236], [662, 236], [630, 222], [650, 222], [640, 208],
  [196, 250], [228, 252], [452, 251], [486, 249], [702, 252], [742, 250],
];
const FLAGS = ["#9b5fc0", "#f49b2a", "#d84f8a", "#5fc9c0"];
const PETALS = ["#f49b2a", "#ffcc4d", "#e0662a", "#f6b13c"];
const rootX = (x, y, k) => x + Math.sin(y / 23 + k) * 5 + Math.sin(y / 61 + k * 2) * 4;
// The river of marigold dust across the sky, from the low west.
const dustY = (u) => 176 - u * 150 + Math.sin(u * 6.2) * 18;

// ---------------------------------------------------------------------------
// Sky

function paintSky(ctx) {
  const rand = randomSeed(61203);
  paintCelSky(ctx, W, 250, ["#0f052c", "#38166c", "#972e83", "#e85969"], 2.4);
  ctx.globalCompositeOperation = "screen";
  for (const [x, y, rx, ry, color, alpha] of [
    [520, 60, 220, 60, "#3a2a78", 0.3], [260, 150, 260, 50, "#6a2f6a", 0.22], [660, 180, 180, 40, "#8a4060", 0.2],
  ]) glow(ctx, x, y, rx, color, alpha, ry);
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 280; i++) {
    const x = rand(0, W), y = 215 * rand() ** 1.3;
    const color = ["#ffe7a8", "#d9c6ff", "#9fe9dc", "#ffffff"][i % 4];
    const alpha = rand(0.35, 1) * (1 - y / 260);
    if (i % 17 === 0) glow(ctx, x, y, 4, color, 0.35 * alpha);
    disc(ctx, rgba(color, alpha), x, y, i % 17 === 0 ? 0.55 : rand(0.16, 0.38));
  }
  // A river of marigold dust crosses the sky from the low west.
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  const river = new Path2D();
  for (let u = 0; u <= 1.001; u += 0.01) {
    if (u === 0) river.moveTo(u * W, dustY(u));
    else river.lineTo(u * W, dustY(u));
  }
  for (const [width, alpha] of [[30, 0.035], [16, 0.06], [7, 0.1], [2.4, 0.16]]) {
    ctx.strokeStyle = rgba("#f49b2a", alpha);
    ctx.lineWidth = width;
    ctx.stroke(river);
  }
  for (let i = 0; i < 1400; i++) {
    const u = rand();
    const px = u * W;
    const py = dustY(u) + rand(-14, 14) * (1 - Math.abs(u - 0.5));
    const color = i % 5 ? "#f49b2a" : "#ffcc4d";
    if (i % 3) disc(ctx, rgba(color, rand(0.12, 0.45)), px, py, rand(0.2, 0.6));
    else leaf(ctx, rgba(color, rand(0.15, 0.45)), px, py, rand(0.8, 1.8), 0.4, rand(0, tau));
  }
  ctx.globalCompositeOperation = "source-over";
}

// The black sun that lights the dead: a dark disc inside a gold corona.
function paintSun(ctx) {
  const rand = randomSeed(61204);
  const sx = 85, sy = 85;
  glow(ctx, sx, sy, 82, "#f39a3a", 0.55);
  glow(ctx, sx, sy, 42, "#ffd77a", 0.75);
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * tau + rand(-0.03, 0.03);
    const length = i % 2 ? 30 + rand(0, 6) : 42 + rand(0, 12);
    blade(ctx, rgba(i % 3 ? "#ffd58a" : "#fff0c4", i % 2 ? 0.45 : 0.6), sx + Math.cos(a) * 19, sy + Math.sin(a) * 19,
      sx + Math.cos(a) * length, sy + Math.sin(a) * length, i % 2 ? 1.2 : 2.2, 0);
  }
  ctx.globalCompositeOperation = "source-over";
  disc(ctx, "#ffe3a0", sx, sy, 20.4);
  ctx.fillStyle = celBands(ctx.createRadialGradient(sx - 6, sy - 7, 1, sx, sy, 19), [
    [0, "#2a1a40"], [0.55, "#120a20"], [1, "#08040f"]
  ]);
  ctx.beginPath();
  ctx.arc(sx, sy, 18.6, 0, tau);
  ctx.fill();
  ctx.strokeStyle = rgba("#fff3c8", 0.85);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.arc(sx, sy, 19.6, 0, tau);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// The clashing mountains

// The two halves of the split meet along one jagged seam over the black sun
// and clash shut on it now and then (createMictlanWorld moves them). Each is
// painted shut, on its own, so it can be drawn pulled back from the seam.
const SPLIT_TOP = 50;
const SPLIT_JAG = [[50, 0], [64, -4], [82, 3], [102, -3], [124, 4], [148, -2], [172, 4], [198, -3], [228, 3], [262, 0]];
// How far each half stands back from the seam when the split is open.
const SPLIT_OPEN = 34;
// Where each half's baked canvas starts.
const SPLIT_LEFT_W = 200;
const SPLIT_RIGHT_X = 120;
function splitX(y) {
  let k = 1;
  while (k < SPLIT_JAG.length - 1 && SPLIT_JAG[k][0] < y) k++;
  const [y0, j0] = SPLIT_JAG[k - 1];
  const [y1, j1] = SPLIT_JAG[k];
  const u = clamp((y - y0) / (y1 - y0), 0, 1);
  return GAP + (262 - y) * 0.03 + j0 + (j1 - j0) * u;
}

// One half of the split, shut against the seam: `side` -1 the west half,
// 1 the east.
function paintMountain(ctx, side) {
  const rand = randomSeed(side < 0 ? 70411 : 70417);
  const seam = [];
  for (let y = side < 0 ? SPLIT_TOP : SPLIT_TOP + 6; y <= 262; y += 2) seam.push([splitX(y), y]);
  const shape = side < 0
    ? [[0, 262], [0, 168], [30, 140], [70, 110], [104, 86], [126, 66], [144, 56], ...seam]
    : [...[...seam].reverse(), [174, 62], [190, 68], [210, 80], [270, 116], [360, 148], [470, 176], [600, 192], [W, 200], [W, 262]];
  const ridge = side < 0 ? shape.slice(1, 8) : shape.slice(seam.length - 1, seam.length + 8);
  const lit = -side;
  const outline = new Path2D();
  outline.moveTo(...shape[0]);
  for (const p of shape) outline.lineTo(...p);
  outline.closePath();
  ctx.fillStyle = verticalCel(ctx, 60, 262, [[0, "#241c44"], [1, "#151029"]]);
  ctx.fill(outline);
  ctx.save();
  ctx.clip(outline);
  // Obsidian faces catch the black sun's corona: gold toward the seam,
  // through rose and violet, to black glass away from it.
  ctx.save();
  ctx.translate(GAP, 100);
  ctx.scale(1, 1.25);
  const warm = ctx.createRadialGradient(0, 0, 0, 0, 0, 120);
  warm.addColorStop(0, "rgba(242,180,106,0.95)");
  warm.addColorStop(0.18, "rgba(184,116,94,0.75)");
  warm.addColorStop(0.42, "rgba(126,76,116,0.5)");
  warm.addColorStop(0.7, "rgba(70,52,120,0.25)");
  warm.addColorStop(1, "rgba(44,35,80,0)");
  ctx.fillStyle = warm;
  ctx.fillRect(-140, -120, 280, 240);
  ctx.restore();
  // Folds running down from the ridge, each with a face toward the sun
  // and a face turned away in shadow.
  for (let k = 0; k < ridge.length - 1; k++) {
    for (let j = 0; j < 2; j++) {
      const [x0, y0] = ridge[k], [x1, y1] = ridge[k + 1];
      const u = rand(0.1, 0.9);
      let x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u;
      const pts = [[x, y]];
      while (y < 266) {
        y += rand(3, 6);
        x -= lit * rand(0.2, 1.4) + rand(-0.8, 0.8);
        pts.push([x, y]);
      }
      const near = Math.max(0, 1 - Math.abs(pts[0][0] - GAP) / 110);
      const w = rand(7, 18);
      const face = [...pts, ...pts.slice().reverse().map(([px, py], i) => [px - lit * w * (0.4 + (i / pts.length) * 0.8), py])];
      ctx.beginPath();
      ctx.moveTo(...face[0]);
      for (const p of face) ctx.lineTo(...p);
      ctx.closePath();
      ctx.fillStyle = rgba(near > 0.4 ? "#2a1e48" : "#120d22", near > 0.4 ? 0.82 : 0.92);
      ctx.fill();
      ctx.lineCap = "round";
      for (let i = 1; i < pts.length; i++) {
        const glowAt = Math.max(0, 1 - Math.abs(pts[i][0] - GAP) / 110) * Math.max(0.2, 1 - Math.abs(pts[i][1] - 100) / 170);
        ctx.strokeStyle = glowAt > 0.45 ? rgba("#f2b46a", 0.8) : glowAt > 0.2 ? rgba("#a06a84", 0.7) : rgba("#4a3c78", 0.7);
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1][0] + lit, pts[i - 1][1]);
        ctx.lineTo(pts[i][0] + lit, pts[i][1]);
        ctx.stroke();
      }
    }
  }
  // Scars where the halves have ground against each other, just inside
  // the seam.
  for (let i = 0; i < 26; i++) {
    const y = rand(SPLIT_TOP + 10, 240);
    const x = splitX(y) + side * rand(1.5, 14);
    ctx.strokeStyle = i % 3 ? rgba("#8a5a7a", 0.8) : rgba("#f2b46a", 0.8);
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * rand(3, 8), y + rand(-1.5, 1.5));
    ctx.stroke();
  }
  // Glints in the black glass.
  for (let i = 0; i < 40; i++) {
    const x = side > 0 ? rand(170, W) : rand(0, 150), y = rand(70, 250);
    glow(ctx, x, y, 2.2, i % 2 ? "#a493e6" : "#d7c9ff", 0.4);
    disc(ctx, i % 2 ? "#a493e6" : "#e7dcff", x, y, 0.3);
  }
  ctx.restore();
  // Moonlight along the crest, gold where the corona reaches.
  ctx.lineWidth = 0.6;
  for (let i = 1; i < ridge.length; i++) {
    const near = Math.abs((ridge[i][0] + ridge[i - 1][0]) / 2 - GAP) < 60;
    ctx.strokeStyle = near ? "#f2b46a" : rgba("#8a7ac0", 0.8);
    ctx.beginPath();
    ctx.moveTo(...ridge[i - 1]);
    ctx.lineTo(...ridge[i]);
    ctx.stroke();
  }
  // The face along the seam burns gold, fading down.
  ctx.globalCompositeOperation = "lighter";
  const edge = seam.filter(([, y]) => y < 230);
  const fade = ctx.createLinearGradient(0, SPLIT_TOP, 0, 230);
  for (const [width, alpha] of [[5, 0.12], [1, 0.7]]) {
    fade.addColorStop(0, rgba("#ffb860", alpha));
    fade.addColorStop(0.7, rgba("#ffb860", alpha * 0.6));
    fade.addColorStop(1, rgba("#ffb860", 0));
    ctx.strokeStyle = fade;
    ctx.lineWidth = width;
    ctx.beginPath();
    edge.forEach(([x, y], i) => (i ? ctx.lineTo(x - side * 0.4, y) : ctx.moveTo(x - side * 0.4, y)));
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
  if (side > 0) {
    // A staircase climbs toward the sun and stops in mid-air.
    for (let i = 0; i < 12; i++) {
      if (i === 5 || i === 9) continue;
      const x = 330 - i * 13, y = 214 - i * 11.5;
      ctx.globalAlpha = 1 - i * 0.06;
      ctx.beginPath();
      roundQuad(ctx, [[x, y], [x + 11, y], [x + 11, y + 5.6], [x, y + 5.6]], 0.8);
      ctx.fillStyle = verticalCel(ctx, y, y + 5.6, [[0, "#8b77c0"], [0.25, "#4c3d70"], [1, "#2a2142"]]);
      ctx.fill();
      ctx.fillStyle = rgba("#f2b46a", 0.7);
      ctx.fillRect(x + 0.6, y, 2.4, 0.5);
    }
    ctx.globalAlpha = 1;
  }
}

// The far rolling ground in front of the split's foot: it doesn't move.
function paintRise(ctx) {
  // Far rolling ground, with the windows of other households of the dead.
  const noise = makeNoise(70412);
  const hill = (x) => 224 + noise(x / 80) * 14 + noise(x / 18 + 9) * 3;
  ctx.beginPath();
  ctx.moveTo(-2, 268);
  for (let x = -2; x <= W + 2; x += 3) ctx.lineTo(x, hill(x));
  ctx.lineTo(W + 2, 268);
  ctx.closePath();
  ctx.fillStyle = verticalCel(ctx, 210, 268, [[0, "#2a2048"], [1, "#1e1836"]]);
  ctx.fill();
  ctx.strokeStyle = rgba("#6a5a9a", 0.7);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let x = -2; x <= W + 2; x += 3) {
    if (x === -2) ctx.moveTo(x, hill(x));
    else ctx.lineTo(x, hill(x));
  }
  ctx.stroke();
  // Agaves and small trees of the dead along the far rise.
  const flora = randomSeed(70413);
  for (let i = 0; i < 26; i++) {
    const hx = flora(0, W), hy = hill(hx);
    if (flora() < 0.6) {
      for (let k = -2; k <= 2; k++) blade(ctx, "#1c1432", hx, hy + 2, hx + k * 2.2, hy - 4 + Math.abs(k) * 1.2, 1.1, 0);
    } else {
      ctx.strokeStyle = "#1c1432";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 2);
      ctx.lineTo(hx + 0.4, hy - 7);
      ctx.stroke();
      disc(ctx, "#1c1432", hx + 0.4, hy - 8.4, 3.2, 2.2);
    }
  }
  const rand = randomSeed(70414);
  for (let i = 0; i < 22; i++) {
    const x = rand(10, W - 10), y = hill(x) + rand(2, 14);
    glow(ctx, x + 1, y, 4, "#ffcf7a", 0.35);
    disc(ctx, "#ffd890", x, y, 0.45);
    disc(ctx, "#ffd890", x + 2, y, 0.45);
  }
}

// ---------------------------------------------------------------------------
// The roots of the world tree

function root(ctx, x, length, k, width, body, rim, rand) {
  const left = [], right = [];
  for (let y = -6; y <= length; y += 2) {
    const w = Math.max(0.6, width - ((width - 1) * Math.max(0, y)) / length);
    const cx = rootX(x, y, k);
    left.push([cx - w / 2, y]);
    right.push([cx + w / 2, y]);
  }
  ctx.beginPath();
  ctx.moveTo(...left[0]);
  for (const p of left) ctx.lineTo(...p);
  for (const p of right.slice().reverse()) ctx.lineTo(...p);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  // Follow the root's bend with a narrow plane of reflected light.
  ctx.beginPath();
  for (const p of left) ctx.lineTo(...p);
  for (let i = right.length - 1; i >= 0; i--) {
    const [lx, ly] = left[i];
    ctx.lineTo(lx + (right[i][0] - lx) * 0.31, ly);
  }
  ctx.fillStyle = mix(body, "#9d568a", 0.25);
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(...left[0]);
  for (const p of left) ctx.lineTo(...p);
  ctx.stroke();
  // Rings of bark down its length.
  ctx.strokeStyle = rgba("#000000", 0.35);
  ctx.lineWidth = 0.35;
  for (let i = 4; i < left.length - 2; i += 4 + Math.floor(rand(0, 3))) {
    const [lx, ly] = left[i], [rx, ry] = right[i];
    ctx.beginPath();
    ctx.moveTo(lx + 0.3, ly);
    ctx.quadraticCurveTo((lx + rx) / 2, ly + 1, rx - 0.3, ry);
    ctx.stroke();
  }
}

function paintRoots(ctx) {
  const rand = randomSeed(33019);
  for (const [k, [x, length]] of ROOTS.entries()) {
    root(ctx, x, length, k, 8, "#2b1a2f", rgba("#8a5272", 0.75), rand);
    // Rootlets, some with marigolds that have taken root on the roots.
    for (let b = 0; b < 3; b++) {
      const from = rand(14, length * 0.7), side = b % 2 ? 1 : -1, reach = rand(14, 34);
      const sx = rootX(x, from, k);
      const ex = sx + side * reach * 0.45, ey = from + reach;
      taper(ctx, "#2b1a2f", sx, from, sx + side * reach * 0.35, from + reach * 0.4, ex, ey, 2, 0.6);
      if (b !== 1) marigoldBloom(ctx, ex, ey + 2, 2);
    }
    marigoldBloom(ctx, rootX(x, length, k), length + 1.5, 2.8);
  }
}

// ---------------------------------------------------------------------------
// The lane

function adobe(ctx, x, base, rand) {
  const w = 74, h = 40;
  // Lime-plastered walls, lit along the front, the end in shade.
  ctx.beginPath();
  roundQuad(ctx, [[x, base - h], [x + w, base - h], [x + w, base], [x, base]], 0.8);
  ctx.fillStyle = horizontalCel(ctx, x, x + w, [[0, "#b6aacb"], [0.72, "#a296bd"], [0.76, "#857aa0"], [1, "#776c94"]]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let i = 0; i < 40; i++) glow(ctx, x + rand(2, w - 2), base - rand(3, h), rand(3, 9), i % 2 ? "#cfc5e0" : "#8a7fa6", 0.25, rand(1, 2.5));
  // Where the plaster has fallen away, the adobe bricks show.
  for (const [px, py, pw, ph] of [[x + 4, base - 34, 9, 7], [x + 58, base - 14, 10, 6], [x + 28, base - 9, 6, 4]]) {
    blob(ctx, "#7a6a8e", [[px, py + 1], [px + pw * 0.4, py - 0.6], [px + pw, py + 0.4], [px + pw + 0.5, py + ph * 0.7], [px + pw * 0.6, py + ph], [px - 0.4, py + ph * 0.8]]);
    ctx.strokeStyle = rgba("#55486a", 0.8);
    ctx.lineWidth = 0.4;
    for (let yy = py + 2; yy < py + ph; yy += 2.6) {
      ctx.beginPath();
      ctx.moveTo(px + 0.4, yy);
      ctx.lineTo(px + pw - 0.2, yy);
      ctx.stroke();
      for (let xx = px + ((yy - py) % 5.2 < 2.6 ? 2 : 4); xx < px + pw; xx += 4) {
        ctx.beginPath();
        ctx.moveTo(xx, yy - 2.6);
        ctx.lineTo(xx, yy);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = rgba("#d8cde8", 0.7);
    ctx.beginPath();
    ctx.moveTo(px, py + 0.8);
    ctx.lineTo(px + pw * 0.4, py - 0.4);
    ctx.lineTo(px + pw, py + 0.6);
    ctx.stroke();
  }
  // A crack running down from the window.
  ctx.strokeStyle = rgba("#5e5478", 0.8);
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  let cx = x + 46;
  ctx.moveTo(cx, base - 16);
  for (let y = base - 15; y < base - 4; y++) {
    cx += rand(-0.7, 0.7);
    ctx.lineTo(cx, y);
  }
  ctx.stroke();
  // Shadow under the eaves.
  ctx.fillStyle = verticalCel(ctx, base - h, base - h + 6, [[0, "rgba(40,30,70,0.6)"], [1, "rgba(40,30,70,0)"]]);
  ctx.fillRect(x, base - h, w, 6);
  ctx.restore();
  // A foundation of rough stones.
  for (let sx = x - 1; sx < x + w; ) {
    const sw = rand(4, 8);
    ctx.beginPath();
    roundQuad(ctx, [[sx, base - 4], [sx + sw - 0.8, base - 4.2], [sx + sw - 0.8, base], [sx, base]], 1.2);
    ctx.fillStyle = verticalCel(ctx, base - 4, base, [[0, "#8a80a6"], [0.4, sx % 3 ? "#5a5070" : "#6e6488"], [1, "#463e5c"]]);
    ctx.fill();
    sx += sw;
  }
  // The roof: clay tiles in rows, its eave lit by the black sun's corona.
  const roof = new Path2D();
  roof.moveTo(x - 8, base - h + 2);
  roof.lineTo(x + w / 2, base - h - 26);
  roof.lineTo(x + w + 8, base - h + 2);
  roof.closePath();
  ctx.fillStyle = horizontalCel(ctx, x - 8, x + w + 8, [[0, "#57467a"], [0.5, "#4a3a6a"], [0.5, "#3a2d52"], [1, "#30254a"]]);
  ctx.fill(roof);
  ctx.save();
  ctx.clip(roof);
  for (let r = 0; r < 5; r++) {
    const y = base - h + 1 - r * 5.4;
    ctx.strokeStyle = rgba("#7a6a9e", 0.55);
    ctx.lineWidth = 0.5;
    for (let tx = x - 8; tx < x + w + 8; tx += 3.2) {
      ctx.beginPath();
      ctx.arc(tx + (r % 2) * 1.6, y, 1.5, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }
    ctx.fillStyle = rgba("#241a3a", 0.4);
    ctx.fillRect(x - 8, y + 0.2, w + 16, 0.6);
  }
  ctx.restore();
  ctx.strokeStyle = rgba("#b49ad0", 0.8);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(x - 8, base - h + 2);
  ctx.lineTo(x + w / 2, base - h - 26);
  ctx.stroke();
  ctx.fillStyle = "#2a2040";
  ctx.fillRect(x - 8, base - h + 1.6, w + 16, 1);
  // The door shows a turquoise lamp somewhere inside, under a wooden
  // lintel hung with a marigold garland.
  ctx.beginPath();
  roundQuad(ctx, [[x + 14, base - 24], [x + 26, base - 24], [x + 26, base], [x + 14, base]], 1);
  ctx.fillStyle = "#130c22";
  ctx.fill();
  glow(ctx, x + 20, base - 13, 8, "#2fbfae", 0.55);
  glow(ctx, x + 20, base - 14, 3, "#bff7ee", 0.9);
  ctx.beginPath();
  roundQuad(ctx, [[x + 11, base - 27.2], [x + 29, base - 27.2], [x + 29, base - 24.2], [x + 11, base - 24.2]], 0.6);
  ctx.fillStyle = verticalCel(ctx, base - 27, base - 24, [[0, "#8a5c46"], [1, "#5a3a2e"]]);
  ctx.fill();
  for (let k = 0; k <= 8; k++) marigoldBloom(ctx, x + 11 + k * 2.2, base - 23.4 + Math.sin((k / 8) * Math.PI) * 3, 1.25, k % 2 ? "#f49b2a" : "#e07a24");
  // The window shows a summer noon somewhere else, clouds and all.
  ctx.beginPath();
  roundQuad(ctx, [[x + 38, base - 31], [x + 54, base - 31], [x + 54, base - 17], [x + 38, base - 17]], 0.8);
  ctx.fillStyle = "#5a4c74";
  ctx.fill();
  ctx.fillStyle = verticalCel(ctx, base - 29, base - 19, [[0, "#c9ecfb"], [0.4, "#9fdcf4"], [1, "#7fc8ea"]]);
  ctx.fillRect(x + 40, base - 29, 12, 10);
  disc(ctx, "#ffffff", x + 44, base - 24, 3, 1.1);
  disc(ctx, "#ffffff", x + 48, base - 25, 2, 0.9);
  glow(ctx, x + 50.5, base - 27, 2.6, "#fff3b0", 0.8);
  disc(ctx, "#fff7c8", x + 50.5, base - 27, 0.9);
  ctx.fillStyle = "#5a4c74";
  ctx.fillRect(x + 45.5, base - 29, 1, 10);
  ctx.fillRect(x + 40, base - 24.4, 12, 0.8);
  ctx.beginPath();
  roundQuad(ctx, [[x + 36, base - 17], [x + 56, base - 17], [x + 55.4, base - 15], [x + 36.6, base - 15]], 0.5);
  ctx.fillStyle = "#6b4a3e";
  ctx.fill();
  for (let i = 0; i < 6; i++) marigoldBloom(ctx, x + 38 + i * 3, base - 18, 1.2, i % 2 ? "#f49b2a" : "#ffc04d");
  // A water olla by the door.
  ctx.beginPath();
  ctx.ellipse(x + 6, base - 4.6, 4, 4.2, 0, 0, tau);
  ctx.fillStyle = horizontalCel(ctx, x + 2, x + 10, [[0, "#c06a50"], [0.5, "#8a4a3a"], [1, "#5a2c22"]]);
  ctx.fill();
  disc(ctx, "#6a3428", x + 6, base - 9, 2.4, 0.8);
}

function ofrenda(ctx, x, base) {
  const tiers = [[56, 18, "#4a2f52"], [42, 14, "#5b3a63"], [26, 12, "#6b4672"]];
  let top = base;
  for (const [w, h, color] of tiers) {
    ctx.beginPath();
    roundQuad(ctx, [[x - w / 2, top - h], [x + w / 2, top - h], [x + w / 2, top], [x - w / 2, top]], 0.8);
    ctx.fillStyle = verticalCel(ctx, top - h, top, [[0, mix(color, "#c08ab0", 0.25)], [0.3, color], [1, mix(color, "#1a1024", 0.35)]]);
    ctx.fill();
    // Papel picado hung along each tier's edge.
    for (let i = 0; i < w / 3; i++) {
      const px = x - w / 2 + i * 3 + 0.5, drop = i % 2 ? 3 : 2.2;
      ctx.fillStyle = FLAGS[i % 4];
      ctx.beginPath();
      ctx.moveTo(px, top - h);
      ctx.lineTo(px + 2.2, top - h);
      ctx.lineTo(px + 2.2, top - h + drop - 0.6);
      ctx.lineTo(px + 1.1, top - h + drop);
      ctx.lineTo(px, top - h + drop - 0.6);
      ctx.closePath();
      ctx.fill();
    }
    top -= h;
  }
  // An arch of cempasuchil over the altar, on two posts.
  ctx.strokeStyle = "#3a2440";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 34, base);
  ctx.lineTo(x - 34, base - 26);
  ctx.moveTo(x + 34, base);
  ctx.lineTo(x + 34, base - 26);
  ctx.stroke();
  for (let a = Math.PI; a <= tau + 0.01; a += 0.11) {
    marigoldBloom(ctx, x + Math.cos(a) * 34, base - 26 + Math.sin(a) * 34, 2.1, Math.round(a * 9) % 2 ? "#f49b2a" : "#e07a24");
  }
  // Bread, water, a small sugar skull, and a bone already given.
  ctx.beginPath();
  ctx.ellipse(x - 16, base - 19.6, 4.2, 2.6, 0, Math.PI, tau);
  ctx.fillStyle = verticalCel(ctx, base - 22, base - 19, [[0, "#e8b070"], [1, "#b8783e"]]);
  ctx.fill();
  ctx.strokeStyle = "#f0c890";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(x - 18.6, base - 20);
  ctx.lineTo(x - 13.4, base - 21.6);
  ctx.moveTo(x - 18, base - 21.8);
  ctx.lineTo(x - 14, base - 19.8);
  ctx.stroke();
  ctx.beginPath();
  roundQuad(ctx, [[x + 13.6, base - 23.6], [x + 17.4, base - 23.6], [x + 17, base - 19.4], [x + 14, base - 19.4]], 0.4);
  ctx.fillStyle = "rgba(191,230,238,0.75)";
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fillRect(x + 14.2, base - 23.2, 0.6, 3.4);
  disc(ctx, "#f4ecdc", x, base - 36.4, 3.2, 3);
  disc(ctx, "#f4ecdc", x, base - 34, 2, 1.4);
  disc(ctx, "#3b2a4a", x - 1.2, base - 36.8, 0.75, 0.85);
  disc(ctx, "#3b2a4a", x + 1.2, base - 36.8, 0.75, 0.85);
  disc(ctx, "#d37d88", x, base - 39.2, 1.1, 0.5);
  disc(ctx, "#62a7a1", x - 2.2, base - 35, 0.4);
  disc(ctx, "#62a7a1", x + 2.2, base - 35, 0.4);
  ctx.strokeStyle = "#efe4cc";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x + 4.4, base - 20.6);
  ctx.lineTo(x + 10.6, base - 20.6);
  ctx.stroke();
  for (const bx of [x + 4, x + 11]) {
    disc(ctx, "#efe4cc", bx, base - 21.3, 0.9, 0.7);
    disc(ctx, "#efe4cc", bx, base - 19.9, 0.9, 0.7);
  }
}

function paintLane(ctx) {
  const rand = randomSeed(48117);
  // The meadow behind the lane: dark grass, spirit lilies, marigold clumps.
  ctx.fillStyle = verticalCel(ctx, 244, 270, [[0, "#2e2a4e"], [1, "#25223f"]]);
  ctx.fillRect(0, 246, W, 24);
  const grass = ["#3d3a66", "#4b4878", "#35335a", "#565386"];
  for (let i = 0; i < 800; i++) {
    const x = rand(0, W), y = rand(248, 267);
    blade(ctx, grass[i % 4], x, y, x + rand(-2, 2), y - rand(2, 6.5), rand(0.6, 1.1), rand(-0.6, 0.6));
  }
  adobe(ctx, 268, 256, rand);
  for (const cx of [36, 120, 212, 380, 470, 560, 720]) {
    for (let i = 0; i < 12; i++) leaf(ctx, i % 2 ? "#2a4a3a" : "#365c48", cx + rand(-14, 14), 254 + rand(-1, 3), rand(2.5, 4), 0.9, rand(-Math.PI, 0));
    const blooms = Array.from({ length: 20 }, () => {
      const px = cx + rand(-14, 14);
      return [px, 252 + Math.abs(px - cx) * 0.25 + rand(-5, 3), rand(1.2, 2.4)];
    }).sort((a, b) => a[1] - b[1]);
    for (const [px, py, r] of blooms) marigoldBloom(ctx, px, py, r, PETALS[Math.floor(rand(0, 3))]);
  }
  const lilies = Array.from({ length: 70 }, () => [rand(0, W), rand(252, 266), rand(4, 7), rand(-1.4, 1.4)]).sort((a, b) => a[1] - b[1]);
  for (const [x, y, h, lean] of lilies) spiderLily(ctx, x, y, h, lean);
  ctx.globalCompositeOperation = "lighter";
  for (const [x, y, h, lean] of lilies) glow(ctx, x + lean, y - h, 5, "#7fe8ff", 0.22);
  ctx.globalCompositeOperation = "source-over";
  ofrenda(ctx, 640, 256);
  for (const [x, y] of CANDLES) {
    ctx.beginPath();
    roundQuad(ctx, [[x, y - 4.2], [x + 2, y - 4.2], [x + 2, y + 1], [x, y + 1]], 0.5);
    ctx.fillStyle = horizontalCel(ctx, x, x + 2, [[0, "#fbf3dc"], [1, "#c9bba0"]]);
    ctx.fill();
  }
  // Poles for the paper flags.
  for (const x of [512, 716]) {
    ctx.beginPath();
    roundQuad(ctx, [[x, 196], [x + 3, 196], [x + 3.6, 257], [x - 0.4, 257]], 0.6);
    ctx.fillStyle = horizontalCel(ctx, x - 0.4, x + 3.6, [[0, "#7a6188"], [0.35, "#3d2c44"], [1, "#22182a"]]);
    ctx.fill();
  }
  // The lane: loose violet cobbles, the marigold trail laid along it.
  ctx.fillStyle = verticalCel(ctx, 264, 296, [[0, "#6f6890"], [1, "#5c5578"]]);
  ctx.fillRect(0, 264.5, W, 32);
  const tones = ["#8d86a6", "#9c95b7", "#857ea0", "#a8a1c2", "#938cb0"];
  const stones = [];
  for (let i = 0; i < 1100; i++) {
    const y = 266 + 27 * rand() ** 1.15, depth = (y - 266) / 27;
    stones.push([rand(-8, W + 8), y, (2.6 + depth * 4.4) * rand(0.6, 1.5), (1.1 + depth * 1.6) * rand(0.75, 1.25), rand(-0.25, 0.25), tones[Math.floor(rand(0, tones.length))]]);
  }
  stones.sort((a, b) => a[1] - b[1]);
  for (const [x, y, rx, ry, tilt, tone] of stones) {
    const pts = [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * tau, r = rand(0.82, 1.08);
      pts.push([x + Math.cos(a) * rx * r, y + Math.sin(a + tilt) * ry * r]);
    }
    disc(ctx, rgba("#3f3858", 0.65), x + 0.3, y + ry * 0.45, rx * 1.02, ry * 0.85);
    blob(ctx, verticalCel(ctx, y - ry, y + ry, [[0, mix(tone, "#e2dcf2", 0.42)], [0.5, tone], [1, mix(tone, "#4f4868", 0.35)]]), pts);
  }
  for (let i = 0; i < 1000; i++) {
    const x = rand(60, 660);
    const spread = 7 + 5 * Math.sin(x / 37);
    const y = 279 + 3 * Math.sin(x / 45) + rand(-1, 1) * rand(0, spread);
    leaf(ctx, PETALS[i % 4], x, y, rand(1.1, 1.9), rand(0.45, 0.7), rand(0, tau));
  }
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 40; i++) glow(ctx, rand(0, W), 274 + rand(-6, 8), rand(8, 20), "#bdb3d3", 0.08, rand(1, 2));
  ctx.globalCompositeOperation = "source-over";
  // The black river, and the bank of stones down to it.
  paintCelWater(ctx, W, 303, H, ["#1b2244", "#141a38", "#0a0e24"], "#ab96f7");
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 700; i++) {
    const x = rand(0, W), y = rand(307, H);
    ctx.strokeStyle = rgba(i % 4 ? "#8fa3d8" : "#b9a6ff", rand(0.04, 0.12));
    ctx.lineWidth = rand(0.25, 0.6);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rand(2, 11), y);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
  for (let row = 0; row < 2; row++) {
    for (let x = -10 + rand(-5, 5); x < W + 10; ) {
      const w = rand(9, 22) + row * 4, h = rand(4, 6.5) + row * 1.5;
      const cy = 296 + row * 5 + Math.sin(x / 34) * 1.2 + rand(-1, 1);
      const pts = [
        [x, cy + h * 0.25], [x + w * 0.12, cy - h * 0.35], [x + w * 0.45, cy - h * 0.55 + rand(-1, 1)], [x + w * 0.82, cy - h * 0.4],
        [x + w, cy + h * 0.2], [x + w * 0.7, cy + h * 0.6], [x + w * 0.25, cy + h * 0.6],
      ];
      const tone = (row ? ["#3a3354", "#342e4c", "#2f2947"] : ["#4b4168", "#443c62", "#3a3354"])[Math.floor(rand(0, 3))];
      bankStone(ctx, pts, mix(tone, "#a99cd0", 0.38), tone, mix(tone, "#0e0b1c", 0.5));
      ctx.strokeStyle = rgba("#b6a8e0", 0.3);
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      curveThrough(ctx, pts.slice(1, 4));
      ctx.stroke();
      x += w * rand(0.7, 0.95);
    }
  }
}

// ---------------------------------------------------------------------------
// Near the viewer

function paintReeds(ctx) {
  const rand = randomSeed(5521);
  for (let i = 0; i < 26; i++) {
    const x = rand(0, 900), y = rand(330, 358), w = rand(3, 9);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.ellipse(x, y, w, w * 0.3, 0, 0.35, tau - 0.1);
    ctx.closePath();
    ctx.fillStyle = verticalCel(ctx, y - w * 0.3, y + w * 0.3, [[0, "#3a5662"], [1, "#1d2a3e"]]);
    ctx.fill();
    if (i % 4 === 0) marigoldBloom(ctx, x - w * 0.2, y - 1.2, 1.6);
  }
  for (const x of [20, 150, 332, 470, 610, 744, 880]) {
    for (let i = 0; i < 20; i++) {
      const px = x + rand(-22, 22), py = rand(348, 365), h = rand(6, 26);
      const tip = px + rand(-9, 9), bow = rand(-2, 2);
      blade(ctx, i % 2 ? "#141a30" : "#1b2340", px, py, tip, py - h, rand(1.3, 2.2), bow);
      if (i % 4 === 0) {
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, tip, py - h - 1, 3, "#7ff5e0", 0.5);
        ctx.globalCompositeOperation = "source-over";
      }
    }
  }
}

// The nearest layer, at 1.35× the camera with crisp silhouettes:
// roots of the world tree hang past the viewer, marigolds rooted on them,
// and dark marigold bushes crowd the bottom edge, their heads lit.
function paintFrontFrame(ctx) {
  const rand = randomSeed(33071);
  for (const [k, [x, length]] of [[14, 74], [600, 54], [1010, 82]].entries()) {
    root(ctx, x, length, k + 3, 13, "#0c0714", rgba("#5a3262", 0.8), rand);
    for (let b = 0; b < 2; b++) {
      const sx = rootX(x, length * 0.4, k + 3), sy = length * (0.3 + b * 0.25), side = b ? 1 : -1;
      taper(ctx, "#0c0714", sx, sy, sx + side * 6, sy + 7, sx + side * 11, sy + 14, 2.4, 0.8);
      marigoldBloom(ctx, sx + side * 11, sy + 16, 2.2);
    }
    marigoldBloom(ctx, rootX(x, length, k + 3), length + 2, 3.4);
  }
  for (const x of [60, 420, 760, 1120]) {
    for (let i = 0; i < 14; i++) {
      const px = x + rand(-30, 30), py = H - rand(0, 16) + 4;
      disc(ctx, celFill(ctx, px - 4, py - 5, px + 3, py + 3, "#392035", "#1c1028", "#0a0610"),
        px, py, rand(5, 9), rand(4, 7));
    }
    for (let i = 0; i < 9; i++) marigoldBloom(ctx, x + rand(-26, 26), H - rand(8, 22), rand(2.4, 3.2), "#d9771f");
  }
}

// ---------------------------------------------------------------------------
// Live

// A fish that died long ago still swims the sky, slowly, all bones.
function boneFish(ctx, x, y, t) {
  const bend = (k) => Math.sin(t * 1.6 - k * 0.35) * k * 0.18;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, 22, 0, 30, "#b9a6ff", 0.12, 9);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 0.8;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#c9b8ff";
  ctx.lineWidth = 0.45;
  for (let k = 3; k < 13; k++) {
    const px = k * 3 + 1, py = bend(k), rib = 6 - Math.abs(k - 7) * 0.6;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + 2.4, py - rib * 0.5, px + 2, py - rib);
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + 2.4, py + rib * 0.5, px + 2, py + rib);
    ctx.stroke();
  }
  ctx.strokeStyle = "#ece2ff";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let k = 0; k <= 16; k++) {
    if (k === 0) ctx.moveTo(0, bend(0));
    else ctx.lineTo(k * 3, bend(k));
  }
  ctx.stroke();
  for (let k = 1; k < 16; k += 1) disc(ctx, "#f4eeff", k * 3, bend(k), 0.55, 0.7);
  disc(ctx, celFill(ctx, -3, -3, -2, 3, "#fcf5ff", "#e6d9fa", "#b6a5cc"), -3, 0, 4.2, 3.2);
  disc(ctx, "#2a1c4a", -4.4, -0.6, 0.9, 0.8);
  ctx.strokeStyle = rgba("#2a1c4a", 0.6);
  ctx.lineWidth = 0.35;
  ctx.beginPath();
  ctx.moveTo(-6.8, 0.6);
  ctx.quadraticCurveTo(-4, 1.8, -1, 1.2);
  ctx.stroke();
  const tail = bend(16);
  ctx.fillStyle = rgba("#c9b8ff", 0.85);
  ctx.beginPath();
  ctx.moveTo(47, tail);
  ctx.quadraticCurveTo(51, tail - 2, 54, tail - 6);
  ctx.quadraticCurveTo(52.6, tail, 54, tail + 6);
  ctx.quadraticCurveTo(51, tail + 2, 47, tail);
  ctx.fill();
  ctx.restore();
}

// An obsidian butterfly, its wing edges catching teal and violet.
function butterfly(ctx, x, y, t, i) {
  const open = 0.25 + 0.75 * Math.abs(Math.cos(t * 12 + i * 2));
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(side * open, 1);
    disc(ctx, celFill(ctx, 2, -2.4, 1, 0, "#493653", side < 0 ? "#1d1430" : "#241a3a", "#140e22"), 1.8, -1.3, 2, 1.5, -0.4);
    disc(ctx, "#1a1228", 1.3, 0.6, 1.2, 0.9, 0.3);
    disc(ctx, side < 0 ? "#7ff5e0" : "#b9a6ff", 3.2, -2, 0.45);
    ctx.restore();
  }
  disc(ctx, "#140d1e", x, y, 0.35, 1.3);
}

export function createMictlanWorld() {
  let layers = null;
  let baked = 0;
  // Painted at the screen's resolution the first time they are drawn, and
  // again only if the screen gets finer.
  function ensure(ctx) {
    const res = clamp(ctx.canvas.res || 2, 2, MAX_BAKE);
    if (layers && res <= baked + 0.25) return;
    baked = res;
    layers = {
      sky: band(W, 0, 252, paintSky, Math.min(res, 3)),
      sun: surface(170, 170, paintSun, res),
      west: inkScenery(band(SPLIT_LEFT_W, 40, 268, (c) => paintMountain(c, -1), res), "far"),
      east: inkScenery(band(W - SPLIT_RIGHT_X, 40, 268, (c) => {
        c.translate(-SPLIT_RIGHT_X, 0);
        paintMountain(c, 1);
      }, res), "far"),
      rise: inkScenery(band(W, 186, 268, paintRise, res), "far"),
      roots: inkScenery(band(W, 0, 210, paintRoots, res), "lane"),
      lane: inkScenery(band(W, 186, H, paintLane, res), "lane"),
      reeds: inkScenery(band(900, 312, H, paintReeds, res), "front"),
      front: inkScenery(band(1300, 0, H, paintFrontFrame, Math.min(res, 2)), "front"),
    };
  }
  // Grass at the road's front edge, in front of the dog, parting as he goes.
  const tufts = createSmoothTufts(W, 48131, {
    colors: ["#2b2848", "#3a3660", "#4c4778", "#6e68a0"], flowers: ["#f49b2a", "#9fe9dc"], y: 295, count: 150,
  });
  const sprites = {
    sun: glowSprite(40, "#ffc86e", 0.45),
    flame: glowSprite(6, "#ffbe64", 0.8),
    soul: glowSprite(6, "#96f5e1", 0.75),
    violet: glowSprite(5, "#bea0ff", 0.7),
    smoke: glowSprite(10, "#d9c6ff", 0.28, 2),
    dust: glowSprite(16, "#9a86ba", 0.7, 2),
  };
  const prints = [];
  const followers = [0, 1, 2].map((i) => ({ x: 0, y: 0, ready: false, seed: i * 2.4 }));
  // The split clashes shut every CLASH seconds. `splitPose` says where it is
  // in that: how far each half stands from the seam (`half`, below 0 when
  // they are jammed into each other), how they shake, how far into the
  // rumble before the slam (`wind`), how dark the sky is with the sun shut
  // in (`dark`), how far they have parted (`part`), and when they last met.
  // Each slam throws its own debris (`fx`).
  let fxRound = -1;
  let fx = null;
  let lastClock = 0;
  // How far the clash runs ahead of the scene's clock (see `cue`).
  let clashShift = 0;
  const SPARKS = ["#fff6dc", "#ffcc4d", "#f49b2a"];
  function spawnClash(at) {
    const rnd = Math.random;
    const side = () => (rnd() < 0.5 ? -1 : 1);
    const seamY = () => SPLIT_TOP + 4 + rnd() ** 1.3 * 180;
    fx = {
      at,
      sparks: Array.from({ length: many(90) }, () => ({
        y: seamY(), vx: side() * (30 + rnd() * 170), vy: -40 - rnd() * 180, life: 0.5 + rnd() * 0.9, color: SPARKS[Math.floor(rnd() * 3)],
      })),
      embers: Array.from({ length: many(36) }, () => ({
        y: seamY(), dx: side() * rnd() * 12, delay: rnd() * 0.8, vy: -8 - rnd() * 16, life: 2.5 + rnd() * 2, sway: rnd() * tau,
      })),
      shards: Array.from({ length: many(22) }, () => ({
        y: SPLIT_TOP + 10 + rnd() * 150, vx: side() * (40 + rnd() * 120), vy: -50 - rnd() * 140, spin: (rnd() - 0.5) * 18,
        size: 1.6 + rnd() * 3, turn: rnd() * tau,
      })),
      boulders: Array.from({ length: many(9) }, () => {
        const s = side();
        return {
          s, y: 70 + rnd() * 110, off: 3 + rnd() * 10, vx: s * (12 + rnd() * 30), vy: -rnd() * 24, spin: (rnd() - 0.5) * 7,
          size: 2.6 + rnd() * 3.4, delay: rnd() * 0.35, turn: rnd() * tau,
        };
      }),
      puffs: Array.from({ length: many(28) }, (_, i) => ({
        y: 150 + rnd() * 70, dir: i % 2 ? 1 : -1, speed: 20 + rnd() * 70, rise: 14 + rnd() * 40, size: 5 + rnd() * 6, delay: rnd() * 0.3,
      })),
      // Cracks that split off the seam into each face and glow with it.
      cracks: Array.from({ length: 14 }, (_, i) => {
        const s = i % 2 ? 1 : -1;
        let y = SPLIT_TOP + 8 + rnd() * 170, x = splitX(y);
        const pts = [[x, y]];
        for (let k = 0; k < 4; k++) {
          x += s * (3 + rnd() * 6);
          y += (rnd() - 0.4) * 8;
          pts.push([x, y]);
        }
        return { s, pts };
      }),
    };
  }
  function splitPose(clock) {
    const round = Math.floor(clock / CLASH);
    const p = clock - round * CLASH;
    const windEnd = CLASH_OPEN + CLASH_WIND, slamEnd = windEnd + CLASH_SLAM, shutEnd = slamEnd + CLASH_SHUT;
    if (p >= slamEnd && round !== fxRound) {
      fxRound = round;
      spawnClash(round * CLASH + slamEnd);
    }
    const impact = (p >= slamEnd ? round : round - 1) * CLASH + slamEnd;
    const pose = { half: SPLIT_OPEN, tremble: 0, wind: 0, dark: 0, part: 0, impact };
    if (p < CLASH_OPEN) return pose;
    if (p < windEnd) {
      // They shudder and pull back, harder and harder.
      const w = (p - CLASH_OPEN) / CLASH_WIND;
      pose.wind = w;
      pose.half = SPLIT_OPEN + 12 * (1 - (1 - w) ** 2);
      pose.tremble = Math.sin(clock * 41) * w ** 1.5 * 2.4 + Math.sin(clock * 67) * w * 0.8;
    } else if (p < slamEnd) {
      // The slam.
      const k = ((p - windEnd) / CLASH_SLAM) ** 3;
      pose.wind = 1;
      pose.half = (SPLIT_OPEN + 12) * (1 - k) - 1.5 * k;
    } else if (p < shutEnd) {
      // They rebound off each other, then grind shut.
      const t = p - slamEnd;
      pose.half = -1.5 + 10 * Math.exp(-t * 5.5) * Math.abs(Math.sin(t * 18));
      pose.tremble = Math.sin(clock * 47) * 0.7 * Math.max(0, 1 - t / 1.2);
      pose.dark = Math.min(1, t / 0.25);
    } else {
      // They part slowly, grinding, and the light comes back.
      const u = (p - shutEnd) / (CLASH - shutEnd);
      const k = clamp(u * 1.15, 0, 1);
      pose.half = SPLIT_OPEN * k * k * (3 - 2 * k);
      pose.tremble = Math.sin(clock * 31) * 0.5 * (1 - u);
      const back = clamp(u * 2, 0, 1);
      pose.dark = 1 - back * back * (3 - 2 * back);
      pose.part = u;
    }
    return pose;
  }
  let splitShown = splitPose(0);
  const reflectionStrip = document.createElement("canvas");
  const swayStrip = document.createElement("canvas");
  let last = 0;
  // How far the deeper portal has arrived at the east end (0 to 1).
  let descent = 0;

  function footstep(x, far, now) {
    prints.push({ x, y: far ? -1 : 0, born: now });
    if (prints.length > 36) prints.shift();
  }

  // Draws light: glows added onto what is already there.
  const lit = (ctx, draw) => {
    ctx.globalCompositeOperation = "lighter";
    draw();
    ctx.globalCompositeOperation = "source-over";
  };

  // A shaft of light from (x, y) out along `angle`, fading to nothing.
  function ray(ctx, x, y, angle, length, width, color, alpha) {
    if (alpha <= 0.01) return;
    const ex = x + Math.cos(angle) * length, ey = y + Math.sin(angle) * length;
    const nx = -Math.sin(angle), ny = Math.cos(angle);
    const g = ctx.createLinearGradient(x, y, ex, ey);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + nx * width * 0.15, y + ny * width * 0.15);
    ctx.lineTo(ex + nx * width, ey + ny * width);
    ctx.lineTo(ex - nx * width, ey - ny * width);
    ctx.lineTo(x - nx * width * 0.15, y - ny * width * 0.15);
    ctx.closePath();
    ctx.fill();
  }

  // Behind the sun and the two halves, so it only shows through the split:
  // the light in it growing hotter while they pull back, and the sun's
  // light flooding back out through it as they part.
  function drawSplitBehind(ctx, shift, pose, t) {
    const gx = splitX(120) + shift;
    if (pose.wind > 0) {
      lit(ctx, () => {
        stamp(ctx, sprites.sun, gx, 116, pose.wind * 0.85, 1.2 + pose.wind * 0.9);
        stamp(ctx, sprites.flame, gx, 96 + Math.sin(t * 23) * 2, pose.wind, 5 + pose.wind * 5);
      });
    }
    if (pose.part > 0 && pose.part < 1) {
      const a = Math.sin(pose.part * Math.PI) * 0.45;
      lit(ctx, () => {
        for (let k = -4; k <= 4; k++) {
          ray(ctx, SUN.x + shift, SUN.y, Math.PI / 2 + k * 0.11, 210 + (k % 2) * 30, 5 + Math.abs(k), "#ffd58a", a * (1 - Math.abs(k) / 6));
        }
      });
    }
  }

  // In front of the two halves, behind the far rise: what the rumble shakes
  // loose, and what the slam throws: boulders tumbling down the faces, a
  // plume of dust, obsidian shards and a fountain of sparks.
  function drawSplitDebris(ctx, shift, pose, clock) {
    if (pose.wind > 0) {
      for (let i = 0; i < many(18); i++) {
        const side = i % 2 ? 1 : -1;
        const u = frac(clock * (0.9 + (i % 4) * 0.25) + i * 0.37);
        const y0 = SPLIT_TOP + 20 + frac(i * 0.618) * 120;
        const x = splitX(y0) + shift + side * (pose.half + 1.5 + u * 4 + pose.tremble);
        ctx.globalAlpha = Math.sin(u * Math.PI) * pose.wind;
        disc(ctx, i % 3 ? "#9a8ab8" : "#d8c6ff", x, y0 + u * u * 110, 0.55, 0.8);
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < many(6); i++) {
        const side = i % 2 ? 1 : -1;
        const u = frac(clock * 0.5 + i * 0.29);
        stamp(ctx, sprites.dust, splitX(190) + shift + side * (pose.half + 4 + u * 10), 200 - u * 30, pose.wind * Math.sin(u * Math.PI) * 0.5, 0.4 + u);
      }
    }
    if (!fx) return;
    const age = clock - fx.at;
    if (age < 0 || age > 6) return;
    // Boulders broken off the faces, tumbling down them.
    for (const b of fx.boulders) {
      const t = age - b.delay;
      if (t < 0) continue;
      const y = b.y + b.vy * t + 100 * t * t;
      if (y > 236) continue;
      const x = splitX(b.y) + shift + b.s * (Math.max(0, pose.half) + b.off) + b.vx * t;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(b.turn + b.spin * t);
      ctx.fillStyle = "#141028";
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * tau, r = b.size * (0.75 + ((k * 7) % 5) * 0.08);
        (k ? ctx.lineTo : ctx.moveTo).call(ctx, Math.cos(a) * r, Math.sin(a) * r * 0.85);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba("#8a7ac0", 0.8);
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      ctx.arc(0, 0, b.size * 0.8, Math.PI * 1.1, Math.PI * 1.6);
      ctx.stroke();
      ctx.restore();
    }
    // A plume of dust billowing up and out from the foot of the seam.
    for (const puff of fx.puffs) {
      const t = age - puff.delay;
      if (t < 0 || t > 4.5) continue;
      const spread = 1 - Math.exp(-1.6 * t);
      stamp(ctx, sprites.dust, splitX(puff.y) + shift + puff.dir * puff.speed * spread, puff.y - puff.rise * spread - t * 5,
        0.8 * (1 - t / 4.5) ** 1.2, (puff.size + 24 * spread) / 16);
    }
    // Shards of obsidian flung out, spinning, catching the light.
    for (const shard of fx.shards) {
      const y = shard.y + shard.vy * age + 220 * age * age;
      if (y > 236) continue;
      const x = splitX(shard.y) + shift + shard.vx * age;
      const a = shard.turn + shard.spin * age, sz = shard.size;
      ctx.fillStyle = "#0c0a18";
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * sz, y + Math.sin(a) * sz);
      ctx.lineTo(x + Math.cos(a + 2.4) * sz * 0.5, y + Math.sin(a + 2.4) * sz * 0.5);
      ctx.lineTo(x + Math.cos(a + 3.6) * sz * 0.6, y + Math.sin(a + 3.6) * sz * 0.6);
      ctx.closePath();
      ctx.fill();
      if (Math.sin(a * 2) > 0.6) glow(ctx, x, y, 2.2, "#d7c9ff", 0.8);
    }
    // The sparks.
    lit(ctx, () => {
      ctx.lineCap = "round";
      for (const spark of fx.sparks) {
        if (age > spark.life) continue;
        ctx.globalAlpha = 1 - age / spark.life;
        const sx = splitX(spark.y) + shift + spark.vx * age, sy = spark.y + spark.vy * age + 160 * age * age;
        ctx.strokeStyle = spark.color;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - spark.vx * 0.045, sy - (spark.vy + 320 * age) * 0.045);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });
  }

  // Over the dark that falls when the split shuts: the seam white-hot and
  // cooling to red, with its cracks; a pillar of the sun's light squeezed up
  // out of the top of it and rays all round; rings of the blow going out
  // across the sky; embers drifting up long after.
  function drawSplitLight(ctx, shift, pose, clock) {
    if (!fx) return;
    const age = clock - fx.at;
    if (age < 0 || age > 6) return;
    const tx = splitX(SPLIT_TOP) + shift, ty = SPLIT_TOP;
    lit(ctx, () => {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (age < 3.2) {
        const heat = (1 - age / 3.2) ** 1.3;
        const color = age < 0.35 ? "#fff6dc" : age < 1.1 ? "#ffcc4d" : age < 2.1 ? "#f49b2a" : "#c8402e";
        const apart = Math.max(0, pose.half);
        for (const side of [-1, 1]) {
          for (const [width, alpha] of [[9, 0.22], [2.6, 0.95]]) {
            ctx.strokeStyle = rgba(color, alpha * heat);
            ctx.lineWidth = width;
            ctx.beginPath();
            for (let y = SPLIT_TOP; y <= 236; y += 3) (y === SPLIT_TOP ? ctx.moveTo : ctx.lineTo).call(ctx, splitX(y) + shift + side * apart, y);
            ctx.stroke();
            if (apart < 0.5) break;
          }
        }
        ctx.strokeStyle = rgba(color, 0.85 * heat);
        ctx.lineWidth = 0.8;
        for (const crack of fx.cracks) {
          ctx.beginPath();
          crack.pts.forEach(([x, y], k) => (k ? ctx.lineTo : ctx.moveTo).call(ctx, x + shift + crack.s * apart, y));
          ctx.stroke();
        }
      }
      if (age < 1.1) {
        const u = age / 1.1, a = (1 - u) ** 1.6;
        const w = 20 * (1 - u * 0.6);
        const g = ctx.createLinearGradient(0, ty + 12, 0, ty - 230);
        g.addColorStop(0, rgba("#fff6dc", a));
        g.addColorStop(0.3, rgba("#ffcc4d", a * 0.6));
        g.addColorStop(1, rgba("#f49b2a", 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(tx - w * 0.3, ty + 12);
        ctx.lineTo(tx - w, ty - 230);
        ctx.lineTo(tx + w, ty - 230);
        ctx.lineTo(tx + w * 0.3, ty + 12);
        ctx.closePath();
        ctx.fill();
        for (let k = 0; k < 13; k++) {
          const angle = -Math.PI - 0.15 + ((k + 0.5) / 13) * (Math.PI + 0.3);
          ray(ctx, tx, ty + 4, angle, (80 + ((k * 37) % 70)) * (0.6 + u * 0.7), 2.5 + (k % 3) * 1.5, "#ffd58a", a * 0.55);
        }
        stamp(ctx, sprites.sun, tx, ty + 6, a, 1 + u * 2.4);
      }
      for (const [delay, strength] of [[0, 1], [0.13, 0.6]]) {
        const u = (age - delay) / 0.85;
        if (u < 0 || u > 1) continue;
        const r = 16 + u * 320;
        ctx.strokeStyle = rgba("#ffe2b0", 0.55 * strength * (1 - u) ** 2);
        ctx.lineWidth = 4.5 * (1 - u) + 0.6;
        ctx.beginPath();
        ctx.ellipse(splitX(120) + shift, 120, r, r * 0.6, 0, 0, tau);
        ctx.stroke();
      }
      for (const ember of fx.embers) {
        const t = age - ember.delay;
        if (t < 0 || t > ember.life) continue;
        const ex = splitX(ember.y) + shift + ember.dx + Math.sin(t * 1.6 + ember.sway) * 4;
        const flicker = 0.6 + 0.4 * Math.sin(clock * 13 + ember.sway * 5);
        stamp(ctx, sprites.flame, ex, ember.y + ember.vy * t, Math.sin((t / ember.life) * Math.PI) * flicker, 0.45);
      }
    });
  }

  const drawBehindDog = (ctx, camera, t, playerX, facing, visit, clock = t) => {
    ensure(ctx);
    const vw = viewW(ctx);
    const skyShift = -snap(ctx, camera * SKY);
    blit(ctx, layers.sky, skyShift, 0);
    const peakShift = -snap(ctx, camera * PEAKS);
    const clashClock = clock + clashShift;
    const split = splitPose(clashClock);
    splitShown = split;
    lastClock = clashClock;
    // The sun's glow is shut in with it when the split closes, and flares
    // as it comes back out.
    const open = clamp(split.half / SPLIT_OPEN, 0, 1);
    const flare = split.part > 0 ? Math.sin(Math.min(1, split.part * 1.6) * Math.PI) * 0.5 : 0;
    lit(ctx, () => stamp(ctx, sprites.sun, SUN.x + peakShift, SUN.y, (0.55 + Math.sin(t * 0.9) * 0.15) * (0.25 + 0.75 * open) + flare, 2));
    // The light building in the split and flooding back out of it comes
    // from behind the sun, so its black face stays whole.
    drawSplitBehind(ctx, peakShift, split, t);
    blit(ctx, layers.sun, SUN.x - 85 + peakShift, SUN.y - 85);
    // Petals drift along the sky river.
    for (let i = 0; i < many(40); i++) {
      const u = frac(t * 0.012 + i * 0.0251);
      const px = u * W + skyShift;
      if (px < -10 || px > vw + 10) continue;
      const py = dustY(u) + Math.sin(i * 7.1) * 8;
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9;
      leaf(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", px, py, 1.8, 0.6 * Math.abs(Math.sin(t * 1.4 + i)) + 0.15, t * 0.8 + i);
    }
    ctx.globalAlpha = 1;
    boneFish(ctx, W + 80 - frac(t / 70) * (W + 220) - camera * 0.2, 128 + Math.sin(t / 5) * 10, t);
    // The two halves of the split, and what flies when they meet. While it
    // is shut the sky goes dark, all but the burning seam.
    blit(ctx, layers.west, peakShift - split.half - split.tremble, 0);
    blit(ctx, layers.east, peakShift + SPLIT_RIGHT_X + split.half + split.tremble, 0);
    drawSplitDebris(ctx, peakShift, split, clashClock);
    blit(ctx, layers.rise, peakShift, 0);
    if (split.dark > 0.01) {
      ctx.fillStyle = rgba("#07041a", 0.42 * split.dark);
      ctx.fillRect(-20, -80, vw + 40, 350);
    }
    drawSplitLight(ctx, peakShift, split, clashClock);
    // Light drips from the roots of the world tree.
    const rootShift = -snap(ctx, camera * ROOT_PARALLAX);
    blit(ctx, layers.roots, rootShift, 0);
    for (const [k, [x, length]] of ROOTS.entries()) {
      const tx = rootX(x, length, k) + rootShift;
      if (tx < -12 || tx > vw + 12) continue;
      for (let d = 0; d < 2; d++) {
        const p = frac(t * 0.3 + k * 0.23 + d * 0.5);
        const y = length + 3 + p * p * 150;
        lit(ctx, () => stamp(ctx, sprites.soul, tx, y, (1 - p) * 0.6));
        disc(ctx, rgba("#bff7ee", 1 - p), tx, y, 0.45, 1);
      }
    }
    const visLeft = camera - 24;
    const visRight = camera + vw + 24;
    ctx.save();
    ctx.translate(-camera, 0);
    blit(ctx, layers.lane, 0, 0);
    // The black river moves, below its bank of stones.
    swayWater(ctx, swayStrip, t);
    if (720 >= visLeft && 510 <= visRight) {
      papelPicado(ctx, 514, 198, 716, 200, t, FLAGS, { spacing: 13, sag: 14, string: "#5a4466" });
    }
    // Candle flames, and copal smoke going up from the altar.
    for (const [i, [x, y]] of CANDLES.entries()) {
      if (x < visLeft || x > visRight) continue;
      const flicker = 0.85 + 0.15 * Math.sin(t * 9 + i * 1.7);
      lit(ctx, () => stamp(ctx, sprites.flame, x + 1, y - 6, 0.75 * flicker));
      flame(ctx, x + 1 + Math.sin(t * 5 + i) * 0.2, y - 4.2, 2.6 * flicker, 0.8);
    }
    if (660 >= visLeft && 620 <= visRight) {
      for (let i = 0; i < 10; i++) {
        const age = (t * 0.14 + i / 10) % 1;
        stamp(ctx, sprites.smoke, 640 + Math.sin(age * 6 + i) * 4 + age * 6, 206 - age * 60, 1 - age, (2 + age * 6) / 10);
      }
    }
    // Footprints glow turquoise here, not orange.
    for (const print of prints) {
      const age = clock - print.born;
      if (age > 4.5 || print.x < visLeft || print.x > visRight) continue;
      const fade = 1 - age / 4.5;
      const y = mictlan.ground + print.y;
      lit(ctx, () => stamp(ctx, sprites.soul, print.x, y, fade * 0.6));
      pawPrint(ctx, print.x, y, fade * 0.85, "#7ff5e0");
    }
    // Here the marigold petals fall upward.
    for (let i = 0; i < many(46); i++) {
      const p = frac(t * (0.03 + (i % 5) * 0.006) + i * 0.137);
      const x = frac(i * 0.618) * W + Math.sin(t * 1.1 + i * 2) * 5;
      if (x < visLeft || x > visRight) continue;
      ctx.globalAlpha = Math.min(1, p * 8) * Math.min(1, (1 - p) * 4);
      leaf(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", x, 300 - p * 330, 1.8, 0.6 * Math.abs(Math.sin(t * 1.7 + i)) + 0.15, t * (0.8 + (i % 3) * 0.4) + i);
    }
    ctx.globalAlpha = 1;
    // Souls drift through the meadow on their way somewhere.
    for (let i = 0; i < many(26); i++) {
      const bx = 10 + frac(i * 0.7548) * (W - 20);
      if (bx + 16 < visLeft || bx - 16 > visRight) continue;
      const by = 196 + frac(i * 0.5698) * 90;
      const x = bx + Math.sin(t * 0.27 + i) * 14, y = by + Math.sin(t * 0.45 + i * 1.7) * 7;
      const pulse = Math.max(0, Math.sin(t * 1.05 + i * 2.3));
      lit(ctx, () => stamp(ctx, i % 3 ? sprites.soul : sprites.violet, x, y, pulse * 0.8));
      disc(ctx, rgba(i % 3 ? "#d4fff6" : "#ece2ff", 0.3 + pulse * 0.7), x, y, 0.45);
    }
    ctx.restore();
  };

  // Obsidian butterflies take up with the dog the way the yellow ones do above.
  const drawFront = (ctx, camera, t, playerX, facing) => {
    tufts(ctx, camera, t, playerX);
    const dt = clamp(t - last, 0, 0.05);
    last = t;
    ctx.save();
    ctx.translate(-camera, 0);
    for (const [i, fly] of followers.entries()) {
      const orbit = t * (0.8 + i * 0.21) + fly.seed;
      const tx = playerX + facing * (4 + i * 5) + Math.cos(orbit) * (10 + i * 3);
      const ty = mictlan.ground - 36 - i * 4 + Math.sin(orbit * 1.5) * 6;
      if (!fly.ready) Object.assign(fly, { x: tx, y: ty, ready: true });
      const k = dt ? 1 - Math.exp(-(1.5 + i * 0.4) * dt) : 1;
      fly.x += (tx - fly.x) * k;
      fly.y += (ty - fly.y) * k;
      butterfly(ctx, fly.x, fly.y, t, i);
    }
    ctx.restore();
  };

  const drawWater = (ctx, camera, t, top, playerX = 0) => {
    reflectSmooth(ctx, reflectionStrip, t, top, { speed: 1.5, alpha: 0.28 });
    // The black sun's light lies on the river as a broken gold road.
    const road = SUN.x - camera * PEAKS;
    ctx.lineCap = "round";
    for (let i = 0; i < many(30); i++) {
      const age = (t * 0.14 + i * 0.173) % 1;
      const y = 308 + age * 52;
      const x = road + Math.sin(i * 27.2 + age * 2) * (6 + age * 34);
      ctx.strokeStyle = rgba("#ffd58a", (0.14 + Math.sin(age * Math.PI) * 0.36) * (0.3 + 0.7 * clamp(splitShown.half / SPLIT_OPEN, 0, 1)));
      ctx.lineWidth = 0.5 + age * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2 + age * 7, y);
      ctx.stroke();
    }
    const visLeft = camera - 20;
    const visRight = camera + viewW(ctx) + 20;
    ctx.save();
    ctx.translate(-camera, 0);
    // Candles float downriver on leaves, and a paper boat carries a lantern.
    for (let i = 0; i < 9; i++) {
      const x = W + 40 - frac(t * 0.012 + i * 0.113) * (W + 80);
      if (x < visLeft || x > visRight) continue;
      const y = 316 + ((i * 17) % 36) + Math.sin(t + i);
      lit(ctx, () => {
        stamp(ctx, sprites.flame, x + 0.5, y - 4, 0.65);
        ctx.fillStyle = "rgba(255,179,92,0.2)";
        ctx.fillRect(x, y + 1, 0.9, 4);
      });
      leaf(ctx, "#2e4552", x - 3.5, y + 1, 7, 1.2, 0);
      ctx.fillStyle = "#efe4cc";
      ctx.fillRect(x, y - 2, 1.4, 3);
      flame(ctx, x + 0.7, y - 2.1, 1.9 + 0.35 * Math.sin(t * 8 + i), 0.65);
    }
    const bx = -60 + frac(t / 95) * (W + 120), by = 338 + Math.sin(t * 0.9) * 1.5;
    lit(ctx, () => stamp(ctx, sprites.flame, bx + 2.5, by - 14, 0.9, 1.6));
    ctx.fillStyle = verticalCel(ctx, by - 4, by + 1, [[0, "#f4efff"], [1, "#c9c0dc"]]);
    ctx.beginPath();
    ctx.moveTo(bx - 10, by - 4);
    ctx.lineTo(bx + 12, by - 4);
    ctx.quadraticCurveTo(bx + 9, by, bx + 8, by + 1);
    ctx.lineTo(bx - 6, by + 1);
    ctx.quadraticCurveTo(bx - 8, by, bx - 10, by - 4);
    ctx.fill();
    ctx.fillStyle = "#d8d0ea";
    ctx.beginPath();
    ctx.moveTo(bx, by - 4);
    ctx.lineTo(bx + 2, by - 13);
    ctx.lineTo(bx + 6, by - 4);
    ctx.closePath();
    ctx.fill();
    flame(ctx, bx + 2.5, by - 13, 3.4 + 0.4 * Math.sin(t * 7), 1);
    const portal = portals.mictlan;
    drawRipplePortal(ctx, portal.x, portal.y, t, clamp(1 - Math.abs(playerX - portal.x) / 60, 0, 1));
    if (descent > 0) {
      const deep = descents.mictlan;
      drawDeepPortal(ctx, deep.x, deep.y, t, clamp(1 - Math.abs(playerX - deep.x) / 60, 0, 1), descent);
    }
    ctx.restore();
    blit(ctx, layers.reeds, -snap(ctx, camera * 1.15), 0);
    blit(ctx, layers.front, -snap(ctx, camera * 1.35), 0);
    // The flash of the split slamming shut, over everything.
    const age = fx ? lastClock - fx.at : -1;
    if (age >= 0 && age < 0.3) {
      lit(ctx, () => {
        ctx.fillStyle = rgba("#fff2d0", 0.5 * (1 - age / 0.3) ** 2);
        ctx.fillRect(-20, -80, viewW(ctx) + 40, H + 160);
      });
    }
  };

  const setDescent = (amount) => {
    descent = clamp(amount, 0, 1);
  };

  // The whole picture rumbles while the split pulls back, jolts hard when it
  // slams, and shudders while it grinds shut.
  function quake(sceneClock) {
    const clock = sceneClock + clashShift;
    const pose = splitShown;
    const age = clock - pose.impact;
    if (age >= 0 && age < 0.9) {
      const decay = (1 - age / 0.9) ** 2;
      return [Math.round(Math.sin(age * 71) * 4.5 * decay), Math.round(Math.cos(age * 59) * 3.2 * decay)];
    }
    if (pose.wind > 0.15) return [Math.round(Math.sin(clock * 53) * pose.wind * 1.4), Math.round(Math.cos(clock * 47) * pose.wind * 0.9)];
    if (pose.dark > 0.6 && !pose.part) return [Math.round(Math.sin(clock * 37) * 0.7), 0];
    return null;
  }

  // Bring the clash round so the split slams shut `after` seconds past `now`
  // (the scene's clock), with the rumble before it.
  const cue = (now, after) => {
    const slamAt = CLASH_OPEN + CLASH_WIND + CLASH_SLAM;
    clashShift = (((slamAt - now - after) % CLASH) + CLASH) % CLASH;
  };

  return { drawBehindDog, drawFront, drawWater, footstep, setDescent, quake, cue, rimLight: "#e8b0d8" };
}
