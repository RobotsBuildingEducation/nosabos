import { brush, randomSeed } from "./pixelArt.js";
import { drawJaguar } from "./jaguar.js";
import { drawArcher, paintShoreCandles } from "./spiritFigures.js";
import { paintClimbFront, paintClimbLane } from "./itztepetlClimb.js";
import { paintWindArch, paintWindSun, windSaddle } from "./windValley.js";
import {
  blade, blob, curveThrough, disc, glow, glowSprite, hgrad, leaf, makeNoise, marigoldBloom, mix, paintRange, rgba, roundQuad,
  sampleCurve, taper, vgrad,
} from "./smoothArt.js";

// The baked scenery of the levels of Mictlan below Apanohuayan: each level's
// sky, its far landmark at 0.25 parallax, the road with its own things, the
// bank and the water. Painted once per level, so detail here costs nothing a
// frame; levelWorld.js animates over it.
//
// Painted smooth, like the places above: gradients for skies and glass and
// rock, paths for every silhouette, soft glows for light, and no single
// pixels (levelWorld.js bakes these layers at the screen's detail). Only far
// x 0–300 is ever seen on a phone (sky x 0–220), so each level's landmark
// sits there.

export const W = 680;
export const H = 360;
const tau = 2 * Math.PI;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;

export const PALETTES = {
  tepeme: {
    sky: ["#120a1c", "#2a1838", "#52304e", "#8a4a58"], far: "#24162e", farLit: "#4b2f52",
    meadow: ["#2c2236", "#3a2c46"], stones: ["#6e5a6a", "#7c6878", "#5f4d5e", "#8a7586"], hi: "#ad97a6", gap: "#3a2c3a",
    bank: "#1f1826", water: ["#1d1630", "#150f24", "#0a0716"], glint: "#f6c66b", star: "#ffe7a8", moss: "#4a3a52",
  },
  iztepetl: {
    sky: ["#04040c", "#0e0c22", "#1d1a3e", "#352e5e"], far: "#0b0a16", farLit: "#2e2a52",
    meadow: ["#16142a", "#201c38"], stones: ["#3b3850", "#48445e", "#322f46", "#55506c"], hi: "#8a84b0", gap: "#1c1a2c",
    bank: "#100e1c", water: ["#141230", "#0c0a22", "#060512"], glint: "#b9a6ff", star: "#d9c6ff", moss: "#2a2648",
  },
  itzehecayan: {
    sky: ["#3a4a62", "#6a7f98", "#a2b4c6", "#d4dee6"], far: "#56687e", farLit: "#8ea2b6",
    meadow: ["#7f93a4", "#93a6b6"], stones: ["#8a98a6", "#9aa8b4", "#7a8896", "#aab6c0"], hi: "#e2eaf0", gap: "#5a6878",
    bank: "#46566a", water: ["#3a4a62", "#2c3a50", "#1c2838"], glint: "#ffffff", star: "#ffffff", moss: "#c8d4de",
  },
  paniecatacoyan: {
    sky: ["#2a2230", "#5a4a52", "#9a7a62", "#d4a86a"], far: "#3a2e34", farLit: "#6a5248",
    meadow: ["#5a4a3e", "#6a5846"], stones: ["#8a7660", "#9a866e", "#7a6854", "#a8947a"], hi: "#d6c2a0", gap: "#4a3c30",
    bank: "#33281f", water: ["#33281f", "#251c16", "#14100c"], glint: "#ffd58a", star: "#ffe7a8", moss: "#7a6a48",
  },
  timiminaloyan: {
    sky: ["#1a0808", "#4a1210", "#8a2a18", "#d0602a"], far: "#2a0c0a", farLit: "#5a1e14",
    meadow: ["#3a1a12", "#4a2216"], stones: ["#6a4a3e", "#7a584a", "#5c3e34", "#8a6656"], hi: "#b08a72", gap: "#3a2420",
    bank: "#24100c", water: ["#2a1010", "#1c0a0a", "#0e0505"], glint: "#ffb347", star: "#ffd58a", moss: "#5a3424",
  },
  teocoyocualoyan: {
    sky: ["#020806", "#061810", "#0c2a1a", "#16402a"], far: "#04120a", farLit: "#12301e",
    meadow: ["#0e2a1a", "#143622"], stones: ["#3a4a3e", "#46584a", "#324036", "#526656"], hi: "#86a08a", gap: "#1c2a20",
    bank: "#0a1a10", water: ["#0c1e16", "#08140e", "#030906"], glint: "#ffd23a", star: "#c8ffd0", moss: "#2f5a3a",
  },
  apochcalolca: {
    sky: ["#3c3a46", "#5a5866", "#7a7886", "#9a98a4"], far: "#4a4856", farLit: "#6a6876",
    meadow: ["#4e4c5a", "#5a5866"], stones: ["#6e6c7a", "#7a7886", "#64626e", "#86848e"], hi: "#a6a4b0", gap: "#4a4856",
    bank: "#3a3846", water: ["#36344a", "#2a283a", "#1c1a28"], glint: "#e8e6f0", star: "#ffffff", moss: "#5e6a5e",
  },
  chicunamictlan: {
    sky: ["#03020c", "#0a0824", "#18123e", "#2a1e58"], far: "#0c0a22", farLit: "#2a2458",
    meadow: ["#141236", "#1c1a44"], stones: ["#4a4670", "#56527e", "#403c62", "#625e8a"], hi: "#a29ed0", gap: "#22204a",
    bank: "#0e0c26", water: ["#16124a", "#0e0a32", "#06051a"], glint: "#ffe08a", star: "#ffe7a8", moss: "#2e2a5e",
  },
};


// ---------------------------------------------------------------- tools

const rgb = (color) => {
  const n = parseInt(color.slice(1, 7), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const mixRgb = (a, b, u) => a.map((v, i) => Math.round(v + (b[i] - v) * u));
const toHex = (c) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
// A color part of the way toward another.
export const shade = (color, other, u) => toHex(mixRgb(rgb(color), rgb(other), u));

// A rolling skyline as a function of x: one big swell and a rougher edge.
function hills(seed, { base, amp, period = 90, rough = 6, detail = 14 }) {
  const big = makeNoise(seed);
  const small = makeNoise(seed + 77);
  return (x) => base - amp * (big(x / period) + 1) / 2 - rough * (small(x / detail) + 1) / 2;
}

function fillHills(ctx, top, fill, bottom = H) {
  ctx.beginPath();
  ctx.moveTo(-4, bottom);
  for (let x = -4; x <= W + 4; x += 2) ctx.lineTo(x, top(x));
  ctx.lineTo(W + 4, bottom);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// A thin rim of light along a skyline, on the slopes that face `side`
// (1 = light from the east), dimmer elsewhere if `dim` is given.
function rimHills(ctx, top, lit, dim = null, side = 1) {
  ctx.lineCap = "round";
  ctx.lineWidth = 0.6;
  for (let x = -4; x < W + 4; x += 2) {
    const facing = (top(x + 2) - top(x)) * side;
    const color = facing > 0 ? lit : dim;
    if (!color) continue;
    ctx.strokeStyle = facing > 0 ? color : rgba(color, 0.55);
    ctx.beginPath();
    ctx.moveTo(x, top(x) + 0.3);
    ctx.lineTo(x + 2, top(x + 2) + 0.3);
    ctx.stroke();
  }
}

// Old helpers kept for anything that still imports them.
export function ditherSky(ctx, stops, top, bottom, width = W, height = H) {
  ctx.fillStyle = vgrad(ctx, top, bottom, stops.map((color, i) => [i / (stops.length - 1), color]));
  ctx.fillRect(0, 0, width, height);
}
export function skyline(rand, { base, amp, period = 90, rough = 6, detail = 14, from = 0, to = W }) {
  const top = hills(Math.floor(rand(1, 1e6)), { base, amp, period, rough, detail });
  const points = [];
  for (let x = from; x <= to; x += 2) points.push([x, top(x)]);
  return points;
}
export function fillSkyline(ctx, points, color, bottom = H) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], bottom);
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.lineTo(points.at(-1)[0], bottom);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
export function rimSkyline(ctx, points, lit, dim, side = 1) {
  ctx.lineWidth = 0.6;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1], [x1, y1] = points[i];
    const color = (y1 - y0) * side > 0 ? lit : dim;
    if (!color) continue;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
}

function stars(ctx, rand, count, maxY, colors) {
  for (let i = 0; i < count; i++) {
    const x = rand(0, W), y = maxY * rand() ** 1.3, alpha = rand(0.3, 1);
    const color = colors[i % colors.length];
    if (i % 37 === 0) {
      glow(ctx, x, y, 5, colors[0], 0.45 * alpha);
      ctx.strokeStyle = rgba(colors[0], 0.4 * alpha);
      ctx.lineWidth = 0.25;
      ctx.beginPath();
      ctx.moveTo(x - 2.2, y);
      ctx.lineTo(x + 2.2, y);
      ctx.moveTo(x, y - 2.2);
      ctx.lineTo(x, y + 2.2);
      ctx.stroke();
    }
    disc(ctx, rgba(color, alpha), x, y, i % 37 === 0 ? 0.55 : rand(0.18, 0.38));
  }
}

// Draws light: what's drawn adds to what is already there.
function lit(ctx, draw) {
  ctx.globalCompositeOperation = "lighter";
  draw();
  ctx.globalCompositeOperation = "source-over";
}

// A stroke along a list of points.
function strokePath(ctx, pts, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function fillPoly(ctx, fill, pts) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

// A dead tree: a tapering trunk flaring into roots, boughs that split and
// split again; `lean` bends it with the wind, `moss` hangs from the tips,
// `rim` catches light along the trunk's east edge.
function deadTree(ctx, rand, x, base, h, color, { lean = 0, moss = null, width = 3, rim = null } = {}) {
  const top = [x + lean * h * 0.4, base - h];
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - width * 1.7, base + 0.5);
  ctx.quadraticCurveTo(x - width * 0.7, base - 1.5, x - width * 0.55, base - h * 0.28);
  ctx.quadraticCurveTo(x - width * 0.35 + lean * h * 0.12, base - h * 0.72, top[0] - 0.5, top[1]);
  ctx.lineTo(top[0] + 0.5, top[1]);
  ctx.quadraticCurveTo(x + width * 0.4 + lean * h * 0.16, base - h * 0.72, x + width * 0.55, base - h * 0.28);
  ctx.quadraticCurveTo(x + width * 0.75, base - 1.5, x + width * 1.7, base + 0.5);
  ctx.closePath();
  ctx.fill();
  if (rim) strokePath(ctx, [[x + width * 0.6, base - 2], [x + width * 0.45 + lean * h * 0.14, base - h * 0.6], [top[0] + 0.4, top[1] + 2]], rim, 0.4);
  taper(ctx, color, x - width, base - 0.5, x - width - 2, base, x - width - 5, base + 1, 1.2, 0.3);
  taper(ctx, color, x + width, base - 0.5, x + width + 2, base, x + width + 4, base + 1, 1.2, 0.3);
  const branch = (bx, by, a, length, depth, w) => {
    const ex = bx + Math.cos(a) * length, ey = by + Math.sin(a) * length;
    const bend = rand(-0.25, 0.25);
    const cx = bx + Math.cos(a + bend) * length * 0.55, cy = by + Math.sin(a + bend) * length * 0.55;
    taper(ctx, color, bx, by, cx, cy, ex, ey, w, w * 0.55);
    if (moss && depth <= 2) {
      for (let k = 0; k < 2; k++) {
        const u = rand(0.3, 1);
        const mx = bx + (ex - bx) * u, my = by + (ey - by) * u;
        blade(ctx, rgba(moss, 0.75), mx, my, mx + rand(-1, 1), my + rand(4, 12), 0.7, rand(-0.5, 0.5));
      }
    }
    if (depth > 0) {
      const pull = lean * 0.5;
      branch(ex, ey, a - rand(0.25, 0.6) + pull, length * rand(0.6, 0.78), depth - 1, w * 0.6);
      branch(ex, ey, a + rand(0.25, 0.6) + pull, length * rand(0.6, 0.78), depth - 1, w * 0.6);
    }
  };
  const up = -Math.PI / 2 + lean;
  const w0 = Math.max(1, width * 0.7);
  branch(x + lean * h * 0.2, base - h * 0.55, up - 0.7, h * 0.32, 3, w0);
  branch(x + lean * h * 0.3, base - h * 0.72, up + 0.6, h * 0.3, 3, w0);
  branch(top[0], top[1], up, h * 0.22, 2, w0 * 0.8);
}

// A cluster of broad jungle leaves: dark at the back and bottom, lit at
// the top left, each a drooping blade.
function leafClump(ctx, rand, cx, cy, r, tones, hi) {
  const leaves = [];
  for (let i = 0; i < r * 2.4; i++) {
    const a = rand(0, tau), d = Math.sqrt(rand()) * r;
    const x = cx + Math.cos(a) * d * 1.3, y = cy + Math.sin(a) * d * 0.7;
    const light = clamp(0.5 - (y - cy) / (r * 1.4) - (x - cx) / (r * 3) + rand(-0.2, 0.2), 0, 1);
    leaves.push({ x, y, light, a: Math.PI / 2 + rand(-1.3, 1.3), length: rand(3.5, 7) });
  }
  leaves.sort((m, n) => m.light - n.light);
  for (const l of leaves) {
    const tone = l.light > 0.82 ? hi : tones[Math.min(tones.length - 1, Math.floor(l.light * tones.length))];
    leaf(ctx, tone, l.x, l.y, l.length, 1.5, l.a);
  }
}

// ---------------------------------------------------------------- skies

export function paintSky(ctx, id, p) {
  const rand = randomSeed(7000 + id.length * 31);
  ctx.fillStyle = vgrad(ctx, 0, 250, p.sky.map((color, i) => [i / (p.sky.length - 1), color]));
  ctx.fillRect(0, 0, W, H);
  if (id === "tepeme") {
    stars(ctx, rand, 220, 210, [p.star, "#9fe9dc", p.star]);
    // A thin veil of dust from the last clash, high up.
    for (let i = 0; i < 18; i++) glow(ctx, rand(0, W), rand(120, 190), rand(40, 90), "#8a4a58", 0.2, rand(3, 6));
  } else if (id === "iztepetl") {
    stars(ctx, rand, 300, 220, [p.star, "#9fe9dc", "#ffffff"]);
    // A violet river of stars, the mountain's own reflection thrown up.
    const river = (u) => 40 + u * 90 + Math.sin(u * 7) * 16;
    lit(ctx, () => {
      for (const [width, alpha, color] of [[40, 0.035, "#6a5fb0"], [20, 0.05, "#8a7ad0"], [8, 0.06, "#b9a6ff"]]) {
        const pts = [];
        for (let u = 0; u <= 1.001; u += 0.02) pts.push([u * W, river(u)]);
        strokePath(ctx, pts, rgba(color, alpha), width);
      }
      for (let i = 0; i < 1100; i++) {
        const u = rand();
        const y = river(u) + (rand() - 0.5) * 34 * (0.4 + Math.sin(u * 3.1));
        disc(ctx, rgba(["#b9a6ff", "#6a5fb0", "#d9c6ff"][i % 3], rand(0.08, 0.36)), u * W, y, rand(0.2, 0.5));
      }
    });
    // A thin old moon: one clean sliver (clipped to its disc, so the
    // shadow cut never shows outside it as a ring).
    glow(ctx, 76, 46, 24, "#b9a6ff", 0.3);
    ctx.save();
    ctx.beginPath();
    ctx.arc(78, 46, 9, 0, tau);
    ctx.clip();
    const moon = new Path2D();
    moon.arc(78, 46, 9, 0, tau);
    moon.arc(80.6, 44.2, 8.8, 0, tau);
    ctx.fillStyle = "#e6dcff";
    ctx.fill(moon, "evenodd");
    ctx.restore();
  } else if (id === "itzehecayan") {
    // (Its cold sun is in the far layer, low in the pass the arch frames.)
    // Long clouds raked west by the wind: a lit top, a shadowed belly.
    for (let i = 0; i < 30; i++) {
      const x = rand(-40, W), y = rand(24, 200), length = rand(40, 120);
      brush(ctx, "#ffffff66", x + 4, y, -length, rand(-1, 3), rand(1.6, 3), 0.6);
      brush(ctx, "#8ea2b655", x + 10, y + 2, -length * 0.8, rand(0, 3), rand(1, 2), 0.4);
    }
  } else if (id === "paniecatacoyan") {
    stars(ctx, rand, 60, 90, [p.star]);
    // The last of the sun, just under the hills.
    glow(ctx, 210, 252, 230, "#f4c890", 0.55, 76);
    // Long clouds, lit from beneath.
    for (let i = 0; i < 14; i++) {
      const x = rand(-60, W), y = rand(60, 200), length = rand(70, 180);
      brush(ctx, "#4a3a44aa", x, y, length, rand(-2, 2), rand(2, 4), -1);
      brush(ctx, "#f4c890aa", x + 8, y + 2.5, length * 0.85, rand(-1, 1), 0.9, 0.2);
    }
  } else if (id === "timiminaloyan") {
    stars(ctx, rand, 50, 70, [p.star]);
    // A huge red sun going down, cut by thin black clouds.
    glow(ctx, 176, 196, 130, "#ff8a3a", 0.55, 112);
    const sun = ctx.createRadialGradient(172, 184, 4, 176, 196, 48);
    sun.addColorStop(0, "#ffe2a0");
    sun.addColorStop(0.35, "#ffb35a");
    sun.addColorStop(0.75, "#ff7a32");
    sun.addColorStop(1, "#e8562a");
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(176, 196, 48, 0, tau);
    ctx.fill();
    for (const [y, x, length] of [[170, 110, 120], [182, 150, 90], [204, 90, 170], [214, 180, 70], [150, 200, 60]]) {
      brush(ctx, "#4a1210", x, y, length, rand(-1, 1), 1.6, 0.4);
      strokePath(ctx, [[x + 4, y + 1.4], [x + 4 + length * 0.6, y + 1.2]], rgba("#ffb35a", 0.75), 0.5);
    }
    // Zopilotes far off, riding the heat.
    for (const [x, y] of [[300, 90], [318, 84], [96, 120]]) {
      ctx.strokeStyle = "#2a0a08";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 4.5, y + 1.6);
      ctx.quadraticCurveTo(x - 2, y - 1.2, x, y);
      ctx.quadraticCurveTo(x + 2, y - 1.2, x + 4.5, y + 1.6);
      ctx.stroke();
    }
  } else if (id === "teocoyocualoyan") {
    stars(ctx, rand, 120, 200, [p.star, "#d8ff7a"]);
    // The moon, seen through the opening in the canopy over the temple.
    glow(ctx, 186, 62, 80, "#5aa888", 0.22, 80);
    glow(ctx, 186, 62, 26, "#d8f4e4", 0.4, 26);
    disc(ctx, "#eef8ec", 186, 62, 8.5);
    disc(ctx, rgba("#b4ccbc", 0.55), 183.6, 60.2, 2.2, 1.8);
    disc(ctx, rgba("#b4ccbc", 0.45), 188.8, 64.6, 1.6, 1.3);
    disc(ctx, rgba("#b4ccbc", 0.4), 184.8, 65.4, 1, 0.8);
  } else if (id === "apochcalolca") {
    // Fog lying in long banks, one over the other.
    for (let i = 0; i < 40; i++) {
      const alpha = rand(0.06, 0.16), color = i % 2 ? "#b8b6c4" : "#d0cfd8";
      const x = rand(-60, W), y = rand(20, 240), w = rand(60, 200), h = rand(2, 7);
      glow(ctx, x + w / 2, y + h / 2, w * 0.6, color, alpha * 2.2, h * 1.6);
    }
  } else if (id === "chicunamictlan") {
    stars(ctx, rand, 360, 230, [p.star, "#9fe9dc", "#d9c6ff", "#ffffff"]);
    // Where the nine rivers of the sky meet (levelWorld turns them; see
    // paintSpiral).
    glow(ctx, SPIRAL.x, SPIRAL.y, 30, "#fff6d8", 0.6, 12);
    disc(ctx, "#fff6d8", SPIRAL.x, SPIRAL.y, 5, 3);
  }
}

// The nine rivers of the sky come together over Chiconauhmictlan among dust
// clouds lit by their meeting, brighter and finer the nearer they come to
// the middle. Painted flat, as if from straight below, `radius` round:
// levelWorld turns it slowly (so the rivers flow inward) and tips it back
// by `tilt` over (x, y) on the sky.
export const SPIRAL = { x: 210, y: 96, radius: 272, tilt: 0.2625 };
export function paintSpiral(ctx) {
  const rand = randomSeed(9090);
  const { radius } = SPIRAL;
  ctx.translate(radius, radius);
  for (let i = 0; i < 46; i++) {
    const a = rand(0, tau), r = rand(20, 150) * 1.45, size = rand(30, 70);
    glow(ctx, Math.cos(a) * r, Math.sin(a) * r, size, i % 2 ? "#3a2e7a" : "#1e4a5a", 0.22, size * 0.75);
  }
  lit(ctx, () => {
    for (let k = 0; k < 9; k++) {
      const color = ["#7ff5e0", "#b9a6ff", "#ffe08a"][k % 3];
      const at = (u) => {
        const a = k * (tau / 9) + u * 4.2, r = (160 * (1 - u) + 6) * 1.6;
        return [Math.cos(a) * r, Math.sin(a) * r];
      };
      for (let s = 0; s < 12; s++) {
        const pts = [];
        for (let u = s / 12; u <= (s + 1) / 12 + 0.001; u += 0.004) pts.push(at(u));
        const u = (s + 0.5) / 12;
        strokePath(ctx, pts, rgba(color, 0.04 + u * 0.12), 6);
        strokePath(ctx, pts, rgba(color, 0.1 + u * 0.4), 1.5);
        strokePath(ctx, pts, rgba("#ffffff", 0.08 + u * 0.4), 0.45);
      }
    }
  });
}

// ---------------------------------------------------------------- far

// Itztepetl: one great mountain of black glass, faceted like a knapped
// blade. Its facets hold reflected stars.
function obsidianMountain(ctx, rand, cx, peak, base, half) {
  const tones = ["#07060e", "#0d0b19", "#141126", "#1c1836", "#262146", "#322b5c", "#40387a"];
  const h = base - peak;
  // A broken blade of a mountain: a shouldered west slope, the summit, a
  // second, lower tooth just east of it, and a long stepped east flank.
  const shape = [
    [-1.04, 1.02], [-0.9, 0.9], [-0.82, 0.86], [-0.74, 0.72], [-0.62, 0.66], [-0.55, 0.52], [-0.44, 0.47], [-0.36, 0.34],
    [-0.26, 0.27], [-0.2, 0.17], [-0.13, 0.15], [-0.07, 0.05], [0, 0], [0.05, 0.06], [0.1, 0.16], [0.15, 0.2],
    [0.2, 0.13], [0.24, 0.1], [0.29, 0.19], [0.36, 0.3], [0.46, 0.36], [0.56, 0.5], [0.66, 0.55], [0.76, 0.68],
    [0.86, 0.74], [0.98, 0.88], [1.12, 1.02],
  ];
  const outline = shape.map(([u, v], i) => [cx + u * half + (i % 3 ? rand(-1.5, 1.5) : 0), peak + v * h]);
  const path = new Path2D();
  outline.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  ctx.fillStyle = tones[1];
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  // Facets fan from a tip to the foot, darker on the west, lit on the east,
  // each broken once across. The second tooth is fanned first, behind.
  const fan = (tx, ty, from, to, n, lift) => {
    const ridges = Array.from({ length: n + 1 }, (_, i) => {
      const bx = from + ((to - from) * i) / n + rand(-5, 5);
      const mid = [tx + (bx - tx) * 0.45 + rand(-7, 7), ty + (base - ty) * rand(0.38, 0.52)];
      return { mid, foot: [bx, base + 4] };
    });
    const at = (r, f) => {
      const [mx, my] = r.mid;
      if (f < 0.5) return [tx + (mx - tx) * f * 2, ty + (my - ty) * f * 2];
      const u = (f - 0.5) * 2;
      return [mx + (r.foot[0] - mx) * u, my + (r.foot[1] - my) * u];
    };
    for (let i = 0; i < n; i++) {
      const a = ridges[i], b = ridges[i + 1];
      const east = (a.foot[0] - (cx - half)) / (half * 2.2);
      const light = clamp(Math.round(east * 4.4) + (i % 2) + lift, 0, 5);
      // Each facet shades from its tip down, like polished glass.
      fillPoly(ctx, vgrad(ctx, ty, base, [[0, tones[Math.min(6, light + 1)]], [0.6, tones[light]], [1, tones[Math.max(0, light - 1)]]]),
        [[tx, ty], a.mid, a.foot, b.foot, b.mid]);
      const f1 = rand(0.4, 0.75);
      const f2 = clamp(f1 + rand(-0.15, 0.15), 0.3, 0.85);
      const [ax, ay] = at(a, f1);
      const [bx2, by2] = at(b, f2);
      fillPoly(ctx, tones[clamp(light + (i % 3 ? -1 : 1), 0, 6)], [[ax, ay], ...(f1 < 0.5 ? [a.mid] : []), a.foot, b.foot,
        ...(f2 < 0.5 ? [b.mid] : []), [bx2, by2]]);
      strokePath(ctx, [[ax, ay], [bx2, by2]], tones[clamp(light + 2, 0, 6)], 0.6);
      // Conchoidal ripples, the mark of knapped glass.
      if (i % 3 === 1) {
        const [rx, ry] = at(a, rand(0.55, 0.8));
        ctx.strokeStyle = rgba(tones[clamp(light + 2, 0, 6)], 0.8);
        ctx.lineWidth = 0.4;
        for (let k = 1; k <= 3; k++) {
          ctx.beginPath();
          ctx.ellipse(rx + 6, ry + 6 + k * 3, k * 4, k * 3, 0, -Math.PI / 2 - 0.8, -Math.PI / 2 + 0.8);
          ctx.stroke();
        }
      }
      // Stars held in the glass.
      if (light >= 3) {
        for (let k = 0; k < 6; k++) {
          const [sx, sy] = at(rand() < 0.5 ? a : b, rand(0.2, 0.95));
          const x = sx + rand(1, 8), y = sy + rand(-2, 6), alpha = rand(0.4, 0.9);
          glow(ctx, x, y, 2.2, "#b9a6ff", 0.35 * alpha);
          disc(ctx, rgba(k % 3 ? "#d9c6ff" : "#ffffff", alpha), x, y, 0.3);
        }
      }
    }
    // Glints down the ridge lines, brightest near the tip, on the lit side.
    for (let i = 1; i < n; i++) {
      const isLit = ridges[i].foot[0] > cx - half * 0.2;
      const reach = rand(0.2, 0.55);
      const [x0, y0] = at(ridges[i], 0.03), [x1, y1] = at(ridges[i], reach);
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, isLit ? "#b0a6f0" : "#4a4486");
      g.addColorStop(1, rgba(isLit ? "#8a80d8" : "#3a3466", 0));
      strokePath(ctx, [[x0, y0], at(ridges[i], reach / 2), [x1, y1]], g, 0.6);
    }
  };
  const tooth = outline[17];
  fan(tooth[0], tooth[1], cx - half * 0.1, cx + half * 1.15, 6, 1);
  fan(cx, peak, cx - half * 1.1, cx + half * 0.9, 10, 0);
  ctx.restore();
  // A rim of starlight on everything facing east, shadow on the west edge.
  for (let i = 1; i < outline.length; i++) {
    const [x0, y0] = outline[i - 1], [x1, y1] = outline[i];
    strokePath(ctx, [[x0, y0], [x1, y1]], y1 > y0 ? "#6a62a8" : "#1a1630", 0.6);
  }
  glow(ctx, cx, peak + 1, 5, "#d9c6ff", 0.6);
  disc(ctx, "#ffffff", cx, peak + 0.6, 0.5);
  glow(ctx, tooth[0], tooth[1], 3, "#d9c6ff", 0.5);
}

