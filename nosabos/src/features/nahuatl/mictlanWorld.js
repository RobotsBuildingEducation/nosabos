import { brush, line, oval, polygon, randomSeed, rect, surface } from "./pixelArt.js";
import { glowSprite } from "./villageMagic.js";
import { descents, drawDeepPortal, drawRipplePortal, portals } from "./villageQuestProps.js";
import { many } from "./villageDetail.js";

// Mictlan, the place of the dead, under the village. It is night here, but a
// black sun is up. The roots of the world tree hang down out of the sky, a
// trail of marigolds runs from the river to Xolotl's ofrenda, and the petals
// fall upward. Nobody here finds any of this strange.
export const mictlan = {
  width: 760,
  height: 360,
  ground: 284,
  start: 112,
  hotspots: [{ id: "ofrenda", x: 640, y: 196, reach: 34 }],
  zones: [{ end: 360 }, { end: 760 }],
};

const W = mictlan.width;
const H = mictlan.height;
// The split in the mountains and the black sun inside it sit far enough west
// that a phone's narrow view still passes them; both move at PEAKS parallax so
// the sun always shows through the gap.
const SUN = { x: 154, y: 78 };
const PEAKS = 0.25;
const ROOTS = [
  [38, 118], [146, 84], [262, 142], [404, 72], [516, 126], [626, 96], [724, 136],
];
const CANDLES = [
  [618, 236], [624, 236], [656, 236], [662, 236], [630, 222], [650, 222], [640, 208],
  [196, 250], [228, 252], [452, 251], [486, 249], [702, 252], [742, 250],
];
const tau = 2 * Math.PI;
const frac = (v) => v - Math.floor(v);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const rootX = (x, y, k) => x + Math.sin(y / 23 + k) * 5 + Math.sin(y / 61 + k * 2) * 4;

function drawHeavens(ctx) {
  const rand = randomSeed(61203);
  const sky = ctx.createLinearGradient(0, 0, 0, 250);
  sky.addColorStop(0, "#0c0a1e");
  sky.addColorStop(0.42, "#21163f");
  sky.addColorStop(0.78, "#48295c");
  sky.addColorStop(1, "#7a3d5c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    const color = ["#ffe7a8", "#d9c6ff", "#9fe9dc", "#ffffff"][i % 4];
    ctx.globalAlpha = rand(0.35, 1);
    rect(ctx, color, rand(0, W), rand(0, 210), 1, 1);
  }
  ctx.globalAlpha = 1;
  // A river of marigold dust crosses the sky from the low west.
  for (let i = 0; i < 1400; i++) {
    const u = rand();
    const px = u * W;
    const py = 176 - u * 150 + Math.sin(u * 6.2) * 18 + rand(-14, 14) * (1 - Math.abs(u - 0.5));
    ctx.globalAlpha = rand(0.12, 0.42);
    rect(ctx, i % 5 ? "#f49b2a" : "#ffcc4d", px, py, rand(1, 3), 1);
  }
  ctx.globalAlpha = 1;
}

// The black sun that lights the dead: a dark disc with a gold corona.
function drawSun(ctx) {
  const rand = randomSeed(61204);
  const sx = 85,
    sy = 85;
  const corona = ctx.createRadialGradient(sx, sy, 14, sx, sy, 78);
  corona.addColorStop(0, "#ffd77ad0");
  corona.addColorStop(0.22, "#f39a3a6a");
  corona.addColorStop(1, "#f39a3a00");
  ctx.fillStyle = corona;
  ctx.fillRect(sx - 78, sy - 78, 156, 156);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * tau;
    const length = i % 2 ? 30 + rand(0, 6) : 42 + rand(0, 12);
    line(ctx, i % 3 ? "#ffd58a" : "#fff0c4", sx + Math.cos(a) * 21, sy + Math.sin(a) * 21,
      sx + Math.cos(a) * length, sy + Math.sin(a) * length);
  }
  oval(ctx, "#ffe3a0", sx, sy, 20, 20);
  oval(ctx, "#0b0614", sx, sy, 18, 18);
  oval(ctx, "#1c1030", sx - 5, sy - 6, 6, 5);
  oval(ctx, "#0b0614", sx - 3, sy - 4, 6, 5);
}

