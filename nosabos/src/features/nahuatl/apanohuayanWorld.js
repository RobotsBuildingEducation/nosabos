import { band, blit, randomSeed } from "./pixelArt.js";
import { descents, drawDeepPortal } from "./villageQuestProps.js";
import { DOWN_PORTAL } from "./mictlanLevels.js";
import { many } from "./villageDetail.js";
import {
  blade, blob, clamp, createSmoothTufts, curveThrough, disc, flame, frac, glow, glowSprite, hgrad, leaf, makeNoise,
  marigoldBloom, mistSprite, mix, paintRange, pawPrint, reflectSmooth, rgba, roundQuad, sampleCurve, snap, spiderLily, stamp,
  taper, tau, vgrad,
} from "./smoothArt.js";

// Apanohuayan, the river crossing, below Itzcuintlan. The wide river of the
// dead runs behind the landing, and the dead are carried over it by their
// own dogs: they swim out from the near bank with a soul on their backs and
// are lost in the mist by the far shore. The sky above is the river again,
// nine rivers of light (Chiconahuapan, "nine waters") flowing the same way.
// Huitzilin sits on a stone at the water's edge, waiting for her dog.
//
// The first of the smooth places: painted at the screen's own resolution in
// soft layers, with light and mist between them, instead of on the pixel
// grid (`smooth: true` tells the scene).
export const apanohuayan = {
  width: 700,
  height: 360,
  ground: 284,
  start: 80,
  hotspots: [],
  zones: [{ end: 300 }, { end: 700 }],
  smooth: true,
};

const W = apanohuayan.width;
const H = apanohuayan.height;
// How far each layer moves with the camera.
const SKY = 0.1;
const PEAKS = 0.18;
const SHORE = 0.3;
const RIVER = 0.55;
const RIVER_W = 760;
// The finest the painted layers are baked (screen pixels per game pixel).
const MAX_BAKE = 4;
// The nine rivers of the sky: base height, wave, and color.
const RIBBONS = Array.from({ length: 9 }, (_, k) => ({
  base: 34 + k * 13 + (k % 3) * 3,
  amp: 6 + (k % 4) * 2.5,
  period: 70 + k * 9,
  shift: k * 1.7,
  color: ["#7ff5e0", "#3fe0b0", "#b9a6ff", "#ffe08a", "#9fe9dc", "#d9c6ff", "#5fd8c0", "#ffcc4d", "#8fd3f0"][k],
}));
const ribbonY = (r, x) => r.base + Math.sin(x / r.period + r.shift) * r.amp + Math.sin(x / 23 + r.shift * 2) * 1.5;
// Where each river of light runs bright and where it thins.
const swellOf = (k, x) => 0.5 + 0.5 * Math.sin(x / (38 + k * 5) + k * 2.1);
// The copal brazier by her stone, the lantern posts at the water's edge,
// the temple door across the river and the waterfall of light.
const BRAZIER = { x: 486, y: 268 };
const POSTS = [236, 372, 560, 662];
const TEMPLE = { x: 318, base: 229 };
const FALL_X = 238;
const fallX = (y) => FALL_X + Math.sin(y / 11) * 1.2 + (y - 150) * 0.03;

// ---------------------------------------------------------------------------
// Sky

function ribbonPath(r, x0, x1) {
  const path = new Path2D();
  for (let x = x0; x <= x1; x += 3) {
    const y = ribbonY(r, x);
    if (x === x0) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  return path;
}

// A stroke style that brightens and fades along the river as it swells.
function alongRibbon(ctx, k, color, alpha) {
  const g = ctx.createLinearGradient(0, 0, W, 0);
  for (let i = 0; i <= 28; i++) {
    const x = (i / 28) * W;
    g.addColorStop(i / 28, rgba(color, alpha * (0.18 + 0.82 * swellOf(k, x))));
  }
  return g;
}

function drawSky(ctx) {
  const rand = randomSeed(90211);
  ctx.fillStyle = vgrad(ctx, 0, 252, [[0, "#03061a"], [0.28, "#09153a"], [0.55, "#112e52"], [0.8, "#1b4c66"], [1, "#2c6d76"]]);
  ctx.fillRect(0, 0, W, 252);
  // Clouds of faint color behind the rivers.
  ctx.globalCompositeOperation = "screen";
  for (const [x, y, rx, ry, color, alpha] of [
    [110, 70, 190, 60, "#4b3a8c", 0.24], [420, 36, 230, 64, "#1f6f7a", 0.22], [620, 104, 170, 54, "#5a3f7d", 0.18],
    [270, 150, 260, 44, "#2a8a86", 0.16], [560, 190, 220, 40, "#3a7f8a", 0.14],
  ]) glow(ctx, x, y, rx, color, alpha, ry);
  ctx.globalCompositeOperation = "source-over";
  // Stars, thickest high up where the sky is darkest.
  for (let i = 0; i < 340; i++) {
    const x = rand(0, W), y = 210 * rand() ** 1.35;
    const big = rand() < 0.07;
    const r = big ? rand(0.45, 0.8) : rand(0.15, 0.38);
    const color = ["#ffffff", "#d9e8ff", "#bff7ee", "#e8dcff", "#ffe9b8"][i % 5];
    const alpha = rand(0.35, 1) * (1 - y / 250);
    if (big) glow(ctx, x, y, r * 6, color, 0.3 * alpha);
    ctx.globalAlpha = alpha;
    disc(ctx, color, x, y, r);
  }
  ctx.globalAlpha = 1;
  // Chiconahuapan: nine rivers of light, flowing west to east, each with a
  // veil hanging under it like the curtain of an aurora.
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [k, r] of RIBBONS.entries()) {
    const path = ribbonPath(r, -12, W + 12);
    ctx.lineWidth = 2.4;
    for (let j = 1; j <= 7; j++) {
      ctx.strokeStyle = alongRibbon(ctx, k, r.color, 0.04 * (1 - j / 8));
      ctx.save();
      ctx.translate(0, j * 1.9);
      ctx.stroke(path);
      ctx.restore();
    }
    for (const [width, alpha] of [[14, 0.04], [7, 0.08], [3.2, 0.2], [1.4, 0.36]]) {
      ctx.strokeStyle = alongRibbon(ctx, k, r.color, alpha);
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
    ctx.strokeStyle = alongRibbon(ctx, k, mix(r.color, "#ffffff", 0.6), 0.45);
    ctx.lineWidth = 0.45;
    ctx.stroke(path);
    // Glints caught in the current.
    for (let i = 0; i < 26; i++) {
      const x = rand(0, W);
      const s = swellOf(k, x);
      const y = ribbonY(r, x) + rand(-1.5, 1.5);
      glow(ctx, x, y, rand(1.5, 3.2), r.color, 0.25 + s * 0.3);
      disc(ctx, rgba("#ffffff", 0.4 + s * 0.5), x, y, rand(0.18, 0.34));
    }
  }
  ctx.globalCompositeOperation = "source-over";
  // The horizon glows where the rivers of the sky meet the river below.
  ctx.fillStyle = vgrad(ctx, 160, 252, [[0, rgba("#6fb8b0", 0)], [1, rgba("#7cc4bc", 0.3)]]);
  ctx.fillRect(0, 160, W, 92);
}

// ---------------------------------------------------------------------------
// Mountains

function drawPeaks(ctx) {
  paintRange(ctx, [
    [-20, 176], [20, 165], [52, 150], [80, 158], [110, 141], [138, 151], [170, 137], [200, 152], [226, 147], [252, 160],
    [290, 151], [330, 157], [368, 141], [404, 132], [436, 116], [458, 106], [470, 103], [482, 106], [506, 118], [540, 136],
    [566, 146], [600, 137], [632, 149], [666, 141], [720, 158],
  ], {
    seed: 4101, bottom: 236, rough: 2.6, body: "#2a4c66", foot: "#3a6f7c", shade: "#0f2238", shadeAlpha: 0.42,
    rim: "#a8f0e4", rimAlpha: 0.42, fog: "#4a8a90", haze: 0.55, snow: 130,
  });
  // A waterfall of light where the last of the sky's rivers comes down.
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  const fall = new Path2D();
  for (let y = 146; y <= 206; y += 2) {
    if (y === 146) fall.moveTo(fallX(y), y);
    else fall.lineTo(fallX(y), y);
  }
  for (const [width, alpha, color] of [[12, 0.05, "#7ff5e0"], [6, 0.1, "#7ff5e0"], [2.8, 0.28, "#9fe9dc"], [1.2, 0.6, "#d4fff6"], [0.45, 0.8, "#ffffff"]]) {
    ctx.strokeStyle = rgba(color, alpha);
    ctx.lineWidth = width;
    ctx.stroke(fall);
  }
  glow(ctx, FALL_X + 1.5, 196, 22, "#9fe9dc", 0.35, 9);
  ctx.globalCompositeOperation = "source-over";
  paintRange(ctx, [
    [-20, 197], [24, 185], [60, 173], [96, 183], [130, 169], [164, 181], [204, 172], [244, 190], [280, 177], [316, 187],
    [352, 173], [392, 183], [430, 171], [470, 187], [510, 167], [548, 179], [590, 165], [630, 181], [670, 173], [720, 187],
  ], {
    seed: 4207, bottom: 236, rough: 2.2, body: "#183650", foot: "#285867", shade: "#0b1a2c", shadeAlpha: 0.38,
    rim: "#86e0d4", rimAlpha: 0.3, fog: "#3c7a82", haze: 0.6,
  });
  // Spray where the waterfall meets the lower slopes.
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, FALL_X + 2, 205, 26, "#9fe9dc", 0.18, 7);
  ctx.globalCompositeOperation = "source-over";
}