// A lesser obsidian spire: a dark west face, a lit east face, a glint
// running down the edge and a fracture across.
function spire(ctx, rand, x, base, h, w) {
  const tip = [x + rand(-2, 2), base - h];
  fillPoly(ctx, vgrad(ctx, base - h, base, [[0, "#14122a"], [1, "#0b0a16"]]), [[x - w, base], tip, [x + w * 0.2, base]]);
  fillPoly(ctx, vgrad(ctx, base - h, base, [[0, "#3a3466"], [1, "#1c1a34"]]), [tip, [x + w * 0.7, base], [x + w * 0.2, base]]);
  const f = rand(0.35, 0.7);
  fillPoly(ctx, "#2e2a52", [[tip[0] + (x + w * 0.7 - tip[0]) * f, tip[1] + h * f], [x + w * 0.7, base], [x + w * 0.35, base],
    [tip[0] + (x + w * 0.2 - tip[0]) * f, tip[1] + h * f]]);
  const end = [tip[0] + (x + w * 0.2 - tip[0]) * 0.5, tip[1] + h * 0.5];
  const g = ctx.createLinearGradient(tip[0], tip[1], end[0], end[1]);
  g.addColorStop(0, "#d9c6ff");
  g.addColorStop(1, "rgba(185,166,255,0)");
  strokePath(ctx, [tip, end], g, 0.6);
  glow(ctx, tip[0], tip[1], 3, "#d9c6ff", 0.6);
}

// The poles and long sagging lines where the dead hang like flags. The
// painter and the flags agree on where each line runs.
export const FLAG_POLES = [52, 214, 376, 538, 700];
const POLE_TOP = 150;
export function flagLineY(x, low = 0) {
  const i = clamp(FLAG_POLES.findIndex((px) => px > x) - 1, 0, FLAG_POLES.length - 2);
  const a = FLAG_POLES[i];
  const b = FLAG_POLES[i + 1];
  const u = clamp((x - a) / (b - a), 0, 1);
  return POLE_TOP + 4 + low * 18 + 4 * u * (1 - u) * (16 + low * 4);
}

// The mesas of Temiminaloyan: stepped, banded, rimmed with sunset. The
// archers stand on the tops (levelWorld draws them).
export const MESAS = [
  { x: 4, w: 132, h: 86 }, { x: 186, w: 100, h: 54 }, { x: 318, w: 186, h: 104 }, { x: 560, w: 70, h: 40 },
];
const MESA_FOOT = 246;
// Sheer cliffs on top, a skirt of scree below, banded rock, gullies, the
// face toward the sun lit and the far face in shadow.
function mesa(ctx, rand, { x, w, h }, p) {
  const top = MESA_FOOT - h;
  const cx = x + w / 2;
  const wobble = makeNoise(Math.round(x * 7 + 3)), wobble2 = makeNoise(Math.round(x * 7 + 5)), bands = makeNoise(Math.round(x * 7 + 9));
  const sun = cx < 176 ? 1 : -1;
  const left = [], right = [];
  for (let y = top; y <= MESA_FOOT; y += 1) {
    const u = (y - top) / h;
    const skirt = u < 0.58 ? 0 : ((u - 0.58) / 0.42) ** 1.6 * w * 0.32;
    const cap = u < 0.05 ? 3 - u * 60 : 0;
    left.push([cx - w / 2 + wobble((y - top) / 7) * 2.5 - skirt + cap, y]);
    right.push([cx + w / 2 + wobble2((y - top) / 9) * 2.5 + skirt - cap, y]);
  }
  const outline = new Path2D();
  [...left, ...right.slice().reverse()].forEach(([px, py], i) => (i ? outline.lineTo(px, py) : outline.moveTo(px, py)));
  outline.closePath();
  // Banded rock, the bands soft-edged.
  const rock = ctx.createLinearGradient(0, top, 0, MESA_FOOT);
  for (let y = top; y <= MESA_FOOT; y += 3) {
    const band = (bands((y - top) / 5) + 1) / 2;
    rock.addColorStop((y - top) / h, band > 0.62 ? "#3a1410" : band < 0.3 ? "#200807" : p.far);
  }
  ctx.fillStyle = rock;
  ctx.fill(outline);
  ctx.save();
  ctx.clip(outline);
  // The face toward the sun glows; the far face falls into shadow.
  const litEdge = sun > 0 ? right : left, darkEdge = sun > 0 ? left : right;
  strokePath(ctx, litEdge, vgrad(ctx, top, MESA_FOOT, [[0, rgba("#d0602a", 0.55)], [0.6, rgba("#8a2a18", 0.45)], [1, rgba("#5a1e14", 0.3)]]), 9);
  strokePath(ctx, darkEdge, rgba("#120303", 0.5), 14);
  // Gullies down the cliff.
  for (let k = 0; k < w / 16; k++) {
    let gx = cx + rand(-w * 0.4, w * 0.4);
    const pts = [];
    for (let y = top + rand(3, 10); y < MESA_FOOT - h * 0.42; y += 2) {
      gx += rand(-0.6, 0.6);
      pts.push([gx, y]);
    }
    if (pts.length > 1) strokePath(ctx, pts, rgba("#160505", 0.8), 0.9);
  }
  ctx.restore();
  strokePath(ctx, litEdge.slice(0, Math.round(h * 0.6)), "#d0602a", 0.7);
  // Boulders on the skirt.
  for (let k = 0; k < w / 5; k++) {
    const i = Math.floor(rand(h * 0.62, h - 1));
    const bx = rand(left[i][0] + 2, right[i][0] - 2), by = left[i][1];
    const r = rand(1, 3);
    disc(ctx, k % 3 ? p.far : "#3a1410", bx, by, r, r * 0.45);
    disc(ctx, rgba("#8a2a18", 0.8), bx - r * 0.2, by - r * 0.25, r * 0.45, r * 0.18);
  }
  // The top catches the last of the sun.
  strokePath(ctx, [[left[0][0] + 1, top + 0.4], [right[0][0] - 1, top + 0.4]], "#ff8a3a", 0.9);
  strokePath(ctx, [[left[1][0] + 1, top + 1.3], [right[1][0] - 1, top + 1.3]], rgba("#d0602a", 0.7), 0.7);
}

// The meeting place of the dead at Chiconauhmictlan: a still lake at the
// very bottom of Mictlan (levelWorld lifts the dead up off it). All round
// it rise the eight levels the dead come down through, one above another
// into the dark, the first and furthest at the top: each one its own world
// in its own light, with the very things that stand in it, painted by the
// same hands as the level itself, only far off. They bow upward away from
// `bowl` (under the middle of the sky), the way rings above you do.
export const LAKE = { foot: 228, bowl: 200 };

// Each level is painted flat, its ledge along row LEDGE of a strip STRIP
// rows deep, then bent up into its ring on the far layer. LEDGES: where
// each ledge runs under the middle of the sky, the first level first.
const LEDGE = 72;
const STRIP = 172;
const LEDGES = [116, 127, 139, 152, 166, 181, 197, 214];

// Draws a level's own painter, made at its own size about (ox, oy), at
// (x, y) on a ledge, `k` times as big.
function placed(g, x, y, k, ox, oy, draw) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.translate(-ox, -oy);
  draw();
  g.restore();
}

// The light of a level's own sky behind its ledge: a horizon in its colors,
// hottest about each of `spots` ([x, radius, alpha, color]), kept low so it
// doesn't wash over the levels above.
function levelLight(g, [low, high], alpha, spots = []) {
  g.fillStyle = vgrad(g, LEDGE - 30, LEDGE + 2, [[0, rgba(high, 0)], [0.55, rgba(high, alpha * 0.3)], [1, rgba(low, alpha)]]);
  g.fillRect(-4, LEDGE - 30, W + 8, 32);
  for (const [x, r, a, color = low] of spots) glow(g, x, LEDGE - 4, r, color, a, Math.min(r * 0.55, 16));
}

// A skyline for paintRange along a ledge: summits `peak` high and saddles
// `valley` high by turns, every `step`, lower wherever `low(x)` says.
function summits(rand, edge, { step, peak, valley, low = () => 1 }) {
  const pts = [];
  for (let x = -30, n = 0; x < W + 40; x += rand(...step), n++) pts.push([x, edge(x) - (n % 2 ? rand(...valley) : rand(...peak)) * low(x)]);
  return pts;
}
const crestAt = (pts, x) => {
  const i = clamp(pts.findIndex(([px]) => px > x), 1, pts.length - 1);
  const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
  return y0 + (y1 - y0) * clamp((x - x0) / (x1 - x0), 0, 1);
};

// Apanohuayan, the first level: its teal range with snow on the summits,
// the waterfall of light where the last of the sky's rivers comes down
// (right under their meeting), and its river running along the ledge and
// spilling over where the waterfall meets it.
const FALLS = 206;
function apanohuayanTier(g, rand, tier) {
  const { edge } = tier;
  levelLight(g, ["#2c6d76", "#1b4c66"], 0.5, [[FALLS, 46, 0.3, "#7cc4bc"]]);
  const notch = (x) => 0.72 + 0.28 * clamp(Math.abs(x - FALLS) / 30, 0, 1);
  const back = summits(rand, edge, { step: [15, 24], peak: [18, 32], valley: [8, 14], low: notch });
  paintRange(g, back, {
    seed: 4101, bottom: LEDGE + 8, rough: 1.4, body: "#2a4c66", foot: "#3a6f7c", shade: "#0f2238", shadeAlpha: 0.42,
    rim: "#a8f0e4", rimAlpha: 0.6, fog: "#4a8a90", haze: 0.55, snow: LEDGE - 19,
  });
  // Where the waterfall comes down (apanohuayanLights pours it).
  tier.fallTop = crestAt(back, FALLS) + 1;
  paintRange(g, summits(rand, edge, { step: [12, 20], peak: [7, 13], valley: [3, 6], low: notch }), {
    seed: 4207, bottom: LEDGE + 8, rough: 1, body: "#183650", foot: "#285867", shade: "#0b1a2c", shadeAlpha: 0.38,
    rim: "#86e0d4", rimAlpha: 0.4, fog: "#3c7a82", haze: 0.6,
  });
}
function apanohuayanLights(g, rand, { edge, fallTop }) {
  g.globalCompositeOperation = "lighter";
  // The river along the ledge, catching the sky.
  for (let x = rand(0, 12); x < W; x += rand(8, 22)) {
    const length = rand(3, 9);
    strokePath(g, [[x, edge(x) + 0.3], [x + length, edge(x + length) + 0.3]], rgba("#7ff5e0", 0.35), 0.4);
  }
  // The waterfall: a veil of light down the cleft, streaked, breaking
  // into spray where it meets the river, which spills on over the ledge
  // and down into the mist.
  const y0 = edge(FALLS), y1 = LEDGE + 24;
  glow(g, FALLS, (fallTop + y0) / 2, 9, "#7ff5e0", 0.3, (y0 - fallTop) * 0.7 + 4);
  const veil = [[FALLS - 0.8, fallTop], [FALLS + 0.8, fallTop], [FALLS + 2.2, y0], [FALLS - 2, y0]];
  fillPoly(g, vgrad(g, fallTop, y0, [[0, rgba("#d4fff6", 0.55)], [0.5, rgba("#9fe9dc", 0.45)], [1, rgba("#7ff5e0", 0.6)]]), veil);
  for (const dx of [-1.2, -0.4, 0.3, 1.1]) {
    strokePath(g, [[FALLS + dx * 0.6, fallTop + rand(0, 2)], [FALLS + dx * 1.5, y0 - rand(0, 1.5)]], rgba("#ffffff", rand(0.35, 0.7)), 0.22);
  }
  glow(g, FALLS, fallTop + 0.6, 2.4, "#ffffff", 0.6);
  glow(g, FALLS + 0.5, y0 - 0.5, 12, "#9fe9dc", 0.45, 4);
  glow(g, FALLS, y0 - 1, 4, "#ffffff", 0.45, 2);
  const spill = [];
  for (let y = y0 - 1; y <= y1; y += 1) spill.push([FALLS + (y - y0) * 0.04 + Math.sin(y * 0.6) * 0.25, y]);
  for (const [width, alpha] of [[5, 0.05], [2.4, 0.1], [1, 0.26], [0.4, 0.55]]) {
    strokePath(g, spill, vgrad(g, y0, y1, [[0, rgba("#9fe9dc", alpha)], [1, rgba("#9fe9dc", 0)]]), width);
  }
  glow(g, FALLS, y0, 8, "#9fe9dc", 0.35, 2.5);
  g.globalCompositeOperation = "source-over";
  // The dead crossing on their dogs, each holding up a candle: a dog's head
  // low on the river, a pale rider on its back, a wake spreading behind.
  for (const [n, x] of [58, 112, 290, 372, 446, 540, 612].entries()) {
    const y = edge(x) + 0.1, dir = n % 3 ? 1 : -1;
    strokePath(g, [[x - dir * 1.2, y + 0.2], [x - dir * 6, y - 0.4]], rgba("#7ff5e0", 0.4), 0.3);
    strokePath(g, [[x - dir * 1.2, y + 0.2], [x - dir * 5.6, y + 1.1]], rgba("#7ff5e0", 0.3), 0.3);
    disc(g, "#0c1a26", x + dir * 1.3, y - 0.35, 0.95, 0.65);
    leaf(g, "#0c1a26", x + dir * 1.1, y - 0.8, 1.3, 0.35, -Math.PI / 2 - dir * 0.35);
    disc(g, "#0c1a26", x - dir * 0.2, y + 0.1, 1.4, 0.5);
    disc(g, rgba("#cfe8f4", 0.9), x - dir * 0.3, y - 1.4, 0.65, 1.2);
    disc(g, rgba("#eef8fc", 0.95), x - dir * 0.2, y - 2.95, 0.55);
    g.globalCompositeOperation = "lighter";
    glow(g, x + dir * 0.6, y - 3.3, 4, "#ffcc80", 0.6);
    disc(g, "#fff2c8", x + dir * 0.65, y - 3.4, 0.3);
    g.globalCompositeOperation = "source-over";
  }
}

// Tepeme Monamictiyan: its two mountains thrown together over the pass,
// the sunset burning low in the gap between their feet (no sun: each
// level's own sky is hidden behind the one above it), dust and broken rock
// bursting from where they meet, low dusty hills either side.
const PASS_X = 132;
function tepemeTier(g, rand, { edge }) {
  levelLight(g, ["#8a4a58", "#52304e"], 0.5, [[PASS_X, 44, 0.5, "#f0a070"]]);
  const low = hills(Math.floor(rand(1, 1e6)), { base: LEDGE + 1, amp: 7, period: 26, rough: 2, detail: 7 });
  fillHills(g, low, "#2a1838", STRIP);
  rimHills(g, low, rgba("#8a6a9a", 0.7));
  clashingPair(g, rand, PASS_X, edge(PASS_X) + 1, 50, -1);
}

// The two mountains of Tepeme Monamictiyan at the moment they strike over
// their pass: each with its own summit, leaning in until their inner faces
// meet halfway up, a notch of sky between their tops and the pass burning
// with the sunset in the gap under where they meet. Knapped faces, the faces
// toward the pass washed warm (strongest low down), moonlit crests, scars
// where they've ground together, and the blow bursting from where they
// strike. `h` is the taller one's height, `tall` its side.
function clashingPair(g, rand, cx, foot, h, tall) {
  const hit = [cx, foot - h * 0.5];
  glow(g, cx, foot - h * 0.2, h * 0.5, "#f0a070", 0.45, h * 0.3);
  glow(g, cx, foot - h * 0.12, h * 0.16, "#ffd8b0", 0.7, h * 0.22);
  for (const side of [-1, 1]) {
    const height = side === tall ? h : h * 0.86;
    const seamFoot = cx + side * h * 0.11;
    const summit = [cx + side * h * 0.2, foot - height];
    const out = cx + side * h * 1.5;
    const ridge = [];
    for (let u = 0; u <= 1.0001; u += 1 / 12) {
      const inner = u > 0 && u < 1;
      ridge.push([out + (summit[0] - out) * u + (inner ? rand(-0.4, 0.4) : 0), foot - height * u ** 1.5 + (inner ? rand(-0.7, 0.7) : 0)]);
    }
    // The inner face: down from the summit to where it strikes the other,
    // then back out to its foot at the pass.
    const seam = [];
    for (let v = 1 / 5; v < 0.99; v += 1 / 5) {
      seam.push([lerp(summit[0], hit[0] + side * 0.3, v) + side * rand(-0.3, 0.5), lerp(summit[1], hit[1], v)]);
    }
    seam.push([hit[0] + side * 0.3, hit[1]]);
    for (let v = 1 / 4; v < 0.99; v += 1 / 4) {
      seam.push([lerp(hit[0] + side * 0.3, seamFoot, v) + side * rand(0, 0.5), lerp(hit[1], foot, v)]);
    }
    const outline = [[out, foot + 1], ...ridge, ...seam, [seamFoot, foot + 1]];
    const path = new Path2D();
    outline.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    g.fillStyle = hgrad(g, out, cx, [[0, "#140b1c"], [0.55, "#21142c"], [1, "#3c2648"]]);
    g.fill(path);
    g.save();
    g.clip(path);
    // The pass's light on the face toward it, strongest low down.
    const reach = h * 0.75, x0 = Math.min(seamFoot, seamFoot + side * reach);
    g.fillStyle = hgrad(g, seamFoot, seamFoot + side * reach,
      [[0, rgba("#f0a070", 0.9)], [0.18, rgba("#c87060", 0.6)], [0.5, rgba("#6e3a50", 0.32)], [1, rgba("#4a2a4a", 0)]]);
    g.fillRect(x0, foot - height - 2, reach, height + 4);
    g.fillStyle = vgrad(g, foot - height, foot, [[0, rgba("#140b1c", 0.78)], [0.6, rgba("#140b1c", 0.22)], [1, rgba("#140b1c", 0)]]);
    g.fillRect(Math.min(out, cx) - 2, foot - height - 2, Math.abs(out - cx) + 4, height + 4);
    // Knapped spurs running down from the crest, each with its shadow side.
    for (let k = 2; k < 11; k += 2) {
      let [x, y] = ridge[k];
      const pts = [[x, y]];
      while (y < foot + 1) {
        y += rand(1.4, 2.6);
        x += -side * rand(0.3, 1.1);
        pts.push([x, y]);
      }
      const w = rand(1.6, 3.4);
      fillPoly(g, rgba("#0c0614", 0.55), [...pts, ...pts.slice().reverse().map(([px, py], i) => [px - side * w * (0.3 + (i / pts.length) * 0.7), py])]);
      strokePath(g, pts.map(([px, py]) => [px + side * 0.3, py]), rgba("#5a3a66", 0.55), 0.35);
    }
    // Cracks run out from where they strike, and scars along the face
    // where they've ground together before.
    for (let k = 0; k < 4; k++) {
      let [x, y] = hit;
      const pts = [[x + side * 0.4, y]];
      const a = (side > 0 ? 0 : Math.PI) + rand(-1.1, 1.1);
      for (let j = 0; j < 4; j++) {
        x += Math.cos(a) * rand(1.4, 2.6) * (side > 0 ? 1 : 1);
        y += Math.sin(a) * rand(1.4, 2.6) + rand(-0.6, 0.6);
        pts.push([x, y]);
      }
      strokePath(g, pts, rgba(k % 2 ? "#ffb880" : "#f0a070", 0.75), 0.3);
    }
    for (let k = 0; k < 6; k++) {
      const v = rand(0.1, 0.95), [sx, sy] = seam[Math.floor(v * (seam.length - 1))];
      strokePath(g, [[sx + side * 0.6, sy], [sx + side * rand(1.6, 3.2), sy + rand(-0.5, 0.5)]], rgba(k % 3 ? "#8a4a5a" : "#f0a070", 0.7), 0.3);
    }
    g.restore();
    strokePath(g, ridge, "#8a6a9a", 0.5);
    const rim = vgrad(g, summit[1], foot, [[0, "#ffd8b0"], [0.5, "#f0a070"], [1, rgba("#f0a070", 0.5)]]);
    strokePath(g, [summit, ...seam, [seamFoot, foot]], rgba("#f0a070", 0.18), 2);
    strokePath(g, [summit, ...seam, [seamFoot, foot]], rim, 0.5);
    glow(g, summit[0], summit[1] + 0.4, 1.6, "#ffe8d0", 0.8);
  }
  glow(g, cx, foot - 1, h * 0.45, "#c87060", 0.3, 3);
  // The blow: its flash, dust bursting out both ways from where they
  // strike and rolling down their faces, rock knocked loose and flying,
  // sparks.
  const [hx, hy] = hit;
  for (let k = 0; k < 20; k++) {
    const side = k % 2 ? 1 : -1, d = rand(1.5, h * 0.4);
    glow(g, hx + side * d, hy + d * rand(-0.5, 0.6), rand(2.4, 5.6), k % 3 ? "#9a7a8e" : "#c8a0a0", rand(0.3, 0.48));
  }
  glow(g, hx, hy, 10, "#ffd8b0", 0.65);
  for (let k = 0; k < 16; k++) {
    const side = k % 2 ? 1 : -1, a = rand(-1.3, 0.5), d = rand(3, 14);
    const rx = hx + side * Math.cos(a) * d, ry = hy + Math.sin(a) * d * 0.8;
    fillPoly(g, "#1a1022", [[rx - 0.7, ry], [rx + 0.2, ry - 0.8], [rx + 0.8, ry + 0.2], [rx - 0.1, ry + 0.7]]);
    strokePath(g, [[rx - 0.45, ry - 0.3], [rx + 0.3, ry - 0.65]], "#f0a070", 0.25);
  }
  g.globalCompositeOperation = "lighter";
  for (let k = 0; k < 18; k++) {
    const side = k % 2 ? 1 : -1, a = rand(-1.4, 0.9), d = rand(2, 11);
    const sx = hx + side * Math.cos(a) * d, sy = hy + Math.sin(a) * d * 0.8;
    strokePath(g, [[sx, sy], [sx + side * Math.cos(a) * 1.4, sy + Math.sin(a) * 1.1]], rgba("#ffe2b8", 0.85), 0.25);
  }
  glow(g, hx, hy, 3, "#ffffff", 0.75);
  g.globalCompositeOperation = "source-over";
}

// Itztepetl: its mountain of knapped black glass with smoke at its
// summit, among spires of obsidian, under its old moon.
function itztepetlTier(g, rand, { edge }) {
  levelLight(g, ["#352e5e", "#1d1a3e"], 0.55, [[262, 54, 0.3, "#6a5fb0"]]);
  const SPIRES = [[16, 16, 2.6], [34, 11, 2], [152, 13, 2.4], [178, 21, 3.2], [204, 11, 2.2], [322, 19, 3.2], [348, 13, 2.4],
    [404, 25, 3.8], [430, 15, 2.6], [486, 29, 4], [516, 18, 3], [560, 23, 3.4], [604, 14, 2.6], [646, 20, 3]];
  for (const [x, h, w] of SPIRES) spire(g, rand, x, edge(x) + 2, h, w);
  placed(g, 262, edge(262) + 1.5, 0.2, 0, 0, () => obsidianMountain(g, rand, 0, -194, 0, 150));
  // Its smoke, curling up and away east.
  for (let k = 0; k < 7; k++) {
    glow(g, 262 + k * 2.6 + k * k * 0.25, edge(262) - 38 - k * 3.6, 1.6 + k * 1.1, k % 2 ? "#4a4486" : "#5a5488", 0.3 - k * 0.03, 1.2 + k * 0.8);
  }
  const front = hills(Math.floor(rand(1, 1e6)), { base: LEDGE + 1.5, amp: 3, period: 22, rough: 1.2, detail: 6 });
  fillHills(g, front, "#0b0a16", STRIP);
  rimHills(g, front, "#3a3466");
  // The glass field glints all along the ledge.
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 50; i++) {
    const x = rand(0, W);
    disc(g, rgba(i % 3 ? "#b9a6ff" : "#ffffff", rand(0.35, 0.6)), x, edge(x) + rand(-0.4, 1.2), rand(0.15, 0.32));
  }
  g.globalCompositeOperation = "source-over";
}

// Itzehecayan: its range of dark rock knapped into knife-edged peaks, snow
// on their caps streaming west off every summit, the arch the wind wore
// through and its towers, dead trees bent west, and the wind of knives
// itself carrying blades of obsidian along the ledge. Its small cold sun is
// hidden by the level above; only its pale light is here.
function itzehecayanTier(g, rand, { edge }) {
  levelLight(g, ["#a2b4c6", "#6a7f98"], 0.45, [[300, 40, 0.3, "#ffffff"]]);
  const range = summits(rand, edge, { step: [7, 13], peak: [13, 25], valley: [6, 11] });
  paintRange(g, range, {
    seed: 4404, bottom: LEDGE + 8, rough: 1.6, body: "#5e7290", foot: "#4a5c74", shade: "#26324a", shadeAlpha: 0.55,
    rim: "#ffffff", rimAlpha: 0.8, fog: "#a2b4c6", haze: 0.35, snow: LEDGE - 16,
  });
  for (const [x, y] of range) {
    if (y > LEDGE - 8) continue;
    brush(g, "#ffffff66", x, y, -rand(8, 20), rand(-1.6, 0.4), 0.6, 0.2);
    brush(g, "#ffffff33", x - 2, y + 1, -rand(14, 28), rand(-1, 1), 0.4, 0.3);
  }
  const mid = hills(Math.floor(rand(1, 1e6)), { base: LEDGE + 1, amp: 5, period: 24, rough: 1.5, detail: 7 });
  fillHills(g, mid, vgrad(g, LEDGE - 6, LEDGE + 2, [[0, "#7a8ea2"], [1, "#6a7e92"]]), STRIP);
  rimHills(g, mid, "#e2eaf0", null, -1);
  placed(g, 150, edge(150) + 1, 0.25, 150, 240, () => paintWindArch(g, rand));
  for (const [x, h] of [[30, 34], [236, 26], [342, 40], [452, 30], [590, 36]]) {
    placed(g, x, edge(x) + 1, 0.3, x, 244, () => deadTree(g, rand, x, 244, h, "#3e4e62", { lean: -0.7, width: 2 }));
  }
  for (let i = 0; i < 9; i++) brush(g, "#ffffff2a", rand(0, W + 40), LEDGE - rand(2, 12), -rand(30, 60), rand(-0.6, 0.6), 0.35, 0.2);
  for (let i = 0; i < 24; i++) {
    const x = rand(0, W), y = LEDGE - rand(1, 14), a = Math.PI + rand(-0.3, 0.3) + (i % 2 ? 0.45 : -0.35);
    strokePath(g, [[x + 0.8, y + 0.1], [x + rand(4, 8), y + rand(-0.4, 0.4)]], rgba("#ffffff", 0.2), 0.2);
    leaf(g, "#14121e", x, y, rand(1.7, 2.5), 0.5, a);
    strokePath(g, [[x, y], [x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5]], rgba("#d8e4f0", 0.75), 0.18);
  }
}