function drawPeaks(ctx) {
  const rand = randomSeed(70411);
  // The two mountains that clash, leaning in over the gap the sun shows through.
  const left = [0, 262, 0, 168, 30, 140, 70, 110, 104, 86, 120, 74, 132, 96, 136, 150, 148, 262];
  const right = [
    164, 262, 170, 160, 176, 104, 186, 66, 210, 80, 270, 116, 360, 148, 470, 176, 600, 192, W, 200, W, 262,
  ];
  for (const [shape, lit, from, to] of [[left, 1, 20, 140], [right, -1, 166, 520]]) {
    polygon(ctx, "#1b1531", shape);
    // Obsidian faces catch the sun, most of all on the sides facing the gap.
    const outline = new Path2D();
    outline.moveTo(shape[0], shape[1]);
    for (let i = 2; i < shape.length; i += 2) outline.lineTo(shape[i], shape[i + 1]);
    outline.closePath();
    ctx.save();
    ctx.clip(outline);
    for (let i = 0; i < 150; i++) {
      const x = rand(from, to);
      const y = rand(62, 250);
      const w = rand(2, 9);
      const nearGap = Math.abs(x - SUN.x) < 60;
      polygon(ctx, nearGap || i % 4 === 0 ? "#3b2f66" : "#2c2350", [x, y, x + w * lit, y - w * 0.8, x + w * 0.6 * lit, y + w * 0.6]);
      if (i % 7 === 0) rect(ctx, i % 2 ? "#a493e6" : "#d7c9ff", x + lit, y - 1, 1, 1);
    }
    ctx.restore();
  }
  line(ctx, "#d08a4a", 120, 75, 132, 96);
  line(ctx, "#d08a4a", 132, 97, 136, 150);
  line(ctx, "#e39b54", 186, 67, 176, 104);
  line(ctx, "#d08a4a", 176, 105, 170, 160);
  // A staircase climbs toward the sun and stops in mid-air.
  for (let i = 0; i < 12; i++) {
    if (i === 5 || i === 9) continue;
    const x = 330 - i * 13,
      y = 214 - i * 11.5;
    ctx.globalAlpha = 1 - i * 0.06;
    rect(ctx, "#2a2142", x, y + 3, 11, 3);
    rect(ctx, "#4c3d70", x, y, 11, 3);
    rect(ctx, "#8b77c0", x, y, 11, 1);
    rect(ctx, "#f2b46a", x, y, 1, 1);
  }
  ctx.globalAlpha = 1;
  // Far rolling ground, with the windows of other households of the dead.
  const hills = new Path2D();
  hills.moveTo(0, 222);
  for (let x = 0; x <= W; x += 8) hills.lineTo(x, 220 - Math.sin(x / 70) * 8 - Math.sin(x / 23) * 3);
  hills.lineTo(W, H);
  hills.lineTo(0, H);
  hills.closePath();
  ctx.fillStyle = "#251c40";
  ctx.fill(hills);
  for (let i = 0; i < 22; i++) {
    const x = rand(10, W - 10),
      y = rand(224, 240);
    rect(ctx, "#ffcf7a", x, y, 1, 1);
    rect(ctx, "#ffcf7a", x + 2, y, 1, 1);
    rect(ctx, "#ffcf7a55", x, y + 1, 3, 1);
  }
}