// ---------------------------------------------------------------------------
// Far shore

function drawTemple(ctx) {
  const { x, base } = TEMPLE;
  // Five stepped tiers, the stair up the middle, the shrine on top.
  for (let i = 0; i < 5; i++) {
    const half = 38 - i * 6.5, y1 = base - i * 8, y0 = y1 - 8;
    const inset = 1.6;
    ctx.beginPath();
    roundQuad(ctx, [[x - half + inset, y0], [x + half - inset, y0], [x + half, y1], [x - half, y1]], 0.6);
    ctx.fillStyle = vgrad(ctx, y0, y1, [[0, "#22394d"], [1, "#132536"]]);
    ctx.fill();
    // The east end turns away into shadow.
    ctx.beginPath();
    roundQuad(ctx, [[x + half - inset - 5, y0], [x + half - inset, y0], [x + half, y1], [x + half - 4.4, y1]], 0.4);
    ctx.fillStyle = rgba("#08131f", 0.55);
    ctx.fill();
    // The lip of each tier catches the sky.
    ctx.fillStyle = rgba("#7fc8c4", 0.45);
    ctx.fillRect(x - half + inset, y0, half * 2 - inset * 2 - 5, 0.5);
    ctx.fillStyle = rgba("#0a1522", 0.5);
    ctx.fillRect(x - half + inset + 0.5, y0 + 2.6, half * 2 - inset * 2 - 6, 0.4);
  }
  // The stair, narrowing as it climbs.
  ctx.beginPath();
  ctx.moveTo(x - 6.5, base);
  ctx.lineTo(x - 4, base - 40);
  ctx.lineTo(x + 4, base - 40);
  ctx.lineTo(x + 6.5, base);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, base - 40, base, [[0, "#2c4a5e"], [1, "#1c3446"]]);
  ctx.fill();
  for (let y = base - 39; y < base; y += 1.6) {
    const half = 4 + ((y - (base - 40)) / 40) * 2.5;
    ctx.fillStyle = rgba("#0b1826", 0.55);
    ctx.fillRect(x - half, y + 0.9, half * 2, 0.35);
    ctx.fillStyle = rgba("#7fc8c4", 0.16);
    ctx.fillRect(x - half, y, half * 2, 0.3);
  }
  // The shrine, its door lit from within.
  const top = base - 40;
  ctx.beginPath();
  roundQuad(ctx, [[x - 8, top - 10], [x + 8, top - 10], [x + 9, top], [x - 9, top]], 0.5);
  ctx.fillStyle = vgrad(ctx, top - 10, top, [[0, "#22394d"], [1, "#152838"]]);
  ctx.fill();
  ctx.beginPath();
  roundQuad(ctx, [[x - 10, top - 13], [x + 10, top - 13], [x + 10.5, top - 10], [x - 10.5, top - 10]], 0.8);
  ctx.fillStyle = "#1a2f42";
  ctx.fill();
  ctx.fillStyle = rgba("#7fc8c4", 0.5);
  ctx.fillRect(x - 9.6, top - 13, 19.2, 0.5);
  ctx.beginPath();
  roundQuad(ctx, [[x - 2.4, top - 7.5], [x + 2.4, top - 7.5], [x + 2.4, top], [x - 2.4, top]], 1.2);
  ctx.fillStyle = vgrad(ctx, top - 7.5, top, [[0, "#e8fff8"], [0.5, "#9ff5e4"], [1, "#4fd8c0"]]);
  ctx.fill();
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, x, top - 4, 14, "#7ff5e0", 0.4);
  // Its light spills down the stair.
  ctx.fillStyle = vgrad(ctx, top, base, [[0, rgba("#7ff5e0", 0.16)], [1, rgba("#7ff5e0", 0)]]);
  ctx.beginPath();
  ctx.moveTo(x - 2.4, top);
  ctx.lineTo(x + 2.4, top);
  ctx.lineTo(x + 6, base);
  ctx.lineTo(x - 6, base);
  ctx.closePath();
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
}

// A ceiba, its trunk swollen at the foot, its branches spread level and its
// crown wide and flat.
function drawCeiba(ctx, rand) {
  const x = 540, base = 227;
  ctx.beginPath();
  ctx.moveTo(x - 9, base);
  ctx.bezierCurveTo(x - 4, base - 2, x - 3.4, base - 10, x - 2.6, base - 22);
  ctx.lineTo(x - 1.8, base - 40);
  ctx.lineTo(x + 1.8, base - 40);
  ctx.lineTo(x + 2.6, base - 22);
  ctx.bezierCurveTo(x + 3.4, base - 10, x + 4.5, base - 2, x + 10, base);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, x - 9, x + 10, [[0, "#1d3446"], [0.4, "#0f1f2e"], [1, "#0a1622"]]);
  ctx.fill();
  ctx.strokeStyle = "#0e1d2c";
  ctx.lineCap = "round";
  for (const [dx, dy, w] of [[-30, -6, 1.4], [30, -4, 1.4], [-18, -12, 1.1], [20, -12, 1.1], [0, -15, 1]]) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, base - 36);
    ctx.quadraticCurveTo(x + dx * 0.4, base - 40 + dy * 0.2, x + dx, base - 40 + dy);
    ctx.stroke();
  }
  const crown = [];
  for (let i = 0; i < 44; i++) {
    const dx = rand(-38, 38);
    crown.push([x + dx, base - 50 + Math.abs(dx) * 0.13 + rand(-4, 3), rand(5, 11), rand(2.2, 3.8)]);
  }
  for (const [cx, cy, rx, ry] of crown) disc(ctx, "#0c1a29", cx, cy, rx, ry);
  for (const [cx, cy, rx, ry] of crown) disc(ctx, "#132739", cx, cy + 0.6, rx * 0.8, ry * 0.6);
  for (let i = 0; i < 26; i++) {
    const dx = rand(-34, 34);
    disc(ctx, rgba("#3f7a84", 0.55), x + dx, base - 53 + Math.abs(dx) * 0.13 + rand(-2, 1), rand(2, 5), rand(0.5, 1));
  }
}

