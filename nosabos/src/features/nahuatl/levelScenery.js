import { brush, randomSeed } from "./pixelArt.js";
import {
  blade, blob, curveThrough, disc, glow, hgrad, leaf, makeNoise, marigoldBloom, mix, paintRange, rgba, roundQuad, taper,
  vgrad,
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
    // A thin old moon.
    glow(ctx, 76, 46, 24, "#b9a6ff", 0.3);
    const moon = new Path2D();
    moon.arc(78, 46, 9, 0, tau);
    moon.arc(81.5, 43.6, 8.6, 0, tau);
    ctx.fillStyle = "#e6dcff";
    ctx.fill(moon, "evenodd");
  } else if (id === "itzehecayan") {
    // A small, cold sun behind the wind, with a ring of ice around it.
    glow(ctx, 168, 62, 50, "#ffffff", 0.5, 46);
    ctx.save();
    ctx.translate(168, 62);
    ctx.scale(1, 32 / 34);
    for (const [width, alpha] of [[4, 0.06], [0.6, 0.35]]) {
      ctx.strokeStyle = rgba("#ffffff", alpha);
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, tau);
      ctx.stroke();
    }
    ctx.restore();
    disc(ctx, "#f4f8fb", 168, 62, 14);
    disc(ctx, "#ffffff", 167, 61, 11);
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
  } else if (id === "apochcalolca") {
    // Fog lying in long banks, one over the other.
    for (let i = 0; i < 40; i++) {
      const alpha = rand(0.06, 0.16), color = i % 2 ? "#b8b6c4" : "#d0cfd8";
      const x = rand(-60, W), y = rand(20, 240), w = rand(60, 200), h = rand(2, 7);
      glow(ctx, x + w / 2, y + h / 2, w * 0.6, color, alpha * 2.2, h * 1.6);
    }
  } else if (id === "chicunamictlan") {
    stars(ctx, rand, 360, 230, [p.star, "#9fe9dc", "#d9c6ff", "#ffffff"]);
    // Dust clouds lit by the meeting of the rivers.
    for (let i = 0; i < 46; i++) {
      const a = rand(0, tau), r = rand(30, 200);
      glow(ctx, 210 + Math.cos(a) * r * 1.5, 96 + Math.sin(a) * r * 0.45, rand(30, 70), i % 2 ? "#3a2e7a" : "#1e4a5a", 0.22, rand(6, 14));
    }
    // The nine rivers of the sky come together here, turning slowly:
    // brighter and finer the nearer they come to the middle.
    lit(ctx, () => {
      for (let k = 0; k < 9; k++) {
        const color = ["#7ff5e0", "#b9a6ff", "#ffe08a"][k % 3];
        const at = (u) => {
          const a = k * (tau / 9) + u * 4.2, r = 160 * (1 - u) + 6;
          return [210 + Math.cos(a) * r * 1.6, 96 + Math.sin(a) * r * 0.42];
        };
        for (let s = 0; s < 12; s++) {
          const pts = [];
          for (let u = s / 12; u <= (s + 1) / 12 + 0.001; u += 0.004) pts.push(at(u));
          const u = (s + 0.5) / 12;
          strokePath(ctx, pts, rgba(color, 0.04 + u * 0.12), 5);
          strokePath(ctx, pts, rgba(color, 0.1 + u * 0.4), 1.2);
          strokePath(ctx, pts, rgba("#ffffff", 0.08 + u * 0.4), 0.35);
        }
      }
    });
    glow(ctx, 210, 96, 30, "#fff6d8", 0.6, 12);
    disc(ctx, "#fff6d8", 210, 96, 5, 3);
  }
}

// ---------------------------------------------------------------- far

// Itztepetl: one great mountain of black glass, faceted like a knapped
// blade. Its facets hold reflected stars, and one face near the summit is
// polished into a mirror that holds the moon.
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
  // The polished mirror below the summit, with the moon in it.
  const mx = cx - 4, my = peak + 34;
  fillPoly(ctx, "#2e2a5a", [[mx, my], [mx + 22, my + 18], [mx + 18, my + 50], [mx - 4, my + 36]]);
  fillPoly(ctx, hgrad(ctx, mx, mx + 18, [[0, "#4a4490"], [1, "#2e2a5a"]]), [[mx + 2, my + 4], [mx + 18, my + 18], [mx + 15, my + 32], [mx, my + 20]]);
  fillPoly(ctx, "#6a62b8", [[mx + 4, my + 7], [mx + 13, my + 15], [mx + 6, my + 14]]);
  glow(ctx, mx + 9, my + 24, 7, "#e6dcff", 0.4);
  const moon = new Path2D();
  moon.arc(mx + 9, my + 24, 4, 0, tau);
  moon.arc(mx + 11, my + 23, 3.8, 0, tau);
  ctx.fillStyle = "#e6dcff";
  ctx.fill(moon, "evenodd");
  strokePath(ctx, [[mx, my], [mx + 22, my + 18]], "#e6dcff", 0.5);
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