function drawRoots(ctx) {
  const rand = randomSeed(33019);
  for (const [k, [x, length]] of ROOTS.entries()) {
    // Main root, tapering as it comes down out of the dark.
    for (let y = -2; y < length; y++) {
      const w = 8 - (7 * y) / length;
      const cx = rootX(x, y, k);
      rect(ctx, "#2b1a2f", cx - w / 2, y, w, 1);
      rect(ctx, "#5c3449", cx - w / 2, y, 1, 1);
      if (y % 9 === 0) rect(ctx, "#1d1022", cx + w / 4, y, 1, 2);
    }
    // Rootlets, some with marigolds that have taken root on the roots.
    for (let b = 0; b < 3; b++) {
      const from = rand(14, length * 0.7);
      const side = b % 2 ? 1 : -1;
      const reach = rand(14, 34);
      let px = rootX(x, from, k),
        py = from;
      for (let s = 0; s < reach; s++) {
        px += side * (0.7 - s / reach * 0.5);
        py += 1;
        rect(ctx, "#2b1a2f", px, py, s < reach * 0.4 ? 2 : 1, 1);
      }
      if (b !== 1) {
        oval(ctx, "#d9771f", px, py + 2, 2, 2);
        rect(ctx, "#ffcc4d", px, py + 1, 1, 1);
      }
    }
    const tx = rootX(x, length, k);
    oval(ctx, "#f49b2a", tx, length + 1, 3, 2);
    oval(ctx, "#ffcc4d", tx, length, 1, 1);
  }
}

function cobbles(ctx, rand, y0, rows, palette, highlight, gap) {
  for (let row = 0; row < rows; row++) {
    const y = y0 + row * 4.5;
    for (let x = -14 + rand(-10, 10); x < W; ) {
      const w = rand(7, 19) + row,
        h = rand(2, 4);
      const sy = y + rand(-1, 1);
      polygon(ctx, gap, [x, sy + 2, x + 2, sy, x + w, sy, x + w + 2, sy + 2, x + w - 2, sy + h + 1, x + 2, sy + h]);
      polygon(ctx, palette[Math.floor(rand(0, palette.length))], [x, sy + 1, x + 3, sy - 1, x + w - 2, sy - 1, x + w, sy, x + w - 3, sy + h - 1, x + 1, sy + h - 1]);
      rect(ctx, highlight, x + 3, sy - 1, rand(2, w * 0.6));
      x += w + rand(0, 3);
    }
  }
}