function drawShore(ctx) {
  const rand = randomSeed(77031);
  const noise = makeNoise(5133);
  // Low hills along the far bank, with a fringe of trees along their tops.
  const hills = sampleCurve([
    [-20, 222], [30, 216], [70, 220], [120, 212], [170, 219], [220, 214], [270, 221], [300, 218], [340, 219], [380, 213],
    [430, 220], [480, 215], [530, 212], [580, 219], [630, 214], [680, 220], [720, 216],
  ], 10);
  ctx.beginPath();
  ctx.moveTo(-20, 232);
  for (const [x, y] of hills) ctx.lineTo(x, y + noise(x / 6) * 1.2);
  ctx.lineTo(720, 232);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, 210, 232, [[0, "#0f2234"], [1, "#163644"]]);
  ctx.fill();
  for (let i = 0; i < 150; i++) {
    const x = rand(-10, 710);
    const j = clamp(Math.round((x + 20) / 740 * (hills.length - 1)), 0, hills.length - 1);
    const y = hills[j][1] + 1.5;
    const r = rand(1.6, 4.2);
    disc(ctx, "#0f2234", x, y - r * 0.6, r, r * 0.8);
    disc(ctx, rgba("#3f7a84", 0.35), x - r * 0.25, y - r * 1.25, r * 0.5, r * 0.18);
  }
  drawTemple(ctx);
  drawCeiba(ctx, rand);
  // Houses of the dead who have crossed, their windows lit.
  for (const [x, w] of [[92, 9], [182, 7], [404, 8], [466, 10], [628, 8]]) {
    const base = 227.5;
    const h = w * 0.5;
    ctx.beginPath();
    roundQuad(ctx, [[x - w / 2, base - h], [x + w / 2, base - h], [x + w / 2, base], [x - w / 2, base]], 0.4);
    ctx.fillStyle = "#0d1c2b";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 1.5, base - h + 0.3);
    ctx.quadraticCurveTo(x - w * 0.2, base - h - w * 0.45, x, base - h - w * 0.5);
    ctx.quadraticCurveTo(x + w * 0.2, base - h - w * 0.45, x + w / 2 + 1.5, base - h + 0.3);
    ctx.closePath();
    ctx.fillStyle = "#11233a";
    ctx.fill();
    ctx.strokeStyle = rgba("#5fb0aa", 0.4);
    ctx.lineWidth = 0.4;
    ctx.stroke();
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, x + w * 0.15, base - h * 0.45, 5, "#ffc878", 0.45);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#ffd890";
    ctx.fillRect(x + w * 0.15 - 0.8, base - h * 0.7, 1.6, 1.6);
  }
  // Lights scattered through the hills.
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 30; i++) {
    const x = rand(8, W - 8), y = rand(212, 227);
    if (Math.abs(x - TEMPLE.x) < 40) continue;
    const warm = i % 4 !== 0;
    glow(ctx, x, y, rand(2.5, 4.5), warm ? "#ffc070" : "#7ff5e0", 0.4);
    disc(ctx, warm ? "#ffe2a8" : "#d4fff6", x, y, 0.4);
  }
  ctx.globalCompositeOperation = "source-over";
  // The far water's edge, and mist lying along it.
  ctx.fillStyle = rgba("#86d0c8", 0.35);
  ctx.fillRect(0, 229.6, W, 0.45);
  ctx.fillStyle = vgrad(ctx, 208, 238, [[0, rgba("#7fbfc0", 0)], [0.65, rgba("#7fbfc0", 0.3)], [1, rgba("#7fbfc0", 0.12)]]);
  ctx.fillRect(0, 208, W, 30);
}

// ---------------------------------------------------------------------------
// The river

function drawRiver(ctx) {
  const rand = randomSeed(51210);
  ctx.fillStyle = vgrad(ctx, 229, 272, [[0, "#2f6470"], [0.1, "#21495a"], [0.45, "#143149"], [1, "#0b1d31"]]);
  ctx.fillRect(0, 229, RIVER_W, 43);
  // The far bank lies dark on the water.
  ctx.fillStyle = vgrad(ctx, 229.5, 237, [[0, rgba("#0b1b2a", 0.55)], [1, rgba("#0b1b2a", 0)]]);
  ctx.fillRect(0, 229.5, RIVER_W, 8);
  ctx.globalCompositeOperation = "lighter";
  // Broad soft bands of the sky's light.
  for (let i = 0; i < 14; i++) {
    glow(ctx, rand(0, RIVER_W), rand(234, 262), rand(40, 110), ["#3fa8a0", "#6a5aa8", "#2f8a9a"][i % 3], 0.1, rand(1.2, 2.6));
  }
  // The nine rivers of the sky lie on the water upside down, broken into
  // long streaks by the current.
  ctx.lineCap = "round";
  for (const r of RIBBONS) {
    let start = null;
    for (let x = 0; x <= RIVER_W; x += 1) {
      const on = Math.sin(x / 7 + r.shift * 3) + Math.sin(x / 3.1 + r.base) * 0.6 >= 0.3 && x < RIVER_W;
      if (on && start === null) start = x;
      if (!on && start !== null) {
        const mid = (start + x) / 2;
        const y = 262 - (ribbonY(r, mid * 0.6) - 30) * 0.24;
        const depth = (y - 229) / 40;
        const a = 0.35 + 0.25 * Math.sin(mid / 40 + r.shift);
        ctx.strokeStyle = rgba(r.color, a * 0.18);
        ctx.lineWidth = 1.6 + depth * 1.4;
        ctx.beginPath();
        ctx.moveTo(start, y);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.strokeStyle = rgba(r.color, a * 0.7);
        ctx.lineWidth = 0.35 + depth * 0.45;
        ctx.stroke();
        start = null;
      }
    }
  }
  // Ripples, short and fine far off, longer close to.
  for (let i = 0; i < 640; i++) {
    const y = rand(230.5, 270);
    const depth = (y - 229) / 41;
    const x = rand(-5, RIVER_W);
    const length = rand(2, 4 + depth * 18);
    ctx.strokeStyle = rgba(["#9fe9dc", "#c8d8ff", "#7ff5e0", "#ffe08a"][i % 4], rand(0.04, 0.16) * (1.2 - depth * 0.5));
    ctx.lineWidth = 0.2 + depth * 0.45;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + length / 2, y - 0.25, x + length, y);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 160; i++) {
    const y = rand(236, 270);
    const depth = (y - 229) / 41;
    const x = rand(-5, RIVER_W);
    ctx.strokeStyle = rgba("#06121f", 0.12 + depth * 0.12);
    ctx.lineWidth = 0.3 + depth * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 4 + depth * 6, y + 0.4, x + 8 + depth * 14, y);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// The landing

// An old ahuehuete over the landing: a fluted, buttressed trunk, boughs
// that fan up and out, soft drooping foliage, and moss hanging from it all.
function drawAhuehuete(ctx) {
  const rand = randomSeed(708);
  const tx = 150, base = 266;
  const tips = [];
  function bough(x, y, angle, length, width, depth, far) {
    const bend = rand(-0.3, 0.3);
    const ex = x + Math.cos(angle) * length, ey = y + Math.sin(angle) * length;
    const cx = x + Math.cos(angle + bend) * length * 0.55, cy = y + Math.sin(angle + bend) * length * 0.55;
    taper(ctx, far ? "#121f29" : "#1a2a35", x, y, cx, cy, ex, ey, width, width * 0.5);
    if (!far) taper(ctx, rgba("#5f9a98", 0.22), x - width * 0.25, y, cx - width * 0.2, cy, ex - width * 0.12, ey, width * 0.3, width * 0.12);
    if (depth <= 0) {
      tips.push([ex, ey, far, length]);
      return;
    }
    const n = depth > 1 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const a = angle + (i - (n - 1) / 2) * 0.55 + rand(-0.3, 0.3);
      bough(ex, ey, clamp(a, -Math.PI + 0.2, -0.2), length * rand(0.55, 0.75), width * 0.58, depth - 1, far);
    }
  }
  // Boughs behind the trunk, in deeper shade.
  bough(tx - 3, base - 104, -2.0, 40, 6, 2, true);
  bough(tx + 3, base - 100, -1.1, 42, 6, 2, true);
  // The trunk, fluted, flaring into roots at the foot.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tx - 31, base + 1);
  ctx.bezierCurveTo(tx - 18, base - 1, tx - 13, base - 14, tx - 11.5, base - 34);
  ctx.bezierCurveTo(tx - 10.5, base - 62, tx - 12.5, base - 90, tx - 8.5, base - 114);
  ctx.lineTo(tx + 6.5, base - 114);
  ctx.bezierCurveTo(tx + 10, base - 88, tx + 9, base - 60, tx + 10.5, base - 34);
  ctx.bezierCurveTo(tx + 11.5, base - 14, tx + 19, base - 2, tx + 33, base + 1);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, tx - 20, tx + 20, [[0, "#3c5d62"], [0.25, "#24383f"], [0.6, "#17252e"], [1, "#0e1920"]]);
  ctx.fill();
  ctx.clip();
  // Fluting: furrows and ridges that follow the trunk down into the roots.
  for (let i = 0; i < 26; i++) {
    const u = i / 25;
    const top = lerpRoot(u, -8.5, 6.5);
    const mid = lerpRoot(u, -11, 10);
    const foot = lerpRoot(u, -30, 32);
    const dark = i % 2 === 0;
    ctx.strokeStyle = dark ? rgba("#0a141b", 0.45) : rgba("#5f8a88", u < 0.4 ? 0.28 : 0.1);
    ctx.lineWidth = dark ? 0.7 : 0.45;
    ctx.beginPath();
    ctx.moveTo(tx + top + rand(-0.5, 0.5), base - 114);
    ctx.bezierCurveTo(tx + mid + rand(-1, 1), base - 80, tx + mid + rand(-1, 1), base - 40, tx + foot, base + 1);
    ctx.stroke();
  }
  // Moss and lichen in the hollows near the ground.
  for (let i = 0; i < 40; i++) disc(ctx, rgba(i % 2 ? "#2f5a4a" : "#41705a", 0.5), tx + rand(-26, 28), base - rand(0, 14), rand(0.6, 1.8), rand(0.4, 1));
  ctx.restore();
  // The near boughs.
  bough(tx - 6, base - 108, -2.4, 46, 9, 2, false);
  bough(tx + 4, base - 108, -0.72, 50, 9, 2, false);
  bough(tx - 2, base - 112, -1.62, 38, 8, 2, false);
  bough(tx - 9, base - 84, -2.8, 34, 6, 1, false);
  bough(tx + 8, base - 78, -0.36, 38, 6, 1, false);
  // Foliage: feathery masses at the tips of the boughs and along them,
  // the far ones in deeper shade, lit along their tops by the rivers of the
  // sky and fringed below with drooping needles.
  const masses = [];
  for (const [x, y, far, length] of tips) {
    masses.push([x, y, far, clamp(length * 0.8, 12, 20)]);
    masses.push([x + rand(-8, 8), y + rand(4, 9), far, clamp(length * 0.55, 9, 14)]);
  }
  masses.push([tx - 4, base - 150, true, 26], [tx - 46, base - 132, true, 20], [tx + 44, base - 128, true, 21]);
  masses.sort((a, b) => Number(b[2]) - Number(a[2]) || a[1] - b[1]);
  for (const [x, y, far, size] of masses) foliage(ctx, rand, x, y, size, far);
  // Sky light caught in the needles.
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 90; i++) {
    const [x, y, , size] = masses[Math.floor(rand(0, masses.length))];
    disc(ctx, rgba(i % 2 ? "#7ff5e0" : "#bff7ee", rand(0.18, 0.5)), x + rand(-0.8, 0.8) * size, y - size * rand(0.3, 0.55), rand(0.18, 0.35));
  }
  ctx.globalCompositeOperation = "source-over";
  // Moss hangs in wispy clumps of fine strands, thinning at the tips.
  for (let i = 0; i < 30; i++) {
    const [x0, y0, far, size] = masses[Math.floor(rand(0, masses.length))];
    const x = x0 + rand(-0.75, 0.75) * size, y = y0 + size * rand(0.3, 0.45);
    const length = rand(8, 30);
    const sway = rand(-2.5, 2.5);
    for (let k = 0; k < 7; k++) {
      const sx = x + rand(-2.5, 2.5);
      const l = length * rand(0.45, 1);
      const color = k % 3 ? "#8fae98" : "#a9c6b0";
      blade(ctx, rgba(color, (far ? 0.22 : 0.38) * rand(0.6, 1)), sx, y, sx + sway + rand(-1.5, 1.5), y + l, rand(0.35, 0.8), sway * 0.4 + rand(-0.6, 0.6));
    }
  }
}
const lerpRoot = (u, a, b) => a + (b - a) * u;