// Pancuecuetlacayan: gnarled dead trees in the dusk, one long knotted line
// strung from tree to tree, and the dead hanging from it like flags.
function paniecatacoyanTier(g, rand, { edge }) {
  levelLight(g, ["#d4a86a", "#9a7a62"], 0.5, [[220, 70, 0.4, "#f4c890"]]);
  for (let i = 0; i < 6; i++) {
    const x = rand(-40, W), y = LEDGE - rand(16, 50), length = rand(30, 70);
    brush(g, "#4a3a44aa", x, y, length, rand(-1, 1), rand(0.8, 1.5), -0.5);
    brush(g, "#f4c89099", x + 3, y + 1, length * 0.85, rand(-0.4, 0.4), 0.35, 0.1);
  }
  const back = hills(Math.floor(rand(1, 1e6)), { base: LEDGE + 1, amp: 7, period: 40, rough: 2, detail: 9 });
  fillHills(g, back, "#4a3a3c", STRIP);
  rimHills(g, back, "#c8986a", null, -1);
  // The dry milpa on the far fields.
  for (let x = 0; x < W; x += rand(1.2, 2.4)) {
    const y = edge(x) + 0.5, h = rand(2, 5);
    strokePath(g, [[x, y], [x + rand(-0.4, 0.4), y - h]], "#3a2e2c", 0.35);
  }
  const k = 0.27;
  const trees = [];
  for (let x = rand(4, 14); x < W + 30; x += rand(64, 82)) trees.push([x, rand(100, 116)]);
  for (const [i, [x, h]] of trees.entries()) {
    placed(g, x, edge(x) + 1, k, x, 247, () => deadTree(g, rand, x, 247, h, "#1e161c", { width: 3, lean: (i % 2 ? 1 : -1) * 0.08, rim: "#6a5040" }));
  }
  // The line, sagging from tree to tree, and the dead hung along it.
  const knot = (x) => edge(x) + 1 - 93 * k;
  const COLORS = ["#e8f2f0", "#e8f2f0", "#d9c6ff"];
  for (let n = 0; n + 1 < trees.length; n++) {
    const [a] = trees[n], [b] = trees[n + 1];
    const sag = rand(2.6, 4.2);
    const at = (x) => {
      const u = (x - a) / (b - a);
      return knot(a) + (knot(b) - knot(a)) * u + 4 * u * (1 - u) * sag;
    };
    const rope = [];
    for (let x = a; x <= b + 0.01; x += 2) rope.push([x, at(x)]);
    strokePath(g, rope, "#2a2026", 0.35);
    for (let x = a + 3; x < b - 8; x += rand(6.4, 8.4)) hungDead(g, x, at(x) + 0.2, COLORS[Math.floor(rand(0, 3))], rand(-0.4, 0.4));
    for (const [dx, color] of [[-0.4, "#b23a2e"], [0.3, "#e8dcc4"], [0.7, "#3ba39a"]]) {
      blade(g, color, a + dx, knot(a), a + dx - 0.9, knot(a) + 2.4, 0.35, 0.15);
    }
  }
}

// One of the dead holding on to the line while the wind streams them out
// east like a flag: hands on the line, arms stretched back to it, the head
// just under it with the hair blowing, and the body in its long robe or
// rebozo flying out behind, frayed at the hem.
function hungDead(g, x, top, color, lean) {
  const len = 6.8 + lean * 2, fall = 1.7 + lean;
  const sx = x + 2, sy = top + 1.7;
  glow(g, x + len * 0.45, top + 1.8, 5, color, 0.16, 3);
  const body = new Path2D();
  body.moveTo(sx, sy - 0.65);
  body.quadraticCurveTo(x + len * 0.55, top + 0.6 + lean, x + len, top + fall);
  body.lineTo(x + len - 0.8, top + fall + 0.7);
  body.lineTo(x + len + 0.2, top + fall + 1.2);
  body.lineTo(x + len - 1.6, top + fall + 1.5);
  body.lineTo(x + len - 1.9, top + fall + 2.2);
  body.quadraticCurveTo(x + len * 0.5, top + 3.1 + lean, sx, sy + 0.75);
  body.closePath();
  g.fillStyle = hgrad(g, sx, x + len, [[0, rgba(color, 0.95)], [1, rgba(color, 0.35)]]);
  g.fill(body);
  strokePath(g, [[sx + 0.6, sy - 0.1], [x + len * 0.55, top + 1.4 + lean * 0.6], [x + len - 1.2, top + fall + 0.6]], rgba("#ffffff", 0.3), 0.2);
  strokePath(g, [[sx, sy - 0.3], [x + 0.7, top + 0.5], [x, top]], rgba(color, 0.95), 0.42);
  blade(g, rgba(color, 0.7), x + 1.2, top + 1.1, x + 3.6, top + 1.3 + lean * 0.5, 0.9, -0.3);
  disc(g, rgba(color, 1), x + 1.05, top + 1.45, 0.74, 0.7);
}

// Temiminaloyan: its banded mesas against the great red sun going down,
// black clouds across it, zopilotes riding the heat, archers of the dead
// and war banners on the mesa tops. Each mesa is one of the level's own,
// given as it is there: those west of the sun are lit on their east faces.
const SUN_X = 236;
const TIER_MESAS = [
  [-20, { x: 4, w: 150, h: 92 }], [150, { x: 40, w: 120, h: 70 }], [262, { x: 300, w: 196, h: 112 }], [330, { x: 186, w: 104, h: 58 }],
  [420, { x: 318, w: 130, h: 76 }], [500, { x: 230, w: 170, h: 98 }], [600, { x: 560, w: 90, h: 50 }],
];
function timiminaloyanTier(g, rand, { edge }) {
  // Its great red sun has gone down behind the mesas (each level's own sky
  // is hidden by the one above): its fire lies low along the horizon, with
  // black clouds across it lit from below, and zopilotes riding the heat.
  levelLight(g, ["#d0602a", "#8a2a18"], 0.55, [[SUN_X, 70, 0.45, "#ff8a3a"]]);
  const cy = LEDGE - 2;
  glow(g, SUN_X, cy, 48, "#ff8a3a", 0.5, 12);
  glow(g, SUN_X, cy + 1, 24, "#ffb35a", 0.55, 5);
  for (const [dy, x, length] of [[-9, SUN_X - 30, 44], [-5, SUN_X - 6, 34], [-2, SUN_X - 42, 60]]) {
    brush(g, "#4a1210", x, cy + dy, length, rand(-0.4, 0.4), 0.6, 0.15);
    strokePath(g, [[x + 2, cy + dy + 0.6], [x + 2 + length * 0.6, cy + dy + 0.5]], rgba("#ffb35a", 0.75), 0.25);
  }
  for (const [x, y] of [[176, LEDGE - 13], [186, LEDGE - 16], [44, LEDGE - 12]]) {
    g.strokeStyle = "#2a0a08";
    g.lineWidth = 0.35;
    g.beginPath();
    g.moveTo(x - 1.8, y + 0.6);
    g.quadraticCurveTo(x - 0.8, y - 0.5, x, y);
    g.quadraticCurveTo(x + 0.8, y - 0.5, x + 1.8, y + 0.6);
    g.stroke();
  }
  fillHills(g, hills(Math.floor(rand(1, 1e6)), { base: LEDGE + 1, amp: 4, period: 24, rough: 1.5, detail: 7 }), "#3a1410", STRIP);
  const k = 0.27;
  const tops = [];
  for (const [at, m] of TIER_MESAS) {
    const foot = edge(at + (m.w * k) / 2) + 1;
    placed(g, at, foot, k, m.x, MESA_FOOT, () => mesa(g, rand, m, PALETTES.timiminaloyan));
    tops.push([at + 2, at + m.w * k - 2, foot - m.h * k]);
  }
  // Archers of the dead along the two big mesas, a banner on a third.
  for (const [n, count] of [[1, 3], [2, 5]]) {
    const [x0, x1, y] = tops[n];
    for (let a = 0; a < count; a++) {
      const x = lerp(x0 + 3, x1 - 3, (a + 0.5) / count);
      drawArcher(g, x, y + 0.2, { size: 0.19, i: a, kneel: a % 2 === 1, lift: 1, draw: 1 });
    }
  }
  for (const n of [0, 5]) {
    const [, x1, y] = tops[n], bx = x1 - 4;
    strokePath(g, [[bx, y], [bx, y - 5]], "#1a0605", 0.3);
    fillPoly(g, "#c04030", [[bx + 0.2, y - 5], [bx + 2.8, y - 4.4], [bx + 0.2, y - 3.4]]);
  }
  // Their arrows: volleys arcing off the mesa tops and down onto the road
  // below, and those already fallen standing in the ground.
  for (const [n, dir] of [[1, 1], [2, -1], [2, 1], [5, -1]]) {
    const [x0, x1, y] = tops[n];
    const lx = dir > 0 ? x1 - 2 : x0 + 2, ly = y - 2;
    const dx = lx + dir * rand(28, 42), dy = edge(dx) - 0.5;
    const P = (u) => [lerp(lx, dx, u), lerp(ly, dy, u) - Math.sin(u * Math.PI) * 10];
    for (let k = 0; k < 6; k++) {
      const u = 0.22 + k * 0.1 + rand(-0.04, 0.04);
      const [ax, ay] = P(u), [bx, by] = P(u + 0.02);
      const a = Math.atan2(by - ay, bx - ax), cs = Math.cos(a), sn = Math.sin(a);
      const tx = ax - cs * 2.4, ty = ay - sn * 2.4;
      strokePath(g, [[tx - cs * 4, ty - sn * 4], [tx, ty]], rgba("#ffc890", 0.16), 0.3);
      strokePath(g, [[tx, ty], [ax, ay]], "#1a0605", 0.3);
      fillPoly(g, "#1a0605", [[ax + cs * 0.9, ay + sn * 0.9], [ax - sn * 0.35, ay + cs * 0.35], [ax + sn * 0.35, ay - cs * 0.35]]);
      for (const f of [-1, 1]) strokePath(g, [[tx + cs * 0.6, ty + sn * 0.6], [tx - cs * 0.2 - sn * f * 0.5, ty - sn * 0.2 + cs * f * 0.5]], "#e8dcc4", 0.22);
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = rand(0, W), y = edge(x) + 0.4, lean = rand(-0.8, 0.8);
    strokePath(g, [[x, y], [x + lean, y - 2.2]], "#1a0605", 0.25);
    strokePath(g, [[x + lean * 0.9, y - 2], [x + lean * 1.1, y - 2.6]], i % 3 ? "#e8dcc4" : "#c04030", 0.35);
  }
}

// Teyollocualoyan: the jungle's crowns under the moon, the jaguar's temple
// standing up out of them in the moonlight that falls through, palms, and
// eyes in the dark.
const TIER_PALM = ["#04120a", "#0a2416", "#16402a", "#2e5a44"];
function teocoyocualoyanTier(g, rand, { edge }) {
  // Moonlight from a moon hidden by the level above: a cool wash over the
  // crowns, brightest on the temple.
  const mx = 104;
  levelLight(g, ["#16402a", "#0c2a1a"], 0.6, [[mx, 46, 0.36, "#5aa888"]]);
  crowns(g, rand, edge, -7, "#17402f", "#3a7058", 0.4, [5, 9]);
  placed(g, mx, edge(mx) + 5, 0.27, 0, 0, () => jaguarTemple(g, rand, 0, 0));
  glow(g, mx, edge(mx) - 16, 16, "#bfe8c8", 0.24, 11);
  for (const [x, lean, h] of [[30, 0.14, 120], [186, 0.14, 128], [256, -0.18, 108], [346, 0.08, 138], [472, -0.14, 96], [598, 0.1, 120]]) {
    placed(g, x, edge(x) + 3, 0.22, x, 250, () => palm(g, rand, x, 250, h, lean, TIER_PALM, 9));
  }
  crowns(g, rand, edge, -1, "#0f3022", "#24543e", 0.3, [6, 10]);
  for (const x of [150, 236, 522, 620]) {
    const y = edge(x) - rand(4, 7);
    glow(g, x, y, 2, "#e6ff78", 0.45);
    for (const dx of [-0.6, 0.6]) disc(g, "#ffd23a", x + dx, y, 0.3);
  }
  // Its jaguars, their eyes catching the light: one keeping watch from the
  // top of the temple, one stalking along the ledge, one draped over a
  // bough above the crowns.
  const eyes = glowSprite(6, "#e6ff78", 0.9);
  drawJaguar(g, mx - 0.5, edge(mx) + 5 - 96 * 0.27, -1, 0, { sit: 1, size: 0.16, seed: 5, coat: "gold" }, eyes);
  drawJaguar(g, 318, edge(318) + 0.6, 1, 0, { stand: 1, crouch: 0.55, size: 0.2, seed: 11, coat: "gold" }, eyes);
  const bx = 566, by = edge(bx) - 11;
  taper(g, "#2e2416", bx - 26, by + 5.5, bx - 8, by + 1.2, bx + 10, by - 0.2, 2.8, 1);
  strokePath(g, [[bx - 24, by + 4.1], [bx - 8, by + 0.2], [bx + 9, by - 0.8]], rgba("#a8d8b4", 0.75), 0.35);
  taper(g, "#2e2416", bx + 3, by - 0.1, bx + 7, by - 3, bx + 9, by - 6, 0.9, 0.4);
  drawJaguar(g, bx - 2, by + 0.6, -1, 0, { dangle: 1, size: 0.19, seed: 17, coat: "pale" }, eyes);
  for (let k = 0; k < 7; k++) leaf(g, k % 2 ? "#17402f" : "#24543e", bx - 24 + k * 3.2, by + 5 - k * 0.7, 2.4, 0.8, Math.PI / 2 + (k % 2 ? 0.4 : -0.4));
}

// Domed crowns of jungle trees along a ledge, `lift` above it, lit on top.
function crowns(g, rand, edge, lift, tone, top, alpha, [r0, r1]) {
  fillHills(g, (x) => edge(x) + lift + 2, tone, STRIP);
  for (let x = -12; x < W + 12; x += rand(r0 * 1.1, r1 * 1.4)) {
    const y = edge(x) + lift, r = rand(r0, r1);
    for (let k = 0; k < 4; k++) disc(g, tone, x + rand(-r, r) * 0.6, y - r * 0.4 + rand(-r, r) * 0.25, r * rand(0.55, 0.8), r * rand(0.4, 0.55));
    glow(g, x - r * 0.3, y - r * 0.75, r * 0.7, top, alpha, r * 0.3);
  }
}

// Itzmictlan Apochcalocan, the level just above this one: rows of dead
// ahuehuetes bearded with moss going back into its fog, each row paler,
// stelae half sunk, and the tree that holds her rebozo.
function apochcalolcaTier(g, rand, { edge }) {
  levelLight(g, ["#9a98a4", "#7a7886"], 0.32);
  for (let i = 0; i < 8; i++) glow(g, rand(-40, W + 40), LEDGE - rand(8, 44), rand(30, 70), i % 2 ? "#b8b6c4" : "#d0cfd8", 0.1, rand(3, 6));
  const rows = [
    { lift: -8, color: "#5a5868", count: 13, h: [40, 70], k: 0.23, fog: 0.34 },
    { lift: -4, color: "#464454", count: 10, h: [56, 96], k: 0.26, fog: 0.26 },
    { lift: 0, color: "#343240", count: 7, h: [80, 120], k: 0.29, fog: 0 },
  ];
  for (const row of rows) {
    const ground = (x) => edge(x) + row.lift;
    const y = LEDGE + row.lift;
    fillHills(g, ground, row.lift ? vgrad(g, y - 2, y + 6, [[0, row.color], [1, rgba(row.color, 0)]]) : row.color, STRIP);
    for (let n = 0; n < row.count; n++) {
      const x = ((n + rand(0.15, 0.85)) * (W + 20)) / row.count - 10;
      const moss = shade(row.color, "#9aa89a", 0.4);
      placed(g, x, ground(x) + 1, row.k, x, 0, () => deadTree(g, rand, x, 0, rand(...row.h), row.color, { moss }));
    }
    if (row.lift === -4) {
      for (const sx of [134, 286, 520]) {
        const sy = ground(sx) + 1;
        g.beginPath();
        roundQuad(g, [[sx - 1.5, sy - 6.2], [sx + 1.5, sy - 6.2], [sx + 1.5, sy], [sx - 1.5, sy]], 0.9);
        g.fillStyle = row.color;
        g.fill();
        strokePath(g, [[sx - 0.9, sy - 4.2], [sx + 0.9, sy - 4.2]], shade(row.color, "#000000", 0.2), 0.25);
      }
    }
    if (row.fog) {
      g.fillStyle = vgrad(g, y - 24, y + 4, [[0, "rgba(154,152,164,0)"], [0.7, rgba("#9a98a4", row.fog)], [1, rgba("#9a98a4", row.fog * 0.8)]]);
      g.fillRect(-4, y - 24, W + 8, 28);
    }
  }
  // Lanterns someone hung low in the fog.
  for (const lx of [176, 404, 588]) {
    const ly = edge(lx) - rand(9, 14);
    strokePath(g, [[lx, ly - 3.4], [lx, ly - 0.8]], rgba("#2a2832", 0.8), 0.2);
    glow(g, lx, ly, 8, "#ffc878", 0.35);
    disc(g, "#ffd28a", lx, ly, 0.65, 0.85);
  }
  // Her rebozo, hung from a low bough like a cradle.
  const cx = 250, cy = edge(cx) - 13;
  taper(g, "#545260", cx - 8, cy - 5, cx - 4, cy - 3, cx, cy - 2.4, 0.9, 0.5);
  g.beginPath();
  g.moveTo(cx - 2.2, cy - 2.4);
  g.quadraticCurveTo(cx - 1.8, cy + 2.6, cx + 0.4, cy + 2.4);
  g.quadraticCurveTo(cx + 2.4, cy + 2.2, cx + 2.4, cy - 2.4);
  g.quadraticCurveTo(cx, cy + 0.2, cx - 2.2, cy - 2.4);
  g.fillStyle = vgrad(g, cy - 2.4, cy + 2.6, [[0, "#8a9ab0"], [1, "#4a5a7a"]]);
  g.fill();
  for (let k = 0; k < 4; k++) strokePath(g, [[cx - 1.2 + k * 0.9, cy + 2.2], [cx - 1.3 + k * 0.9, cy + 3.4]], rgba("#8a9ab0", 0.8), 0.2);
  strokePath(g, [[cx - 2.2, cy - 2.4], [cx, cy - 4.6], [cx + 2.4, cy - 2.4]], rgba("#2a2832", 0.8), 0.2);
}

// The eight levels, the first and highest first: each one's own painter,
// the color of the ground under its ledge, its light, and the haze its
// cliff sinks into.
const LEVEL_TIERS = [
  { paint: apanohuayanTier, lights: apanohuayanLights, ground: "#1c3446", light: "#7cc4bc", haze: "#3c7a82" },
  { paint: tepemeTier, ground: "#2a1630", light: "#f0a070", haze: "#52304e" },
  { paint: itztepetlTier, ground: "#0e0c1c", light: "#b9a6ff", haze: "#2e2a52" },
  { paint: itzehecayanTier, ground: "#56687e", light: "#e2eaf0", haze: "#7a8ea2" },
  { paint: paniecatacoyanTier, ground: "#3a2e34", light: "#f4c890", haze: "#5a4a52" },
  { paint: timiminaloyanTier, ground: "#2a0c0a", light: "#ffb347", haze: "#4a1210" },
  { paint: teocoyocualoyanTier, ground: "#04120a", light: "#bfe8c8", haze: "#12301e" },
  { paint: apochcalolcaTier, ground: "#4a4856", light: "#e8e6f0", haze: "#7a7886" },
];

function nineLevels(ctx, seed) {
  const res = ctx.canvas.res || 1;
  const strip = document.createElement("canvas");
  strip.width = Math.ceil(W * res);
  strip.height = Math.ceil(STRIP * res);
  Object.assign(strip, { w: W, h: STRIP, res, smooth: ctx.canvas.smooth });
  const g = strip.getContext("2d");
  for (const [i, level] of LEVEL_TIERS.entries()) {
    // 0 the first level, highest and furthest; 1 the eighth, just above.
    const near = i / (LEVEL_TIERS.length - 1);
    const rand = randomSeed(seed + i * 101);
    const rough = hills(seed + i * 13, { base: 0, amp: 2.4, period: 28, rough: 1.2, detail: 7 });
    const edge = (x) => LEDGE + 1.8 + rough(x);
    g.setTransform(res, 0, 0, res, 0, 0);
    g.clearRect(0, 0, W, STRIP);
    const tier = { edge, near };
    level.paint(g, rand, tier);
    fillHills(g, edge, level.ground, STRIP);
    // Night over all of it, deeper the further up it is; then its cliff
    // sinks into mist lit by its own light, so each ledge stands clear of
    // the level under it.
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = rgba("#0c0a2a", 0.14 + (1 - near) * 0.24);
    g.fillRect(0, 0, W, STRIP);
    const haze = shade(level.haze, "#141038", 0.55);
    g.fillStyle = vgrad(g, LEDGE + 3, LEDGE + 30, [[0, rgba(haze, 0)], [1, rgba(haze, 0.85)]]);
    g.fillRect(0, LEDGE + 3, W, STRIP - LEDGE - 3);
    g.globalCompositeOperation = "source-over";
    // Mist about the feet of whatever stands on it; its lip catching its
    // light; and a few of that level's dead keeping their lights there.
    for (let x = -20; x < W + 20; x += 26) glow(g, x, edge(x) - 1, 30, haze, 0.22, 3.5);
    const lip = [];
    for (let x = -4; x <= W + 4; x += 3) lip.push([x, edge(x) + 0.3]);
    strokePath(g, lip, rgba(level.light, 0.16), 0.45);
    level.lights?.(g, rand, tier);
    for (let j = 0; j < 3; j++) {
      const x = rand(10, W - 10);
      glow(g, x, edge(x) - 1, 2.2, level.light, 0.45);
      disc(g, rgba(level.light, 0.85), x, edge(x) - 1, 0.32);
    }
    // Bent up into its ring, a few screen pixels at a time.
    const bowBy = 22 + near * 24;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let px = 0; px < strip.width; px += 3) {
      const w = Math.min(3, strip.width - px), x = (px + w / 2) / res;
      const bow = bowBy * Math.min(1, ((x - LAKE.bowl) / 300) ** 2);
      ctx.drawImage(strip, px, 0, w, strip.height, px, (LEDGES[i] - LEDGE - bow) * res, w, strip.height);
    }
    ctx.restore();
  }
  // The lake's own mist along the foot of the lowest level.
  for (let x = -30; x < W + 30; x += 20) glow(ctx, x, LAKE.foot - 4, 34, "#9a90d8", 0.09, 7);
}