function adobe(ctx, x, base, rand) {
  const w = 74,
    h = 40;
  rect(ctx, "#857aa0", x, base - h, w, h);
  rect(ctx, "#a89cbf", x, base - h, w - 18, h);
  for (let i = 0; i < 60; i++) rect(ctx, i % 2 ? "#b8adcd" : "#958aae", x + rand(1, w - 2), base - rand(2, h), rand(1, 4), 1);
  polygon(ctx, "#3a2d52", [x - 8, base - h + 2, x + w / 2, base - h - 26, x + w + 8, base - h + 2]);
  polygon(ctx, "#4d3d6c", [x - 8, base - h + 2, x + w / 2, base - h - 26, x + w / 2, base - h - 20, x, base - h + 2]);
  for (let i = 0; i < 9; i++) line(ctx, "#2a2040", x - 6 + i * 10, base - h + 1, x + w / 2 - 2 + i * 1.2, base - h - 23);
  // The door shows a turquoise lamp somewhere inside.
  rect(ctx, "#130c22", x + 14, base - 24, 12, 24);
  rect(ctx, "#2f8f86", x + 16, base - 20, 8, 14);
  rect(ctx, "#7ff5e0", x + 19, base - 16, 2, 4);
  // The window shows a summer noon somewhere else, clouds and all.
  rect(ctx, "#5a4c74", x + 38, base - 31, 16, 14);
  rect(ctx, "#8fd3f0", x + 40, base - 29, 12, 10);
  rect(ctx, "#c9ecfb", x + 40, base - 29, 12, 3);
  oval(ctx, "#ffffff", x + 44, base - 24, 3, 1);
  oval(ctx, "#ffffff", x + 48, base - 25, 2, 1);
  rect(ctx, "#fff3b0", x + 50, base - 28, 2, 2);
  rect(ctx, "#5a4c74", x + 45, base - 29, 1, 10);
  rect(ctx, "#5a4c74", x + 40, base - 24, 12, 1);
  rect(ctx, "#6b4a3e", x + 36, base - 17, 20, 2);
  for (let i = 0; i < 6; i++) oval(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", x + 38 + i * 3, base - 18, 1, 1);
}

function ofrenda(ctx, x, base) {
  const tiers = [[56, 18, "#4a2f52"], [42, 14, "#5b3a63"], [26, 12, "#6b4672"]];
  let top = base;
  for (const [w, h, color] of tiers) {
    rect(ctx, color, x - w / 2, top - h, w, h);
    rect(ctx, "#2a1a32", x - w / 2, top - 1, w, 1);
    for (let i = 0; i < w / 3; i++) {
      rect(ctx, ["#e4a05f", "#d37d88", "#62a7a1", "#b097b6"][i % 4], x - w / 2 + i * 3, top - h, 2, i % 2 ? 3 : 2);
    }
    top -= h;
  }
  // An arch of cempasúchil over the altar.
  for (let a = Math.PI; a <= tau + 0.01; a += 0.12) {
    const px = x + Math.cos(a) * 34,
      py = base - 26 + Math.sin(a) * 34;
    oval(ctx, "#d9771f", px, py, 2, 2);
    rect(ctx, "#ffcc4d", px, py - 1, 1, 1);
  }
  line(ctx, "#3a2440", x - 34, base - 26, x - 34, base, 2);
  line(ctx, "#3a2440", x + 34, base - 26, x + 34, base, 2);
  // Bread, water, a small sugar skull, and a bone already given.
  oval(ctx, "#c98a4a", x - 16, base - 20, 4, 2);
  rect(ctx, "#e0a866", x - 18, base - 22, 5, 1);
  rect(ctx, "#bfe6ee", x + 14, base - 23, 3, 4);
  rect(ctx, "#e8f8fb", x + 14, base - 23, 1, 4);
  oval(ctx, "#f4ecdc", x, base - 36, 3, 3);
  rect(ctx, "#3b2a4a", x - 2, base - 37, 1, 1);
  rect(ctx, "#3b2a4a", x + 1, base - 37, 1, 1);
  rect(ctx, "#d37d88", x - 1, base - 39, 2, 1);
  rect(ctx, "#efe4cc", x + 4, base - 21, 7, 1);
  rect(ctx, "#efe4cc", x + 3, base - 22, 1, 3);
  rect(ctx, "#efe4cc", x + 11, base - 22, 1, 3);
}

function drawLane(ctx) {
  const rand = randomSeed(48117);
  rect(ctx, "#2b2848", 0, 246, W, 24);
  rect(ctx, "#6e6788", 0, 265, W, 30);
  cobbles(ctx, rand, 265, 5, ["#8d86a6", "#9c95b7", "#857ea0", "#a8a1c2"], "#c4bcd8", "#4f4868");
  // The marigold trail from the river to the altar.
  for (let i = 0; i < 900; i++) {
    const x = rand(60, 660);
    const spread = 7 + 5 * Math.sin(x / 37);
    const y = 279 + 3 * Math.sin(x / 45) + rand(-1, 1) * rand(0, spread);
    rect(ctx, ["#f49b2a", "#ffcc4d", "#e0662a", "#f6b13c"][i % 4], x, y, rand() < 0.3 ? 2 : 1, 1);
  }
  for (let i = 0; i < 120; i++) {
    const x = rand(0, W),
      y = 274 + rand(-6, 8);
    brush(ctx, "#bdb3d38c", x, y, rand(6, 18), rand(-1.5, 1.5), rand(1, 2), 1);
  }
  // The bank down to the black river.
  rect(ctx, "#231d38", 0, 292, W, 68);
  for (let row = 0; row < 3; row++) {
    for (let x = -10; x < W; ) {
      const w = rand(9, 24),
        y = 290 + row * 5.7 + 1.5 * Math.sin(x / 34) + rand(-1, 1.3);
      const skew = rand(-2, 2);
      polygon(ctx, ["#3a3354", "#443c62", "#2f2947", "#4b4168"][Math.floor(rand(0, 4))], [
        x - 1, y + 1, x + 3, y - 1, x + w - 3, y + skew - 1, x + w, y + skew + 2, x + w - 2, y + 5.7, x + 3, y + 5.9,
      ]);
      brush(ctx, row ? "#5d5482" : "#7a6fa0", x + 1, y + 0.5, w - 5, skew, 0.95, -0.4);
      x += w;
    }
  }
  const water = ctx.createLinearGradient(0, 306, 0, H);
  water.addColorStop(0, "#1b2244");
  water.addColorStop(0.5, "#141a38");
  water.addColorStop(1, "#0a0e24");
  ctx.fillStyle = water;
  ctx.fillRect(0, 306, W, 54);
  for (let i = 0; i < 900; i++) rect(ctx, i % 4 ? "#8fa3d81e" : "#b9a6ff2e", rand(0, W), rand(306, H), rand(1, 11));
  // The meadow behind the lane: dark grass, spirit lilies, marigold clumps.
  for (let i = 0; i < 700; i++) {
    const x = rand(0, W),
      y = rand(248, 266);
    line(ctx, ["#3d3a66", "#4b4878", "#35335a", "#565386"][i % 4], x, y, x + rand(-2, 2), y - rand(2, 6));
  }
  adobe(ctx, 268, 256, rand);
  for (const cx of [36, 120, 212, 380, 470, 560, 720]) {
    for (let i = 0; i < 26; i++) {
      const px = cx + rand(-14, 14),
        py = 252 + Math.abs(px - cx) * 0.25 + rand(-5, 3);
      oval(ctx, i % 3 ? "#d9771f" : "#f49b2a", px, py, rand(1, 3), rand(1, 2));
      rect(ctx, "#ffcc4d", px, py - 1, 1, 1);
    }
  }
  for (let i = 0; i < 70; i++) {
    const x = rand(0, W),
      y = rand(250, 266);
    line(ctx, "#2f5a5a", x, y, x, y - 5);
    rect(ctx, "#8fe6ff", x - 1, y - 7, 3, 2);
    rect(ctx, "#e2fbff", x, y - 7, 1, 1);
  }
  ofrenda(ctx, 640, 256);
  for (const [x, y] of CANDLES) {
    rect(ctx, "#efe4cc", x, y - 4, 2, 5);
    rect(ctx, "#c9bba0", x + 1, y - 4, 1, 5);
  }
  // Poles for the paper flags.
  for (const x of [512, 716]) {
    polygon(ctx, "#3d2c44", [x, 196, x + 3, 196, x + 4, 257, x, 257]);
    line(ctx, "#6b5378", x + 1, 198, x + 1, 255);
  }
}

function drawReeds(ctx) {
  const rand = randomSeed(5521);
  for (const x of [20, 150, 332, 470, 610, 744, 880]) {
    for (let i = 0; i < 20; i++) {
      const px = x + rand(-22, 22),
        py = rand(348, 365),
        h = rand(6, 26);
      const tip = px + rand(-9, 9);
      polygon(ctx, i % 2 ? "#141a30" : "#1b2340", [px - 2, py, tip, py - h, px + 2, py]);
      if (i % 4 === 0) rect(ctx, "#7ff5e0", tip, py - h - 2, 1, 2);
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = rand(0, 900),
      y = rand(330, 358),
      w = rand(3, 9);
    oval(ctx, "#1d2a3e", x, y + 1, w, 2);
    oval(ctx, "#2e4552", x, y, w, 2);
    if (i % 4 === 0) {
      rect(ctx, "#f49b2a", x, y - 2, 3, 2);
      rect(ctx, "#ffcc4d", x + 1, y - 3, 1, 1);
    }
  }
}

function paperFlags(ctx, x1, y1, x2, y2, t) {
  const count = Math.floor((x2 - x1) / 13);
  const height = (f) => y1 + (y2 - y1) * f + Math.sin(f * Math.PI) * 14;
  for (let i = 0; i < count; i++) {
    const f = i / count,
      next = (i + 1) / count;
    const x = x1 + (x2 - x1) * f,
      y = height(f);
    line(ctx, "#5a4466", x, y, x1 + (x2 - x1) * next, height(next));
    if (i === 0) continue;
    const flutter = Math.round(Math.sin(t * 2.2 + i) * 1.5);
    const color = ["#9b5fc0", "#f49b2a", "#d84f8a", "#5fc9c0"][i % 4];
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    rect(ctx, color, 0, 0, 8, 2);
    rect(ctx, color, 1, 2, 2, 4);
    rect(ctx, color, 5, 2, 2, 4);
    rect(ctx, color, 3, 3, 2, 1);
    rect(ctx, color, 1 + flutter, 6, 6, 2);
    rect(ctx, color, 3 + flutter, 8, 2, 1);
    ctx.restore();
  }
}

// A fish that died long ago still swims the sky, slowly, all bones.
function boneFish(ctx, x, y, t) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.globalAlpha = 0.7;
  const bend = (k) => Math.sin(t * 1.6 - k * 0.35) * k * 0.18;
  for (let k = 0; k < 16; k++) {
    const px = k * 3,
      py = bend(k);
    rect(ctx, "#e8dcff", px, py, 3, 1);
    if (k > 2 && k < 13) {
      const rib = 6 - Math.abs(k - 7) * 0.6;
      line(ctx, "#c9b8ff", px + 1, py, px + 3, py - rib);
      line(ctx, "#c9b8ff", px + 1, py + 1, px + 3, py + rib);
    }
  }
  // Skull leading, tail fan trailing.
  oval(ctx, "#f2eaff", -3, 0, 4, 3);
  rect(ctx, "#2a1c4a", -4, -1, 1, 1);
  const tail = bend(16);
  polygon(ctx, "#c9b8ff", [47, tail, 54, tail - 6, 52, tail, 54, tail + 6]);
  ctx.restore();
  ctx.globalAlpha = 1;
}

function butterfly(ctx, x, y, t, i) {
  const beat = Math.cos(t * 12 + i * 2) > 0.1 ? 3 : 1;
  rect(ctx, "#140d1e", x - 1, y, 2, 2);
  rect(ctx, "#1d1430", x - beat, y - 2, beat, 3);
  rect(ctx, "#241a3a", x + 1, y - 3, beat, 3);
  rect(ctx, "#7ff5e0", x - beat, y - 2, 1, 1);
  rect(ctx, "#b9a6ff", x + beat, y - 3, 1, 1);
}

export function createMictlanWorld() {
  const heavens = surface(W, H, drawHeavens);
  const sun = surface(170, 170, drawSun);
  const peaks = surface(W, H, drawPeaks);
  const roots = surface(W, 200, drawRoots);
  const lane = surface(W, H, drawLane);
  const reeds = surface(900, H, drawReeds);
  const sunGlow = glowSprite(40, "255,200,110", 0.45);
  const flame = glowSprite(5, "255,190,100", 0.8);
  const soul = glowSprite(5, "150,245,225", 0.7);
  const violet = glowSprite(4, "190,160,255", 0.7);
  const prints = [];
  const followers = [0, 1, 2].map((i) => ({ x: 0, y: 0, ready: false, seed: i * 2.4 }));
  const reflectionStrip = document.createElement("canvas");
  reflectionStrip.height = 54;
  const reflected = reflectionStrip.getContext("2d");
  let last = 0;
  // How far the deeper portal has arrived at the east end (0 to 1).
  let descent = 0;

  function footstep(x, far, now) {
    prints.push({ x, y: far ? -1 : 0, born: now });
    if (prints.length > 36) prints.shift();
  }

  function stamp(ctx, sprite, x, y, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sprite, Math.round(x - sprite.width / 2), Math.round(y - sprite.height / 2));
    ctx.globalAlpha = 1;
  }

  const drawBehindDog = (ctx, camera, t, playerX, facing, visit, clock = t) => {
    const skyShift = -Math.round(camera * 0.12);
    ctx.drawImage(heavens, skyShift, 0);
    const peakShift = -Math.round(camera * PEAKS);
    stamp(ctx, sunGlow, SUN.x + peakShift, SUN.y, 0.55 + Math.sin(t * 0.9) * 0.15);
    ctx.drawImage(sun, SUN.x - 85 + peakShift, SUN.y - 85);
    // Petals drift along the sky river.
    for (let i = 0; i < many(40); i++) {
      const u = frac(t * 0.012 + i * 0.0251);
      const px = u * W + skyShift;
      const py = 176 - u * 150 + Math.sin(u * 6.2) * 18 + Math.sin(i * 7.1) * 8;
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9;
      rect(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", px, py, 2, 1);
    }
    ctx.globalAlpha = 1;
    const fishX = W + 80 - frac(t / 70) * (W + 220) - camera * 0.2;
    boneFish(ctx, fishX, 128 + Math.sin(t / 5) * 10, t);
    ctx.drawImage(peaks, peakShift, 0);
    // Light drips from the roots of the world tree.
    const rootShift = -Math.round(camera * 0.62);
    ctx.drawImage(roots, rootShift, 0);
    for (const [k, [x, length]] of ROOTS.entries()) {
      const tx = rootX(x, length, k) + rootShift;
      for (let d = 0; d < 2; d++) {
        const p = frac(t * 0.3 + k * 0.23 + d * 0.5);
        const y = length + 3 + p * p * 150;
        stamp(ctx, soul, tx, y, (1 - p) * 0.6);
        ctx.globalAlpha = 1 - p;
        rect(ctx, "#bff7ee", tx, y, 1, 2);
        ctx.globalAlpha = 1;
      }
    }
    ctx.save();
    ctx.translate(-camera, 0);
    ctx.drawImage(lane, 0, 0);
    paperFlags(ctx, 514, 198, 716, 200, t);
    // Candle flames, and copal smoke going up from the altar.
    for (const [i, [x, y]] of CANDLES.entries()) {
      const flicker = Math.sin(t * 9 + i * 1.7) > 0.3 ? 1 : 0;
      stamp(ctx, flame, x + 1, y - 6, 0.7 + flicker * 0.2);
      rect(ctx, "#ffb347", x, y - 7 - flicker, 2, 2 + flicker);
      rect(ctx, "#fff3c4", x, y - 6, 1, 1);
    }
    for (let i = 0; i < 10; i++) {
      const age = (t * 0.14 + i / 10) % 1;
      ctx.globalAlpha = 0.32 * (1 - age);
      oval(ctx, "#d9c6ff", 640 + Math.sin(age * 6 + i) * 4 + age * 6, 206 - age * 60, 1 + age * 5, 1 + age * 3);
    }
    ctx.globalAlpha = 1;
    // Footprints glow turquoise here, not orange.
    for (const print of prints) {
      const age = clock - print.born;
      if (age > 4.5) continue;
      const fade = 1 - age / 4.5;
      const y = mictlan.ground + print.y;
      stamp(ctx, soul, print.x, y, fade * 0.6);
      ctx.globalAlpha = fade;
      rect(ctx, "#7ff5e0", print.x - 1, y - 1, 1, 1);
      rect(ctx, "#d4fff6", print.x, y - 1, 1, 1);
      ctx.globalAlpha = 1;
    }
    // Here the marigold petals fall upward.
    for (let i = 0; i < many(46); i++) {
      const p = frac(t * (0.03 + (i % 5) * 0.006) + i * 0.137);
      const x = frac(i * 0.618) * W + Math.sin(t * 1.1 + i * 2) * 5;
      const y = 300 - p * 330;
      ctx.globalAlpha = Math.min(1, p * 8) * Math.min(1, (1 - p) * 4);
      if (Math.sin(t * 3 + i) > 0) rect(ctx, "#f49b2a", x, y, 2, 1);
      else rect(ctx, "#ffcc4d", x, y, 1, 2);
    }
    ctx.globalAlpha = 1;
    // Souls drift through the meadow on their way somewhere.
    for (let i = 0; i < many(26); i++) {
      const bx = 10 + frac(i * 0.7548) * (W - 20),
        by = 196 + frac(i * 0.5698) * 90;
      const x = bx + Math.sin(t * 0.27 + i) * 14;
      const y = by + Math.sin(t * 0.45 + i * 1.7) * 7;
      const pulse = Math.max(0, Math.sin(t * 1.05 + i * 2.3));
      stamp(ctx, i % 3 ? soul : violet, x, y, pulse * 0.8);
      ctx.globalAlpha = 0.3 + pulse * 0.7;
      rect(ctx, i % 3 ? "#d4fff6" : "#ece2ff", x, y, 1, 1);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  // Obsidian butterflies take up with the dog the way the yellow ones do above.
  const drawFront = (ctx, camera, t, playerX, facing) => {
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
    const screen = ctx.canvas;
    const depth = reflectionStrip.height;
    if (screen.width !== reflectionStrip.width) reflectionStrip.width = screen.width;
    reflected.setTransform(1, 0, 0, -1, 0, depth);
    reflected.clearRect(0, 0, screen.width, depth);
    reflected.imageSmoothingEnabled = false;
    reflected.drawImage(screen, 0, 306 - top - depth * 5, screen.width, depth * 5, 0, 0, screen.width, depth);
    ctx.globalAlpha = 0.24;
    for (let row = 0; row < depth; row += 2) {
      const ripple = Math.round(Math.sin(t * 1.5 + row * 1.8) * 2 + Math.cos(row * 0.6 + t));
      ctx.drawImage(reflectionStrip, 0, row, screen.width, 2, ripple, 306 + row, screen.width, 2);
    }
    ctx.globalAlpha = 1;
    // The black sun's light lies on the river as a broken gold road.
    const road = SUN.x - camera * PEAKS;
    for (let i = 0; i < many(30); i++) {
      const age = (t * 0.14 + i * 0.173) % 1;
      const y = 308 + age * 52;
      const x = road + Math.sin(i * 27.2 + age * 2) * (6 + age * 34);
      ctx.globalAlpha = 0.14 + Math.sin(age * Math.PI) * 0.36;
      rect(ctx, "#ffd58a", x, y, 2 + age * 7, 1);
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(-camera, 0);
    // Candles float downriver on leaves, and a paper boat carries a lantern.
    for (let i = 0; i < 9; i++) {
      const x = W + 40 - frac(t * 0.012 + i * 0.113) * (W + 80);
      const y = 316 + ((i * 17) % 36) + Math.sin(t + i) * 1;
      stamp(ctx, flame, x, y - 4, 0.65);
      rect(ctx, "#2e4552", x - 3, y + 1, 7, 1);
      rect(ctx, "#efe4cc", x, y - 2, 2, 3);
      rect(ctx, Math.sin(t * 8 + i) > 0 ? "#ffb347" : "#ffd27a", x, y - 4, 2, 2);
    }
    const bx = -60 + frac(t / 95) * (W + 120);
    const by = 338 + Math.sin(t * 0.9) * 1.5;
    stamp(ctx, flame, bx + 2, by - 13, 0.9);
    polygon(ctx, "#e9e2f4", [bx - 10, by - 4, bx + 12, by - 4, bx + 8, by + 1, bx - 6, by + 1]);
    polygon(ctx, "#c9c0dc", [bx - 10, by - 4, bx, by - 4, bx - 2, by + 1, bx - 6, by + 1]);
    polygon(ctx, "#f4efff", [bx, by - 4, bx + 2, by - 13, bx + 6, by - 4]);
    rect(ctx, "#ffb347", bx + 1, by - 15, 3, 3);
    rect(ctx, "#fff3c4", bx + 2, by - 14, 1, 1);
    const portal = portals.mictlan;
    drawRipplePortal(ctx, portal.x, portal.y, t, clamp(1 - Math.abs(playerX - portal.x) / 60, 0, 1));
    if (descent > 0) {
      const deep = descents.mictlan;
      drawDeepPortal(ctx, deep.x, deep.y, t, clamp(1 - Math.abs(playerX - deep.x) / 60, 0, 1), descent);
    }
    ctx.restore();
    ctx.drawImage(reeds, -Math.round(camera * 1.15), 0);
  };

  const setDescent = (amount) => {
    descent = clamp(amount, 0, 1);
  };

  return { drawBehindDog, drawFront, drawWater, footstep, setDescent };
}