// A mass of ahuehuete foliage: an irregular dark body covered in small
// drooping sprays, lighter toward the top where the sky reaches it.
function foliage(ctx, rand, x, y, size, far) {
  const pal = far
    ? { dark: "#0d1f23", mid: "#14302f", lit: "#1f443d", top: "#2c5b4f" }
    : { dark: "#0f2528", mid: "#173835", lit: "#25544a", top: "#3b7866" };
  const body = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * tau;
    const r = rand(0.66, 0.94);
    body.push([x + Math.cos(a) * size * r, y + Math.sin(a) * size * 0.52 * r + (Math.sin(a) > 0 ? size * 0.12 : 0)]);
  }
  blob(ctx, vgrad(ctx, y - size * 0.5, y + size * 0.6, [[0, pal.mid], [0.55, pal.dark], [1, mix(pal.dark, "#050c10", 0.4)]]), body);
  const count = Math.round(size * size * 0.55);
  for (let i = 0; i < count; i++) {
    const u = rand(-1, 1), v = rand(-1, 1);
    if (u * u + v * v > 1) continue;
    const fx = x + u * size * 0.95, fy = y + v * size * 0.5;
    const light = clamp((1 - v) / 2 - u * 0.15 + rand(-0.22, 0.22), 0, 1);
    const color = light > 0.78 ? pal.top : light > 0.5 ? pal.lit : pal.mid;
    const length = rand(2, 4.6);
    blade(ctx, color, fx, fy - length * 0.35, fx + rand(-1.4, 1.4), fy + length * 0.65, rand(0.9, 1.5), rand(-0.8, 0.8));
  }
  for (let i = 0; i < size * 1.4; i++) {
    const fx = x + rand(-0.9, 0.9) * size;
    const fy = y + size * 0.42 * Math.sqrt(Math.max(0, 1 - ((fx - x) / size) ** 2)) + rand(-1, 0.5);
    blade(ctx, rgba(pal.mid, 0.9), fx, fy, fx + rand(-1.5, 1.5), fy + rand(3, 7.5), rand(0.8, 1.2), rand(-1, 1));
  }
}

function marigoldClump(ctx, rand, cx, cy, n, spread) {
  for (let i = 0; i < n; i++) {
    leaf(ctx, i % 2 ? "#1f4a3a" : "#2a5c46", cx + rand(-spread, spread), cy + rand(-1, 2), rand(2.5, 4), rand(0.7, 1.1), rand(-Math.PI, 0));
  }
  const flowers = Array.from({ length: n }, () => ({ x: cx + rand(-spread, spread), y: cy + rand(-3, 2), r: rand(1.1, 2.1) }));
  flowers.sort((a, b) => a.y - b.y);
  for (const f of flowers) marigoldBloom(ctx, f.x, f.y, f.r);
}

// The stele that names the place: a carved stone with the sign for water.
function drawStele(ctx, rand) {
  const x = 304, top = 219, bottom = 267;
  glow(ctx, x + 2, bottom, 16, "#000000", 0.4, 3);
  const slab = [[x - 9.5, top], [x + 9.5, top + 0.5], [x + 10.5, bottom], [x - 10.5, bottom]];
  ctx.save();
  ctx.beginPath();
  roundQuad(ctx, slab, 2.4);
  ctx.fillStyle = hgrad(ctx, x - 10.5, x + 10.5, [[0, "#6c8697"], [0.16, "#566e7f"], [0.72, "#3c5061"], [1, "#27374a"]]);
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = vgrad(ctx, top, top + 10, [[0, rgba("#bfe6ea", 0.35)], [1, rgba("#bfe6ea", 0)]]);
  ctx.fillRect(x - 12, top, 24, 10);
  for (let i = 0; i < 110; i++) {
    disc(ctx, rgba(i % 2 ? "#24323e" : "#8aa3b0", rand(0.12, 0.32)), rand(x - 10, x + 10), rand(top, bottom), rand(0.15, 0.5));
  }
  for (let i = 0; i < 26; i++) {
    const mx = rand(x - 11, x + 11);
    blade(ctx, rgba(i % 2 ? "#2f5a4a" : "#4a7c5e", 0.8), mx, bottom + 0.5, mx + rand(-1, 1), bottom - rand(1.5, 5), rand(1, 2), rand(-0.5, 0.5));
  }
  ctx.restore();
  // The carved panel, shadowed along its top edge and lit along its foot.
  const panel = [[x - 6.5, top + 5], [x + 6.5, top + 5.2], [x + 7, bottom - 7], [x - 7, bottom - 7]];
  ctx.beginPath();
  roundQuad(ctx, panel, 1.6);
  ctx.fillStyle = vgrad(ctx, top + 5, bottom - 7, [[0, "#1d2a36"], [1, "#2c3c4a"]]);
  ctx.fill();
  ctx.strokeStyle = rgba("#a9c4cf", 0.3);
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(x - 6.4, bottom - 6.8);
  ctx.lineTo(x + 6.9, bottom - 6.8);
  ctx.stroke();
  // Atl: a stream with jade disks along it, and a shell at its foot.
  const stream = new Path2D();
  for (let y = 0; y <= 30; y += 0.5) {
    const sx = x + Math.sin(y / 3.2) * 2.6;
    if (y === 0) stream.moveTo(sx, top + 8 + y);
    else stream.lineTo(sx, top + 8 + y);
  }
  ctx.lineCap = "round";
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = rgba("#3fe0b0", 0.2);
  ctx.lineWidth = 5;
  ctx.stroke(stream);
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = "#3fbca0";
  ctx.lineWidth = 2;
  ctx.stroke(stream);
  ctx.strokeStyle = "#a8fff0";
  ctx.lineWidth = 0.55;
  ctx.stroke(stream);
  for (const [dx, dy] of [[-4.2, 229], [4.2, 236], [-4.2, 243], [4.2, 250]]) {
    disc(ctx, "#249c80", x + dx, dy, 1.6);
    disc(ctx, "#62e6c4", x + dx - 0.2, dy - 0.2, 1.1);
    disc(ctx, "#e8fff8", x + dx - 0.5, dy - 0.6, 0.32);
  }
  ctx.fillStyle = "#e8ddc4";
  ctx.beginPath();
  ctx.ellipse(x, 257.4, 2.4, 1.3, 0, 0, tau);
  ctx.fill();
  ctx.strokeStyle = rgba("#8a7a5c", 0.8);
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.arc(x - 0.3, 257.5, 0.8, 0, Math.PI * 1.6);
  ctx.stroke();
}