// The meeting place of the dead at Chiconauhmictlan: a twin temple across
// a still lake, two shrines on top, its braziers lit (levelWorld flickers
// them).
export const TEMPLE = { x: 196, foot: 228, braziers: [[183, 172], [209, 172]] };
function twinTemple(ctx) {
  const { x, foot } = TEMPLE;
  for (let t = 0; t < 6; t++) {
    const w = 132 - t * 16, y = foot - (t + 1) * 9;
    ctx.beginPath();
    roundQuad(ctx, [[x - w / 2 + 1, y], [x + w / 2 - 1, y], [x + w / 2, y + 9], [x - w / 2, y + 9]], 0.6);
    ctx.fillStyle = vgrad(ctx, y, y + 9, [[0, "#2c2662"], [0.3, "#1a1640"], [1, "#120e32"]]);
    ctx.fill();
    strokePath(ctx, [[x - w / 2 + 1.5, y + 0.3], [x + w / 2 - 1.5, y + 0.3]], "#5a54a8", 0.6);
    ctx.fillStyle = rgba("#08061a", 0.55);
    ctx.fillRect(x + w / 2 - 7, y + 1, 6.4, 8);
  }
  // Two stairways side by side, a balustrade down each.
  for (const sx of [x - 13, x + 3]) {
    ctx.fillStyle = vgrad(ctx, foot - 54, foot, [[0, "#2e2868"], [1, "#1e1a4a"]]);
    ctx.fillRect(sx, foot - 54, 10, 54);
    for (let y = foot - 54; y < foot; y += 2) strokePath(ctx, [[sx + 0.3, y + 0.3], [sx + 9.7, y + 0.3]], rgba("#4a4490", 0.6), 0.4);
    strokePath(ctx, [[sx - 0.4, foot - 54], [sx - 0.4, foot]], "#5a54a8", 0.8);
    strokePath(ctx, [[sx + 10.4, foot - 54], [sx + 10.4, foot]], "#3a3478", 0.8);
  }
  // The shrines: their roofs, their doors lit from inside.
  for (const [sx, roof] of [[x - 30, "#6a3268"], [x + 30, "#2e5478"]]) {
    ctx.beginPath();
    roundQuad(ctx, [[sx - 11, foot - 70], [sx + 11, foot - 70], [sx + 11, foot - 54], [sx - 11, foot - 54]], 0.6);
    ctx.fillStyle = vgrad(ctx, foot - 70, foot - 54, [[0, "#2c2662"], [1, "#16123a"]]);
    ctx.fill();
    fillPoly(ctx, vgrad(ctx, foot - 81, foot - 70, [[0, mix(roof, "#ffffff", 0.2)], [1, roof]]),
      [[sx - 13, foot - 70], [sx - 9, foot - 80], [sx + 9, foot - 80], [sx + 13, foot - 70]]);
    for (let k = -9; k <= 9; k += 3) disc(ctx, "#efe4cc", sx + k, foot - 79.6, 0.5);
    ctx.beginPath();
    roundQuad(ctx, [[sx - 4, foot - 66], [sx + 4, foot - 66], [sx + 4, foot - 54], [sx - 4, foot - 54]], 1.5);
    ctx.fillStyle = "#05040e";
    ctx.fill();
    glow(ctx, sx, foot - 59, 6, "#ffe08a", 0.4);
  }
  // Braziers on the platform.
  for (const [bx, by] of TEMPLE.braziers) {
    ctx.beginPath();
    ctx.ellipse(bx, by + 1, 3.2, 1.8, 0, 0, Math.PI);
    ctx.fillStyle = "#3a2a2a";
    ctx.fill();
    glow(ctx, bx, by - 1, 4, "#ffcc4d", 0.7);
  }
}