export function paintFar(ctx, id, p) {
  const rand = randomSeed(8100 + id.length * 17);
  const seed = 8100 + id.length * 17;
  if (id === "tepeme") {
    // Far ranges low in the west where the sun goes down, rimmed by it, and
    // the low ground at the foot of the two mountains (levelWorld paints the
    // sun and moves the mountains).
    for (const [i, range] of [
      { base: 236, amp: 30, period: 80, rough: 8, detail: 10, body: "#2e1a38", rim: "#a85a5a" },
      { base: 245, amp: 16, period: 54, rough: 5, detail: 8, body: "#26152f", rim: "#6a3a58" },
    ].entries()) {
      const pts = hills(seed + 5 + i, range);
      fillHills(ctx, pts, range.body);
      rimHills(ctx, pts, range.rim);
    }
    fillHills(ctx, hills(seed, { base: 250, amp: 4, period: 50, rough: 2 }), "#341c38");
  } else if (id === "iztepetl") {
    fillHills(ctx, hills(seed, { base: 226, amp: 30, period: 60, rough: 10, detail: 6 }), "#0e0c1c");
    for (const [x, h, w] of [[16, 96, 14], [44, 70, 10], [372, 120, 18], [404, 84, 12], [452, 140, 20], [496, 76, 12],
      [548, 112, 16], [590, 64, 10], [634, 98, 14]]) spire(ctx, rand, x, 244, h, w);
    obsidianMountain(ctx, rand, 206, 52, 246, 150);
    const front = hills(seed + 1, { base: 246, amp: 8, period: 40, rough: 3 });
    fillHills(ctx, front, "#0b0a16");
    rimHills(ctx, front, "#3a3466");
  } else if (id === "itzehecayan") {
    // The cold sun low in the pass, then far snowy peaks either side of the
    // pass, their snowfields lit by it.
    paintWindSun(ctx);
    const backTop = hills(seed, { base: 214, amp: 96, period: 120, rough: 18, detail: 11 });
    const pts = [];
    for (let x = -20; x <= W + 20; x += 18) pts.push([x, backTop(x) + windSaddle(x)]);
    paintRange(ctx, pts, {
      seed, bottom: 252, rough: 1.2, body: "#b6c6d4", foot: "#93a6b8", shade: "#6a7f98", shadeAlpha: 0.35,
      rim: "#ffffff", rimAlpha: 0.85, fog: "#c8d4de", haze: 0.45, snow: 150,
    });
    // Snow streaming off the ridges to the west.
    for (let x = 0; x < W; x += 14) {
      const y = backTop(x) + windSaddle(x);
      if (y < 170) brush(ctx, "#ffffff66", x, y, -rand(14, 44), rand(-3, 1), 1.2, 0.4);
    }
    const mid = hills(seed + 1, { base: 232, amp: 30, period: 70, rough: 7 });
    fillHills(ctx, mid, vgrad(ctx, 200, 252, [[0, "#7a8ea2"], [1, "#6a7e92"]]));
    rimHills(ctx, mid, "#e2eaf0", null, -1);
    paintWindArch(ctx, rand);
    const front = hills(seed + 2, { base: 242, amp: 10, period: 50, rough: 3 });
    fillHills(ctx, front, p.far);
    rimHills(ctx, front, "#a2b4c6", null, -1);
    // Dead trees bent west, streaming like the wind itself.
    for (const [x, h] of [[44, 34], [228, 26], [360, 40], [470, 30], [612, 36]]) {
      deadTree(ctx, rand, x, 244, h, "#3e4e62", { lean: -0.7, width: 2 });
    }
  } else if (id === "paniecatacoyan") {
    const back = hills(seed, { base: 226, amp: 22, period: 80, rough: 6 });
    fillHills(ctx, back, "#4a3a3c");
    rimHills(ctx, back, "#c8986a", null, -1);
    // The dry milpa on the far fields, row after row.
    for (let x = 0; x < W; x += rand(3, 6)) {
      const h = rand(8, 18);
      strokePath(ctx, [[x, 240], [x + rand(-1, 1), 240 - h]], "#3a2e2c", 0.7);
      if (rand() < 0.5) strokePath(ctx, [[x, 240 - h * 0.6], [x + rand(2, 5), 240 - h * 0.4]], "#3a2e2c", 0.5);
    }
    fillHills(ctx, hills(seed + 1, { base: 244, amp: 8, period: 60, rough: 2 }), p.far);
    // Gnarled dead trees with one long knotted line strung from tree to
    // tree, where the dead hang like flags; strips of cloth tied at the knots.
    for (const [i, x] of FLAG_POLES.entries()) {
      deadTree(ctx, rand, x, 247, 100 + (i % 2) * 12, "#1e161c", { width: 3, lean: (i % 2 ? 1 : -1) * 0.08, rim: "#6a5040" });
      for (const [dx, color] of [[-1, "#b23a2e"], [1, "#e8dcc4"], [2, "#3ba39a"]]) {
        blade(ctx, color, x + dx, POLE_TOP + 4, x + dx - 3, POLE_TOP + 11 + (dx & 3), 1, 0.4);
      }
    }
    const rope = [];
    for (let x = FLAG_POLES[0]; x < W; x += 2) rope.push([x, flagLineY(x) + 0.5]);
    strokePath(ctx, rope, "#2a2026", 0.8);
    for (let x = FLAG_POLES[0]; x < W; x += 11) disc(ctx, "#6a5040", x + 0.5, flagLineY(x) + 0.6, 0.8, 0.9);
  } else if (id === "timiminaloyan") {
    fillHills(ctx, hills(seed, { base: 236, amp: 12, period: 60, rough: 4 }), "#3a1410");
    for (const m of MESAS) mesa(ctx, rand, m, p);
    // War banners on the mesa tops.
    const big = MESAS[2];
    for (const [bx, by] of [[MESAS[0].x + 40, MESA_FOOT - MESAS[0].h], [big.x + 150, MESA_FOOT - big.h]]) {
      strokePath(ctx, [[bx, by], [bx, by - 18]], "#1a0605", 0.8);
      ctx.fillStyle = hgrad(ctx, bx, bx + 9, [[0, "#d04a3a"], [1, "#8a2418"]]);
      ctx.beginPath();
      ctx.moveTo(bx + 0.4, by - 18);
      ctx.quadraticCurveTo(bx + 5, by - 18.6, bx + 9, by - 16);
      ctx.quadraticCurveTo(bx + 5, by - 14, bx + 0.4, by - 12);
      ctx.closePath();
      ctx.fill();
      disc(ctx, "#e8dcc4", bx + 3, by - 15.6, 0.8, 0.5);
    }
    const front = hills(seed + 1, { base: 248, amp: 6, period: 40, rough: 2 });
    fillHills(ctx, front, p.far);
    rimHills(ctx, front, "#8a2a18");
  } else if (id === "teocoyocualoyan") {
    jungleFar(ctx, rand, seed, p);
  } else if (id === "apochcalolca") {
    // Rows of dead ahuehuetes going back into the fog, each row paler.
    const rows = [
      { base: 232, color: "#7e7c8a", count: 9, h: [40, 70], fog: 0.3 },
      { base: 240, color: "#6a6876", count: 7, h: [56, 96], fog: 0.22 },
      { base: 248, color: "#545260", count: 5, h: [80, 130], fog: 0 },
    ];
    for (const [n, row] of rows.entries()) {
      fillHills(ctx, hills(seed + n, { base: row.base, amp: 6, period: 50, rough: 2 }), row.color);
      for (let k = 0; k < row.count; k++) {
        deadTree(ctx, rand, rand(0, W), row.base + 2, rand(...row.h), row.color, { moss: shade(row.color, "#9aa89a", 0.4) });
      }
      if (row.base === 240) {
        // Stelae half sunk in the ground.
        for (const sx of [130, 270, 520]) {
          ctx.beginPath();
          roundQuad(ctx, [[sx - 5, row.base - 21], [sx + 5, row.base - 21], [sx + 5, row.base + 2], [sx - 5, row.base + 2]], 3);
          ctx.fillStyle = row.color;
          ctx.fill();
          for (const dy of [-14, -10]) strokePath(ctx, [[sx - 3, row.base + dy], [sx + 3, row.base + dy]], shade(row.color, "#000000", 0.2), 0.6);
        }
      }
      if (row.fog) {
        ctx.fillStyle = vgrad(ctx, row.base - 34, row.base + 10, [[0, "rgba(154,152,164,0)"], [0.6, rgba("#9a98a4", row.fog)], [1, rgba("#9a98a4", row.fog * 0.7)]]);
        ctx.fillRect(0, row.base - 34, W, 44);
      }
    }
  } else if (id === "chicunamictlan") {
    nineLevels(ctx, seed);
    // The lake under the turning sky, holding the levels upside down
    // (levelWorld sets its currents flowing).
    const { foot } = LAKE;
    ctx.fillStyle = vgrad(ctx, foot, foot + 30, [[0, "#16124a"], [1, "#0a0828"]]);
    ctx.fillRect(0, foot, W, 30);
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.translate(0, foot * 2 + 1);
    ctx.scale(1, -1);
    const r = ctx.canvas.res || 1;
    ctx.drawImage(ctx.canvas, 0, (foot - 30) * r, W * r, 30 * r, 0, foot - 30, W, 30);
    ctx.restore();
    // Only a faint grain on the water is baked; its glints all move.
    for (let y = foot + 3; y < foot + 30; y += 5) {
      for (let x = rand(-20, 0); x < W; x += rand(40, 90)) strokePath(ctx, [[x, y], [x + rand(10, 26), y]], rgba("#0e0a32", 0.45), 0.6);
    }
  }
}

// Itzehecayan's stones: the rock arch the wind has worn through (rounded,
// layered, snow on top) and the towers it has carved, pinched in the middle
// and capped with harder stone, where the level has them: the arch about
// x 150, their foot at 240.
// ---------------------------------------------------------------- the road

// Rounded, irregular stones of every size set loosely in the level's earth,
// each with a shadow on its near side.
function cobbles(ctx, rand, p) {
  ctx.fillStyle = vgrad(ctx, 264, 296, [[0, mix(p.gap, p.hi, 0.18)], [1, p.gap]]);
  ctx.fillRect(0, 265, W, 31);
  const stones = [];
  for (let i = 0; i < 1000; i++) {
    const y = 267 + 26 * rand() ** 1.15, depth = (y - 267) / 26;
    stones.push([rand(-8, W + 8), y, (2.6 + depth * 4.4) * rand(0.6, 1.5), (1.1 + depth * 1.6) * rand(0.75, 1.25),
      rand(-0.25, 0.25), p.stones[Math.floor(rand(0, p.stones.length))], rand() < 0.08]);
  }
  stones.sort((a, b) => a[1] - b[1]);
  for (const [x, y, rx, ry, tilt, tone, mossy] of stones) {
    const pts = [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * tau, r = 0.82 + ((k * 37 + Math.round(x * 13)) % 26) / 100;
      pts.push([x + Math.cos(a) * rx * r, y + Math.sin(a + tilt) * ry * r]);
    }
    disc(ctx, rgba(p.gap, 0.75), x + 0.3, y + ry * 0.45, rx * 1.02, ry * 0.85);
    blob(ctx, vgrad(ctx, y - ry, y + ry, [[0, mix(tone, p.hi, 0.45)], [0.5, tone], [1, mix(tone, p.gap, 0.4)]]), pts);
    if (mossy) disc(ctx, rgba(p.moss, 0.8), x - rx * 0.2, y + ry * 0.5, rx * 0.45, ry * 0.25);
  }
}

// The meadow behind the road: tufts in two tones with lit tips, leaning
// with the level's wind, its back edge a ragged fringe against the far layer.
function meadow(ctx, rand, p, lean) {
  const tip = shade(p.meadow[1], p.hi, 0.35);
  ctx.fillStyle = vgrad(ctx, 250, 270, [[0, p.meadow[0]], [1, shade(p.meadow[0], "#000000", 0.15)]]);
  ctx.fillRect(0, 254, W, 16);
  for (let i = 0; i < 700; i++) {
    const x = rand(-2, W + 2), y = 255 + rand(-0.5, 1.5);
    blade(ctx, p.meadow[0], x, y, x + lean + rand(-1.5, 1.5), y - rand(2, 6), rand(0.7, 1.1), rand(-0.5, 0.5));
  }
  for (let i = 0; i < 260; i++) {
    const x = rand(0, W), y = rand(250, 268);
    const blades = Math.floor(rand(3, 7));
    for (let k = 0; k < blades; k++) {
      const h = rand(3, 8) * (y < 256 ? 1.2 : 1);
      const dx = lean * h * 0.4 + rand(-2, 2);
      const bx = x + (k - blades / 2) * 0.8;
      blade(ctx, k % 2 ? p.meadow[1] : p.meadow[0], bx, y, bx + dx, y - h, rand(0.7, 1.1), rand(-0.6, 0.6));
      if (k === 1) disc(ctx, rgba(tip, 0.8), bx + dx, y - h, 0.35);
    }
  }
}

// Grass spilling over the road's top edge, so the road sits in the ground.
function roadLip(ctx, rand, p, lean) {
  for (let x = 0; x < W; x += rand(1.5, 4)) {
    blade(ctx, x % 3 < 1.5 ? p.meadow[1] : p.meadow[0], x, 268.5, x + lean + rand(-1, 1), 268 - rand(1.5, 4.5), rand(0.6, 1), rand(-0.4, 0.4));
  }
}

// Cempasuchil clumps along the road: leaves, then round heads in front.
function marigolds(ctx, rand, centers) {
  for (const cx of centers) {
    for (let i = 0; i < 12; i++) leaf(ctx, i % 2 ? "#2f4a2a" : "#3e5e34", cx + rand(-12, 12), 262 + rand(-2, 4), rand(3, 6), 1.2, rand(-2.6, -0.5));
    const heads = Array.from({ length: 9 }, () => [cx + rand(-11, 11), 257 + rand(-4, 4), rand(1.6, 2.6)]).sort((a, b) => a[1] - b[1]);
    for (const [px, py, r] of heads) {
      strokePath(ctx, [[px, py], [px + rand(-1, 1), py + 5]], "#3e5e34", 0.5);
      marigoldBloom(ctx, px, py, r, rand() < 0.4 ? "#f49b2a" : "#e07a24");
    }
    // Loose petals on the road.
    for (let i = 0; i < 8; i++) leaf(ctx, i % 2 ? "#d9771f" : "#f49b2a", cx + rand(-20, 20), rand(270, 292), rand(1.2, 1.8), 0.6, rand(0, tau));
  }
}

// A limb or a trunk as a tube along a smooth centerline through `pts`,
// `radii` thick at each: its outline, centerline and edges (edge a is on
// the left of the direction of travel, b on the right).
function tube(pts, radii, steps = 8) {
  const line = sampleCurve(pts, steps);
  const rs = sampleCurve(radii.map((r, i) => [i, r]), steps).map((q) => q[1]);
  const n = line.length;
  const norms = line.map((_, i) => {
    const p = line[Math.max(0, i - 1)], q = line[Math.min(n - 1, i + 1)];
    const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
    return [dy / l, -dx / l];
  });
  const a = line.map(([x, y], i) => [x + norms[i][0] * rs[i], y + norms[i][1] * rs[i]]);
  const b = line.map(([x, y], i) => [x - norms[i][0] * rs[i], y - norms[i][1] * rs[i]]);
  const path = new Path2D();
  path.moveTo(...a[0]);
  for (const q of a) path.lineTo(...q);
  const ea = Math.atan2(norms[n - 1][1], norms[n - 1][0]);
  path.arc(line[n - 1][0], line[n - 1][1], rs[n - 1], ea, ea + Math.PI);
  for (let i = n - 1; i >= 0; i--) path.lineTo(...b[i]);
  path.closePath();
  return { line, rs, norms, a, b, path };
}

// Shades a tube like a cylinder: `stops` run across it from edge a to b.
function shadeTube(ctx, tb, stops) {
  const { line, a, b, path } = tb;
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = stops[Math.floor(stops.length / 2)][1];
  ctx.fill(path);
  for (let i = 0; i < line.length - 1; i++) {
    const g = ctx.createLinearGradient(a[i][0], a[i][1], b[i][0], b[i][1]);
    for (const [at, color] of stops) g.addColorStop(at, color);
    const ex = (line[i + 1][0] - line[i][0]) * 0.4, ey = (line[i + 1][1] - line[i][1]) * 0.4;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(a[i][0] - ex, a[i][1] - ey);
    ctx.lineTo(a[i + 1][0] + ex, a[i + 1][1] + ey);
    ctx.lineTo(b[i + 1][0] + ex, b[i + 1][1] + ey);
    ctx.lineTo(b[i][0] - ex, b[i][1] - ey);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// The y of an edge (a list of points) at x.
function edgeAt(edge, x) {
  for (let i = 0; i < edge.length - 1; i++) {
    const [x0, y0] = edge[i], [x1, y1] = edge[i + 1];
    if (x0 !== x1 && (x - x0) * (x - x1) <= 0) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return edge.reduce((best, q) => (Math.abs(q[0] - x) < Math.abs(best[0] - x) ? q : best))[1];
}

// A bromeliad: stiff strap leaves fanning up from a red heart.
function bromeliad(ctx, x, y, r, tilt = 0) {
  for (let k = 0; k < 11; k++) {
    const spread = (k - 5) / 5;
    const tone = k % 3 === 0 ? "#3a6e44" : k % 2 ? "#1e4a2a" : "#2a5a34";
    leaf(ctx, tone, x, y, r * (1 - Math.abs(spread) * 0.25), r * 0.17, -Math.PI / 2 + tilt + spread * 1.25);
  }
  disc(ctx, "#a82238", x, y - r * 0.3, r * 0.16, r * 0.3);
  disc(ctx, "#e0485e", x, y - r * 0.48, r * 0.1, r * 0.14);
}

// A fern frond: a midrib arching out and drooping, leaflets along it.
function fern(ctx, x, y, length, angle, droop, color) {
  let px = x, py = y;
  const n = 10, step = length / n;
  const pts = [[x, y, angle, 0]];
  for (let k = 0; k < n; k++) {
    const u = (k + 1) / n, a = angle + droop * u * u;
    px += Math.cos(a) * step;
    py += Math.sin(a) * step;
    pts.push([px, py, a, u]);
  }
  strokePath(ctx, pts, color, 0.35);
  for (const [qx, qy, a, u] of pts.slice(1)) {
    const l = (1 - u) * 2.6 + 0.6;
    leaf(ctx, color, qx, qy, l, 0.5, a - 1.15);
    leaf(ctx, color, qx, qy, l, 0.5, a + 1.15);
  }
}

// An orchid's flower spray, arching out and down from where it clings.
function orchidSpray(ctx, x, y, dir, length) {
  leaf(ctx, "#24502e", x, y, 6, 1.2, Math.PI / 2 + dir * 0.7);
  leaf(ctx, "#2f6038", x, y, 5, 1.1, Math.PI / 2 - dir * 0.2);
  const pts = [];
  for (let k = 0; k <= 8; k++) {
    const u = k / 8;
    pts.push([x + dir * length * u, y - Math.sin(u * Math.PI) * 2.5 + length * 0.5 * u * u]);
  }
  strokePath(ctx, pts, "#3a5a36", 0.35);
  for (const k of [4, 5, 6, 7, 8]) {
    const [fx, fy] = pts[k];
    for (let j = 0; j < 5; j++) leaf(ctx, "#f2e8f2", fx, fy, 1.5, 0.5, j * 1.257 - 0.3);
    disc(ctx, "#c4307a", fx + 0.2, fy + 0.5, 0.55, 0.45);
  }
}

// The great ceiba, the world tree, whose roots reach down to Mictlan: a
// smooth grey-green trunk studded with thorns, standing on plank buttresses,
// a strangler liana winding up it. Its low limb reaches out over the road,
// mossy, bearded with hanging roots, carrying a bromeliad, ferns and an
// orchid; the black jaguar lies along it.
function ceiba(ctx, rand, tx, perch) {
  const wob = makeNoise(4411);
  const cxAt = (y) => tx + (262 - y) * 0.018 + wob(y / 55) * 1.6;
  const rAt = (y) => (y > 226 ? 11.6 + (y - 226) * 0.16 : 9 + (y / 226) * 2.6);
  const BARK = [[0, "#040906"], [0.25, "#09120d"], [0.56, "#132018"], [0.82, "#223428"], [0.93, "#3e5646"], [1, "#1c2a21"]];
  const LIMB = [[0, "#040906"], [0.3, "#0a140e"], [0.6, "#16241b"], [0.84, "#2c4434"], [0.95, "#5e7e6a"], [1, "#2e4235"]];
  const flip = (stops) => stops.map(([at, color]) => [1 - at, color]).reverse();
  const LEAVES = ["#03100a", "#071a10", "#0c2616", "#14341f"];
  const streaks = (tb, count, from = 0, to = 1) => {
    ctx.save();
    ctx.clip(tb.path);
    const n = tb.line.length;
    for (let k = 0; k < count; k++) {
      const f = rand(-0.7, 0.7);
      const i0 = Math.floor(rand(from, to) * (n - 4)), i1 = Math.min(n - 1, i0 + 3 + Math.floor(rand(0, n * 0.3)));
      const pts = [];
      for (let i = i0; i <= i1; i++) pts.push([tb.line[i][0] + tb.norms[i][0] * tb.rs[i] * f, tb.line[i][1] + tb.norms[i][1] * tb.rs[i] * f]);
      strokePath(ctx, pts, k % 3 ? rgba("#020604", 0.35) : rgba("#6a8a76", 0.16), rand(0.3, 0.55));
    }
    ctx.restore();
  };

  // The crown's great limbs, the limb across the road and one reaching
  // east, all behind the trunk where they leave it.
  const top = cxAt(40);
  const crownW = tube([[top, 44], [top - 12, 22], [top - 30, 4], [top - 46, -14]], [8.4, 6.8, 5.6, 4.8]);
  const crownE = tube([[top, 46], [top + 14, 24], [top + 34, 6], [top + 52, -14]], [8.4, 6.6, 5.4, 4.6]);
  shadeTube(ctx, crownW, LIMB);
  shadeTube(ctx, crownE, flip(LIMB));
  const east = tube([[tx + 4, 152], [tx + 26, 142], [tx + 50, 129], [tx + 74, 121], [tx + 92, 117]], [6.6, 4.8, 3.8, 2.9, 2.2]);
  shadeTube(ctx, east, flip(LIMB));
  streaks(east, 6);
  const py = perch.y;
  const limb = tube(
    [[tx - 4, py - 7], [tx - 24, py - 3.6], [tx - 44, py], [tx - 62, py + 1.4], [tx - 82, py + 0.4], [tx - 102, py - 3], [tx - 120, py - 8], [tx - 134, py - 14]],
    [9.5, 6.4, 5.4, 5, 4.6, 4.1, 3.4, 2.8],
  );
  const twigUp = tube([[tx - 132, py - 13], [tx - 144, py - 22], [tx - 156, py - 32], [tx - 164, py - 38]], [2.6, 2, 1.5, 1.1]);
  const twigOut = tube([[tx - 132, py - 13], [tx - 146, py - 11], [tx - 158, py - 8], [tx - 168, py - 9]], [2.4, 1.8, 1.4, 1]);
  shadeTube(ctx, twigUp, LIMB);
  shadeTube(ctx, twigOut, LIMB);
  shadeTube(ctx, limb, LIMB);
  streaks(limb, 12);
  const upper = (x) => edgeAt(limb.b, x), lower = (x) => edgeAt(limb.a, x);
  // A knot, and the soft shadow where the jaguar lies.
  const kx = tx - 96;
  disc(ctx, "#060c08", kx, (upper(kx) + lower(kx)) / 2 - 0.6, 1.7, 1.2);
  ctx.strokeStyle = rgba("#6a8a76", 0.45);
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.ellipse(kx, (upper(kx) + lower(kx)) / 2 - 0.6, 2.3, 1.7, 0, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.save();
  ctx.clip(limb.path);
  glow(ctx, perch.x, upper(perch.x) + 1.5, 28, "#000000", 0.55, 3.5);
  ctx.restore();

  // The trunk: smooth, faintly streaked bark, creased in rings, lichen on
  // the moonlit side, short conical thorns.
  const ys = [];
  for (let y = 272; y >= -18; y -= 12) ys.push(y);
  const trunk = tube(ys.map((y) => [cxAt(y), y]), ys.map(rAt));
  shadeTube(ctx, trunk, BARK);
  ctx.save();
  ctx.clip(trunk.path);
  for (let k = 0; k < 18; k++) {
    const f = rand(-0.85, 0.85), y0 = rand(-14, 210), y1 = y0 + rand(30, 90);
    const pts = [];
    for (let y = y0; y <= y1; y += 6) pts.push([cxAt(y) + f * rAt(y) + wob(y / 9 + k * 3) * 0.4, y]);
    strokePath(ctx, pts, f > 0.25 && k % 2 ? rgba("#7a9a86", 0.12) : rgba("#030806", 0.4), rand(0.3, 0.6));
  }
  for (let k = 0; k < 10; k++) {
    const y = rand(-6, 250), r = rAt(y), cx = cxAt(y);
    ctx.strokeStyle = rgba("#030806", 0.3);
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(cx - r * rand(0.4, 1), y - r * 0.1);
    ctx.quadraticCurveTo(cx, y + r * 0.34, cx + r * rand(0.3, 1), y - r * 0.1);
    ctx.stroke();
  }
  for (let k = 0; k < 14; k++) {
    const y = rand(0, 240), cx = cxAt(y) + rAt(y) * rand(-0.2, 0.8);
    for (let j = 0; j < 7; j++) {
      disc(ctx, rgba(j % 2 ? "#9ab4a2" : "#7a9a86", rand(0.08, 0.2)), cx + rand(-2.4, 2.4), y + rand(-1.8, 1.8), rand(0.5, 1.4), rand(0.4, 1));
    }
  }
  for (let k = 0; k < 26; k++) {
    const y = rand(-4, 236), f = rand(-0.7, 0.75), x = cxAt(y) + f * rAt(y);
    const lit = f > 0.2;
    fillPoly(ctx, rgba("#020604", 0.45), [[x - 0.6, y + 1.2], [x + 1.6, y + 1.8], [x + 0.6, y + 0.4]]);
    fillPoly(ctx, lit ? "#3e5a4a" : "#16241b", [[x - 1, y + 0.9], [x + 1, y + 0.9], [x + 0.2, y - 1.7]]);
    fillPoly(ctx, lit ? "#6e8e7a" : "#2a3e32", [[x + 0.2, y - 1.7], [x + 1, y + 0.9], [x + 0.35, y + 0.9]]);
  }
  ctx.restore();
  for (let k = 0; k < 18; k++) {
    const y = rand(-4, 226), side = k % 2 ? 1 : -1;
    if ((side < 0 && y > 180 && y < 218) || (side > 0 && y > 136 && y < 164)) continue;
    const x = cxAt(y) + side * rAt(y) * 0.96;
    fillPoly(ctx, side > 0 ? "#4a6656" : "#0a140e", [[x, y - 1.3], [x + side * 2.6, y - 1.5], [x, y + 1.1]]);
  }
  // The strangler liana winding up it, in front where it crosses.
  for (const [y0, y1] of [[180, 150], [116, 86], [52, 22]]) {
    const x0 = cxAt(y0) - rAt(y0) * 1.04, x1 = cxAt(y1) + rAt(y1) * 1.04;
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + 3;
    taper(ctx, "#0c1a10", x0, y0, mx, my, x1, y1, 2.8, 2.2);
    ctx.strokeStyle = rgba("#5a7a62", 0.55);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0 - 1.2);
    ctx.quadraticCurveTo(mx, my - 1.2, x1, y1 - 1);
    ctx.stroke();
  }

  // Where the limb leaves the trunk: the bark folds round it in a collar.
  const jx = cxAt(py - 7) - rAt(py - 7) * 0.96;
  const topY = upper(jx - 9), lowY = lower(jx - 9);
  ctx.fillStyle = "#18271e";
  ctx.beginPath();
  ctx.moveTo(jx + 1.5, topY - 10);
  ctx.quadraticCurveTo(jx + 0.5, topY, jx - 10, topY);
  ctx.lineTo(jx + 2, topY + 3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba("#6a8a76", 0.5);
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.moveTo(jx + 1.5, topY - 10);
  ctx.quadraticCurveTo(jx + 0.5, topY, jx - 10, topY);
  ctx.stroke();
  ctx.fillStyle = "#050a07";
  ctx.beginPath();
  ctx.moveTo(jx + 1.5, lowY + 11);
  ctx.quadraticCurveTo(jx + 0.5, lowY, jx - 10, lowY);
  ctx.lineTo(jx + 2, lowY - 3);
  ctx.closePath();
  ctx.fill();
  for (let k = 0; k < 4; k++) {
    const x = jx - 2 - k * 2.4;
    ctx.strokeStyle = rgba(k % 2 ? "#020604" : "#4a6656", k % 2 ? 0.45 : 0.3);
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(x, upper(x) + 1);
    ctx.quadraticCurveTo(x - 2.6, (upper(x) + lower(x)) / 2, x, lower(x) - 1);
    ctx.stroke();
  }

  // Plank buttresses: thin walls of root flaring from the trunk, the moon
  // along their top edges.
  const plank = (side, yTop, reach, stops, rim) => {
    const x0 = cxAt(yTop) + side * rAt(yTop) * 0.9;
    const xg = tx + side * reach;
    const foot = cxAt(266) + side * rAt(266) * 0.55;
    ctx.beginPath();
    ctx.moveTo(x0, yTop);
    ctx.bezierCurveTo(x0 + side * 2, yTop + 30, xg - side * reach * 0.35, 262, xg, 268);
    ctx.lineTo(foot, 270);
    ctx.quadraticCurveTo(cxAt(240) + side * rAt(240) * 0.9, 240, x0 - side * 1, yTop);
    ctx.closePath();
    ctx.fillStyle = hgrad(ctx, Math.min(x0, xg), Math.max(x0, xg), side < 0 ? stops : flip(stops));
    ctx.fill();
    ctx.strokeStyle = rgba("#6a8a76", rim);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x0, yTop);
    ctx.bezierCurveTo(x0 + side * 2, yTop + 30, xg - side * reach * 0.35, 262, xg, 268);
    ctx.stroke();
    for (let k = 1; k < 4; k++) {
      const f = k / 4;
      ctx.strokeStyle = rgba("#020604", 0.3);
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      ctx.moveTo(lerp(x0, foot, f * 0.6), lerp(yTop, 268, f * 0.7) + 2);
      ctx.quadraticCurveTo(lerp(x0, xg, f) + side * 3, 262, lerp(xg, foot, f), 269);
      ctx.stroke();
    }
    taper(ctx, "#0a140e", xg, 267.5, xg + side * 10, 269.5, xg + side * 24, 271, 2.6, 0.7);
  };
  plank(-1, 232, 34, [[0, "#04080a"], [1, "#0a120d"]], 0.2);
  plank(-1, 198, 58, [[0, "#060c08"], [0.6, "#0e1a13"], [1, "#16241b"]], 0.55);
  plank(1, 206, 54, [[0, "#0e1a13"], [0.5, "#24382c"], [1, "#3a5444"]], 0.6);
  // A buttress coming straight at us: a ridge, dark on one face, lit on
  // the other.
  const fx = cxAt(220) + 2;
  ctx.fillStyle = "#0a140e";
  ctx.beginPath();
  ctx.moveTo(fx, 212);
  ctx.quadraticCurveTo(fx - 2, 252, fx - 14, 270);
  ctx.lineTo(fx + 1, 270);
  ctx.quadraticCurveTo(fx + 0.5, 240, fx, 212);
  ctx.fill();
  ctx.fillStyle = hgrad(ctx, fx, fx + 12, [[0, "#3e5848"], [1, "#1a281f"]]);
  ctx.beginPath();
  ctx.moveTo(fx, 212);
  ctx.quadraticCurveTo(fx + 0.5, 240, fx + 1, 270);
  ctx.lineTo(fx + 12, 270);
  ctx.quadraticCurveTo(fx + 3, 250, fx, 212);
  ctx.fill();
  strokePath(ctx, [[fx, 212], [fx + 0.4, 236], [fx + 0.8, 256], [fx + 1, 270]], rgba("#7a9a86", 0.6), 0.6);

  // Moss along the top of the limb, a beard of it under; roots hanging
  // down, two of them reaching the ground; a liana.
  for (let x = tx - 136; x < tx - 6; x += 1.3) {
    if (Math.abs(x - perch.x) < 26 && rand() < 0.75) continue;
    const y = upper(x);
    disc(ctx, rgba(rand() < 0.5 ? "#2a5634" : "#3a7044", 0.9), x + rand(-0.5, 0.5), y + rand(-0.2, 0.7), rand(0.7, 1.7), rand(0.5, 1.1));
    if (rand() < 0.2) disc(ctx, "#78ac7a", x, y - rand(0.4, 1), 0.35);
  }
  for (let x = tx - 132; x < tx - 8; x += rand(2, 5)) {
    const y = lower(x);
    blade(ctx, rgba("#1e3a26", 0.85), x, y - 0.5, x + rand(-1, 1), y + rand(2.5, 8), 0.9, rand(-0.6, 0.6));
  }
  for (const [x, length] of [[tx - 12, 20], [tx - 20, 36], [tx - 96, 64], [tx - 104, 26], [tx - 112, 66], [tx - 121, 16], [tx - 128, 40]]) {
    const y0 = lower(x) - 0.5, y1 = Math.min(268, y0 + length);
    const sway = rand(-2, 2), end = x + sway * 0.4 + rand(-1, 1);
    taper(ctx, "#132018", x, y0, x + sway, (y0 + y1) / 2, end, y1, 1.1, 0.55);
    strokePath(ctx, [[x + 0.4, y0 + 1], [x + sway + 0.3, (y0 + y1) / 2], [end + 0.25, y1 - 1]], rgba("#5a7a66", 0.35), 0.3);
    if (y1 < 266) disc(ctx, "#a8a47e", end, y1, 0.45, 0.7);
  }
  {
    const lx = tx - 116, ly = lower(lx) - 0.5;
    taper(ctx, "#0e1a12", lx, ly, lx + 8, ly + 22, lx + 2, ly + 40, 1.8, 1.5);
    taper(ctx, "#0e1a12", lx + 2, ly + 40, lx - 6, ly + 52, lx - 2, 270, 1.5, 1.2);
    strokePath(ctx, [[lx + 0.6, ly + 2], [lx + 6, ly + 20], [lx + 2.6, ly + 40], [lx - 3.4, ly + 52], [lx - 1.4, 268]], rgba("#5a7a62", 0.45), 0.4);
  }
  // Leaves at the limb's end, a bromeliad by the trunk, ferns, an orchid.
  leafClump(ctx, rand, tx - 166, py - 41, 9, LEAVES, "#2a5a3a");
  leafClump(ctx, rand, tx - 170, py - 10, 8, LEAVES, "#2a5a3a");
  leafClump(ctx, rand, tx - 152, py - 28, 6, LEAVES, "#2a5a3a");
  bromeliad(ctx, tx - 18, upper(tx - 18) + 1.2, 7.5, -0.1);
  for (const [dx, angle, droop, length] of [[-126, -2.3, 1.1, 14], [-122, -1.7, 0.9, 12], [-118, -1.1, 0.8, 11], [-114, -0.6, 0.7, 9]]) {
    fern(ctx, tx + dx, upper(tx + dx) + 0.6, length, angle, droop, dx % 4 ? "#2a6a3a" : "#1e5230");
  }
  orchidSpray(ctx, tx - 132, lower(tx - 132) - 0.5, -1, 12);

  // On the trunk: another bromeliad, an orchid, a fern; on the east limb
  // its leaves.
  bromeliad(ctx, cxAt(232) + rAt(232) * 0.85, 232, 6.5, 0.35);
  orchidSpray(ctx, cxAt(168) - rAt(168) * 0.7, 168, -1, 9);
  for (let k = 0; k < 4; k++) fern(ctx, cxAt(110) + 4, 110, 10 - k, -0.2 + k * 0.5, 1.2, k % 2 ? "#245e34" : "#1a4a2a");
  leafClump(ctx, rand, tx + 94, 110, 10, LEAVES, "#2a5a3a");
  leafClump(ctx, rand, tx + 78, 102, 7, LEAVES, "#2a5a3a");
  leafClump(ctx, rand, tx + 62, 118, 5, LEAVES, "#2a5a3a");
  // The crown: the canopy closing over the limbs.
  for (let i = 0; i < 28; i++) {
    const x = tx + rand(-84, 104), y = rand(-16, 30) + Math.abs(x - tx) * 0.1;
    leafClump(ctx, rand, x, y, rand(8, 15), LEAVES, "#2a5a3a");
  }
}

// ---------------------------------------------------------------- the jungle

// Paints `draw` on its own small canvas at this layer's detail, then lays it
// down at (x, y): so a leaf can have real holes cut through it.
function cutout(ctx, x, y, w, h, draw) {
  const m = ctx.getTransform();
  const res = Math.hypot(m.a, m.b) || 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(w * res));
  canvas.height = Math.max(1, Math.ceil(h * res));
  const g = canvas.getContext("2d");
  g.setTransform(res, 0, 0, res, -x * res, -y * res);
  draw(g);
  ctx.drawImage(canvas, x, y, canvas.width / res, canvas.height / res);
}

// Which way is up in a leaf's own frame, once it is turned to `angle`.
const upIn = (angle) => [-Math.sin(angle), -Math.cos(angle)];

// Shading across a leaf, from its moonlit side to its shaded side. tones:
// [dark, mid, lit, vein, rim].
function leafShade(g, angle, cx, half, tones) {
  const [ux, uy] = upIn(angle);
  const grad = g.createLinearGradient(cx + ux * half, uy * half, cx - ux * half, -uy * half);
  grad.addColorStop(0, tones[2]);
  grad.addColorStop(0.45, tones[1]);
  grad.addColorStop(1, tones[0]);
  return grad;
}

// A fine line of moonlight along the upper edge of `path`.
function rimEdge(g, path, angle, color) {
  const [ux, uy] = upIn(angle);
  g.save();
  g.clip(path);
  g.translate(-ux * 0.45, -uy * 0.45);
  g.strokeStyle = color;
  g.lineWidth = 0.6;
  g.stroke(path);
  g.restore();
}

const dimTones = (tones, amount) => tones.map((c) => mix(c, "#000000", amount));

// A monstera leaf, `len` long from where its stalk meets it: broad and
// heart-shaped, split from the edge most of the way to the midrib along its
// veins, a row of holes beside the midrib, all cut clean through.
function monsteraLeaf(g, x, y, len, angle, tones) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  const w = len * 0.5;
  const hw = (u) => w * Math.sin(Math.PI * Math.min(1, u ** 0.8)) ** 0.65 * (1 - 0.12 * u);
  const ex = (u) => len * (u - 0.1 * Math.sin(Math.PI * u) * (1 - u) ** 2);
  const outline = new Path2D();
  outline.moveTo(len * 0.03, 0);
  for (let k = 1; k <= 32; k++) outline.lineTo(ex(k / 32), -hw(k / 32));
  for (let k = 31; k >= 1; k--) outline.lineTo(ex(k / 32), hw(k / 32));
  outline.closePath();
  g.fillStyle = leafShade(g, angle, len * 0.5, w, tones);
  g.fill(outline);
  g.strokeStyle = tones[3];
  g.lineCap = "round";
  g.lineWidth = len * 0.022;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.5, len * 0.015, len * 0.96, 0);
  g.stroke();
  g.lineWidth = len * 0.009;
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const u = 0.1 + k * 0.12;
      g.beginPath();
      g.moveTo(len * u, 0);
      g.quadraticCurveTo(len * (u + 0.04), s * hw(u) * 0.5, ex(u + 0.09), s * hw(u + 0.09) * 0.9);
      g.stroke();
    }
  }
  rimEdge(g, outline, angle, tones[4]);
  g.globalCompositeOperation = "destination-out";
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const u = 0.16 + k * 0.125 + (s > 0 ? 0.03 : 0);
      if (u > 0.88) break;
      const e = [ex(u + 0.05), s * hw(u + 0.05) * 1.2];
      const i = [len * (u - 0.02), s * hw(u) * 0.36];
      const gap = len * (0.016 + k * 0.003);
      g.beginPath();
      g.moveTo(i[0], i[1]);
      g.quadraticCurveTo((i[0] + e[0]) / 2 - gap * 0.6, (i[1] + e[1]) / 2, e[0] - gap, e[1]);
      g.lineTo(e[0] + gap, e[1]);
      g.quadraticCurveTo((i[0] + e[0]) / 2 + gap * 0.6, (i[1] + e[1]) / 2, i[0], i[1]);
      g.fill();
      if (k % 2 === (s > 0 ? 1 : 0) && k < 5) {
        g.beginPath();
        g.ellipse(len * (u + 0.065), s * hw(u) * 0.2, len * 0.032, len * 0.013, s * 0.45, 0, tau);
        g.fill();
      }
    }
  }
  g.globalCompositeOperation = "source-over";
  g.restore();
}