// A lantern post: the lantern itself hangs from its arm and is drawn live.
function drawPost(ctx, x) {
  glow(ctx, x + 1.5, 268, 7, "#000000", 0.35, 1.6);
  ctx.beginPath();
  roundQuad(ctx, [[x, 225], [x + 2.8, 225], [x + 3.4, 268.5], [x - 0.4, 268.5]], 0.6);
  ctx.fillStyle = hgrad(ctx, x - 0.4, x + 3.4, [[0, "#557080"], [0.3, "#2f4352"], [1, "#152230"]]);
  ctx.fill();
  ctx.strokeStyle = rgba("#0d1820", 0.5);
  ctx.lineWidth = 0.25;
  for (const dx of [0.9, 1.9]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, 226);
    ctx.lineTo(x + dx + 0.2, 267);
    ctx.stroke();
  }
  ctx.beginPath();
  roundQuad(ctx, [[x - 1.2, 223.2], [x + 4, 223.2], [x + 4, 225.4], [x - 1.2, 225.4]], 0.7);
  ctx.fillStyle = "#2c3e4c";
  ctx.fill();
  ctx.strokeStyle = "#2a3a46";
  ctx.lineWidth = 0.9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + 2.6, 226.6);
  ctx.quadraticCurveTo(x + 6, 225.1, x + 9, 225.6);
  ctx.stroke();
  ctx.strokeStyle = rgba("#9fd8d0", 0.35);
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(x + 2.8, 226.2);
  ctx.quadraticCurveTo(x + 6, 224.7, x + 9, 225.2);
  ctx.stroke();
}

function drawBrazier(ctx) {
  const { x, y } = BRAZIER;
  glow(ctx, x, y + 2.8, 9, "#000000", 0.4, 2);
  ctx.strokeStyle = "#3a2018";
  ctx.lineWidth = 0.9;
  ctx.lineCap = "round";
  for (const dx of [-3.6, 0, 3.6]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * 0.6, y - 1);
    ctx.lineTo(x + dx, y + 3);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(x, y - 3, 6.2, 4.4, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, x - 6, x + 6, [[0, "#b8744a"], [0.35, "#8a4a30"], [1, "#46220f"]]);
  ctx.fill();
  ctx.strokeStyle = rgba("#e8b07a", 0.55);
  ctx.lineWidth = 0.35;
  ctx.beginPath();
  ctx.ellipse(x, y - 1.6, 5.6, 2.2, 0, 0.2, Math.PI - 0.2);
  ctx.stroke();
  disc(ctx, "#5a2c1c", x, y - 3, 6.4, 1.6);
  disc(ctx, "#2a120c", x, y - 3, 5.4, 1.1);
  disc(ctx, "#ff8a3c", x, y - 3.1, 4.2, 0.7);
  disc(ctx, "#ffd27a", x, y - 3.2, 2, 0.35);
}

// The landing's paving: irregular flagstones fitted along shared, wavy
// seams, smaller and paler toward the water, and a curb along its front.
function drawFlagstones(ctx, rand) {
  const noise = makeNoise(9071);
  ctx.fillStyle = vgrad(ctx, 264, 300, [[0, "#2a3946"], [1, "#1c2833"]]);
  ctx.fillRect(0, 264, W, 36);
  const rows = [264.6, 268.6, 273.4, 279.2, 286, 293.4];
  const seam = (j, x) => rows[j] + (j > 0 && j < rows.length - 1 ? noise(x / 9 + j * 13) * 0.9 : 0);
  const tones = ["#56697a", "#5f7385", "#4f6274", "#687c8d", "#5a6d7d", "#62778a", "#5d6f76"];
  ctx.lineJoin = "round";
  for (let j = 0; j < rows.length - 1; j++) {
    const depth = j / (rows.length - 2);
    let x = -14 + rand(-8, 8);
    let lean = rand(-3, 3);
    while (x < W + 10) {
      const w = (9 + depth * 12) * rand(0.6, 1.9);
      const next = rand(-3, 3);
      const g = 0.95;
      const steps = Math.max(2, Math.ceil(w / 3));
      const pts = [];
      for (let k = 0; k <= steps; k++) {
        const xx = x + g + (w - 2 * g) * (k / steps);
        pts.push([xx, seam(j, xx) + g]);
      }
      for (let k = steps; k >= 0; k--) {
        const xx = x + g + lean + (w - 2 * g + next - lean) * (k / steps);
        pts.push([xx, seam(j + 1, xx) - g]);
      }
      const y0 = rows[j], y1 = rows[j + 1];
      const tone = mix(tones[Math.floor(rand(0, tones.length))], "#7f97a4", 0.18 * (1 - depth));
      const fill = vgrad(ctx, y0, y1, [[0, mix(tone, "#a9c3cf", 0.16)], [0.5, tone], [1, mix(tone, "#22303c", 0.22)]]);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (const [px, py] of pts) ctx.lineTo(px, py);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.strokeStyle = fill;
      ctx.lineWidth = 1.1;
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.clip();
      // The near edge of each stone catches the sky; pits and a crack or two.
      ctx.strokeStyle = rgba("#d6eef2", 0.1 + depth * 0.06);
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      for (let k = 0; k <= steps; k++) {
        const [px, py] = pts[k];
        if (k === 0) ctx.moveTo(px, py + 0.2);
        else ctx.lineTo(px, py + 0.2);
      }
      ctx.stroke();
      for (let k = 0; k < w * (y1 - y0) * 0.1; k++) {
        disc(ctx, rgba(k % 2 ? "#26343f" : "#b3c8d2", rand(0.06, 0.2)), rand(x, x + w), rand(y0, y1), rand(0.15, 0.5));
      }
      if (rand() < 0.3) {
        const cx = rand(x + 2, x + w - 2);
        ctx.strokeStyle = rgba("#1a2733", 0.5);
        ctx.lineWidth = 0.3;
        ctx.beginPath();
        ctx.moveTo(cx, y0);
        ctx.quadraticCurveTo(cx + rand(-2, 2), (y0 + y1) / 2, cx + rand(-3, 3), y1);
        ctx.stroke();
      }
      ctx.restore();
      // Moss in the joints.
      if (rand() < 0.4) {
        for (let k = 0; k < 6; k++) {
          disc(ctx, rgba(k % 2 ? "#2e5a48" : "#41725a", 0.75), x + w + rand(-0.6, 0.6), rand(y0, y1), rand(0.4, 1), rand(0.3, 0.6));
        }
      }
      x += w;
      lean = next;
    }
  }
  // The curb: the front face of the landing, in shadow, its top lit.
  let x = -6 + rand(-6, 6);
  while (x < W + 10) {
    const w = rand(14, 26);
    ctx.beginPath();
    roundQuad(ctx, [[x + 0.5, 293.6], [x + w - 0.5, 293.6], [x + w - 0.3, 300.5], [x + 0.3, 300.5]], 0.9);
    ctx.fillStyle = vgrad(ctx, 293.6, 300.5, [[0, "#3e5263"], [0.25, "#2c3d4c"], [1, "#16212c"]]);
    ctx.fill();
    ctx.fillStyle = rgba("#c6e2ea", 0.3);
    ctx.fillRect(x + 1.2, 293.7, w - 2.4, 0.4);
    for (let k = 0; k < 10; k++) disc(ctx, rgba("#0f1820", rand(0.15, 0.3)), rand(x + 1, x + w - 1), rand(295, 300), rand(0.2, 0.5));
    x += w;
  }
}

function drawBank(ctx, rand) {
  for (let row = 0; row < 2; row++) {
    let x = -10 + rand(-5, 5);
    while (x < W + 10) {
      const w = rand(9, 20) + row * 4, h = rand(4, 6.5) + row * 1.5;
      const cy = 301 + row * 4 + Math.sin(x / 34) * 1.2 + rand(-1, 1);
      const pts = [
        [x, cy + h * 0.25], [x + w * 0.12, cy - h * 0.35], [x + w * 0.45, cy - h * 0.55 + rand(-1, 1)], [x + w * 0.82, cy - h * 0.4],
        [x + w, cy + h * 0.2], [x + w * 0.7, cy + h * 0.6], [x + w * 0.25, cy + h * 0.6],
      ];
      const tone = (row ? ["#2a3b4e", "#31445a", "#26364a"] : ["#3a4f64", "#43586e", "#354a5e"])[Math.floor(rand(0, 3))];
      blob(ctx, vgrad(ctx, cy - h * 0.6, cy + h * 0.6, [[0, mix(tone, "#8fb0c0", 0.35)], [0.45, tone], [1, mix(tone, "#0a1420", 0.55)]]), pts);
      ctx.strokeStyle = rgba("#bfe0ea", 0.3);
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      curveThrough(ctx, pts.slice(1, 4));
      ctx.stroke();
      if (rand() < 0.5) {
        for (let k = 0; k < 6; k++) {
          const mx = x + w * rand(0.15, 0.8), my = cy - h * 0.45;
          blade(ctx, rgba(k % 2 ? "#2f5a4a" : "#46785c", 0.85), mx, my + 0.8, mx + rand(-1, 1), my - rand(1, 3), rand(0.8, 1.4), rand(-0.6, 0.6));
        }
      }
      x += w * rand(0.7, 0.95);
    }
  }
}