export function paintFar(ctx, id, p) {
  const rand = randomSeed(8100 + id.length * 17);
  const seed = 8100 + id.length * 17;
  if (id === "tepeme") {
    // Only the pass is ever seen between the two mountains, and levelWorld
    // paints the sunset beyond it; here just the low ground at its foot.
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
    // Far snowy peaks, their snowfields lit by the cold sun.
    const backTop = hills(seed, { base: 214, amp: 96, period: 120, rough: 18, detail: 11 });
    const pts = [];
    for (let x = -20; x <= W + 20; x += 18) pts.push([x, backTop(x)]);
    paintRange(ctx, pts, {
      seed, bottom: 252, rough: 1.2, body: "#b6c6d4", foot: "#93a6b8", shade: "#6a7f98", shadeAlpha: 0.35,
      rim: "#ffffff", rimAlpha: 0.85, fog: "#c8d4de", haze: 0.45, snow: 150,
    });
    // Snow streaming off the ridges to the west.
    for (let x = 0; x < W; x += 14) {
      const y = backTop(x);
      if (y < 170) brush(ctx, "#ffffff66", x, y, -rand(14, 44), rand(-3, 1), 1.2, 0.4);
    }
    const mid = hills(seed + 1, { base: 232, amp: 30, period: 70, rough: 7 });
    fillHills(ctx, mid, vgrad(ctx, 200, 252, [[0, "#7a8ea2"], [1, "#6a7e92"]]));
    rimHills(ctx, mid, "#e2eaf0", null, -1);
    // A rock arch the wind has worn through: rounded, layered, snow on top.
    const arch = new Path2D();
    arch.moveTo(92, 240);
    arch.bezierCurveTo(90, 196, 100, 156, 146, 150);
    arch.bezierCurveTo(186, 146, 204, 176, 204, 240);
    arch.lineTo(188, 240);
    arch.bezierCurveTo(188, 200, 176, 178, 150, 178);
    arch.bezierCurveTo(124, 178, 112, 200, 110, 240);
    arch.closePath();
    ctx.fillStyle = hgrad(ctx, 90, 206, [[0, "#6a7c92"], [0.5, "#56687e"], [1, "#3e4e62"]]);
    ctx.fill(arch);
    ctx.save();
    ctx.clip(arch);
    for (let y = 150; y < 240; y += 3) strokePath(ctx, [[88, y], [150, y + Math.sin(y) * 0.6], [208, y]], rgba(y % 9 ? "#7a8ca0" : "#3e4e62", 0.45), 0.7);
    for (let i = 0; i < 40; i++) glow(ctx, rand(90, 206), rand(150, 240), rand(3, 7), "#8a9cb0", 0.3, 0.8);
    ctx.restore();
    blob(ctx, "#f4f8fb", [[100, 172], [116, 156], [146, 150], [176, 152], [196, 166], [178, 158], [146, 154], [120, 161]]);
    glow(ctx, 150, 241, 50, "#2e3c4e", 0.5, 3);
    // Wind-carved towers, pinched in the middle, capped with harder stone.
    for (const [hx, hh, w] of [[258, 50, 7], [284, 66, 9], [306, 40, 6]]) {
      const lefts = [], rights = [];
      for (let y = 240; y >= 240 - hh; y -= 2) {
        const u = (240 - y) / hh;
        const half = w * (0.65 + 0.35 * Math.abs(Math.sin(u * 5.5))) * (1 - u * 0.25);
        lefts.push([hx - half, y]);
        rights.push([hx + half, y]);
      }
      fillPoly(ctx, hgrad(ctx, hx - w, hx + w, [[0, "#46586c"], [0.55, "#62748a"], [1, "#8a9cb0"]]), [...lefts, ...rights.reverse()]);
      for (let y = 236; y > 240 - hh; y -= 6) strokePath(ctx, [[hx - w, y], [hx + w, y + 0.4]], rgba("#3e4e62", 0.45), 0.6);
      disc(ctx, "#46586c", hx, 240 - hh - 2, w + 3, 3);
      disc(ctx, "#62748a", hx + 1, 240 - hh - 3, w + 1, 2);
      disc(ctx, "#f4f8fb", hx, 240 - hh - 4.4, w + 1.6, 1.1);
    }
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
    // An old temple swallowed by the jungle.
    for (let t = 0; t < 5; t++) {
      const w = 118 - t * 20, y = 236 - (t + 1) * 14;
      ctx.beginPath();
      roundQuad(ctx, [[200 - w / 2 + 1, y], [200 + w / 2 - 1, y], [200 + w / 2, y + 14], [200 - w / 2, y + 14]], 0.8);
      ctx.fillStyle = vgrad(ctx, y, y + 14, [[0, "#12301e"], [0.25, "#0a1c12"], [1, "#061008"]]);
      ctx.fill();
      for (let k = 0; k < w; k += 6) strokePath(ctx, [[200 - w / 2 + k, y + 6.5], [200 - w / 2 + k + 3, y + 6.5]], rgba("#16402a", 0.6), 0.5);
      for (let k = 0; k < w / 4; k++) blade(ctx, rgba("#1e4a2a", 0.8), 200 - w / 2 + rand(0, w), y + 0.6, 200 - w / 2 + rand(0, w), y + rand(2, 6), 1, 0);
    }
    ctx.beginPath();
    roundQuad(ctx, [[186, 150], [214, 150], [214, 166], [186, 166]], 0.8);
    ctx.fillStyle = vgrad(ctx, 150, 166, [[0, "#12301e"], [1, "#081810"]]);
    ctx.fill();
    ctx.beginPath();
    roundQuad(ctx, [[196, 154], [204, 154], [204, 166], [196, 166]], 2);
    ctx.fillStyle = "#020604";
    ctx.fill();
    fillPoly(ctx, "#0e2a1a", [[184, 150], [190, 142], [210, 142], [216, 150]]);
    for (let k = 0; k < 8; k++) {
      leafClump(ctx, rand, 150 + rand(0, 100), 160 + rand(0, 70), rand(5, 10), ["#04120a", "#0a2416"], "#16402a");
    }
    // Far trunks with buttress roots and bark.
    for (const x of [30, 112, 292, 388, 468, 600, 650]) {
      const w = rand(8, 14);
      ctx.fillStyle = hgrad(ctx, x - w / 2, x + w / 2, [[0, "#020805"], [0.7, "#04100a"], [1, "#0e2a1a"]]);
      ctx.beginPath();
      ctx.moveTo(x - w / 2, 60);
      ctx.lineTo(x + w / 2, 60);
      ctx.lineTo(x + w / 2, 214);
      ctx.quadraticCurveTo(x + w / 2 + 2, 242, x + w / 2 + 11, 250);
      ctx.lineTo(x - w / 2 - 13, 250);
      ctx.quadraticCurveTo(x - w / 2 - 2, 240, x - w / 2, 210);
      ctx.closePath();
      ctx.fill();
      for (let k = 0; k < 4; k++) strokePath(ctx, [[x - w / 2 + 2 + k * (w / 4), 70], [x - w / 2 + 2 + k * (w / 4) + rand(-1, 1), 248]], rgba("#061810", 0.9), 0.6);
      for (let y = 80; y < 240; y += rand(14, 30)) leaf(ctx, "#0a2416", x + w / 2, y, 5, 1.3, rand(-0.4, 0.4));
    }
    // The canopy: one dark mass with a ragged lower edge, clump on clump.
    const hang = makeNoise(seed + 3), ragged = makeNoise(seed + 4);
    const edge = (x) => 48 + ((hang(x / 46) + 1) / 2) * 70 + ((ragged(x / 9) + 1) / 2) * 16;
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
    // Vines hanging down out of the canopy, leaves along them.
    for (let i = 0; i < 34; i++) {
      const x = rand(0, W), top = rand(60, 130), length = rand(30, 110);
      const pts = [];
      for (let k = 0; k <= length; k += 3) pts.push([x + Math.sin(k / 9 + i) * 2, top + k]);
      strokePath(ctx, pts, "#03100a", 0.7);
      for (let k = 5; k < length; k += 11) {
        leaf(ctx, k % 22 ? "#0a2416" : "#16402a", x + Math.sin(k / 9 + i) * 2, top + k, 4.5, 1.3, Math.PI / 2 + (k % 2 ? 0.9 : -0.9));
      }
    }
    fillHills(ctx, hills(seed + 1, { base: 246, amp: 14, period: 40, rough: 6 }), p.far);
    // Moonlight falls through gaps in the canopy in long slanted shafts.
    for (const [x, w] of [[90, 22], [250, 14], [410, 26], [590, 16]]) {
      fillPoly(ctx, vgrad(ctx, 60, 250, [[0, "rgba(191,232,200,0.15)"], [1, "rgba(191,232,200,0)"]]),
        [[x, 70], [x + w, 70], [x + w + 60, 250], [x + 46, 250]]);
    }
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
    const back = hills(seed, { base: 222, amp: 18, period: 80, rough: 4 });
    fillHills(ctx, back, "#0c0a22");
    rimHills(ctx, back, "#2a2458");
    twinTemple(ctx);
    // A still lake under the turning sky, holding the temple upside down.
    ctx.fillStyle = vgrad(ctx, TEMPLE.foot, TEMPLE.foot + 30, [[0, "#16124a"], [1, "#0a0828"]]);
    ctx.fillRect(0, TEMPLE.foot, W, 30);
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.translate(0, TEMPLE.foot * 2 + 1);
    ctx.scale(1, -1);
    const r = ctx.canvas.res || 1;
    ctx.drawImage(ctx.canvas, 0, (TEMPLE.foot - 30) * r, W * r, 30 * r, 0, TEMPLE.foot - 30, W, 30);
    ctx.restore();
    for (let y = TEMPLE.foot + 2; y < TEMPLE.foot + 30; y += 3) {
      for (let x = rand(-20, 0); x < W; x += rand(20, 60)) strokePath(ctx, [[x, y], [x + rand(6, 20), y]], rgba("#0e0a32", 0.8), 0.7);
    }
    lit(ctx, () => {
      for (let i = 0; i < 80; i++) {
        const x = rand(0, W), y = rand(TEMPLE.foot + 1, TEMPLE.foot + 28);
        strokePath(ctx, [[x, y], [x + rand(2, 7), y]], rgba(i % 2 ? "#ffe08a" : "#7ff5e0", 0.3), 0.4);
      }
    });
    // The causeway out to the temple.
    ctx.beginPath();
    roundQuad(ctx, [[120, TEMPLE.foot + 12], [190, TEMPLE.foot + 12], [190, TEMPLE.foot + 14], [120, TEMPLE.foot + 14]], 0.6);
    ctx.fillStyle = vgrad(ctx, TEMPLE.foot + 12, TEMPLE.foot + 14, [[0, "#3a3478"], [1, "#1a1640"]]);
    ctx.fill();
  }
}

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