// A monstera: split leaves on long stalks arching out of one root, the
// farthest leaves darkest, each leaf on its own sheet so its holes show
// what is behind it.
function monstera(ctx, rand, x, base, size, tones) {
  const leaves = [];
  for (let k = 0; k < 7; k++) {
    const spread = (k / 6) * 2 - 1;
    const lift = size * rand(0.5, 0.95) * (1 - Math.abs(spread) * 0.35);
    leaves.push({ spread, depth: rand(), ax: x + spread * size * 0.6 + rand(-2, 2), ay: base - lift, len: size * rand(0.42, 0.56) });
  }
  leaves.sort((m, n) => m.depth - n.depth);
  for (const l of leaves) {
    const t = dimTones(tones, (1 - l.depth) * 0.45);
    ctx.strokeStyle = t[1];
    ctx.lineWidth = Math.max(0.6, size * 0.022);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + l.spread * 2, base);
    ctx.quadraticCurveTo(x + l.spread * size * 0.12, l.ay + (base - l.ay) * 0.1, l.ax, l.ay);
    ctx.stroke();
    const tilt = lerp(-0.4, 0.8, Math.abs(l.spread)) + rand(-0.15, 0.15);
    const angle = l.spread >= 0 ? tilt : Math.PI - tilt;
    const r = l.len * 1.15;
    cutout(ctx, l.ax - r, l.ay - r, r * 2, r * 2, (g) => monsteraLeaf(g, l.ax, l.ay, l.len, angle, t));
  }
}

// A long paddle leaf, a heliconia's or a banana's, torn across here and
// there along its veins by the rain.
function paddle(ctx, rand, x, y, len, angle, width, tones) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const path = new Path2D();
  path.moveTo(0, 0);
  path.quadraticCurveTo(len * 0.2, -width, len * 0.6, -width * 0.95);
  path.quadraticCurveTo(len * 0.93, -width * 0.7, len, 0);
  path.quadraticCurveTo(len * 0.9, width * 0.75, len * 0.6, width * 0.9);
  path.quadraticCurveTo(len * 0.2, width, 0, 0);
  ctx.fillStyle = leafShade(ctx, angle, len * 0.5, width, tones);
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  ctx.strokeStyle = rgba(tones[3], 0.35);
  ctx.lineWidth = 0.25;
  ctx.beginPath();
  for (let u = 0.08; u < 0.95; u += 0.06) {
    ctx.moveTo(len * u, 0);
    ctx.lineTo(len * (u + 0.05), -width);
    ctx.moveTo(len * u, 0);
    ctx.lineTo(len * (u + 0.05), width);
  }
  ctx.stroke();
  ctx.strokeStyle = "#020805";
  ctx.lineWidth = 0.45;
  for (let k = 0; k < 3; k++) {
    const u = rand(0.25, 0.85), s = rand() < 0.5 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(len * u, s * width * rand(0.15, 0.4));
    ctx.lineTo(len * (u + 0.06), s * width * 1.1);
    ctx.stroke();
  }
  ctx.restore();
  rimEdge(ctx, path, angle, tones[4]);
  ctx.strokeStyle = tones[3];
  ctx.lineWidth = Math.max(0.35, width * 0.1);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, width * 0.05, len * 0.97, 0);
  ctx.stroke();
  ctx.restore();
}

// A heliconia's flower spike: red boat-shaped bracts, tipped with yellow,
// climbing a stem in a zigzag.
function heliconiaBloom(ctx, x, base, h, lean) {
  const at = (u) => [x + lean * h * u * u, base - h * u];
  strokePath(ctx, [at(0), at(0.25), at(0.5), at(0.75), at(1)], "#1e4024", 0.8);
  for (let k = 0; k < 7; k++) {
    const [bx, by] = at(0.5 + k * 0.075);
    const side = k % 2 ? 1 : -1;
    const size = 4.4 - k * 0.38;
    const a = -Math.PI / 2 + side * 0.95;
    leaf(ctx, "#5e0c1a", bx, by + 0.5, size, size * 0.36, a + side * 0.06);
    leaf(ctx, "#b02236", bx, by, size, size * 0.3, a);
    leaf(ctx, "#e0503e", bx, by - 0.25, size * 0.8, size * 0.1, a - side * 0.1);
    disc(ctx, "#e8c050", bx + Math.cos(a) * size * 0.92, by + Math.sin(a) * size * 0.92, 0.5, 0.4);
  }
}

// A heliconia: tall paddle leaves on long stalks and spikes of bracts
// rising between them.
function heliconia(ctx, rand, x, base, h, tones) {
  const blades = [];
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 2 + (k - 2.5) * 0.2 + rand(-0.08, 0.08);
    blades.push({ k, a, stalk: h * rand(0.32, 0.5), len: h * rand(0.42, 0.55), depth: rand() });
  }
  blades.sort((m, n) => m.depth - n.depth);
  blades.forEach((b, i) => {
    const t = dimTones(tones, (1 - b.depth) * 0.4);
    const sx = x + (b.k - 2.5) * 1.1;
    const ex = sx + Math.cos(b.a) * b.stalk, ey = base + Math.sin(b.a) * b.stalk;
    taper(ctx, t[0], sx, base, (sx + ex) / 2, (base + ey) / 2, ex, ey, 1.4, 0.9);
    const out = Math.cos(b.a) >= 0 ? 1 : -1;
    paddle(ctx, rand, ex, ey, b.len, b.a + out * 0.22, b.len * 0.2, t);
    if (i === 2) {
      heliconiaBloom(ctx, x - 1.5, base, h * 0.66, -0.06);
      heliconiaBloom(ctx, x + 2.5, base, h * 0.5, 0.1);
    }
  });
}

// A palm frond: a rachis arching out from (x, y) and drooping, its
// leaflets hanging from both sides.
function frond(ctx, x, y, len, angle, tones) {
  const dir = Math.cos(angle) >= 0 ? 1 : -1;
  const droop = 1.1 + Math.abs(Math.cos(angle)) * 0.6;
  const n = 14, step = len / n;
  let px = x, py = y;
  const pts = [[x, y]];
  for (let j = 1; j <= n; j++) {
    const u = j / n, a = angle + dir * droop * u ** 1.6;
    px += Math.cos(a) * step;
    py += Math.sin(a) * step;
    pts.push([px, py, a, u]);
  }
  for (const [qx, qy, a, u] of pts.slice(1)) {
    const l = (1 - u * 0.6) * len * 0.2;
    for (const s of [-1, 1]) {
      const la = a + s * 1.25;
      const d = Math.atan2(Math.sin(Math.PI / 2 - la), Math.cos(Math.PI / 2 - la));
      leaf(ctx, u > 0.5 && s < 0 ? tones[2] : tones[1], qx, qy, l, 0.55, la + d * 0.35);
    }
  }
  strokePath(ctx, pts, tones[0], 0.5);
}

// A palm: a slender ringed trunk curving up to a crown of feathered fronds.
function palm(ctx, rand, x, base, h, lean, tones, fronds = 9) {
  const top = [x + lean * h * 0.45, base - h];
  const mid = [x + lean * h * 0.08, base - h * 0.5];
  const w0 = Math.max(1.6, h * 0.045), w1 = Math.max(1.2, h * 0.03);
  taper(ctx, tones[0], x, base, mid[0], mid[1], top[0], top[1], w0, w1);
  for (let u = 0.06; u < 0.96; u += 0.045) {
    const px = (1 - u) * (1 - u) * x + 2 * (1 - u) * u * mid[0] + u * u * top[0];
    const py = (1 - u) * (1 - u) * base + 2 * (1 - u) * u * mid[1] + u * u * top[1];
    const half = lerp(w0, w1, u) / 2;
    strokePath(ctx, [[px - half, py], [px + half, py + 0.3]], rgba(tones[3], 0.4), 0.35);
  }
  const list = [];
  for (let k = 0; k < fronds; k++) {
    list.push({ a: -Math.PI / 2 + ((k + 0.5) / fronds - 0.5) * 3.4 + rand(-0.12, 0.12), len: h * rand(0.3, 0.42) + 8, depth: rand() });
  }
  list.sort((m, n) => m.depth - n.depth);
  for (const f of list) frond(ctx, top[0], top[1], f.len, f.a, dimTones(tones, (1 - f.depth) * 0.35));
}

// An elephant ear's leaf: heart-shaped, hanging tip-down from the sinus
// where its stalk meets it, pale veins fanning through it.
function heartLeaf(ctx, x, y, len, angle, tones) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const pts = [[0.02, 0], [-0.16, -0.26], [-0.02, -0.44], [0.32, -0.5], [0.7, -0.3], [1, 0], [0.7, 0.3], [0.32, 0.5], [-0.02, 0.44], [-0.16, 0.26]]
    .map(([u, v]) => [u * len, v * len]);
  const path = new Path2D();
  curveThrough(path, pts, { closed: true });
  ctx.fillStyle = leafShade(ctx, angle, len * 0.4, len * 0.5, tones);
  ctx.fill(path);
  ctx.strokeStyle = rgba(tones[3], 0.6);
  ctx.lineCap = "round";
  ctx.lineWidth = len * 0.022;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len * 0.96, 0);
  ctx.stroke();
  ctx.lineWidth = len * 0.011;
  ctx.beginPath();
  for (const s of [-1, 1]) {
    for (const u of [0.14, 0.32, 0.5, 0.68]) {
      ctx.moveTo(u * len, 0);
      ctx.quadraticCurveTo((u + 0.12) * len, s * 0.2 * len, (u + 0.22) * len, s * 0.44 * len * (1 - u * 0.55));
    }
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-0.04 * len, s * 0.2 * len, -0.11 * len, s * 0.33 * len);
  }
  ctx.stroke();
  rimEdge(ctx, path, angle, tones[4]);
  ctx.restore();
}

// An elephant ear: great heart-shaped leaves on stout stalks.
function elephantEar(ctx, rand, x, base, size, tones) {
  const list = [];
  for (let k = 0; k < 4; k++) {
    const s = k % 2 ? 1 : -1;
    list.push({ s, ax: x + s * size * rand(0.12, 0.45), ay: base - size * rand(0.55, 1), len: size * rand(0.5, 0.7), depth: rand() });
  }
  list.sort((m, n) => m.depth - n.depth);
  for (const l of list) {
    const t = dimTones(tones, (1 - l.depth) * 0.45);
    ctx.strokeStyle = t[1];
    ctx.lineWidth = Math.max(0.8, size * 0.04);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + l.s * 2, l.ay + (base - l.ay) * 0.3, l.ax, l.ay);
    ctx.stroke();
    heartLeaf(ctx, l.ax, l.ay, l.len, Math.PI / 2 - l.s * rand(0.5, 0.95), t);
  }
}

// A carved stela leaning in the undergrowth: a jaguar's head in profile in
// a frame, a column of glyph blocks below, moss on its shoulders.
function stela(ctx, rand, x, base, h, w, lean) {
  ctx.save();
  ctx.translate(x, base);
  ctx.rotate(lean);
  fillPoly(ctx, "#121a15", [[w / 2, -h + 2], [w / 2 + 2.6, -h + 3.4], [w / 2 + 2.6, 0.5], [w / 2, 0.5]]);
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0.5);
  ctx.lineTo(-w / 2, -h + 4);
  ctx.quadraticCurveTo(-w / 2, -h, -w / 2 + 4, -h);
  ctx.lineTo(w / 2 - 4, -h);
  ctx.quadraticCurveTo(w / 2, -h, w / 2, -h + 4);
  ctx.lineTo(w / 2, 0.5);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, -w / 2, w / 2, [[0, "#5e7266"], [0.25, "#42544a"], [1, "#28332c"]]);
  ctx.fill();
  ctx.fillStyle = vgrad(ctx, -h, 0, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.4)"]]);
  ctx.fill();
  // Each line cut in: dark in the groove, a lit lip below it.
  const carve = (draw, width = 0.5) => {
    ctx.save();
    ctx.translate(0.35, 0.4);
    ctx.strokeStyle = rgba("#a2b8aa", 0.4);
    ctx.lineWidth = width;
    ctx.beginPath();
    draw();
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "#121814";
    ctx.lineWidth = width;
    ctx.beginPath();
    draw();
    ctx.stroke();
  };
  const fx0 = -w / 2 + 2, fx1 = w / 2 - 2, fy0 = -h + 3, fy1 = -h * 0.5;
  carve(() => ctx.rect(fx0, fy0, fx1 - fx0, fy1 - fy0), 0.55);
  // Balam, the jaguar, as the scribes wrote it: a square head facing west,
  // a squared eye with a scroll at its corner, a curled brow, a snout with
  // a curling nostril, a hooked fang, rosettes on the cheek.
  const jx = (fx0 + fx1) / 2 + 0.8, jy = (fy0 + fy1) / 2 + 0.4;
  const s = (fx1 - fx0) / 12;
  carve(() => roundQuad(ctx, [[jx - s * 2.6, jy - s * 3.2], [jx + s * 4, jy - s * 3.2], [jx + s * 4, jy + s * 2.8], [jx - s * 2.6, jy + s * 2.8]], s * 1.4));
  carve(() => roundQuad(ctx, [[jx - s * 4.6, jy - s * 0.6], [jx - s * 2.6, jy - s * 0.6], [jx - s * 2.6, jy + s * 2.4], [jx - s * 4.6, jy + s * 2.4]], s * 0.7));
  carve(() => ctx.arc(jx + s * 3, jy - s * 3.4, s * 1.1, Math.PI, 0));
  carve(() => roundQuad(ctx, [[jx - s * 1.8, jy - s * 2.2], [jx + s * 0.2, jy - s * 2.2], [jx + s * 0.2, jy - s * 0.4], [jx - s * 1.8, jy - s * 0.4]], s * 0.5));
  carve(() => ctx.arc(jx - s * 0.6, jy - s * 1.2, s * 0.35, 0, tau), 0.4);
  carve(() => ctx.arc(jx + s * 0.6, jy - s * 0.1, s * 0.5, -Math.PI / 2, Math.PI), 0.4);
  carve(() => {
    ctx.moveTo(jx - s * 2.2, jy - s * 2.6);
    ctx.quadraticCurveTo(jx - s * 0.6, jy - s * 3.6, jx + s * 0.8, jy - s * 2.6);
  }, 0.4);
  carve(() => ctx.arc(jx - s * 4, jy, s * 0.45, Math.PI * 0.2, Math.PI * 1.7), 0.4);
  carve(() => {
    ctx.moveTo(jx - s * 4.6, jy + s * 1.4);
    ctx.lineTo(jx - s * 1.4, jy + s * 1.4);
    ctx.moveTo(jx - s * 3.2, jy + s * 1.4);
    ctx.quadraticCurveTo(jx - s * 3.3, jy + s * 2.4, jx - s * 2.6, jy + s * 2.6);
  }, 0.45);
  for (const [dx, dy] of [[2.2, -1.4], [3, 0.8], [1.4, 1.4]]) {
    carve(() => ctx.arc(jx + s * dx, jy + s * dy, s * 0.6, 0, tau), 0.4);
    disc(ctx, "#121814", jx + s * dx, jy + s * dy, s * 0.18);
  }
  const gw = (fx1 - fx0) / 2 - 0.6;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const gx = fx0 + c * (gw + 1.2), gy = fy1 + 2 + r * (gw + 1.2);
      if (gy + gw > -2) continue;
      carve(() => roundQuad(ctx, [[gx, gy], [gx + gw, gy], [gx + gw, gy + gw], [gx, gy + gw]], 1.2), 0.45);
      carve(() => ctx.arc(gx + gw * 0.45, gy + gw * 0.5, gw * 0.2, 0.6, 5.4), 0.4);
    }
  }
  strokePath(ctx, [[w / 2 - 3, -h * 0.34], [w / 2 - 5, -h * 0.24], [w / 2 - 4, -h * 0.14], [w / 2 - 6, -h * 0.03]], "#0c120e", 0.5);
  for (let k = 0; k < 22; k++) {
    const mx = rand(-w / 2, w / 2);
    disc(ctx, rgba(k % 3 ? "#2a5634" : "#3e7a48", 0.92), mx, -h + 0.6 + Math.abs(mx) * 0.08 + rand(-0.4, 1.2), rand(0.8, 1.8), rand(0.5, 1));
  }
  for (let k = 0; k < 7; k++) {
    const mx = rand(-w / 2 + 1, w / 2 - 1);
    blade(ctx, rgba("#1e3a26", 0.85), mx, -h + 1.5, mx + rand(-1, 1), -h + rand(4, 9), 0.9, rand(-0.5, 0.5));
  }
  ctx.restore();
}