function drawLanding(ctx) {
  const rand = randomSeed(30917);
  // The meadow, sloping to the river behind, its far edge a ragged fringe.
  ctx.fillStyle = vgrad(ctx, 256, 272, [[0, "#1c4043"], [1, "#11292f"]]);
  ctx.fillRect(0, 259.5, W, 13);
  for (let i = 0; i < 1100; i++) {
    const x = rand(-2, W + 2), y = 261 + rand(-0.5, 1.5);
    blade(ctx, i % 3 ? "#173a3e" : "#1f4547", x, y, x + rand(-1.5, 1.5), y - rand(2, 6.5), rand(0.6, 1.1), rand(-0.6, 0.6));
  }
  drawAhuehuete(ctx);
  for (const x of POSTS) drawPost(ctx, x);
  const colors = ["#1d4446", "#24504f", "#2c5d58", "#356a62", "#3f7a6c"];
  for (let i = 0; i < 1500; i++) {
    const x = rand(-2, W + 2), y = rand(261, 269);
    const h = rand(2.5, 7) * (0.7 + (y - 261) / 16);
    const tipX = x + rand(-2, 2);
    blade(ctx, colors[Math.floor(rand(0, colors.length))], x, y, tipX, y - h, rand(0.6, 1.1), rand(-0.8, 0.8));
    if (rand() < 0.1) disc(ctx, rgba("#8fe0c8", 0.5), tipX, y - h, 0.3);
  }
  // Spirit lilies and marigold clumps in the meadow.
  const lilies = Array.from({ length: 70 }, () => [rand(0, W), rand(260, 267), rand(4, 8), rand(-1.5, 1.5)]);
  lilies.sort((a, b) => a[1] - b[1]);
  for (const [x, y, h, lean] of lilies) spiderLily(ctx, x, y, h, lean);
  ctx.globalCompositeOperation = "lighter";
  for (const [x, y, h, lean] of lilies) glow(ctx, x + lean, y - h, 6, "#7fe8ff", 0.22);
  ctx.globalCompositeOperation = "source-over";
  for (const cx of [40, 260, 404, 600, 676]) marigoldClump(ctx, rand, cx, 263, 18, 13);
  drawStele(ctx, rand);
  drawFlagstones(ctx, rand);
  drawBrazier(ctx);
  // Petals left along the landing, thickest by her stone.
  for (let i = 0; i < 340; i++) {
    const x = i < 150 ? 452 + (rand() + rand() + rand() - 1.5) * 50 : rand(10, W - 10);
    const y = rand(268, 292);
    leaf(ctx, ["#f49b2a", "#ffc24a", "#e0662a", "#ffd76a"][i % 4], x, y, rand(1.1, 1.8), rand(0.4, 0.65), rand(0, tau));
  }
  // Pools of the lanterns' light on the stones, warm by the brazier.
  ctx.globalCompositeOperation = "lighter";
  for (const x of POSTS) glow(ctx, x + 9, 277, 36, "#7ff5e0", 0.11, 9);
  glow(ctx, BRAZIER.x, 273, 44, "#ff9a4a", 0.13, 11);
  glow(ctx, 304, 252, 16, "#3fe0b0", 0.1);
  for (let i = 0; i < 70; i++) {
    disc(ctx, rgba("#bfe0e8", rand(0.04, 0.1)), rand(0, W), rand(267, 292), rand(2, 6), rand(0.2, 0.4));
  }
  ctx.globalCompositeOperation = "source-over";
  // The shallows, and the bank of stones down to them.
  ctx.fillStyle = vgrad(ctx, 302, H, [[0, "#12324a"], [0.4, "#0b2236"], [1, "#040d1a"]]);
  ctx.fillRect(0, 302, W, H - 302);
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 420; i++) {
    const y = rand(308, H);
    const x = rand(-5, W);
    ctx.strokeStyle = rgba(i % 4 ? "#8fd3f0" : "#7ff5e0", rand(0.04, 0.12));
    ctx.lineWidth = rand(0.25, 0.6);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rand(3, 14), y);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
  drawBank(ctx, rand);
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 50; i++) glow(ctx, rand(0, W), 307.5 + rand(-1, 1), rand(4, 10), "#9fe9dc", 0.12, 0.8);
  ctx.globalCompositeOperation = "source-over";
}

// ---------------------------------------------------------------------------
// Near the viewer

function lilyPad(ctx, rand, x, y, w) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.ellipse(x, y, w, w * 0.32, 0, 0.35, tau - 0.1);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, y - w * 0.32, y + w * 0.32, [[0, "#2a5a5e"], [1, "#11303a"]]);
  ctx.fill();
  ctx.strokeStyle = rgba("#7fc8c0", 0.3);
  ctx.lineWidth = 0.35;
  ctx.beginPath();
  ctx.ellipse(x, y, w, w * 0.32, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  if (rand() < 0.35) marigoldBloom(ctx, x - w * 0.2, y - 1, 1.5);
}

function drawReeds(ctx) {
  const rand = randomSeed(8812);
  for (let i = 0; i < 26; i++) lilyPad(ctx, rand, rand(0, 900), rand(328, 356), rand(3, 8));
  for (const x of [24, 190, 380, 520, 690, 830]) {
    for (let i = 0; i < 22; i++) {
      const px = x + rand(-20, 20), py = rand(350, 366), h = rand(8, 30);
      const tip = px + rand(-8, 8);
      const bow = rand(-2, 2);
      blade(ctx, i % 2 ? "#0b1826" : "#0f2131", px, py, tip, py - h, rand(1.2, 2.2), bow);
      if (i % 3 === 0) blade(ctx, rgba("#4f9a98", 0.35), px - 0.3, py, tip - 0.2, py - h, 0.4, bow);
      if (i % 5 === 0) {
        ctx.fillStyle = "#2e2018";
        ctx.beginPath();
        ctx.ellipse(tip, py - h - 2.5, 0.9, 2.6, (tip - px) * 0.02, 0, tau);
        ctx.fill();
        disc(ctx, rgba("#9a7a5a", 0.5), tip - 0.3, py - h - 3.2, 0.3, 1.4);
      }
      if (i % 7 === 0) {
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, tip, py - h - 1, 3, "#7ff5e0", 0.5);
        ctx.globalCompositeOperation = "source-over";
      }
    }
  }
}

// The nearest layer, at 1.35× the camera and baked soft as if out of focus:
// tall dark reeds and a drowned log along the bottom edge, spirit lilies
// glowing on it, framing the picture.
function drawFrontFrame(ctx) {
  const rand = randomSeed(8833);
  for (const x of [30, 300, 610, 900]) {
    for (let i = 0; i < 16; i++) {
      const px = x + rand(-26, 26);
      const h = rand(24, 56);
      const tip = px + rand(-12, 12);
      blade(ctx, i % 2 ? "#040b14" : "#07121d", px, H + 3, tip, H - h, rand(2.4, 4), rand(-4, 4));
      if (i % 5 === 0) {
        ctx.fillStyle = "#1c120d";
        ctx.beginPath();
        ctx.ellipse(tip, H - h - 4, 1.4, 4, 0, 0, tau);
        ctx.fill();
      }
    }
  }
  const log = [[430, H + 3], [434, H - 12], [470, H - 17], [520, H - 19], [558, H - 13], [566, H + 3]];
  blob(ctx, vgrad(ctx, H - 19, H, [[0, "#0d1c28"], [1, "#050b12"]]), log);
  ctx.strokeStyle = rgba("#3f7a84", 0.45);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  curveThrough(ctx, log.slice(1, 5));
  ctx.stroke();
  for (let k = 0; k < 22; k++) disc(ctx, rgba("#1f4446", 0.9), 440 + rand(0, 116), H - 16 + rand(-1, 3), rand(1, 3), rand(0.5, 1));
  for (const lx of [452, 488, 534]) spiderLily(ctx, lx, H - 15, 7, rand(-1, 1));
  ctx.globalCompositeOperation = "lighter";
  for (const lx of [452, 488, 534]) glow(ctx, lx, H - 22, 10, "#7fe8ff", 0.3);
  ctx.globalCompositeOperation = "source-over";
}