// The jaguars' perches and the stone jaguar by her memory, painted before
// the meadow so the grass grows over their feet.
function jungleProps(ctx, spec) {
  const rand = randomSeed(77031);
  const [, stone, branch] = spec.jaguars;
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
  // A big tree, its low branch reaching out over the road.
  const tx = branch.x + 60;
  ctx.beginPath();
  ctx.moveTo(tx - 20, 268);
  ctx.quadraticCurveTo(tx - 9, 262, tx - 8.5, 246);
  ctx.quadraticCurveTo(tx - 7, 150, tx - 10, 90);
  ctx.lineTo(tx + 8, 90);
  ctx.quadraticCurveTo(tx + 6, 150, tx + 8, 250);
  ctx.quadraticCurveTo(tx + 9, 262, tx + 18, 268);
  ctx.closePath();
  ctx.fillStyle = hgrad(ctx, tx - 10, tx + 9, [[0, "#081008"], [0.7, "#0e1a12"], [1, "#24402c"]]);
  ctx.fill();
  for (let k = 0; k < 6; k++) strokePath(ctx, [[tx - 6 + k * 2.4, 262], [tx - 5.5 + k * 2.1, 180], [tx - 5 + k * 1.8, 110 + (k % 3) * 20]], rgba("#050a06", 0.7), 0.6);
  ctx.fillStyle = vgrad(ctx, branch.y - 4, branch.y + 6, [[0, "#2a3e2e"], [0.3, "#122218"], [1, "#0a140e"]]);
  ctx.beginPath();
  ctx.moveTo(tx - 6, branch.y - 4);
  ctx.quadraticCurveTo((tx + branch.x) / 2 - 20, branch.y - 4.5, branch.x - 44, branch.y - 2);
  ctx.quadraticCurveTo(branch.x - 52, branch.y + 1, branch.x - 44, branch.y + 4);
  ctx.quadraticCurveTo((tx + branch.x) / 2 - 20, branch.y + 5, tx - 6, branch.y + 6);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 18; i++) {
    const x = rand(branch.x - 46, tx - 8), length = rand(6, 22);
    blade(ctx, rgba(i % 4 ? "#0c2a1a" : "#1e4a2a", 0.9), x, branch.y + 4, x + rand(-1.5, 1.5), branch.y + 4 + length, 0.8, rand(-1, 1));
  }
  // Bromeliads and orchids on the trunk.
  for (const [bx, by] of [[tx - 8, 170], [tx + 7, 210], [tx - 7, 236]]) {
    for (let k = 0; k < 6; k++) leaf(ctx, k % 2 ? "#1e4a2a" : "#2f5a3a", bx, by, 5.5, 1.3, -Math.PI / 2 + (k - 2.5) * 0.45);
    disc(ctx, "#e8559a", bx + 0.5, by - 2.6, 1.1);
    disc(ctx, "#ffb0d0", bx + 0.2, by - 3, 0.4);
  }
  // The stone jaguar by her memory: red-painted, spotted with jade, as on
  // the old thrones.
  const jx = 636;
  ctx.beginPath();
  roundQuad(ctx, [[jx - 18, 258], [jx + 18, 258], [jx + 18, 268], [jx - 18, 268]], 1.2);
  ctx.fillStyle = vgrad(ctx, 258, 268, [[0, "#5a4434"], [1, "#2a1e18"]]);
  ctx.fill();
  blob(ctx, vgrad(ctx, 240, 258, [[0, "#b04a32"], [0.5, "#8a3424"], [1, "#5a1e14"]]),
    [[jx - 14, 258], [jx - 14, 247], [jx - 10, 241], [jx + 9, 240], [jx + 13, 246], [jx + 13, 258]]);
  blob(ctx, vgrad(ctx, 231, 247, [[0, "#c25a3a"], [1, "#8a3424"]]),
    [[jx - 22, 243], [jx - 21, 235], [jx - 16, 232], [jx - 10, 233], [jx - 9, 240], [jx - 13, 246], [jx - 19, 247]]);
  for (const ex of [jx - 20, jx - 12]) disc(ctx, "#6a2418", ex, 232, 1.6, 1.8);
  disc(ctx, "#3ba39a", jx - 17, 238, 1.1);
  disc(ctx, "#e8fff6", jx - 17.3, 237.6, 0.35);
  strokePath(ctx, [[jx - 22, 243.4], [jx - 19, 243.8]], "#f2c14e", 0.7);
  for (const [dx, dy] of [[-8, 245], [-3, 243], [2, 246], [7, 244], [-5, 250], [4, 251]]) {
    disc(ctx, "#3ba39a", jx + dx, dy, 1.4, 1.2);
    disc(ctx, rgba("#9ff0e0", 0.6), jx + dx - 0.3, dy - 0.3, 0.5, 0.4);
  }
  ctx.strokeStyle = "#6a2418";
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(jx + 13, 246);
  ctx.quadraticCurveTo(jx + 19, 247, jx + 19, 253);
  ctx.stroke();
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
function windStone(ctx, rand, x) {
  const base = 288, top = 226;
  // The drift in the lee, a pale wedge reaching west.
  blob(ctx, "#c8d4de", [[x - 27, base + 1], [x - 14, base - 4], [x - 6, base - 9], [x - 2, base - 6], [x - 2, base + 1]]);
  blob(ctx, "#eef4f8", [[x - 22, base], [x - 12, base - 4], [x - 5, base - 8.5], [x - 3, base - 6], [x - 9, base - 2]]);
  // The stone: dark west face, lit east face.
  ctx.beginPath();
  roundQuad(ctx, [[x - 7, top + 6], [x + 6, top], [x + 9, base], [x - 8, base]], 2.4);
  ctx.fillStyle = hgrad(ctx, x - 8, x + 9, [[0, "#34445a"], [0.45, "#46586e"], [0.55, "#5a6c80"], [1, "#7a8ca0"]]);
  ctx.fill();
  for (let k = 0; k < 10; k++) {
    const y = top + rand(8, base - top - 4);
    strokePath(ctx, [[x + rand(-6, 2), y], [x + rand(3, 7), y + rand(-0.5, 0.5)]], rgba("#8a9cb0", 0.6), 0.5);
  }
  // The wind jewel: a cut conch spiral, jade at its heart.
  const cx = x, cy = top + 22;
  const spiral = [];
  for (let s = 0; s < 40; s++) spiral.push([cx + Math.cos(s * 0.32) * (1 + s * 0.12), cy + Math.sin(s * 0.32) * (1 + s * 0.12)]);
  strokePath(ctx, spiral, "#26323e", 0.8);
  glow(ctx, cx, cy, 3, "#3ba39a", 0.6);
  disc(ctx, "#3ba39a", cx, cy, 1);
  strokePath(ctx, [[cx - 5, cy + 9.4], [cx + 6, cy + 9.4]], "#26323e", 0.8);
  for (let k = -4; k <= 4; k += 2) strokePath(ctx, [[cx + k + 0.5, cy + 10], [cx + k + 0.5, cy + 12.5]], "#26323e", 0.6);
  // Snow: capped, plastered on the east face.
  blob(ctx, "#f4f8fb", [[x - 5, top + 4], [x - 2, top - 0.5], [x + 5, top - 1.2], [x + 9, top + 5], [x + 6, top + 4], [x + 1, top + 2.4]]);
  for (let k = 0; k < 12; k++) disc(ctx, "#eef4f8", x + 7.6 + rand(0, 1.4), top + rand(6, base - top - 6), rand(0.5, 1), rand(1, 2));
}