// A tall smooth trunk in the far jungle, flaring into buttresses, the moon
// along its west edge, bromeliads on it.
function farTrunk(ctx, rand, x, w) {
  ctx.fillStyle = hgrad(ctx, x - w / 2, x + w / 2, [[0, "#1a4232"], [0.12, "#0a2016"], [0.6, "#04120a"], [1, "#020a06"]]);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, -4);
  ctx.lineTo(x + w / 2, -4);
  ctx.bezierCurveTo(x + w / 2 + 1, 150, x + w / 2, 218, x + w / 2 + 16, 252);
  ctx.lineTo(x - w / 2 - 18, 252);
  ctx.bezierCurveTo(x - w / 2, 220, x - w / 2 - 1, 150, x - w / 2, -4);
  ctx.closePath();
  ctx.fill();
  strokePath(ctx, [[x - w / 2 + 0.4, 0], [x - w / 2 + 0.2, 150], [x - w / 2 - 1.4, 214], [x - w / 2 - 12, 248]], rgba("#3e7a60", 0.5), 0.6);
  for (let k = 1; k < 5; k++) {
    const bx = x - w / 2 + (k * w) / 5;
    strokePath(ctx, [[bx, 6], [bx + rand(-1, 1), 120], [bx + rand(-1.5, 1.5), 226]], rgba("#010603", 0.6), 0.5);
  }
  fillPoly(ctx, hgrad(ctx, x - 5, x + 4, [[0, "#14382a"], [1, "#030c07"]]), [[x, 196], [x - 5, 252], [x + 4, 252]]);
  for (let k = 0; k < 3; k++) {
    const by = rand(70, 200), side = k % 2 ? 1 : -1;
    for (let j = 0; j < 7; j++) leaf(ctx, "#04140c", x + side * w * 0.5, by, 5, 1, -Math.PI / 2 + (j - 3) * 0.36);
  }
}

// A strangler fig: its host long rotted away, a lattice of roots grown
// together where the tree was.
function strangler(ctx, rand, x) {
  for (let k = 0; k < 6; k++) {
    const phase = rand(0, tau), off = (k - 2.5) * 3.2;
    const pts = [];
    for (let y = -4; y <= 252; y += 6) {
      const spread = y > 214 ? (k - 2.5) * (y - 214) * 0.45 : 0;
      pts.push([x + off + Math.sin(y / 22 + phase) * 4.4 * (1 - y / 420) + spread, y]);
    }
    strokePath(ctx, pts, k % 2 ? "#04120a" : "#061810", 3.2 - (k % 3) * 0.6);
    strokePath(ctx, pts.map(([px, py]) => [px - 1.1, py]), rgba("#2a5a44", 0.35), 0.45);
  }
}

// A tree fern: a thin shaggy trunk and an umbrella of fronds.
function treeFern(ctx, rand, x, base, h) {
  const tx = x + rand(-2, 2), ty = base - h;
  taper(ctx, "#030d08", x, base, x + 1, base - h * 0.5, tx, ty, 2.8, 2);
  for (let k = 0; k < 9; k++) {
    const a = -Math.PI / 2 + (k / 8 - 0.5) * 3.2;
    fern(ctx, tx, ty, h * 0.55 + rand(-3, 3), a, (Math.cos(a) >= 0 ? 1 : -1) * 1.3, k % 2 ? "#04140c" : "#082016");
  }
}

// The temple of the jaguar, as at Tikal: nine steep terraces, a stair up
// the middle, a shrine on top under a tall roof comb with a jaguar's mask,
// and the jungle growing all over it. Lit by the moon from the west.
function jaguarTemple(ctx, rand, x, foot) {
  const tiers = 8, tierH = 12, baseW = 128, topW = 40;
  const top = foot - tiers * tierH;
  const widthAt = (t) => lerp(baseW, topW, t / tiers);
  for (let t = 0; t < tiers; t++) {
    const y1 = foot - t * tierH, y0 = y1 - tierH;
    const wb = widthAt(t), wt = wb - 5, wn = t < tiers - 1 ? widthAt(t + 1) : 0;
    fillPoly(ctx, hgrad(ctx, x - wb / 2, x + wb / 2, [[0, "#3c6454"], [0.18, "#284a3e"], [0.55, "#1a3a30"], [1, "#0e231c"]]),
      [[x - wt / 2, y0], [x + wt / 2, y0], [x + wb / 2, y1], [x - wb / 2, y1]]);
    fillPoly(ctx, "rgba(4,14,10,0.55)", [[x - wt / 2, y0], [x + wt / 2, y0], [x + wt / 2 + 0.6, y0 + 2.2], [x - wt / 2 - 0.6, y0 + 2.2]]);
    strokePath(ctx, [[x - wt / 2 - 0.2, y0 + 4.6], [x + wt / 2 + 0.4, y0 + 4.6]], rgba("#4e7a66", 0.45), 0.5);
    strokePath(ctx, [[x - wt / 2 - 0.2, y0 + 5.4], [x + wt / 2 + 0.4, y0 + 5.4]], rgba("#06120c", 0.6), 0.5);
    for (const s of [-1, 1]) {
      // The ledge, where the next terrace steps in, catches the moon.
      strokePath(ctx, [[x + s * wt / 2, y0 + 0.2], [x + s * wn / 2, y0 + 0.2]], rgba(s < 0 ? "#86b4a0" : "#4e7a66", 0.8), 0.7);
      strokePath(ctx, [[x + s * (wt / 2 - 3), y0 + 2], [x + s * (wb / 2 - 3.4), y1]], rgba("#06120c", 0.5), 0.5);
    }
  }
  // The stair.
  const sw0 = 22, sw1 = 13;
  fillPoly(ctx, vgrad(ctx, top, foot, [[0, "#2e5446"], [1, "#183a2e"]]), [[x - sw1 / 2, top], [x + sw1 / 2, top], [x + sw0 / 2, foot], [x - sw0 / 2, foot]]);
  for (let y = top + 1.5; y < foot; y += 2.2) {
    const half = lerp(sw1, sw0, (y - top) / (foot - top)) / 2;
    strokePath(ctx, [[x - half, y], [x + half, y]], rgba("#06140e", 0.55), 0.4);
    strokePath(ctx, [[x - half, y + 0.6], [x + half * 0.2, y + 0.6]], rgba("#6a9a84", 0.22), 0.3);
  }
  for (const s of [-1, 1]) strokePath(ctx, [[x + (s * sw1) / 2, top], [x + (s * sw0) / 2, foot]], s < 0 ? rgba("#7aa892", 0.55) : rgba("#06120c", 0.7), 0.8);
  // The shrine, its doorway dark.
  const sh = 15, sx0 = x - 17, sx1 = x + 17;
  fillPoly(ctx, hgrad(ctx, sx0, sx1, [[0, "#3c6454"], [0.3, "#284a3e"], [1, "#10261e"]]), [[sx0, top - sh], [sx1, top - sh], [sx1, top], [sx0, top]]);
  fillPoly(ctx, "#0a1c14", [[sx0 - 1.5, top - sh], [sx1 + 1.5, top - sh], [sx1 + 1.5, top - sh + 3], [sx0 - 1.5, top - sh + 3]]);
  strokePath(ctx, [[sx0 - 1.5, top - sh], [sx1 + 1.5, top - sh]], rgba("#86b4a0", 0.7), 0.6);
  ctx.beginPath();
  roundQuad(ctx, [[x - 3.6, top - 10], [x + 3.6, top - 10], [x + 3.6, top], [x - 3.6, top]], 0.6);
  ctx.fillStyle = "#010503";
  ctx.fill();
  // The roof comb: openwork, and the jaguar's mask in the middle.
  const ch = 30, cy0 = top - sh - ch;
  fillPoly(ctx, hgrad(ctx, x - 12, x + 12, [[0, "#3a6252"], [0.35, "#24463a"], [1, "#0e241c"]]),
    [[x - 12, top - sh], [x - 8, cy0], [x + 8, cy0], [x + 12, top - sh]]);
  for (let r = 0; r < 3; r++) {
    for (const c of [-1, 1]) {
      const cx = x + c * 5.2, cy = cy0 + 6 + r * 8;
      ctx.beginPath();
      roundQuad(ctx, [[cx - 1.3, cy - 2.2], [cx + 1.3, cy - 2.2], [cx + 1.3, cy + 2.2], [cx - 1.3, cy + 2.2]], 0.4);
      ctx.fillStyle = "#03100a";
      ctx.fill();
    }
  }
  // In the middle, a lord seated in a niche: a headdress, shoulders, knees.
  ctx.beginPath();
  roundQuad(ctx, [[x - 3, cy0 + 4], [x + 3, cy0 + 4], [x + 3, cy0 + 26], [x - 3, cy0 + 26]], 1);
  ctx.fillStyle = "#061610";
  ctx.fill();
  fillPoly(ctx, "#4a7462", [[x - 2.2, cy0 + 9], [x - 0.6, cy0 + 5.2], [x + 0.4, cy0 + 6.6], [x + 2.2, cy0 + 5], [x + 1.8, cy0 + 9.5]]);
  disc(ctx, "#4a7462", x, cy0 + 11, 1.3, 1.5);
  fillPoly(ctx, "#3a6252", [[x - 2.4, cy0 + 13], [x + 2.4, cy0 + 13], [x + 2, cy0 + 19], [x - 2, cy0 + 19]]);
  fillPoly(ctx, "#2e5446", [[x - 2.8, cy0 + 19], [x + 2.8, cy0 + 19], [x + 2.6, cy0 + 22], [x - 2.6, cy0 + 22]]);
  strokePath(ctx, [[x - 8, cy0], [x + 8, cy0]], rgba("#86b4a0", 0.6), 0.6);
  strokePath(ctx, [[x - 12, top - sh], [x - 8, cy0]], rgba("#86b4a0", 0.5), 0.6);
  // The jungle climbing it: bushes on the ledges, roots and vines spilling
  // down, a tree grown out of its shoulder.
  for (let t = 0; t < tiers; t++) {
    const y0 = foot - (t + 1) * tierH, wt = widthAt(t) - 5;
    for (let k = 0; k < 3; k++) {
      if (rand() < 0.4) continue;
      const side = rand() < 0.5 ? -1 : 1;
      const bx = x + side * rand(sw0 / 2 + 4, Math.max(sw0 / 2 + 5, wt / 2 - 2));
      leafClump(ctx, rand, bx, y0 - 1, rand(2.5, 5), ["#0a2018", "#123026", "#1a4232"], "#3e6e58");
      if (rand() < 0.5) strokePath(ctx, [[bx, y0], [bx + rand(-1, 1), y0 + rand(6, 16)]], rgba("#0a2018", 0.9), 0.6);
    }
  }
  const tx = x + 36, ty = foot - 5 * tierH;
  for (let k = 0; k < 5; k++) strokePath(ctx, [[tx - k, ty + 1], [tx - k * 2 - 2, ty + 10 + k * 3], [tx - k * 3, ty + 22 + k * 5]], rgba("#081a12", 0.9), 0.7);
  taper(ctx, "#0a1e16", tx, ty, tx + 6, ty - 14, tx + 16, ty - 30, 3.4, 1.6);
  taper(ctx, "#0a1e16", tx + 8, ty - 16, tx + 2, ty - 24, tx - 4, ty - 30, 1.6, 0.8);
  leafClump(ctx, rand, tx + 18, ty - 34, 12, ["#081a12", "#0e2a1e", "#16382a"], "#3a6a54");
  leafClump(ctx, rand, tx - 4, ty - 32, 7, ["#081a12", "#0e2a1e", "#16382a"], "#3a6a54");
}

// The far jungle at night, in layers going back into the mist: domed
// crowns of distant trees, the temple of the jaguar standing up out of
// them under the moon, then nearer trunks of every kind, and the canopy
// closing over all of it except above the temple.
function jungleFar(ctx, rand, seed, p) {
  const crowns = (base, tone, top, glowAlpha) => {
    const swell = makeNoise(seed + base);
    for (let x = -30; x < W + 30; x += rand(18, 32)) {
      const y = base + swell(x / 40) * 10, r = rand(14, 26);
      for (let k = 0; k < 5; k++) disc(ctx, tone, x + rand(-r, r) * 0.7, y + rand(-r, r) * 0.3, r * rand(0.5, 0.8), r * rand(0.4, 0.6));
      glow(ctx, x - r * 0.3, y - r * 0.45, r * 0.8, top, glowAlpha, r * 0.35);
    }
    ctx.fillStyle = tone;
    ctx.fillRect(-10, base + 4, W + 20, H - base);
  };
  crowns(190, "#17402f", "#3a7058", 0.4);
  for (let x = -40; x < W + 60; x += 70) glow(ctx, x, 204, 110, "#3a7a60", 0.18, 16);
  jaguarTemple(ctx, rand, 196, 236);
  crowns(214, "#0f3022", "#24543e", 0.3);
  for (let x = -40; x < W + 60; x += 60) glow(ctx, x, 226, 100, "#3a7a60", 0.2, 14);
  // Nearer trunks, every one different.
  farTrunk(ctx, rand, 34, 17);
  farTrunk(ctx, rand, 352, 13);
  strangler(ctx, rand, 612);
  const PALM = ["#020a06", "#04120a", "#0c2a1c", "#1e4a34"];
  for (const [px, h, lean] of [[106, 128, 0.14], [292, 108, -0.18], [468, 138, 0.08], [536, 92, -0.14]]) palm(ctx, rand, px, 250, h, lean, PALM, 9);
  for (const [fx, h] of [[408, 38], [662, 30], [160, 26]]) treeFern(ctx, rand, fx, 250, h);
  for (let x = -40; x < W + 60; x += 56) glow(ctx, x, 244, 80, "#2e6a54", 0.2, 9);
  // The canopy, opening over the temple.
  const hang = makeNoise(seed + 3), ragged = makeNoise(seed + 4);
  const opening = (x) => {
    const u = (x - 196) / 104;
    return Math.abs(u) < 1 ? Math.cos((u * Math.PI) / 2) ** 2 : 0;
  };
  const edge = (x) => (48 + ((hang(x / 46) + 1) / 2) * 62 + ((ragged(x / 9) + 1) / 2) * 16) * (1 - opening(x) * 0.82);
  ctx.beginPath();
  ctx.moveTo(-4, -4);
  for (let x = -4; x <= W + 4; x += 2) ctx.lineTo(x, edge(x));
  ctx.lineTo(W + 4, -4);
  ctx.closePath();
  ctx.fillStyle = "#020a06";
  ctx.fill();
  for (let i = 0; i < 110; i++) {
    const x = rand(-10, W + 10);
    leafClump(ctx, rand, x, rand(-6, edge(clamp(x, 0, W)) - 8), rand(9, 20), ["#020a06", "#04120a", "#0a2416", "#0e2c1a"], "#1e4a2a");
  }
  // Palm fronds hanging over the rim of the opening, framing it.
  const DARK = ["#020a06", "#03100a", "#0a2416", "#16402a"];
  for (const [fx, a] of [[86, 0.5], [104, 1.1], [300, Math.PI - 0.6], [318, Math.PI - 1.2], [282, Math.PI - 0.2]]) {
    frond(ctx, fx, edge(fx) - 4, rand(30, 42), a, DARK);
  }
  // Curtains of vines and aerial roots, hanging in a few places.
  for (const cx of [40, 150, 250, 420, 540, 640]) {
    for (let i = 0; i < 6; i++) {
      const x = cx + rand(-14, 14), top = edge(clamp(x, 0, W)) - 2, length = rand(30, 120);
      const pts = [];
      for (let k = 0; k <= length; k += 3) pts.push([x + Math.sin(k / 9 + i) * 1.6, top + k]);
      strokePath(ctx, pts, "#03100a", i % 3 ? 0.5 : 0.8);
      if (i % 2) for (let k = 6; k < length; k += 10) leaf(ctx, "#0a2416", pts[Math.floor(k / 3)][0], top + k, 4.2, 1.2, Math.PI / 2 + (k % 20 ? 0.9 : -0.9));
    }
  }
  // Moonlight falling through the opening, and through smaller gaps.
  for (const [x, w, alpha] of [[148, 16, 0.13], [188, 26, 0.16], [232, 12, 0.11], [414, 14, 0.09], [592, 10, 0.08]]) {
    const top = edge(x) + 6;
    fillPoly(ctx, vgrad(ctx, top, 250, [[0, `rgba(191,232,200,${alpha})`], [1, "rgba(191,232,200,0)"]]),
      [[x, top], [x + w, top], [x + w + 54, 250], [x + 40, 250]]);
  }
  // The ground in front: ferns and broad leaves in silhouette along it.
  const ground = hills(seed + 1, { base: 248, amp: 10, period: 40, rough: 4 });
  fillHills(ctx, ground, p.far);
  for (let x = 4; x < W; x += rand(10, 20)) {
    const y = ground(x) + 1;
    for (let k = 0; k < 4; k++) {
      const a = -Math.PI / 2 + (k - 1.5) * 0.55;
      fern(ctx, x, y, rand(7, 12), a, (Math.cos(a) >= 0 ? 1 : -1) * 0.9, p.far);
    }
  }
  rimHills(ctx, ground, rgba("#2a5a44", 0.6));
}

// The jungle along the road, in groups with room between them: heliconias
// at the west end where the moon comes down, ferns, elephant ears.
const LEAF_TONES = ["#041a0e", "#0e3a22", "#22603a", "#3e8256", "#7ab88a"];
function jungleGarden(ctx, rand) {
  elephantEar(ctx, rand, 26, 266, 30, LEAF_TONES);
  heliconia(ctx, rand, 104, 266, 54, LEAF_TONES);
  heliconia(ctx, rand, 132, 266, 40, LEAF_TONES);
  elephantEar(ctx, rand, 668, 266, 26, LEAF_TONES);
  for (const [fx, count, size] of [[170, 6, 13], [192, 4, 9], [318, 5, 10], [446, 5, 11], [600, 4, 10]]) {
    for (let k = 0; k < count; k++) {
      const a = -Math.PI / 2 + (k / (count - 1) - 0.5) * 2.6;
      fern(ctx, fx, 266, size + rand(-2, 2), a, (Math.cos(a) >= 0 ? 1 : -1) * 1.1, k % 2 ? "#1e5a36" : "#2a6a40");
    }
  }
  // Grass over their roots, so they grow from the ground.
  for (const x of [26, 104, 132, 170, 192, 318, 446, 600, 668]) {
    for (let k = 0; k < 9; k++) {
      const bx = x + rand(-9, 9);
      blade(ctx, k % 2 ? "#143622" : "#0e2a1a", bx, 268, bx + rand(-2, 2), 268 - rand(3, 7), 1, rand(-0.5, 0.5));
    }
  }
}

// The nearest jungle, between us and the road: great leaves in silhouette,
// the moon along their edges.
function jungleFront(ctx, rand) {
  const NEAR = ["#010402", "#020805", "#05120a", "#0c2a1a", "#1e5034"];
  // (Clear of the portals: the way up at the west end, the way down at the
  // east, wherever the camera is.)
  monstera(ctx, rand, 170, 380, 74, NEAR);
  for (const a of [-2.4, -2.0, -1.4]) frond(ctx, 400, 372, rand(56, 70), a, NEAR);
  for (const [a, len] of [[-1.9, 46], [-1.5, 52], [-1.2, 40]]) paddle(ctx, rand, 590, 368, len, a, len * 0.2, NEAR);
  monstera(ctx, rand, 900, 380, 70, NEAR);
}

// The jaguars' perches and the stone jaguar by her memory, painted before
// the meadow so the grass grows over their feet.
function jungleProps(ctx, spec) {
  const rand = randomSeed(77031);
  const [, stone, branch] = spec.jaguars;
  // A monstera behind the fallen stone, a carved stela west of it, a young
  // palm behind the throne.
  monstera(ctx, rand, stone.x + 48, 258, 36, LEAF_TONES);
  stela(ctx, rand, 314, 258, 40, 15, -0.07);
  palm(ctx, rand, 606, 258, 30, -0.1, ["#061a0e", "#0e3a22", "#1e5034", "#3e8256"], 10);
  // A fallen temple stone, carved and mossy.
  const sx = stone.x;
  ctx.beginPath();
  roundQuad(ctx, [[sx - 24, stone.y], [sx + 24, stone.y], [sx + 26, 268], [sx - 26, 268]], 2.4);
  ctx.fillStyle = vgrad(ctx, stone.y, 268, [[0, "#6a7c70"], [0.2, "#4a5a50"], [1, "#2e3a32"]]);
  ctx.fill();
  for (const dx of [-14, 0, 12]) {
    // A carved glyph: a framed spiral.
    ctx.strokeStyle = "#26302a";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    roundQuad(ctx, [[sx + dx - 4, stone.y + 9], [sx + dx + 4, stone.y + 9], [sx + dx + 4, stone.y + 16], [sx + dx - 4, stone.y + 16]], 1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx + dx, stone.y + 12.5, 1.6, 0, Math.PI * 1.6);
    ctx.stroke();
    strokePath(ctx, [[sx + dx - 3.4, stone.y + 9.6], [sx + dx + 3.4, stone.y + 9.6]], rgba("#9aaca0", 0.6), 0.4);
  }
  for (let i = 0; i < 30; i++) disc(ctx, rgba(i % 3 ? "#2f5a3a" : "#4a7a4a", 0.9), sx + rand(-24, 24), stone.y + rand(-0.5, 3), rand(0.8, 2.2), rand(0.5, 1.2));
  ceiba(ctx, rand, branch.x + 60, branch);
  // The stone jaguar by her memory: red-painted, spotted with jade, as on
  // the old thrones, standing on its pedestal and facing the road.
  const jx = 636;
  ctx.beginPath();
  roundQuad(ctx, [[jx - 20, 256], [jx + 20, 256], [jx + 21, 268], [jx - 21, 268]], 1.4);
  ctx.fillStyle = vgrad(ctx, 256, 268, [[0, "#6a5444"], [0.2, "#4a3a2e"], [1, "#241a14"]]);
  ctx.fill();
  for (const dx of [-12, 0, 12]) {
    ctx.strokeStyle = rgba("#1a120c", 0.7);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(jx + dx, 262, 2.2, 0, tau);
    ctx.stroke();
  }
  strokePath(ctx, [[jx - 19, 256.5], [jx + 19, 256.5]], rgba("#a89078", 0.6), 0.5);
  drawJaguar(ctx, jx + 2, 256, -1, 0, { stand: 1, stone: true, size: 0.62 });
  for (let i = 0; i < 14; i++) blade(ctx, rgba(i % 2 ? "#2f5a3a" : "#4a7a4a", 0.9), jx + rand(-20, 20), 268, jx + rand(-21, 21), 268 - rand(3, 8), 1, rand(-1, 1));
}

// A broken boulder: a dark body, a moonlit top, a warm rim on the side
// facing `lightX`, a soft shadow under it.
function boulder(ctx, x, y, r, lightX) {
  const toward = lightX > x ? 1 : -1;
  const pts = [];
  for (let k = 0; k <= 6; k++) {
    const a = Math.PI + (k / 6) * Math.PI;
    const wob = 0.75 + ((k * 37 + Math.round(x)) % 5) * 0.08;
    pts.push([x + Math.cos(a) * r * 1.3 * wob, y + Math.sin(a) * r * wob]);
  }
  pts.push([x + r * 1.2, y + r * 0.2], [x - r * 1.2, y + r * 0.2]);
  glow(ctx, x, y + 1, r * 1.8, "#140b1c", 0.6, r * 0.45);
  blob(ctx, vgrad(ctx, y - r, y + r * 0.2, [[0, "#5a4466"], [0.45, "#3a2a44"], [1, "#241830"]]), pts);
  strokePath(ctx, [[x - r * 0.6, y - r * 0.82], [x + r * 0.4, y - r * 0.88]], rgba("#a88ab8", 0.7), 0.5);
  const near = Math.max(0, 1 - Math.abs(lightX - x) / 160);
  if (near > 0.15) {
    strokePath(ctx, [[x + toward * r * 1.15, y - r * 0.15], [x + toward * r * 0.95, y - r * 0.6], [x + toward * r * 0.5, y - r * 0.85]],
      near > 0.5 ? "#f0a070" : "#9a5058", 0.6);
  }
}

// Itzehecayan's standing stones: tall, carved with Ehecatl's wind jewel,
// snow plastered on the windward (east) face and drifted into the shelter
// on the west side, where the dog can wait.
function windBreach(ctx, rand, x) {
  // Where the road breaks through one of the wind walls (windValley.js
  // draws the walls): a drift in the lee reaching west, and stones fallen
  // out of the breach, snow on them.
  blob(ctx, "#c8d4de", [[x - 44, 292], [x - 26, 284], [x - 15, 275], [x - 10, 267], [x - 8, 278], [x - 9, 293]]);
  blob(ctx, "#eef4f8", [[x - 38, 290], [x - 24, 283], [x - 14, 274], [x - 10, 269], [x - 11, 281], [x - 18, 288]]);
  for (const [bx, by, w, h, tilt] of [[x + rand(-14, -10), 261, 7, 4.4, -0.2], [x + rand(10, 15), 263, 6, 3.6, 0.25],
    [x + rand(12, 18), 293, 9, 5.4, 0.12], [x - rand(15, 20), 296, 7, 4.2, -0.1]]) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(tilt);
    disc(ctx, "rgba(46,60,78,0.45)", 0.6, 0.4, w * 0.7, 1.2);
    ctx.beginPath();
    roundQuad(ctx, [[-w / 2, -h], [w / 2, -h + 0.6], [w / 2 + 0.6, 0], [-w / 2, 0]], 1);
    ctx.fillStyle = vgrad(ctx, -h, 0, [[0, "#8a9cb0"], [1, "#4e6076"]]);
    ctx.fill();
    disc(ctx, "#f4f8fb", -0.6, -h + 0.2, w * 0.45, 1);
    ctx.restore();
  }
}

// A teponaztli on its stand, where a drummer of the dead warns of arrows.
export const DRUM_X = 186;
function drum(ctx) {
  ctx.save();
  ctx.translate(DRUM_X, 253);
  ctx.scale(1.28, 1.28);
  ctx.translate(0, -253);
  const x = 0;
  for (const side of [-1, 1]) strokePath(ctx, [[x + side * 8, 266], [x + side * 6, 258]], "#2a120c", 1.6);
  ctx.beginPath();
  roundQuad(ctx, [[x - 10, 252], [x + 10, 252], [x + 10, 259], [x - 10, 259]], 3);
  ctx.fillStyle = vgrad(ctx, 252, 259, [[0, "#9a4a28"], [0.3, "#6a3018"], [1, "#3a1a10"]]);
  ctx.fill();
  // The H-shaped slit on top and painted ends.
  strokePath(ctx, [[x - 5.5, 253], [x - 5.5, 254.6], [x - 5.5, 253.4], [x + 5.5, 253.4], [x + 5.5, 253], [x + 5.5, 254.6]], "#1a0805", 0.7);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    roundQuad(ctx, [[x + side * 9 - 1, 253], [x + side * 9 + 1, 253], [x + side * 9 + 1, 258], [x + side * 9 - 1, 258]], 0.8);
    ctx.fillStyle = "#b23a2e";
    ctx.fill();
    strokePath(ctx, [[x + side * 9 - 1, 255.5], [x + side * 9 + 1, 255.5]], "#e8dcc4", 0.6);
  }
  // Carved chevrons along the sounding box pick up the sunset.
  for (const dx of [-5, 0, 5]) {
    strokePath(ctx, [[x + dx - 1.8, 255.5], [x + dx, 257], [x + dx + 1.8, 255.5]], "#d29156", 0.55);
  }
  ctx.restore();
}