// ---------------------------------------------------------------------------
// Live

// A dog swimming out to the far shore with a soul on its back.
function swimmer(ctx, sprites, x, y, s, t, i) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Its wake spreads behind it, and a ring of ripples around it.
  ctx.lineCap = "round";
  ctx.strokeStyle = rgba("#9fe9dc", 0.35);
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(0, 0.4);
  ctx.quadraticCurveTo(-9, 1.4, -19, 3);
  ctx.moveTo(0, -0.2);
  ctx.quadraticCurveTo(-8, -0.8, -16, -1.4);
  ctx.stroke();
  ctx.strokeStyle = rgba("#9fe9dc", 0.22);
  ctx.beginPath();
  ctx.ellipse(1, 0.3, 8.5, 1.4, 0, 0, tau);
  ctx.stroke();
  // Back and head above the water.
  ctx.fillStyle = "#15131d";
  ctx.beginPath();
  ctx.ellipse(-2, 0, 6, 1.8, 0, Math.PI, tau);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4.8, -2, 2.5, 2.1, -0.15, 0, tau);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -3);
  ctx.quadraticCurveTo(8.8, -2.6, 9.4, -1.6);
  ctx.quadraticCurveTo(8.6, -0.8, 6.2, -0.9);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(3.6, -3.4);
  ctx.quadraticCurveTo(3.9, -6.4, 4.8, -7.2);
  ctx.quadraticCurveTo(5.8, -5.4, 5.9, -3.6);
  ctx.closePath();
  ctx.fill();
  // The sky's light along their tops.
  ctx.strokeStyle = rgba("#7ff5e0", 0.55);
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 6, 1.8, 0, Math.PI * 1.1, Math.PI * 1.75);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(4.8, -2, 2.5, 2.1, -0.15, Math.PI * 1.05, Math.PI * 1.6);
  ctx.stroke();
  disc(ctx, "#7ff5e0", 5.9, -2.4, 0.4);
  // The soul it carries, sitting up, holding on.
  const bob = Math.sin(t * 2 + i) * 0.4;
  ctx.globalCompositeOperation = "lighter";
  stamp(ctx, sprites.rider, -1, -8 + bob, 0.75);
  ctx.globalCompositeOperation = "source-over";
  const g = ctx.createLinearGradient(0, -13.5 + bob, 0, -2.5 + bob);
  g.addColorStop(0, "#f2fffb");
  g.addColorStop(1, "rgba(159,233,220,0.55)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-3.1, -2.6 + bob);
  ctx.quadraticCurveTo(-3.3, -8.8 + bob, -0.8, -9.4 + bob);
  ctx.quadraticCurveTo(1.6, -8.8 + bob, 1.5, -2.6 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-0.6, -11.4 + bob, 1.55, 0, tau);
  ctx.fill();
  ctx.strokeStyle = "rgba(220,255,248,0.8)";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(0.8, -7.6 + bob);
  ctx.quadraticCurveTo(2.8, -6.4 + bob, 3.6, -4.2);
  ctx.stroke();
  ctx.restore();
}