// A teponaztli on its stand, where a drummer of the dead warns of arrows.
export const DRUM_X = 186;
function drum(ctx) {
  const x = DRUM_X;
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

// The ninth level's arch of bone and marigolds over Mictecacihuatl.
export const ARCH = { x: 470, cy: 258, rx: 30, ry: 46 };
export const CANDLES = [];
for (const side of [-1, 1]) {
  for (const [dx, h] of [[42, 7], [47, 5], [52, 8], [58, 4], [64, 6]]) CANDLES.push([ARCH.x + side * dx, 266, h]);
}
// The resting dead, sitting in the meadow with a candle each.
export const RESTING = [
  [70, 258], [108, 256], [138, 260], [190, 257], [232, 259], [268, 256], [318, 260], [352, 257], [392, 259],
  [560, 257], [596, 260], [628, 256], [662, 259],
];
function sugarSkull(ctx, x, y, sockets) {
  disc(ctx, "#f4ead8", x, y, 3.5, 3);
  ctx.beginPath();
  roundQuad(ctx, [[x - 2.2, y + 1.5], [x + 2.2, y + 1.5], [x + 2, y + 4], [x - 2, y + 4]], 1);
  ctx.fillStyle = "#f4ead8";
  ctx.fill();
  disc(ctx, sockets, x - 1.3, y - 0.2, 1.1);
  disc(ctx, sockets, x + 1.3, y - 0.2, 1.1);
  disc(ctx, "#2a1a2a", x, y + 1.4, 0.45, 0.6);
  for (let k = -1.4; k <= 1.5; k += 1.4) strokePath(ctx, [[x + k, y + 3], [x + k, y + 4]], "#2a1a2a", 0.35);
  marigoldBloom(ctx, x, y - 4, 1.8);
}
function boneArch(ctx, rand) {
  const { x, cy, rx, ry } = ARCH;
  // Petate under her feet: woven palm, diagonal strands.
  ctx.save();
  ctx.beginPath();
  roundQuad(ctx, [[x - 18, 282], [x + 18, 282], [x + 18, 289], [x - 18, 289]], 1);
  ctx.fillStyle = vgrad(ctx, 282, 289, [[0, "#b89a5a"], [1, "#8a6e3e"]]);
  ctx.fill();
  ctx.clip();
  for (let k = -24; k < 40; k += 2.4) {
    strokePath(ctx, [[x - 18 + k, 282], [x - 18 + k + 7, 289]], rgba("#6a5230", 0.5), 0.5);
    strokePath(ctx, [[x - 18 + k + 7, 282], [x - 18 + k, 289]], rgba("#d8bc80", 0.35), 0.4);
  }
  ctx.restore();
  // Bone pillars, vertebra on vertebra, with sugar-skull capitals.
  for (const side of [-1, 1]) {
    const px = x + side * rx;
    for (let yy = 284; yy >= cy; yy -= 4) {
      disc(ctx, "#a89c84", px, yy + 1.4, 3, 1.5);
      disc(ctx, vgrad(ctx, yy - 1.4, yy + 1.4, [[0, "#fbf3e0"], [1, "#d8ccb0"]]), px, yy, 3, 1.4);
    }
    sugarSkull(ctx, px, cy - 4, side < 0 ? "#3ba39a" : "#e8559a");
  }
  // The arch: two rows of marigolds over a rope of bone knotted with sugar
  // skulls.
  for (let a = Math.PI + 0.12; a <= tau - 0.12; a += 0.07) {
    leaf(ctx, "#2f4a2a", x + Math.cos(a) * (rx + 5), cy + Math.sin(a) * (ry + 5), 3, 1, a);
  }
  for (let a = Math.PI + 0.12; a <= tau - 0.12; a += 0.08) {
    marigoldBloom(ctx, x + Math.cos(a) * (rx + 3), cy + Math.sin(a) * (ry + 3), 2.3, "#e07a24");
  }
  for (let a = Math.PI + 0.1; a <= tau - 0.1; a += 0.09) {
    marigoldBloom(ctx, x + Math.cos(a) * (rx + 0.4), cy + Math.sin(a) * (ry + 0.4), 1.8, "#f49b2a");
  }
  ctx.strokeStyle = "#efe4cc";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(x, cy, rx - 2.5, ry - 2.5, 0, Math.PI + 0.12, tau - 0.12);
  ctx.stroke();
  for (let a = Math.PI + 0.45; a <= tau - 0.4; a += 0.55) {
    const kx = x + Math.cos(a) * (rx - 3), ky = cy + Math.sin(a) * (ry - 3);
    disc(ctx, "#f4ead8", kx, ky, 1.6, 1.3);
    disc(ctx, "#2a1a2a", kx - 0.6, ky - 0.2, 0.4);
    disc(ctx, "#2a1a2a", kx + 0.6, ky - 0.2, 0.4);
  }
  sugarSkull(ctx, x, cy - ry - 4, "#b9a6ff");
  // Papel picado strung from the keystone to two poles.
  const colors = ["#e8559a", "#f49b2a", "#b9a6ff", "#3ba39a", "#ffe08a"];
  for (const side of [-1, 1]) {
    const pole = x + side * 86;
    strokePath(ctx, [[pole, 266], [pole, 218]], "#3a2a22", 1);
    const at = (u) => [x + side * (4 + u * 82), cy - ry - 2 + (218 - (cy - ry - 2)) * u + Math.sin(u * Math.PI) * 6];
    const rope = [];
    for (let k = 0; k <= 24; k++) rope.push(at(k / 24));
    strokePath(ctx, rope, "#3a2a22", 0.5);
    for (let k = 1; k <= 12; k += 2) {
      const [fx, fy] = at(k / 12);
      const flag = new Path2D();
      flag.moveTo(fx - 2, fy + 0.4);
      flag.lineTo(fx + 2.6, fy + 0.4);
      flag.lineTo(fx + 2.6, fy + 4.4);
      for (let s = 0; s < 3; s++) flag.quadraticCurveTo(fx + 2.6 - s * 1.53 - 0.77, fy + 5.6, fx + 2.6 - (s + 1) * 1.53, fy + 4.4);
      flag.closePath();
      flag.moveTo(fx + 0.3, fy + 1.4);
      flag.lineTo(fx + 1.1, fy + 2.4);
      flag.lineTo(fx + 0.3, fy + 3.4);
      flag.lineTo(fx - 0.5, fy + 2.4);
      flag.closePath();
      ctx.fillStyle = colors[(k + (side > 0 ? 2 : 0)) % colors.length];
      ctx.fill(flag, "evenodd");
    }
  }
  // Candles at the foot of the arch.
  for (const [cx, base, h] of CANDLES) {
    ctx.beginPath();
    roundQuad(ctx, [[cx - 1, base - h], [cx + 1, base - h], [cx + 1, base], [cx - 1, base]], 0.4);
    ctx.fillStyle = hgrad(ctx, cx - 1, cx + 1, [[0, "#fbf3e0"], [1, "#c9bca2"]]);
    ctx.fill();
    strokePath(ctx, [[cx, base - h], [cx, base - h - 1]], "#2a1a1a", 0.35);
  }
  // A copal censer, a little to the east (levelWorld lifts its smoke).
  const kx = x + 44;
  for (const lx of [kx - 3, kx + 3]) strokePath(ctx, [[lx, 279], [lx + (lx < kx ? -0.6 : 0.6), 283]], "#4a2a18", 0.7);
  ctx.beginPath();
  ctx.ellipse(kx + 0.5, 276.4, 4.6, 3.4, 0, 0, Math.PI);
  ctx.fillStyle = hgrad(ctx, kx - 4, kx + 5, [[0, "#a45a34"], [1, "#5a2e18"]]);
  ctx.fill();
  glow(ctx, kx + 0.5, 275.6, 4, "#ffcc4d", 0.6, 1.6);
  // A path of petals along the road, thickening toward her.
  for (let i = 0; i < 320; i++) {
    const px = 90 + (x - 20 - 90) * rand() ** 0.55;
    leaf(ctx, ["#d9771f", "#f49b2a", "#ffcc4d"][i % 3], px, 276 + rand(-6, 10), rand(1.1, 1.8), 0.6, rand(0, tau));
  }
}
export const CENSER = { x: ARCH.x + 44, y: 274 };

function restingSoul(ctx, x, y) {
  glow(ctx, x, y - 5, 7, "#c8dcf0", 0.35);
  ctx.fillStyle = vgrad(ctx, y - 9, y, [[0, "rgba(232,242,255,0.75)"], [1, "rgba(200,220,240,0.35)"]]);
  ctx.beginPath();
  ctx.moveTo(x - 2.6, y);
  ctx.quadraticCurveTo(x - 2.8, y - 5, x, y - 5.6);
  ctx.quadraticCurveTo(x + 2.8, y - 5, x + 2.6, y);
  ctx.closePath();
  ctx.fill();
  disc(ctx, "rgba(236,244,255,0.75)", x, y - 7.2, 1.6);
  ctx.beginPath();
  roundQuad(ctx, [[x + 3.6, y - 3], [x + 4.6, y - 3], [x + 4.6, y], [x + 3.6, y]], 0.3);
  ctx.fillStyle = "#f4ead8";
  ctx.fill();
  glow(ctx, x + 4.1, y - 4, 2.4, "#ffcc4d", 0.7);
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
  meadow(ctx, rand, p, lean);
  if (id === "paniecatacoyan") withered(ctx, rand);
  if (id === "iztepetl") {
    // Blades of obsidian standing in the meadow like a field of knives.
    for (let i = 0; i < 34; i++) {
      const x = rand(0, W), y = rand(256, 268), h = rand(6, 15), w = rand(2.5, 4), tip = x + rand(-2, 2);
      fillPoly(ctx, "#08070f", [[x - w, y], [tip, y - h], [x + w, y]]);
      fillPoly(ctx, vgrad(ctx, y - h, y, [[0, "#3a3466"], [1, "#16142a"]]), [[tip, y - h], [x + w, y], [x + w * 0.2, y]]);
      strokePath(ctx, [[tip, y - h], [x + w * 0.5, y - h * 0.4]], i % 3 ? "#4a4486" : "#9a90e0", 0.45);
      if (i % 5 === 0) glow(ctx, tip, y - h, 2.4, "#ffffff", 0.6);
    }
  }
  if (id === "chicunamictlan") for (const [x, y] of RESTING) restingSoul(ctx, x, y);
  if (id === "timiminaloyan") {
    drum(ctx);
    for (let i = 0; i < 70; i++) stuckArrow(ctx, rand(0, W), rand(252, 266), rand(-6, 6), rand(12, 20), i % 2);
    for (const [x, y, tilt] of [[132, 262, 0], [306, 258, 1], [452, 263, 0], [588, 260, 1]]) shield(ctx, x, y, tilt);
  }
  cobbles(ctx, rand, p);
  roadLip(ctx, rand, p, lean);
  if (id === "iztepetl") {
    // The obsidian field: black glass shards over the road, catching light.
    for (let i = 0; i < 190; i++) {
      const x = rand(spec.from, spec.to), y = rand(268, 294), s = rand(2, 5);
      fillPoly(ctx, "#08070f", [[x - s, y], [x, y - s * 1.4], [x + s * 0.7, y]]);
      fillPoly(ctx, "#221e3e", [[x, y - s * 1.4], [x + s * 0.7, y], [x + s * 0.1, y]]);
      strokePath(ctx, [[x, y - s * 1.4], [x + s * 0.3, y - s * 0.4]], i % 3 ? "#5a5288" : "#b9a6ff", 0.4);
      if (i % 7 === 0) glow(ctx, x, y - s * 1.4, 2, "#ffffff", 0.5);
    }
    // Flakes knapped off the edge of the field.
    for (let i = 0; i < 40; i++) leaf(ctx, i % 2 ? "#3a3466" : "#0c0a18", rand(spec.from - 30, spec.to + 30), rand(270, 294), 2.2, 0.7, rand(-0.5, 0.5));
  } else if (id === "itzehecayan") {
    for (let i = 0; i < 300; i++) disc(ctx, rgba("#eef4f8", rand(0.5, 1)), rand(0, W), rand(250, 300), rand(0.3, 0.6));
    // Snow combed into streaks along the road by the wind.
    for (let i = 0; i < 50; i++) brush(ctx, "#eef4f8aa", rand(0, W), rand(268, 294), -rand(6, 18), 0, 0.8, 0.2);
    for (const x of spec.stones) windStone(ctx, rand, x);
  } else if (id === "timiminaloyan") {
    for (let i = 0; i < 26; i++) stuckArrow(ctx, rand(spec.from - 20, spec.to + 20), rand(272, 294), rand(-4, 4), rand(8, 13), i % 2);
  } else if (id === "teocoyocualoyan") {
    // Big leaves bending over the road, and ferns.
    for (let i = 0; i < 40; i++) {
      const x = rand(0, W), y = rand(236, 258), r = rand(8, 18), a = rand(-0.8, 0.8);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.fillStyle = vgrad(ctx, -r * 0.35, r * 0.35, [[0, i % 2 ? "#14482c" : "#1a5a38"], [1, i % 2 ? "#0a2e1a" : "#0e3a22"]]);
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.quadraticCurveTo(0, -r * 0.5, r, 0);
      ctx.quadraticCurveTo(0, r * 0.5, -r, 0);
      ctx.fill();
      strokePath(ctx, [[-r * 0.9, 0], [r * 0.95, 0]], "#2a7a4a", 0.5);
      ctx.strokeStyle = rgba("#2a7a4a", 0.5);
      ctx.lineWidth = 0.35;
      for (let k = -r + 3; k < r - 2; k += 3) {
        ctx.beginPath();
        ctx.moveTo(k, 0);
        ctx.lineTo(k + 2, -r * 0.28);
        ctx.moveTo(k, 0);
        ctx.lineTo(k + 2, r * 0.28);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (let i = 0; i < 24; i++) {
      const fx = rand(0, W);
      for (let k = 0; k < 5; k++) leaf(ctx, k % 2 ? "#145030" : "#1e5a36", fx, 266, rand(6, 10), 1.6, -Math.PI / 2 + (k - 2) * 0.5);
    }
    // Roots crossing the road.
    for (let i = 0; i < 6; i++) {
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
  // Marigolds along the road, as everywhere in Mictlan.
  marigolds(ctx, rand, id === "chicunamictlan" ? [30, 150, 590, 650] : [30, 150, 560, 650]);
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
    // Blades of black glass right in front of the eye, starlight on edges.
    for (const [x, h, w] of [[30, 50, 16], [62, 30, 9], [300, 38, 12], [520, 58, 18], [560, 34, 10], [800, 46, 14], [960, 36, 12]]) {
      const tip = [x + rand(-6, 6), H - h];
      fillPoly(ctx, "#05040a", [[x - w, H + 2], tip, [x + w * 0.8, H + 2]]);
      fillPoly(ctx, vgrad(ctx, H - h, H, [[0, "#2a2650"], [1, "#100e20"]]), [tip, [x + w * 0.8, H + 2], [x + w * 0.2, H + 2]]);
      strokePath(ctx, [tip, [x + w * 0.8, H + 2]], "#6a62a8", 0.8);
      const g = ctx.createLinearGradient(tip[0], tip[1], x - w, H);
      g.addColorStop(0, "#e6dcff");
      g.addColorStop(0.5, "rgba(217,198,255,0)");
      strokePath(ctx, [tip, [x - w, H + 2]], g, 0.8);
      glow(ctx, tip[0], tip[1], 4, "#ffffff", 0.6);
    }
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
    // Great leaves in front, black-green, a pale midrib catching the moon.
    for (const [x, r, a] of [[20, 34, -0.5], [90, 24, -0.9], [420, 30, -0.35], [700, 36, -0.6], [760, 22, -1.1], [980, 32, -0.45]]) {
      ctx.save();
      ctx.translate(x, H + 6);
      ctx.rotate(a);
      ctx.fillStyle = "#020805";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r, -r * 0.6, r * 2, 0);
      ctx.quadraticCurveTo(r, r * 0.6, 0, 0);
      ctx.fill();
      strokePath(ctx, [[0, 0], [r * 1.9, 0]], "#16402a", 0.8);
      ctx.strokeStyle = rgba("#16402a", 0.7);
      ctx.lineWidth = 0.5;
      for (let k = 6; k < r * 1.8; k += 6) {
        ctx.beginPath();
        ctx.moveTo(k, 0);
        ctx.quadraticCurveTo(k + 3, -r * 0.2, k + 5, -r * 0.32);
        ctx.moveTo(k, 0);
        ctx.quadraticCurveTo(k + 3, r * 0.2, k + 5, r * 0.3);
        ctx.stroke();
      }
      ctx.restore();
    }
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