// A fallen chimalli: a round shield with a feather fringe.
function shield(ctx, x, y, tilt) {
  disc(ctx, "#3a1a10", x, y + 1, 5, 3 + tilt);
  disc(ctx, "#b23a2e", x, y, 5, 3 + tilt);
  disc(ctx, "#e8dcc4", x, y, 3, 2 + tilt * 0.6);
  disc(ctx, "#b23a2e", x, y, 1.6, 1 + tilt * 0.4);
  for (let k = -4; k <= 4; k += 2) leaf(ctx, k % 4 ? "#f2c14e" : "#3ba39a", x + k, y + 2.6 + tilt, 2.4, 0.7, Math.PI / 2 + k * 0.08);
}

// An arrow stuck in the ground: obsidian head buried, fletching up.
function stuckArrow(ctx, x, y, lean, length, red) {
  const tx = x + lean, ty = y - length;
  strokePath(ctx, [[x, y], [tx, ty]], "#5a3420", 0.6);
  const nx = lean / length;
  leaf(ctx, red ? "#b23a2e" : "#e8dcc4", tx, ty + 2, 3, 0.8, -Math.PI / 2 - nx - 0.35);
  leaf(ctx, red ? "#e8dcc4" : "#b23a2e", tx, ty + 2, 3, 0.8, -Math.PI / 2 - nx + 0.35);
  disc(ctx, rgba("#2a1810", 0.7), x, y + 0.6, 1, 0.4);
}

// The ninth level's altar for Mictecacihuatl. An arch of cempasuchil over
// her, tall enough for her plumes: a thick rope of ruffled blooms with
// sprigs of leaves along its back and a band of magenta terciopelo inside,
// on carved stone feet, sugar skulls tied along it and a big one in a
// sunburst of petals at its crown. On each side an ofrenda steps up to it
// under white cloth with cut-paper hems: candles, bread of the dead, sugar
// skulls, fruit, water, flowers and the portraits of the remembered. Papel
// picado is strung from the arch's shoulders to otate canes, and votives
// burn in clay cups along the road.
export const ARCH = { x: 470, cy: 200, rx: 62, ry: 86 };
// The ofrenda's steps on each side, the highest (nearest the arch) first:
// how far from ARCH.x they start and end, and their tops.
const STEP_FOOT = 276;
const STEPS = [[72, 86, 252], [72, 98, 260], [72, 110, 268]];
const CANE = 116;
const VOTIVE_BASE = 280.4;
// Every candle on and about the altar, [x, base, h] (levelWorld lights
// them): two on the top step, one on each step below, and the votives.
export const CANDLES = [];
for (const side of [-1, 1]) {
  for (const [dx, base, h] of [[73.6, 252, 8], [85.2, 252, 12], [96.4, 260, 8], [108, 268, 7]]) CANDLES.push([ARCH.x + side * dx, base, h]);
  for (const dx of [77, 85, 93, 101]) CANDLES.push([ARCH.x + side * dx, VOTIVE_BASE, 2.6]);
}
export const CENSER = { x: ARCH.x + 44, y: 274 };

// Cempasuchil the size of a thumbnail: a ruffled head with lighter ruffs
// inside it, turned by `angle`. `tones`: deep, middle, lit.
function ruffPath(n) {
  const path = new Path2D();
  path.moveTo(0.78, 0);
  for (let i = 1; i <= n; i++) {
    const a = (i / n) * tau, m = ((i - 0.5) / n) * tau;
    path.quadraticCurveTo(Math.cos(m) * 1.16, Math.sin(m) * 1.16, Math.cos(a) * 0.78, Math.sin(a) * 0.78);
  }
  path.closePath();
  return path;
}
const RUFF = ruffPath(11);
const RUFF_IN = ruffPath(8);
const BLOOM_DEEP = [["#7a2c10", "#a8481a", "#cc6a26"], ["#8a3412", "#b8561c", "#d9772a"]];
const BLOOM_LIT = [["#b44c16", "#e07c26", "#ffad42"], ["#c05a1a", "#ec9030", "#ffc256"], ["#a8420f", "#d86c22", "#ff9e3a"]];
function cempasuchil(ctx, x, y, r, [deep, mid, lit], angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(r, r);
  ctx.fillStyle = deep;
  ctx.fill(RUFF);
  ctx.translate(-0.04, -0.14);
  ctx.scale(0.76, 0.76);
  ctx.fillStyle = mid;
  ctx.fill(RUFF_IN);
  ctx.translate(0.1, -0.16);
  ctx.rotate(0.6);
  ctx.scale(0.56, 0.56);
  ctx.fillStyle = lit;
  ctx.fill(RUFF);
  ctx.restore();
}

// A sugar skull `s` times its usual size (7 wide), its chin `4.6 * s` below
// (x, y): icing petals round its sockets, a flower on its brow, a heart
// for a nose and a scalloped grin.
function sugarSkull(ctx, x, y, icing, s = 1, brow = "#e8559a") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  disc(ctx, rgba("#1a0a14", 0.35), 0.3, 4.4, 3.2, 0.9);
  const head = new Path2D();
  head.moveTo(-3.4, 0.6);
  head.bezierCurveTo(-3.9, -3.9, 3.9, -3.9, 3.4, 0.6);
  head.bezierCurveTo(3.3, 1.8, 2.4, 2.1, 2.2, 2.8);
  head.lineTo(2, 4);
  head.quadraticCurveTo(0, 4.7, -2, 4);
  head.lineTo(-2.2, 2.8);
  head.bezierCurveTo(-2.4, 2.1, -3.3, 1.8, -3.4, 0.6);
  head.closePath();
  const bone = ctx.createRadialGradient(-1, -1.6, 0.4, 0, 0.4, 4.6);
  bone.addColorStop(0, "#fffaf0");
  bone.addColorStop(0.6, "#f2e8d4");
  bone.addColorStop(1, "#cdbd9e");
  ctx.fillStyle = bone;
  ctx.fill(head);
  for (const sx of [-1.35, 1.35]) {
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * tau;
      disc(ctx, icing, sx + Math.cos(a) * 1.42, 0.15 + Math.sin(a) * 1.32, 0.42);
    }
    disc(ctx, "#2a1622", sx, 0.15, 0.98, 1.04);
    disc(ctx, rgba("#ffffff", 0.55), sx - 0.32, -0.2, 0.24);
  }
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * tau - Math.PI / 2;
    disc(ctx, brow, Math.cos(a) * 0.62, -2.35 + Math.sin(a) * 0.55, 0.36);
  }
  disc(ctx, "#f2c14e", 0, -2.35, 0.3);
  disc(ctx, "#b23a5e", -0.28, 1.55, 0.3);
  disc(ctx, "#b23a5e", 0.28, 1.55, 0.3);
  fillPoly(ctx, "#b23a5e", [[-0.56, 1.62], [0.56, 1.62], [0, 2.3]]);
  strokePath(ctx, [[-1.7, 3.1], [1.7, 3.1]], "#2a1622", 0.3);
  for (let k = -1.2; k <= 1.25; k += 0.6) strokePath(ctx, [[k, 2.7], [k, 3.6]], "#2a1622", 0.22);
  for (let k = -1.5; k <= 1.6; k += 0.75) disc(ctx, icing, k, 4.05, 0.3);
  ctx.restore();
}

// The arch's frame, one sample a unit along it from the foot of the west
// leg, up and over to the foot of the east one: [x, y, outward normal].
function archFrame(foot) {
  const { x, cy, rx, ry } = ARCH;
  const pts = [];
  for (let y = foot; y > cy; y -= 1) pts.push([x - rx, y, -1, 0]);
  for (let a = Math.PI; a < tau; ) {
    const nx = Math.cos(a) / rx, ny = Math.sin(a) / ry, nl = Math.hypot(nx, ny);
    pts.push([x + Math.cos(a) * rx, cy + Math.sin(a) * ry, nx / nl, ny / nl]);
    a += 1 / Math.hypot(Math.sin(a) * rx, Math.cos(a) * ry);
  }
  for (let y = cy; y <= foot; y += 1) pts.push([x + rx, y, 1, 0]);
  return pts;
}

// The rope of flowers along the frame: leaves behind it, the dark between
// its blooms, the terciopelo inside, then the blooms themselves, the outer
// ones deeper and the ones standing out toward us lit, and baby's breath.
function garland(ctx, rand, frame) {
  const at = (s, off) => {
    const [px, py, nx, ny] = frame[clamp(Math.round(s), 0, frame.length - 1)];
    return [px + nx * off, py + ny * off, Math.atan2(ny, nx)];
  };
  const LEAVES = ["#1c3618", "#2a4e22", "#3a682e", "#4e8038"];
  for (let s = 0; s < frame.length; s += 1.7) {
    const [lx, ly, a] = at(s, 3.4);
    leaf(ctx, LEAVES[Math.floor(rand(0, 4))], lx, ly, rand(3, 5.4), rand(0.9, 1.4), a + rand(-0.8, 0.8));
  }
  for (let s = 0; s < frame.length; s += 5) {
    const [lx, ly, a] = at(s, -3.6);
    leaf(ctx, LEAVES[Math.floor(rand(1, 4))], lx, ly, rand(2, 3.2), 0.8, a + Math.PI + rand(-0.6, 0.6));
  }
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = "#6a240c";
  ctx.lineWidth = 8.6;
  ctx.beginPath();
  frame.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke();
  ctx.restore();
  // Terciopelo: crinkled velvet combs, crimson-magenta, along the inside.
  for (let s = 0; s < frame.length; s += 1.9) {
    const [vx, vy, a] = at(s, -3.7 + rand(-0.3, 0.3));
    disc(ctx, "#6e0e36", vx, vy, 2, 1.6, a);
    disc(ctx, "#a81c50", vx, vy - 0.2, 1.6, 1.25, a);
    ctx.strokeStyle = rgba("#e2508a", 0.85);
    ctx.lineWidth = 0.32;
    ctx.beginPath();
    ctx.arc(vx, vy, 1.1, a - 1.3, a + 1.3);
    ctx.stroke();
  }
  for (let s = 0.5; s < frame.length; s += 1.25) {
    const [bx, by, a] = at(s, rand() < 0.5 ? rand(-3, -1.6) : rand(1.6, 3.4));
    cempasuchil(ctx, bx, by, rand(1.7, 2.3), BLOOM_DEEP[Math.floor(rand(0, 2))], a + rand(-1, 1));
  }
  for (let s = 0; s < frame.length; s += 1.4) {
    const [bx, by, a] = at(s, rand(-1.4, 1.6));
    cempasuchil(ctx, bx, by, rand(2, 2.75), BLOOM_LIT[Math.floor(rand(0, 3))], a + rand(-1, 1));
  }
  for (let s = 1; s < frame.length; s += 3.1) {
    const [bx, by, a] = at(s, rand(0, 2.2));
    cempasuchil(ctx, bx, by, rand(1.6, 2.1), ["#d87420", "#ffa83c", "#ffd77a"], a + rand(-1, 1));
  }
  for (let i = 0; i < 110; i++) {
    const [nx, ny] = at(rand(0, frame.length), rand(-3, 3));
    for (let k = 0; k < 3; k++) disc(ctx, rgba("#fff8ec", 0.9), nx + rand(-0.6, 0.6), ny + rand(-0.6, 0.6), rand(0.25, 0.4));
  }
}

// Carved feet for the arch's legs: two steps of dark volcanic stone, a row
// of skulls cut along the lower one and a stepped fret along the upper.
function archFoot(ctx, px) {
  ctx.beginPath();
  roundQuad(ctx, [[px - 10.5, 279], [px + 10.5, 279], [px + 11, 288], [px - 11, 288]], 0.8);
  ctx.fillStyle = vgrad(ctx, 279, 288, [[0, "#746c88"], [0.14, "#57506c"], [1, "#2c2838"]]);
  ctx.fill();
  for (const dx of [-6.4, 0, 6.4]) {
    disc(ctx, "#2e2a3a", px + dx, 284, 2.1, 1.9);
    disc(ctx, "#857c9c", px + dx - 0.2, 283.6, 1.8, 1.6);
    disc(ctx, "#2e2a3a", px + dx - 0.75, 283.6, 0.5, 0.55);
    disc(ctx, "#2e2a3a", px + dx + 0.55, 283.6, 0.5, 0.55);
    strokePath(ctx, [[px + dx - 0.8, 285], [px + dx + 0.6, 285]], "#2e2a3a", 0.35);
  }
  ctx.beginPath();
  roundQuad(ctx, [[px - 8, 272.4], [px + 8, 272.4], [px + 8.5, 279.4], [px - 8.5, 279.4]], 0.7);
  ctx.fillStyle = vgrad(ctx, 272.4, 279.4, [[0, "#8a82a2"], [0.2, "#625a7a"], [1, "#3e384e"]]);
  ctx.fill();
  const fret = [[px - 6.6, 277.4]];
  for (let k = -6.6; k < 6; k += 3.2) fret.push([k + px, 275], [k + px + 1.6, 275], [k + px + 1.6, 277.4], [k + px + 3.2, 277.4]);
  strokePath(ctx, fret, "#2e2a3a", 0.45);
  strokePath(ctx, [[px - 7.6, 272.8], [px + 7.6, 272.8]], rgba("#cdc2e8", 0.6), 0.5);
  strokePath(ctx, [[px - 10, 279.4], [px + 10, 279.4]], rgba("#cdc2e8", 0.45), 0.45);
}

// One step of the ofrenda from x0 to x1 (either way round), its top at
// `top`: white cloth over it and hanging down its front in soft folds, a
// cut-paper hem pinned along the edge, the cloth's corner hanging at the
// outer end.
function ofrendaStep(ctx, x0, x1, top, hem, side) {
  const l = Math.min(x0, x1), r = Math.max(x0, x1);
  ctx.fillStyle = vgrad(ctx, top, top + 8, [[0, "#d6cab4"], [0.55, "#b4a68e"], [1, "#7e705e"]]);
  ctx.fillRect(l, top, r - l, 8);
  for (let x = l + 2.2; x < r - 1; x += 3.1) strokePath(ctx, [[x, top + 4.6], [x + 0.3, top + 8]], rgba("#6e6050", 0.45), 0.5);
  ctx.fillStyle = rgba("#2a1a14", 0.35);
  ctx.fillRect(l, top + 5.2, r - l, 0.9);
  ctx.beginPath();
  roundQuad(ctx, [[l - 0.4, top - 0.7], [r + 0.4, top - 0.7], [r + 0.4, top + 2.2], [l - 0.4, top + 2.2]], 0.4);
  ctx.fillStyle = vgrad(ctx, top - 0.7, top + 2.2, [[0, "#fffaf0"], [1, "#d8ccb8"]]);
  ctx.fill();
  for (let x = l + 1.2; x < r - 0.6; x += 1.8) disc(ctx, (Math.round(x * 10) % 3) ? "#3ba39a" : "#e8559a", x, top + 1, 0.3);
  const fringe = new Path2D();
  fringe.moveTo(l, top + 2.2);
  fringe.lineTo(r, top + 2.2);
  fringe.lineTo(r, top + 4.6);
  for (let x = r; x > l + 0.5; x -= 1.6) {
    fringe.lineTo(x - 0.8, top + 5.5);
    fringe.lineTo(x - 1.6, top + 4.6);
  }
  fringe.lineTo(l, top + 4.6);
  fringe.closePath();
  for (let x = l + 1.4; x < r - 1; x += 2.6) {
    fringe.moveTo(x, top + 2.9);
    fringe.lineTo(x + 0.7, top + 3.6);
    fringe.lineTo(x, top + 4.3);
    fringe.lineTo(x - 0.7, top + 3.6);
    fringe.closePath();
  }
  ctx.fillStyle = hem;
  ctx.fill(fringe, "evenodd");
  const ox = side > 0 ? r : l;
  fillPoly(ctx, "#e6dccb", [[ox, top - 0.6], [ox + side * 1.4, top + 0.6], [ox + side * 1.1, top + 6.4], [ox - side * 0.4, top + 5.2]]);
  strokePath(ctx, [[ox + side * 0.5, top + 0.6], [ox + side * 0.6, top + 5.4]], rgba("#a89a84", 0.8), 0.3);
}

function candleStick(ctx, cx, base, h) {
  const w = h > 9 ? 1.25 : 1.05;
  disc(ctx, "#8a7652", cx, base - 0.1, w + 1, 0.5);
  ctx.beginPath();
  roundQuad(ctx, [[cx - w, base - h], [cx + w, base - h], [cx + w, base], [cx - w, base]], 0.4);
  ctx.fillStyle = hgrad(ctx, cx - w, cx + w, [[0, "#fffaf0"], [0.55, "#efe2c6"], [1, "#b8a684"]]);
  ctx.fill();
  strokePath(ctx, [[cx - w * 0.45, base - h + 0.3], [cx - w * 0.45, base - h + 2.4]], rgba("#ffffff", 0.9), 0.45);
  strokePath(ctx, [[cx, base - h], [cx, base - h - 0.9]], "#2a1a1a", 0.35);
}

function votive(ctx, cx, base) {
  disc(ctx, rgba("#1a0c08", 0.45), cx, base + 0.3, 2.6, 0.7);
  ctx.beginPath();
  roundQuad(ctx, [[cx - 1.9, base - 3], [cx + 1.9, base - 3], [cx + 1.4, base], [cx - 1.4, base]], 0.5);
  ctx.fillStyle = hgrad(ctx, cx - 1.9, cx + 1.9, [[0, "#d4844a"], [0.5, "#a8562a"], [1, "#6a2e14"]]);
  ctx.fill();
  disc(ctx, "#f4ead2", cx, base - 2.9, 1.5, 0.45);
  strokePath(ctx, [[cx - 1.9, base - 3], [cx + 1.9, base - 3]], "#e8a070", 0.35);
  for (const dx of [-0.8, 0.4]) disc(ctx, rgba("#fff4e0", 0.85), cx + dx, base - 1.5, 0.3);
}

// Pan de muerto: a dome of sweet bread, bones of dough crossed over it and
// a knob on top, sugar on all of it.
function panDeMuerto(ctx, rand, x, y, r) {
  disc(ctx, rgba("#1a0c08", 0.4), x, y + 0.1, r + 0.5, 0.6);
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.8, 0, Math.PI, tau);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, y - r * 0.8, y, [[0, "#e8a85a"], [0.6, "#b8682c"], [1, "#7a3e18"]]);
  ctx.fill();
  for (const side of [-1, 1]) {
    const bone = [[x - side * r * 0.85, y - 0.4], [x - side * r * 0.3, y - r * 0.72], [x + side * r * 0.35, y - r * 0.62]];
    strokePath(ctx, bone, "#8a4a1e", 0.95);
    strokePath(ctx, bone.map(([bx, by]) => [bx, by - 0.3]), "#e8b268", 0.4);
    for (const [bx, by] of bone) disc(ctx, "#c07a34", bx, by - 0.1, 0.5);
  }
  disc(ctx, "#a85e26", x, y - r * 0.8, 0.95, 0.75);
  disc(ctx, "#f0c070", x - 0.25, y - r * 0.86, 0.4, 0.3);
  for (let k = 0; k < 9; k++) disc(ctx, rgba("#fff6e4", 0.8), x + rand(-r, r) * 0.8, y - rand(0.3, r * 0.7), 0.18);
}

// A portrait of one of the remembered in a tin frame, propped up and
// leaning, with a marigold tucked in its corner.
function retrato(ctx, x, base, w, h, who, lean) {
  ctx.save();
  ctx.translate(x, base);
  ctx.rotate(lean);
  ctx.beginPath();
  roundQuad(ctx, [[-w / 2, -h], [w / 2, -h], [w / 2, 0], [-w / 2, 0]], 0.5);
  ctx.fillStyle = hgrad(ctx, -w / 2, w / 2, [[0, "#f0da8a"], [0.5, "#b8923e"], [1, "#6e5020"]]);
  ctx.fill();
  const m = 0.85;
  ctx.beginPath();
  ctx.rect(-w / 2 + m, -h + m, w - m * 2, h - m * 2);
  ctx.fillStyle = vgrad(ctx, -h + m, -m, [[0, "#ecdcb8"], [1, "#a8885e"]]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  const hy = -h * 0.6;
  disc(ctx, "#5a402e", 0, -m + 0.3, w * 0.38, h * 0.24);
  if (who === "braids") {
    disc(ctx, "#2e2018", 0, hy - 0.2, w * 0.2, h * 0.17);
    for (const s of [-1, 1]) strokePath(ctx, [[s * w * 0.15, hy], [s * w * 0.2, hy + h * 0.32]], "#2e2018", 0.6);
  }
  disc(ctx, "#9a7a56", 0, hy + 0.2, w * 0.15, h * 0.13);
  if (who === "hat") {
    disc(ctx, "#3a2a1e", 0, hy - h * 0.12, w * 0.34, h * 0.05);
    disc(ctx, "#3a2a1e", 0, hy - h * 0.18, w * 0.15, h * 0.08);
    strokePath(ctx, [[-0.4, hy + 0.65], [0.4, hy + 0.65]], "#3a2a1e", 0.3);
  } else {
    disc(ctx, "#2e2018", 0, hy - h * 0.1, w * 0.17, h * 0.07);
  }
  ctx.restore();
  strokePath(ctx, [[-w / 2 + 0.3, -h + 0.3], [w / 2 - 0.3, -h + 0.3]], rgba("#fff4c0", 0.8), 0.3);
  cempasuchil(ctx, w / 2 - 0.4, -h + 0.5, 1.15, BLOOM_LIT[1]);
  ctx.restore();
}

// A clay jar of cempasuchil.
function florero(ctx, x, base) {
  for (const [dx, tx, ty] of [[-0.6, -2.4, -6], [0, -0.3, -8.6], [0.5, 2, -6.8], [0.2, 2.8, -4.8], [-0.3, -2.8, -4.4]]) {
    strokePath(ctx, [[x + dx, base - 3.6], [x + tx * 0.6, base - 4.6 + ty * 0.4], [x + tx, base + ty]], "#3a5a2a", 0.4);
  }
  leaf(ctx, "#3a682e", x - 0.4, base - 4.6, 2.6, 0.7, -2.4);
  leaf(ctx, "#2a4e22", x + 0.4, base - 4.8, 2.4, 0.7, -0.6);
  for (const [tx, ty, r, n] of [[-2.4, -6, 1.35, 0], [-0.3, -8.6, 1.5, 1], [2, -6.8, 1.4, 2], [2.8, -4.8, 1.1, 0], [-2.8, -4.4, 1.15, 1]]) {
    cempasuchil(ctx, x + tx, base + ty, r, BLOOM_LIT[n]);
  }
  ctx.beginPath();
  ctx.moveTo(x - 1.2, base - 4.4);
  ctx.quadraticCurveTo(x - 2.7, base - 2.3, x - 1.4, base);
  ctx.lineTo(x + 1.4, base);
  ctx.quadraticCurveTo(x + 2.7, base - 2.3, x + 1.2, base - 4.4);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, x - 2.4, x + 2.4, [[0, "#d48448"], [0.5, "#a8562a"], [1, "#5e2810"]]);
  ctx.fill();
  strokePath(ctx, [[x - 1.3, base - 4.4], [x + 1.3, base - 4.4]], "#e8a070", 0.45);
  for (const dx of [-1.2, 0, 1.2]) disc(ctx, rgba("#fff4e0", 0.85), x + dx, base - 2.2, 0.3);
}

function orange(ctx, x, y, r) {
  disc(ctx, "#c85e14", x, y, r);
  disc(ctx, "#f28c26", x - 0.2, y - 0.2, r * 0.8);
  disc(ctx, rgba("#ffd28a", 0.8), x - r * 0.35, y - r * 0.4, r * 0.28);
  leaf(ctx, "#3a682e", x + 0.2, y - r + 0.1, 1.4, 0.45, -0.5);
}

// A clay jarrito of water for the thirsty dead, white dots round its belly.
function jarrito(ctx, x, base) {
  ctx.beginPath();
  roundQuad(ctx, [[x - 1.5, base - 3.4], [x + 1.5, base - 3.4], [x + 1.8, base], [x - 1.8, base]], 0.8);
  ctx.fillStyle = hgrad(ctx, x - 1.8, x + 1.8, [[0, "#cc7a40"], [1, "#6a2e14"]]);
  ctx.fill();
  ctx.strokeStyle = "#8a4420";
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.arc(x + 2, base - 1.9, 0.9, -1.4, 1.4);
  ctx.stroke();
  disc(ctx, "#2a4a6a", x, base - 3.3, 1.2, 0.35);
  for (const dx of [-0.9, 0, 0.9]) disc(ctx, rgba("#fff4e0", 0.85), x + dx, base - 1.7, 0.28);
}

// One of the papel picado flags, hung from (fx, fy): tissue cut through
// with a skull's face or a flower, its hem cut in points.
function papelFlag(ctx, fx, fy, color, motif) {
  const w = 5.6, h = 7.2;
  const flag = new Path2D();
  flag.moveTo(fx - w / 2, fy);
  flag.lineTo(fx + w / 2, fy);
  flag.lineTo(fx + w / 2, fy + h - 1);
  for (let k = 0; k < 4; k++) {
    flag.lineTo(fx + w / 2 - ((k + 0.5) * w) / 4, fy + h);
    flag.lineTo(fx + w / 2 - ((k + 1) * w) / 4, fy + h - 1);
  }
  flag.closePath();
  const hole = (pts) => {
    flag.moveTo(...pts[0]);
    for (const p of pts.slice(1)) flag.lineTo(...p);
    flag.closePath();
  };
  if (motif === 0) {
    for (const dx of [-0.95, 0.95]) {
      flag.moveTo(fx + dx + 0.75, fy + 3.1);
      flag.ellipse(fx + dx, fy + 3.1, 0.75, 0.8, 0, 0, tau);
    }
    hole([[fx, fy + 3.9], [fx + 0.45, fy + 4.6], [fx - 0.45, fy + 4.6]]);
    for (const dx of [-1.1, -0.35, 0.4]) hole([[fx + dx, fy + 5.1], [fx + dx + 0.5, fy + 5.1], [fx + dx + 0.5, fy + 5.7], [fx + dx, fy + 5.7]]);
    for (const dx of [-2, 2]) hole([[fx + dx, fy + 1.2], [fx + dx + 0.4, fy + 1.8], [fx + dx, fy + 2.4], [fx + dx - 0.4, fy + 1.8]]);
  } else {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * tau;
      const px = fx + Math.cos(a) * 1.2, py = fy + 3.6 + Math.sin(a) * 1.2;
      flag.moveTo(px + 0.5, py);
      flag.ellipse(px, py, 0.5, 0.5, 0, 0, tau);
    }
    for (const [dx, dy] of [[-2, 1.2], [2, 1.2], [-2, 5.4], [2, 5.4]]) hole([[fx + dx, fy + dy - 0.5], [fx + dx + 0.4, fy + dy], [fx + dx, fy + dy + 0.5], [fx + dx - 0.4, fy + dy]]);
  }
  ctx.fillStyle = color;
  ctx.fill(flag, "evenodd");
  ctx.fillStyle = rgba("#ffffff", 0.22);
  ctx.fillRect(fx - w / 2, fy, w, 0.7);
}