export function createApanohuayanWorld() {
  let layers = null;
  let baked = 0;
  // The layers are painted at the screen's resolution the first time they
  // are drawn, and again only if the screen gets finer.
  function ensure(ctx) {
    const res = clamp(ctx.canvas.res || 2, 2, MAX_BAKE);
    if (layers && res <= baked + 0.25) return;
    baked = res;
    layers = {
      sky: band(W, 0, 252, drawSky, Math.min(res, 3)),
      peaks: band(W, 90, 238, drawPeaks, res),
      shore: band(W, 160, 240, drawShore, res),
      river: band(RIVER_W, 226, 272, drawRiver, res),
      landing: band(W, 36, H, drawLanding, res),
      reeds: band(900, 312, H, drawReeds, res),
      front: band(1100, 290, H, drawFrontFrame, Math.max(1, res * 0.45)),
    };
  }
  const sprites = {
    flow: RIBBONS.map((r) => glowSprite(5, r.color, 0.85)),
    star: glowSprite(5, "#ffffff", 0.9),
    warm: glowSprite(8, "#ffb35c", 0.75),
    ember: glowSprite(20, "#ff9a4a", 0.45),
    soul: glowSprite(6, "#96f5e1", 0.75),
    rider: glowSprite(10, "#bfffef", 0.6),
    lantern: glowSprite(16, "#7ff5e0", 0.5),
    temple: glowSprite(18, "#7ff5e0", 0.5),
    mist: mistSprite(170, 26, "#9fd8d8", 0.5),
  };
  const rand = randomSeed(6151);
  const twinkles = Array.from({ length: 18 }, () => ({
    x: rand(0, W), y: rand(4, 150), speed: rand(0.8, 2.2), phase: rand(0, tau), size: rand(0.5, 1),
  }));
  const glints = Array.from({ length: 16 }, () => ({ x: rand(0, RIVER_W), y: rand(236, 266), speed: rand(1.2, 2.6), phase: rand(0, tau) }));
  // Grass at the landing's front edge, in front of the dog, parting as he goes.
  const tufts = createSmoothTufts(W, 6173, {
    colors: ["#1f4446", "#28504f", "#35605c", "#4a7a74"], flowers: ["#8fe6ff", "#8fe6ff", "#f49b2a"], y: 295, count: 130, flowerChance: 0.2,
  });
  const prints = [];
  const flies = Array.from({ length: 8 }, (_, i) => ({ seed: i * 1.37 }));
  const reflectionStrip = document.createElement("canvas");
  // The deep portal at the east end, down to the levels below (open once
  // he has met her).
  let downOpen = false;

  function footstep(x, far, now) {
    prints.push({ x, y: far ? -1 : 0, born: now });
    if (prints.length > 36) prints.shift();
  }

  const drawBehindDog = (ctx, camera, t, playerX, facing, visit, clock = t) => {
    ensure(ctx);
    const shift = (k) => -snap(ctx, camera * k);
    const skyX = shift(SKY);
    blit(ctx, layers.sky, skyX, 0);
    ctx.globalCompositeOperation = "lighter";
    for (const s of twinkles) {
      const a = Math.max(0, Math.sin(t * s.speed + s.phase));
      stamp(ctx, sprites.star, s.x + skyX, s.y, a * 0.7, s.size);
    }
    // Lights flow along the nine rivers of the sky, trailing light.
    for (let i = 0; i < many(32); i++) {
      const k = i % 9, r = RIBBONS[k];
      const u = frac(t * (0.012 + (i % 4) * 0.003) + i * 0.137);
      const x = u * (W + 40) - 20;
      const fade = Math.sin(u * Math.PI);
      for (let j = 3; j >= 1; j--) stamp(ctx, sprites.flow[k], x - j * 3 + skyX, ribbonY(r, x - j * 3), fade * 0.3 * (1 - j / 4), 0.7);
      stamp(ctx, sprites.flow[k], x + skyX, ribbonY(r, x), fade * 0.9);
      disc(ctx, rgba("#ffffff", fade * 0.9), x + skyX, ribbonY(r, x), 0.35);
    }
    ctx.globalCompositeOperation = "source-over";
    const peaksX = shift(PEAKS);
    blit(ctx, layers.peaks, peaksX, 0);
    // Light pours down the waterfall.
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 10; i++) {
      const y = 146 + frac(t * 0.35 + i / 10) * 60;
      stamp(ctx, sprites.flow[0], fallX(y) + peaksX, y, 0.55, 0.5);
    }
    ctx.globalCompositeOperation = "source-over";
    const shoreX = shift(SHORE);
    blit(ctx, layers.shore, shoreX, 0);
    // The temple door breathes.
    ctx.globalCompositeOperation = "lighter";
    stamp(ctx, sprites.temple, TEMPLE.x + shoreX, TEMPLE.base - 44, 0.45 + Math.sin(t * 0.8) * 0.2);
    ctx.globalCompositeOperation = "source-over";
    const riverX = shift(RIVER);
    blit(ctx, layers.river, riverX, 0);
    ctx.globalCompositeOperation = "lighter";
    for (const g of glints) {
      const a = Math.max(0, Math.sin(t * g.speed + g.phase)) ** 3;
      if (a > 0.02) {
        ctx.fillStyle = rgba("#d4fff6", a * 0.6);
        ctx.fillRect(g.x + riverX - 2, g.y, 4, 0.35);
        stamp(ctx, sprites.flow[4], g.x + riverX, g.y, a * 0.5, 0.5);
      }
    }
    ctx.globalCompositeOperation = "source-over";
    // The dogs carry their dead across, out into the mist.
    for (let i = 0; i < many(7); i++) {
      const p = frac(t / 42 + i * 0.381);
      const fade = Math.min(1, p * 6) * Math.min(1, (1 - p) * 3);
      ctx.globalAlpha = fade;
      swimmer(ctx, sprites, 30 + i * 104 + p * 60 + riverX, 260 - p * 28, 1.6 - p * 0.85, t, i);
    }
    ctx.globalAlpha = 1;
    // Candles on leaves drift downriver.
    for (let i = 0; i < 6; i++) {
      const x = frac(t * 0.008 + i * 0.17) * (RIVER_W + 40) - 20 + riverX;
      const y = 240 + ((i * 11) % 20);
      ctx.globalCompositeOperation = "lighter";
      stamp(ctx, sprites.warm, x, y - 3, 0.55 + 0.1 * Math.sin(t * 7 + i));
      ctx.fillStyle = "rgba(255,179,92,0.2)";
      ctx.fillRect(x - 0.4, y + 0.8, 0.8, 4);
      ctx.globalCompositeOperation = "source-over";
      leaf(ctx, "#1f4a3c", x - 3, y + 0.6, 6, 1.1, 0);
      ctx.fillStyle = "#efe2c4";
      ctx.fillRect(x - 0.5, y - 1.8, 1, 2.2);
      flame(ctx, x, y - 1.9, 1.7 + 0.35 * Math.sin(t * 9 + i), 0.6);
    }
    // Mist rolls along the far water.
    for (let i = 0; i < 5; i++) {
      const x = frac(t * 0.006 * (1 + i * 0.3) + i * 0.23) * (W + 340) - 170 + riverX * 0.6;
      stamp(ctx, sprites.mist, x, 228 + (i % 3) * 6, 0.6);
    }
    ctx.save();
    ctx.translate(-camera, 0);
    blit(ctx, layers.landing, 0, 0);
    // Lanterns swing on the posts.
    for (const [i, x] of POSTS.entries()) {
      const hx = x + 9, hy = 225.8;
      const swing = Math.sin(t * 1.3 + i) * 0.14;
      const bx = hx + Math.sin(swing) * 4, by = hy + Math.cos(swing) * 4;
      ctx.globalCompositeOperation = "lighter";
      stamp(ctx, sprites.lantern, bx, by + 3.6, 0.8 + Math.sin(t * 2 + i) * 0.12);
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "#1a2630";
      ctx.lineWidth = 0.35;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(-swing);
      ctx.beginPath();
      roundQuad(ctx, [[-2.3, 1], [2.3, 1], [2.8, 6.4], [-2.8, 6.4]], 1.3);
      const body = ctx.createRadialGradient(0, 3.8, 0.3, 0, 3.8, 3.6);
      body.addColorStop(0, "#f2fffb");
      body.addColorStop(0.5, "#8ff5e2");
      body.addColorStop(1, "#2b9c8a");
      ctx.fillStyle = body;
      ctx.fill();
      ctx.strokeStyle = "rgba(20,70,66,0.4)";
      ctx.lineWidth = 0.25;
      ctx.beginPath();
      ctx.moveTo(-1, 1.2);
      ctx.lineTo(-1.2, 6.2);
      ctx.moveTo(1, 1.2);
      ctx.lineTo(1.2, 6.2);
      ctx.stroke();
      ctx.fillStyle = "#1c2a34";
      ctx.beginPath();
      roundQuad(ctx, [[-1.9, 0], [1.9, 0], [2.4, 1.3], [-2.4, 1.3]], 0.5);
      ctx.fill();
      ctx.beginPath();
      roundQuad(ctx, [[-2.4, 6.1], [2.4, 6.1], [1.6, 7.2], [-1.6, 7.2]], 0.4);
      ctx.fill();
      ctx.restore();
    }
    // Copal burns in the brazier: flames, sparks and smoke.
    const { x: bx, y: by } = BRAZIER;
    ctx.globalCompositeOperation = "lighter";
    stamp(ctx, sprites.ember, bx, by - 6, 0.75 + Math.sin(t * 7) * 0.08);
    ctx.globalCompositeOperation = "source-over";
    for (const [k, [dx, h0]] of [[-2.2, 4], [0, 6.5], [2.2, 4.5]].entries()) {
      const h = h0 * (0.8 + 0.2 * Math.sin(t * 11 + k * 2) + 0.1 * Math.sin(t * 23 + k));
      flame(ctx, bx + dx + Math.sin(t * 5 + k) * 0.3, by - 3.2, h, 1.6 - Math.abs(dx) * 0.15);
    }
    for (let i = 0; i < 6; i++) {
      const age = frac(t * 0.6 + i / 6);
      disc(ctx, rgba("#ffcf7a", (1 - age) * 0.9), bx + Math.sin(i * 3 + age * 5) * 3, by - 6 - age * 22, 0.3);
    }
    for (let i = 0; i < 8; i++) {
      const age = frac(t * 0.1 + i / 8);
      glow(ctx, bx + Math.sin(age * 6 + i) * 4 + age * 10, by - 10 - age * 58, 2 + age * 7, "#cfe8e8", 0.14 * (1 - age));
    }
    // Paw prints glow turquoise behind him.
    for (const print of prints) {
      const age = clock - print.born;
      if (age > 4.5) continue;
      const fade = 1 - age / 4.5;
      const y = apanohuayan.ground + print.y;
      ctx.globalCompositeOperation = "lighter";
      stamp(ctx, sprites.soul, print.x, y, fade * 0.6);
      ctx.globalCompositeOperation = "source-over";
      pawPrint(ctx, print.x, y, fade * 0.85);
    }
    // Petals drift down slowly here, as if the water pulled at them.
    for (let i = 0; i < many(30); i++) {
      const p = frac(t * (0.025 + (i % 5) * 0.005) + i * 0.137);
      const x = frac(i * 0.618) * W + Math.sin(t * 0.9 + i * 2) * 6;
      const y = -10 + p * 300;
      ctx.globalAlpha = Math.min(1, p * 8) * Math.min(1, (1 - p) * 4) * 0.85;
      leaf(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", x, y, 1.8, 0.6 * Math.abs(Math.sin(t * 1.7 + i)) + 0.15, t * (0.8 + (i % 3) * 0.4) + i);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  };

  // The grass in front of him, and fireflies the color of souls.
  const drawFront = (ctx, camera, t, playerX) => {
    tufts(ctx, camera, t, playerX);
    ctx.save();
    ctx.translate(-camera, 0);
    for (const [i, fly] of flies.entries()) {
      const a = t * (0.35 + i * 0.06) + fly.seed;
      const x = playerX + Math.cos(a) * (40 + i * 9) + Math.sin(a * 2.3) * 8;
      const y = apanohuayan.ground - 18 - i * 5 + Math.sin(a * 1.7) * 10;
      const pulse = Math.max(0, Math.sin(t * 1.6 + i * 2.1));
      ctx.globalCompositeOperation = "lighter";
      stamp(ctx, sprites.soul, x, y, pulse * 0.85);
      ctx.globalCompositeOperation = "source-over";
      disc(ctx, rgba(i % 3 ? "#e8fffa" : "#ffe9a8", 0.3 + pulse * 0.7), x, y, 0.45);
    }
    ctx.restore();
  };

  const drawWater = (ctx, camera, t, top, playerX = 0) => {
    reflectSmooth(ctx, reflectionStrip, t, top, { speed: 1.3, alpha: 0.3 });
    ctx.save();
    ctx.translate(-camera, 0);
    // Marigolds float by in the shallows.
    for (let i = 0; i < 8; i++) {
      const x = W + 30 - frac(t * 0.01 + i * 0.127) * (W + 60);
      const y = 318 + ((i * 13) % 34) + Math.sin(t + i) * 0.6;
      disc(ctx, "rgba(10,20,30,0.35)", x, y + 1, 2.4, 0.7);
      marigoldBloom(ctx, x, y, 1.7);
    }
    const back = descents.apanohuayan;
    drawDeepPortal(ctx, back.x, back.y, t, clamp(1 - Math.abs(playerX - back.x) / 60, 0, 1), 1);
    if (downOpen) drawDeepPortal(ctx, DOWN_PORTAL.x, DOWN_PORTAL.y, t, clamp(1 - Math.abs(playerX - DOWN_PORTAL.x) / 60, 0, 1), 1);
    ctx.restore();
    blit(ctx, layers.reeds, -snap(ctx, camera * 1.15), 0);
    blit(ctx, layers.front, -snap(ctx, camera * 1.35), 0);
  };

  const setDown = (open) => {
    downOpen = Boolean(open);
  };

  return { drawBehindDog, drawFront, drawWater, footstep, setDown, rimLight: "#9ff0e0" };
}