function boneArch(ctx, rand) {
  const { x, cy, rx, ry } = ARCH;
  const PAPER = ["#e8559a", "#f49b2a", "#9b7bff", "#3ba39a", "#ffe08a", "#ff6a5a"];
  // Otate canes at the ofrenda's outer ends, nodes along them and marigolds
  // tied at the top, and papel picado strung from them to the arch.
  for (const side of [-1, 1]) {
    const cx = x + side * CANE;
    taper(ctx, "#a88e5c", cx, STEP_FOOT, cx + side * 0.6, 220, cx + side * 1, 168, 1.6, 1.1);
    for (let y = STEP_FOOT - 10; y > 172; y -= 11) strokePath(ctx, [[cx - 1, y], [cx + 1.2, y - 0.3]], "#5e4a2a", 0.5);
    strokePath(ctx, [[cx - 0.4, STEP_FOOT - 2], [cx + side * 0.4, 172]], rgba("#e8d6a4", 0.5), 0.35);
    const shoulder = (a) => [x + Math.cos(a) * (rx + 5), cy + Math.sin(a) * (ry + 5)];
    const swags = [
      [shoulder(side < 0 ? Math.PI + 0.78 : tau - 0.78), [cx + side, 170], 9],
      [[x + side * (rx + 5), cy + 8], [cx + side * 0.8, 198], 6],
    ];
    for (const [n, [[ax, ay], [bx, by], sag]] of swags.entries()) {
      const at = (u) => [lerp(ax, bx, u), lerp(ay, by, u) + Math.sin(u * Math.PI) * sag];
      const rope = [];
      for (let k = 0; k <= 24; k++) rope.push(at(k / 24));
      strokePath(ctx, rope, "#3a2a22", 0.5);
      const count = Math.floor(Math.hypot(bx - ax, by - ay) / 7);
      for (let k = 1; k < count; k++) {
        const [fx, fy] = at(k / count);
        papelFlag(ctx, fx, fy, PAPER[(k * 2 + n + (side > 0 ? 3 : 0)) % PAPER.length], (k + n) % 2);
      }
    }
    for (const [dx, dy, r, n] of [[0, 166, 2.2, 1], [-2, 168, 1.8, 0], [2, 168.4, 1.8, 2], [0.6, 163.4, 1.7, 0], [-0.8, 170.4, 1.5, 1]]) {
      cempasuchil(ctx, cx + side * 0.8 + dx, dy, r, BLOOM_LIT[n]);
    }
    for (const dx of [-0.6, 0.6]) blade(ctx, PAPER[side > 0 ? 0 : 2], cx + side * 0.8 + dx, 170.5, cx + side * 0.8 + dx * 3, 177, 0.8, dx);
  }
  // The ofrenda, a step at a time up toward her, each with its offerings.
  const HEMS = ["#e8559a", "#9b7bff", "#f49b2a"];
  for (const side of [-1, 1]) {
    const X = (dx) => x + side * dx;
    for (let n = STEPS.length - 1; n >= 0; n--) {
      const [inner, outer, top] = STEPS[n];
      ofrendaStep(ctx, X(inner), X(outer), top, HEMS[(n + (side > 0 ? 1 : 0)) % 3], side);
    }
    // The bottom step: fruit, water and a candle.
    orange(ctx, X(100.4), 266.8, 1.3);
    orange(ctx, X(102.4), 267, 1.2);
    orange(ctx, X(101.4), 265.2, 1.15);
    jarrito(ctx, X(104.8), 268);
    candleStick(ctx, X(108), 268, 7);
    // The middle step: a sugar skull, bread of the dead and a candle.
    sugarSkull(ctx, X(89), 260 - 4.6 * 0.6 - 0.1, side < 0 ? "#3ba39a" : "#e8559a", 0.6, side < 0 ? "#f49b2a" : "#9b7bff");
    panDeMuerto(ctx, rand, X(92.8), 260, 2.8);
    candleStick(ctx, X(96.4), 260, 8);
    // The top step: flowers, the portrait of one of the remembered and two
    // candles.
    candleStick(ctx, X(73.6), 252, 8);
    florero(ctx, X(77), 252);
    retrato(ctx, X(81), 252, 5.2, 7, side < 0 ? "hat" : "braids", side * 0.08);
    candleStick(ctx, X(85.2), 252, 12);
  }
  // The arch: sunburst behind its crown, the rope of flowers, the skulls
  // tied along it and the crown's own wreath and skull.
  const kx = x, ky = cy - ry - 7;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * tau + 0.07;
    const long = k % 2 ? 6 : 8.5;
    leaf(ctx, k % 2 ? "#ffc256" : "#e8762a", kx + Math.cos(a) * 7.5, ky - 1.5 + Math.sin(a) * 7.5, long, k % 2 ? 1.1 : 1.7, a);
  }
  garland(ctx, rand, archFrame(273.5));
  const ICING = ["#3ba39a", "#e8559a", "#9b7bff", "#f2c14e"];
  for (const side of [-1, 1]) {
    for (const [n, y] of [256, 228].entries()) {
      strokePath(ctx, [[x + side * rx - 1.4, y - 4.5], [x + side * rx + 1.4, y - 4.5]], "#e8559a", 0.5);
      sugarSkull(ctx, x + side * rx, y - 3, ICING[(n * 2 + (side > 0 ? 1 : 0)) % 4], 0.86, ICING[(n * 2 + (side > 0 ? 2 : 3)) % 4]);
    }
    const a = side < 0 ? Math.PI + 0.42 : tau - 0.42;
    sugarSkull(ctx, x + Math.cos(a) * rx, cy + Math.sin(a) * ry - 3, ICING[side > 0 ? 3 : 0], 0.86, "#e8559a");
  }
  for (let k = 0; k < 17; k++) {
    const a = (k / 17) * tau;
    cempasuchil(ctx, kx + Math.cos(a) * 8.2, ky - 1.5 + Math.sin(a) * 8, 1.75, BLOOM_LIT[k % 3], a);
  }
  sugarSkull(ctx, kx, ky - 4.6 * 1.7 * 0.5, "#9b7bff", 1.7, "#e8559a");
  for (const side of [-1, 1]) archFoot(ctx, x + side * rx);
  // Petate under her feet: woven palm, diagonal strands, a dark border.
  ctx.save();
  ctx.beginPath();
  roundQuad(ctx, [[x - 36, 282], [x + 36, 282], [x + 36, 290], [x - 36, 290]], 1.2);
  ctx.fillStyle = vgrad(ctx, 282, 290, [[0, "#c4a664"], [1, "#8a6e3e"]]);
  ctx.fill();
  ctx.clip();
  for (let k = -24; k < 80; k += 2.4) {
    strokePath(ctx, [[x - 36 + k, 282], [x - 36 + k + 8, 290]], rgba("#6a5230", 0.5), 0.5);
    strokePath(ctx, [[x - 36 + k + 8, 282], [x - 36 + k, 290]], rgba("#e0c488", 0.35), 0.4);
  }
  for (const y of [283.1, 288.9]) strokePath(ctx, [[x - 36, y], [x + 36, y]], rgba("#7a2a1e", 0.75), 0.9);
  ctx.restore();
  // A copal censer, a little to the east (levelWorld lifts its smoke).
  const cx = CENSER.x;
  for (const lx of [cx - 3, cx + 3]) strokePath(ctx, [[lx, 279], [lx + (lx < cx ? -0.6 : 0.6), 283]], "#4a2a18", 0.7);
  ctx.beginPath();
  ctx.ellipse(cx + 0.5, 276.4, 4.6, 3.4, 0, 0, Math.PI);
  ctx.fillStyle = hgrad(ctx, cx - 4, cx + 5, [[0, "#b8683c"], [1, "#5a2e18"]]);
  ctx.fill();
  for (let k = -3; k <= 3; k += 1.5) disc(ctx, "#3a1a0c", cx + 0.5 + k, 278, 0.45, 0.55);
  strokePath(ctx, [[cx - 4.1, 276.4], [cx + 5.1, 276.4]], "#e09a64", 0.5);
  glow(ctx, cx + 0.5, 275.6, 4, "#ffcc4d", 0.6, 1.6);
  for (const k of [-1.6, 0.4, 2.2]) disc(ctx, "#ffd890", cx + k, 276, 0.5, 0.35);
  // Votives in clay cups along the road before each side of the ofrenda.
  for (const [vx, base, h] of CANDLES) if (h < 3) votive(ctx, vx, base);
  // A path of petals along the road, thickening toward her.
  for (let i = 0; i < 320; i++) {
    const px = 90 + (x - 38 - 90) * rand() ** 0.55;
    leaf(ctx, ["#d9771f", "#f49b2a", "#ffcc4d"][i % 3], px, 276 + rand(-6, 10), rand(1.1, 1.8), 0.6, rand(0, tau));
  }
}

// Where her lullaby lies in the fog: a dead ahuehuete with a rebozo cradle
// hanging from it (levelWorld swings the cradle), and things people dropped.
export const CRADLE = { x: 516, y: 214 };
function fogTree(ctx, rand) {
  const x = 556;
  ctx.beginPath();
  ctx.moveTo(x - 22, 268);
  ctx.quadraticCurveTo(x - 9, 262, x - 8, 246);
  ctx.quadraticCurveTo(x - 6, 200, x - 4, 150);
  ctx.lineTo(x + 4, 150);
  ctx.quadraticCurveTo(x + 6, 200, x + 8, 248);
  ctx.quadraticCurveTo(x + 9, 262, x + 20, 268);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, x - 10, x + 10, [[0, "#33313c"], [0.6, "#3e3c48"], [1, "#55535e"]]);
  ctx.fill();
  for (let k = 0; k < 5; k++) strokePath(ctx, [[x - 6 + k * 3, 266], [x - 4.5 + k * 2.2, 210], [x - 3 + k * 1.5, 160]], rgba("#2a2832", 0.7), 0.6);
  // The branch the cradle hangs from, and others, all bearded with moss.
  taper(ctx, "#3e3c48", x - 4, 196, (x + CRADLE.x) / 2, 196, CRADLE.x - 4, CRADLE.y - 6, 3.4, 1.8);
  taper(ctx, "#3e3c48", x + 2, 176, x + 22, 160, x + 40, 150, 2.4, 1);
  taper(ctx, "#3e3c48", x, 156, x - 8, 136, x - 20, 120, 2.4, 1);
  taper(ctx, "#3e3c48", x + 1, 152, x + 6, 130, x + 14, 112, 2.4, 1);
  for (let i = 0; i < 40; i++) {
    const mx = rand(x - 44, x + 42), my = rand(116, 200);
    blade(ctx, rgba("#6e7a6e", 0.7), mx, my, mx + rand(-1, 1), my + rand(5, 16), 0.8, rand(-0.8, 0.8));
  }
  // A clay dog on wheels, a child's toy, left in the grass.
  const tx = 382;
  ctx.beginPath();
  roundQuad(ctx, [[tx - 4.5, 258.6], [tx + 4, 258.6], [tx + 4, 262], [tx - 4.5, 262]], 1.4);
  ctx.fillStyle = vgrad(ctx, 258.6, 262, [[0, "#d8946a"], [1, "#a8643a"]]);
  ctx.fill();
  disc(ctx, "#b8744a", tx + 4.2, 256.8, 2, 1.7);
  leaf(ctx, "#a8643a", tx + 4.2, 255.4, 2.2, 0.7, -Math.PI / 2 + 0.3);
  disc(ctx, "#1a1418", tx + 5, 256.4, 0.35);
  strokePath(ctx, [[tx - 4.5, 259.4], [tx - 6.4, 258]], "#a8643a", 0.7);
  for (const wx of [tx - 3, tx + 3]) {
    disc(ctx, "#5a3a22", wx, 263, 1.2);
    disc(ctx, "#8a6a4a", wx, 263, 0.4);
  }
  // One sandal on the road.
  disc(ctx, "#6a5236", 300, 284, 3, 1.1);
  strokePath(ctx, [[298, 283.4], [301, 282.4]], "#4a3a26", 0.5);
}

function withered(ctx, rand) {
  // The dry milpa behind the road, in clumps: stalks, broad leaves hanging
  // down, pale tassels, a forgotten ear here and there.
  for (let x = 74; x < W; x += rand(16, 30)) {
    for (let k = 0; k < 3; k++) {
      const sx = x + k * rand(3, 6), h = rand(16, 30), lean = rand(-3, 3), top = 266 - h;
      taper(ctx, "#4a3e2e", sx, 266, sx + lean * 0.4, 266 - h * 0.5, sx + lean, top, 1.3, 0.6);
      strokePath(ctx, [[sx + 0.4, 265], [sx + lean + 0.5, top + 3]], rgba("#8a7a56", 0.7), 0.35);
      for (let j = 0; j < 3; j++) {
        const ly = 266 - h * (0.3 + j * 0.24), dir = (j + k) % 2 ? 1 : -1, lx = sx + lean * (0.3 + j * 0.24);
        ctx.fillStyle = j % 2 ? "#8a7a56" : "#6a5c40";
        ctx.beginPath();
        ctx.moveTo(lx, ly - 0.6);
        ctx.quadraticCurveTo(lx + dir * 5, ly - 1.4, lx + dir * 8, ly + 8.4);
        ctx.quadraticCurveTo(lx + dir * 4, ly + 1.4, lx, ly + 0.8);
        ctx.closePath();
        ctx.fill();
      }
      for (const dx of [-2, 0, 2]) strokePath(ctx, [[sx + lean, top], [sx + lean + dx, top - 4 + Math.abs(dx) * 0.5]], "#c8b27a", 0.45);
      if (rand() < 0.2) {
        disc(ctx, "#a8905a", sx + lean * 0.6 + 2, 266 - h * 0.5, 1.5, 3);
        leaf(ctx, "#d8c890", sx + lean * 0.6 + 2, 266 - h * 0.5 - 2.6, 2, 0.6, -Math.PI / 2);
      }
    }
  }
}

export function paintLane(ctx, level, p) {
  const id = level.id;
  const spec = level.trial;
  const rand = randomSeed(9300 + id.length * 13);
  const lean = id === "itzehecayan" ? -1.2 : 0;
  if (id === "teocoyocualoyan") jungleProps(ctx, spec);
  if (id === "apochcalolca") fogTree(ctx, randomSeed(8821));
  // Itztepetl's road is a climb, painted whole over its bank and water
  // (itztepetlClimb.js), so it has none of the level road.
  const climb = id === "iztepetl";
  if (!climb) meadow(ctx, rand, p, lean);
  if (id === "paniecatacoyan") withered(ctx, rand);
  if (id === "chicunamictlan") paintShoreCandles(ctx);
  if (id === "timiminaloyan") {
    for (let i = 0; i < 70; i++) stuckArrow(ctx, rand(0, W), rand(252, 266), rand(-6, 6), rand(12, 20), i % 2);
    drum(ctx);
    for (const [x, y, tilt] of [[132, 262, 0], [306, 258, 1], [452, 263, 0], [588, 260, 1]]) shield(ctx, x, y, tilt);
  }
  if (!climb) {
    cobbles(ctx, rand, p);
    roadLip(ctx, rand, p, lean);
  }
  if (id === "itzehecayan") {
    for (let i = 0; i < 300; i++) disc(ctx, rgba("#eef4f8", rand(0.5, 1)), rand(0, W), rand(250, 300), rand(0.3, 0.6));
    // Snow combed into streaks along the road by the wind.
    for (let i = 0; i < 50; i++) brush(ctx, "#eef4f8aa", rand(0, W), rand(268, 294), -rand(6, 18), 0, 0.8, 0.2);
    for (const x of spec.stones) windBreach(ctx, rand, x);
  } else if (id === "timiminaloyan") {
    for (let i = 0; i < 26; i++) stuckArrow(ctx, rand(spec.from - 20, spec.to + 20), rand(272, 294), rand(-4, 4), rand(8, 13), i % 2);
  } else if (id === "teocoyocualoyan") {
    jungleGarden(ctx, rand);
    // Roots crossing the road.
    for (let i = 0; i < 4; i++) {
      let rx = rand(0, W), ry = 267;
      const pts = [[rx, ry]];
      for (let k = 0; k < 14; k++) {
        rx += rand(-3, 3);
        ry += 2;
        pts.push([rx, ry]);
      }
      strokePath(ctx, pts, "#1c1a12", 1.8);
      strokePath(ctx, pts.map(([px, py]) => [px - 0.4, py - 0.3]), rgba("#4a4630", 0.7), 0.5);
    }
  } else if (id === "chicunamictlan") {
    boneArch(ctx, rand);
  } else if (id === "tepeme") {
    // The pass is littered with what earlier clashes threw down, and its
    // cobbles are cracked. Boulders catch the pass's light on the side
    // facing it.
    const passX = (spec.from + spec.to) / 2;
    for (let i = 0; i < 34; i++) boulder(ctx, rand(0, W), rand(252, 268), rand(2, 4), passX);
    for (let i = 0; i < 22; i++) boulder(ctx, rand(spec.from - 10, spec.to + 10), rand(250, 264), rand(3, 7), passX);
    for (let i = 0; i < 18; i++) {
      let x = rand(spec.from, spec.to), y = rand(268, 290);
      const pts = [[x, y]];
      for (let k = 0; k < 4; k++) {
        x += rand(-5, 5);
        y += rand(-2, 2);
        pts.push([x, y]);
      }
      strokePath(ctx, pts, rgba("#2a1e2a", 0.85), 0.6);
    }
  }
  // Marigolds along the road, as everywhere in Mictlan (left on its ledges,
  // on the climb; none in the snow of the wind's level).
  if (!climb && id !== "itzehecayan") marigolds(ctx, rand, id === "chicunamictlan" ? [30, 150, 590, 650] : [30, 150, 560, 650]);
  // The dark water, and the bank of stones down to it.
  ctx.fillStyle = vgrad(ctx, 302, H, p.water.map((color, i) => [i / (p.water.length - 1), color]));
  ctx.fillRect(0, 302, W, H - 302);
  lit(ctx, () => {
    for (let i = 0; i < 600; i++) {
      const x = rand(0, W), y = rand(307, H);
      strokePath(ctx, [[x, y], [x + rand(2, 10), y]], rgba(i % 4 ? "#ffffff" : "#7ff5e0", rand(0.03, 0.09)), rand(0.25, 0.55));
    }
  });
  ctx.fillStyle = p.bank;
  ctx.fillRect(0, 293, W, 9);
  for (let row = 0; row < 2; row++) {
    for (let x = -10 + rand(-5, 5); x < W + 10; ) {
      const w = rand(9, 22) + row * 4, h = rand(4, 6.5) + row * 1.5;
      const cy = 296 + row * 5 + Math.sin(x / 34) * 1.2 + rand(-1, 1);
      const pts = [
        [x, cy + h * 0.25], [x + w * 0.12, cy - h * 0.35], [x + w * 0.45, cy - h * 0.55 + rand(-1, 1)], [x + w * 0.82, cy - h * 0.4],
        [x + w, cy + h * 0.2], [x + w * 0.7, cy + h * 0.6], [x + w * 0.25, cy + h * 0.6],
      ];
      const tone = shade(p.stones[Math.floor(rand(0, p.stones.length))], p.bank, row ? 0.45 : 0.2);
      blob(ctx, vgrad(ctx, cy - h * 0.6, cy + h * 0.6, [[0, mix(tone, p.hi, 0.35)], [0.45, tone], [1, mix(tone, p.bank, 0.6)]]), pts);
      ctx.strokeStyle = rgba(p.hi, 0.3);
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      curveThrough(ctx, pts.slice(1, 4));
      ctx.stroke();
      x += w * rand(0.7, 0.95);
    }
  }
  lit(ctx, () => {
    for (let x = 0; x < W; x += rand(6, 14)) glow(ctx, x, 305.5, rand(4, 9), p.hi, 0.12, 0.8);
  });
  if (climb) paintClimbLane(ctx);
}

// The nearest layer, passing in front of everything at 1.35× the camera
// and baked soft as if out of focus: dark shapes along the bottom edge that
// frame the picture. Each level has its own.
export const FRONT_W = 1000;
export function paintFront(ctx, id) {
  const rand = randomSeed(6203 + id.length * 7);
  if (id === "tepeme") {
    // Boulders thrown down by the mountains, rimmed with the pass's light.
    for (const [x, r] of [[60, 34], [330, 22], [520, 40], [820, 30], [960, 26]]) {
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const a = Math.PI + (k / 10) * Math.PI;
        pts.push([x + Math.cos(a) * r * 1.4 * rand(0.85, 1.1), H + 6 + Math.sin(a) * r * rand(0.8, 1.1)]);
      }
      blob(ctx, vgrad(ctx, H - r, H + 6, [[0, "#1e1220"], [1, "#0a0610"]]), [...pts, [x, H + 12]]);
      strokePath(ctx, pts.slice(0, 5), rgba("#8a4a62", 0.8), 0.9);
      // Dry grass growing out of the cracks.
      for (let k = 0; k < 8; k++) {
        const gx = x + rand(-r * 1.2, r * 1.2);
        blade(ctx, "#1c1222", gx, H + 2, gx + rand(-4, 4), H - rand(r * 0.6, r * 1.2), 1.4, rand(-2, 2));
      }
    }
  } else if (id === "iztepetl") {
    // Great knives of black glass right in front of the eye.
    paintClimbFront(ctx, FRONT_W);
  } else if (id === "itzehecayan") {
    // Drifts of snow along the bottom, wind-bent branches poking out of them.
    for (const [x, r] of [[50, 46], [330, 30], [600, 52], [900, 40]]) {
      disc(ctx, "#a2b4c6", x, H + 4, r * 1.6, r * 0.5);
      disc(ctx, vgrad(ctx, H - r * 0.4, H + 6, [[0, "#f4f8fb"], [0.3, "#d8e2ea"], [1, "#a2b4c6"]]), x - 4, H + 2, r * 1.4, r * 0.4);
      deadTree(ctx, rand, x + rand(-10, 10), H + 4, r * 1.1, "#2e3c4e", { lean: -0.8, width: 2 });
    }
  } else if (id === "paniecatacoyan") {
    // Dry corn up close, its edges lit by the last of the sun.
    for (const x of [24, 300, 560, 860]) {
      for (let k = 0; k < 4; k++) {
        const sx = x + k * rand(6, 12), h = rand(34, 58), lean = rand(-6, 6);
        taper(ctx, "#1e161c", sx, H + 2, sx + lean * 0.4, H - h * 0.5, sx + lean, H - h, 2.2, 1);
        strokePath(ctx, [[sx + 1, H], [sx + lean + 1, H - h]], rgba("#c8986a", 0.7), 0.5);
        for (let j = 0; j < 4; j++) {
          const ly = H - h * (0.25 + j * 0.2), dir = (j + k) % 2 ? 1 : -1, lx = sx + lean * (0.25 + j * 0.2);
          ctx.fillStyle = "#1e161c";
          ctx.beginPath();
          ctx.moveTo(lx, ly - 1);
          ctx.quadraticCurveTo(lx + dir * 9, ly - 2.4, lx + dir * 16, ly + 18);
          ctx.quadraticCurveTo(lx + dir * 7, ly + 2, lx, ly + 1.2);
          ctx.closePath();
          ctx.fill();
          strokePath(ctx, [[lx + dir * 2, ly - 1], [lx + dir * 7, ly - 1.6]], rgba("#a87850", 0.8), 0.5);
        }
        strokePath(ctx, [[sx + lean, H - h], [sx + lean - 3, H - h - 7]], "#6a5040", 0.6);
      }
    }
  } else if (id === "timiminaloyan") {
    // Arrows stuck in the near ground, a fallen shield, dry grass, all dark
    // against the red light.
    for (const [x, lean, h] of [[40, 8, 50], [72, 3, 38], [330, -6, 46], [600, 10, 56], [628, -2, 36], [900, -8, 48]]) {
      strokePath(ctx, [[x, H + 2], [x + lean, H - h]], "#1a0605", 1.6);
      leaf(ctx, "#1a0605", x + lean, H - h + 3, 9, 2, -Math.PI / 2 - lean / h - 0.4);
      leaf(ctx, "#b23a2e", x + lean, H - h + 3, 9, 2, -Math.PI / 2 - lean / h + 0.4);
      strokePath(ctx, [[x + lean * 0.5 + 1, H - h * 0.5], [x + lean + 1, H - h + 4]], rgba("#d0602a", 0.8), 0.5);
    }
    disc(ctx, "#1a0605", 470, H + 4, 26, 12);
    disc(ctx, "#3a1410", 470, H + 2, 22, 9);
    strokePath(ctx, [[452, H - 6], [488, H - 6]], "#d0602a", 0.7);
    for (let i = 0; i < 60; i++) {
      const gx = rand(0, FRONT_W);
      blade(ctx, "#1a0605", gx, H + 2, gx + rand(-5, 5), H - rand(8, 24), 1.2, rand(-1.5, 1.5));
    }
  } else if (id === "teocoyocualoyan") {
    jungleFront(ctx, rand);
  } else if (id === "apochcalolca") {
    // Dead branches and moss close by, dark in front of the fog.
    for (const [x, h] of [[30, 56], [420, 40], [760, 62], [980, 46]]) {
      deadTree(ctx, rand, x, H + 6, h, "#24222c", { moss: "#4a5248", width: 4 });
    }
  } else if (id === "chicunamictlan") {
    // Marigold bushes and candles in front, the near edge of her garden.
    for (const x of [40, 330, 620, 900]) {
      for (let i = 0; i < 12; i++) disc(ctx, "#08061a", x + rand(-34, 34), H - rand(0, 10), rand(6, 10), rand(5, 8));
      for (let i = 0; i < 10; i++) marigoldBloom(ctx, x + rand(-30, 30), H - rand(10, 22), 3, i % 3 ? "#d9771f" : "#f49b2a");
      for (let i = 0; i < 3; i++) {
        const cx = x + rand(-20, 20), h = rand(6, 12);
        ctx.beginPath();
        roundQuad(ctx, [[cx, H - 8 - h], [cx + 3, H - 8 - h], [cx + 3, H - 8], [cx, H - 8]], 0.6);
        ctx.fillStyle = hgrad(ctx, cx, cx + 3, [[0, "#f4ead8"], [1, "#c9bca2"]]);
        ctx.fill();
        glow(ctx, cx + 1.5, H - 11 - h, 5, "#ffcc4d", 0.7);
        disc(ctx, "#fff0c4", cx + 1.5, H - 10.6 - h, 0.6, 1.2);
      }
    }
  }
}

export function paintReeds(ctx, p) {
  const rand = randomSeed(4417);
  for (const x of [20, 200, 420, 610, 800]) {
    for (let i = 0; i < 16; i++) {
      const px = x + rand(-20, 20), py = rand(348, 365), h = rand(6, 24), tip = px + rand(-9, 9);
      blade(ctx, i % 2 ? p.bank : p.water[2], px, py, tip, py - h, rand(1.6, 2.4), rand(-2, 2));
      if (i % 5 === 0) {
        // A cattail.
        const cx = px + (tip - px) * 0.3;
        strokePath(ctx, [[px, py], [cx, py - h - 6]], p.bank, 0.6);
        disc(ctx, "#2a1a14", cx, py - h - 7.5, 1, 2.4);
      }
    }
  }
}
