import { fineGrain } from "./sceneGround.js";
import { brush, line, oval, polygon, randomSeed, rect } from "./pixelArt.js";

// The baked scenery of the levels of Mictlan below Apanohuayan: each level's
// sky, its far landmark at 0.25 parallax, the road with its own things, the
// bank and the water. Painted once per level, so detail here costs nothing a
// frame; levelWorld.js animates over it.
//
// Old-cartridge rules: skies are flat bands with ordered dither between
// them (never a smooth gradient), silhouettes have a rough, hand-cut edge,
// and anything that catches light gets a one-pixel rim. Only far x 0–300 is
// ever seen on a phone (sky x 0–220), so each level's landmark sits there.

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

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = (color) => {
  const n = parseInt(color.slice(1, 7), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const mixRgb = (a, b, u) => a.map((v, i) => Math.round(v + (b[i] - v) * u));
const toHex = (c) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
// A color part of the way toward another.
export const shade = (color, other, u) => toHex(mixRgb(rgb(color), rgb(other), u));

// Flat bands of color with a 4×4 ordered dither only at each seam. The stops
// get an in-between band each, so the steps stay gentle.
export function ditherSky(ctx, stops, top, bottom, width = W, height = H) {
  const base = stops.map(rgb);
  const colors = [];
  base.forEach((c, i) => {
    colors.push(c);
    if (i < base.length - 1) colors.push(mixRgb(c, base[i + 1], 0.5));
  });
  const n = colors.length - 1;
  // Written straight into the canvas's real pixels, so the dither is as
  // fine as the canvas.
  const res = ctx.canvas.res || 1;
  const bw = Math.ceil(width * res);
  const bh = Math.ceil(height * res);
  const image = ctx.createImageData(bw, bh);
  const data = image.data;
  for (let y = 0; y < bh; y++) {
    const u = clamp((y / res - top) / (bottom - top), 0, 1) * n;
    const k = Math.min(n - 1, Math.floor(u));
    const ramp = clamp((u - k - 0.4) / 0.6, 0, 1) * 16;
    for (let x = 0; x < bw; x++) {
      const c = ramp > BAYER[(y & 3) * 4 + (x & 3)] + 0.5 ? colors[k + 1] : colors[k];
      const o = (y * bw + x) * 4;
      data[o] = c[0];
      data[o + 1] = c[1];
      data[o + 2] = c[2];
      data[o + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

// Smooth value noise along x, from the level's own seed.
function noise(rand, length, period) {
  const knots = Array.from({ length: Math.ceil(length / period) + 3 }, () => rand());
  return (x) => {
    const i = Math.floor(x / period);
    const f = x / period - i;
    const s = f * f * (3 - 2 * f);
    return knots[i] + (knots[i + 1] - knots[i]) * s;
  };
}

// A hand-cut skyline: one big swell and a rough edge, a height every 2 px.
export function skyline(rand, { base, amp, period = 90, rough = 6, detail = 14, from = 0, to = W }) {
  const big = noise(rand, to - from + 20, period);
  const small = noise(rand, to - from + 20, detail);
  const points = [];
  for (let x = from; x <= to; x += 2) {
    points.push([x, Math.round(base - amp * big(x - from) - rough * small(x - from))]);
  }
  return points;
}

export function fillSkyline(ctx, points, color, bottom = H) {
  ctx.fillStyle = color;
  for (const [x, y] of points) ctx.fillRect(x, y, 2, bottom - y);
}

// A rim along the top of a skyline, brightest where the slope faces `side`
// (1 = light from the east).
export function rimSkyline(ctx, points, lit, dim, side = 1) {
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    const facing = (y - points[i - 1][1]) * side;
    if (facing > 0) rect(ctx, lit, x, y, 2, 1);
    else if (dim && facing === 0) rect(ctx, dim, x, y, 2, 1);
  }
}

function starfield(ctx, rand, count, maxY, colors) {
  for (let i = 0; i < count; i++) {
    const x = rand(0, W);
    const y = maxY * rand() ** 1.3;
    ctx.globalAlpha = rand(0.3, 1);
    rect(ctx, colors[i % colors.length], x, y, 1, 1);
    if (i % 37 === 0) {
      // A brighter one with a small cross.
      ctx.globalAlpha = 0.45;
      rect(ctx, colors[0], x - 1, y, 1, 1);
      rect(ctx, colors[0], x + 1, y, 1, 1);
      rect(ctx, colors[0], x, y - 1, 1, 1);
      rect(ctx, colors[0], x, y + 1, 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}

// Banded glow: stacked scanline ovals, each a step brighter.
function bandedGlow(ctx, color, x, y, rx, ry, steps = 4, alpha = 0.14) {
  ctx.globalAlpha = alpha;
  for (let k = 0; k < steps; k++) {
    const s = 1 - k / steps;
    oval(ctx, color, x, y, rx * s, ry * s);
  }
  ctx.globalAlpha = 1;
}

// A pointed leaf from (x, y) toward angle `a`.
function leaf(ctx, color, x, y, a, length, width) {
  const tx = x + Math.cos(a) * length;
  const ty = y + Math.sin(a) * length;
  const mx = (x + tx) / 2;
  const my = (y + ty) / 2;
  const nx = -Math.sin(a) * width;
  const ny = Math.cos(a) * width;
  polygon(ctx, color, [x, y, mx + nx, my + ny, tx, ty, mx - nx, my - ny]);
}

// ---------------------------------------------------------------- skies

export function paintSky(ctx, id, p) {
  const rand = randomSeed(7000 + id.length * 31);
  ditherSky(ctx, p.sky, 0, 250);
  if (id === "tepeme") {
    starfield(ctx, rand, 220, 210, [p.star, "#9fe9dc", p.star]);
    // A thin veil of dust from the last clash, high up.
    for (let i = 0; i < 18; i++) brush(ctx, "#8a4a5826", rand(0, W), rand(120, 190), rand(40, 90), rand(-2, 2), 2.4, 1);
  } else if (id === "iztepetl") {
    starfield(ctx, rand, 300, 220, [p.star, "#9fe9dc", "#ffffff"]);
    // A violet river of stars, the mountain's own reflection thrown up.
    for (let i = 0; i < 1100; i++) {
      const u = rand();
      const x = u * W;
      const y = 40 + u * 90 + Math.sin(u * 7) * 16 + (rand() - 0.5) * 34 * (0.4 + Math.sin(u * 3.1));
      ctx.globalAlpha = rand(0.08, 0.36);
      rect(ctx, ["#b9a6ff", "#6a5fb0", "#d9c6ff"][i % 3], x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
    // A thin old moon.
    oval(ctx, "#e6dcff", 78, 46, 9, 9);
    oval(ctx, p.sky[0], 81, 44, 9, 9);
    bandedGlow(ctx, "#b9a6ff", 76, 46, 22, 22, 3, 0.06);
  } else if (id === "itzehecayan") {
    // A small, cold sun behind the wind, with a ring of ice around it.
    bandedGlow(ctx, "#ffffff", 168, 62, 44, 40, 4, 0.1);
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * tau;
      rect(ctx, "#ffffff", 168 + Math.cos(a) * 34, 62 + Math.sin(a) * 32, 1, 1);
    }
    ctx.globalAlpha = 1;
    oval(ctx, "#f4f8fb", 168, 62, 14, 14);
    oval(ctx, "#ffffff", 167, 61, 11, 11);
    // Long clouds raked west by the wind: a lit top, a shadowed belly.
    for (let i = 0; i < 30; i++) {
      const x = rand(-40, W);
      const y = rand(24, 200);
      const length = rand(40, 120);
      brush(ctx, "#ffffff66", x + 4, y, -length, rand(-1, 3), rand(1.6, 3), 0.6);
      brush(ctx, "#8ea2b655", x + 10, y + 2, -length * 0.8, rand(0, 3), rand(1, 2), 0.4);
    }
  } else if (id === "paniecatacoyan") {
    starfield(ctx, rand, 60, 90, [p.star]);
    // The last of the sun, just under the hills.
    bandedGlow(ctx, "#f4c890", 210, 252, 220, 70, 5, 0.12);
    // Long clouds, lit from beneath.
    for (let i = 0; i < 14; i++) {
      const x = rand(-60, W);
      const y = rand(60, 200);
      const length = rand(70, 180);
      brush(ctx, "#4a3a44aa", x, y, length, rand(-2, 2), rand(2, 4), -1);
      brush(ctx, "#f4c890aa", x + 8, y + 2.5, length * 0.85, rand(-1, 1), 0.9, 0.2);
    }
  } else if (id === "timiminaloyan") {
    starfield(ctx, rand, 50, 70, [p.star]);
    // A huge red sun going down, in rings, cut by thin black clouds.
    bandedGlow(ctx, "#ff8a3a", 176, 196, 110, 96, 5, 0.1);
    oval(ctx, "#e8562a", 176, 196, 48, 48);
    oval(ctx, "#ff7a32", 176, 195, 44, 44);
    oval(ctx, "#ff9a42", 176, 193, 38, 38);
    oval(ctx, "#ffb35a", 176, 190, 30, 30);
    oval(ctx, "#ffcf7a", 174, 186, 18, 16);
    for (const [y, x, length] of [[170, 110, 120], [182, 150, 90], [204, 90, 170], [214, 180, 70], [150, 200, 60]]) {
      brush(ctx, "#4a1210", x, y, length, rand(-1, 1), 1.6, 0.4);
      rect(ctx, "#ffb35a", x + 4, y + 1, length * 0.6, 1);
    }
    // Zopilotes far off, riding the heat.
    for (const [x, y] of [[300, 90], [318, 84], [96, 120]]) {
      line(ctx, "#2a0a08", x - 4, y + 1, x, y);
      line(ctx, "#2a0a08", x, y, x + 4, y + 1);
    }
  } else if (id === "teocoyocualoyan") {
    starfield(ctx, rand, 120, 200, [p.star, "#d8ff7a"]);
  } else if (id === "apochcalolca") {
    // Fog lying in long banks, one over the other.
    for (let i = 0; i < 40; i++) {
      ctx.globalAlpha = rand(0.06, 0.16);
      rect(ctx, i % 2 ? "#b8b6c4" : "#d0cfd8", rand(-60, W), rand(20, 240), rand(60, 200), rand(2, 7));
    }
    ctx.globalAlpha = 1;
  } else if (id === "chicunamictlan") {
    starfield(ctx, rand, 360, 230, [p.star, "#9fe9dc", "#d9c6ff", "#ffffff"]);
    // Dust clouds lit by the meeting of the rivers.
    for (let i = 0; i < 46; i++) {
      const a = rand(0, tau);
      const r = rand(30, 200);
      brush(ctx, i % 2 ? "#3a2e7a30" : "#1e4a5a2a", 210 + Math.cos(a) * r * 1.5, 96 + Math.sin(a) * r * 0.45,
        rand(30, 80), rand(-6, 6), rand(3, 7), rand(-2, 2));
    }
    // The nine rivers of the sky come together here, turning slowly.
    for (let k = 0; k < 9; k++) {
      const color = ["#7ff5e0", "#b9a6ff", "#ffe08a"][k % 3];
      for (let s = 0; s < 340; s++) {
        const u = s / 340;
        const a = k * (tau / 9) + u * 4.2;
        const r = 160 * (1 - u) + 6;
        const x = 210 + Math.cos(a) * r * 1.6;
        const y = 96 + Math.sin(a) * r * 0.42;
        ctx.globalAlpha = 0.06 + u * 0.24;
        rect(ctx, color, x, y, 2, 1);
        ctx.globalAlpha = 0.1 + u * 0.5;
        rect(ctx, "#ffffff", x, y, 1, 1);
      }
    }
    ctx.globalAlpha = 1;
    bandedGlow(ctx, "#fff6d8", 210, 96, 26, 10, 4, 0.16);
    oval(ctx, "#fff6d8", 210, 96, 5, 3);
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
      const a = ridges[i];
      const b = ridges[i + 1];
      const east = (a.foot[0] - (cx - half)) / (half * 2.2);
      const light = clamp(Math.round(east * 4.4) + (i % 2) + lift, 0, 5);
      polygon(ctx, tones[light], [tx, ty, ...a.mid, ...a.foot, ...b.foot, ...b.mid]);
      const f1 = rand(0.4, 0.75);
      const f2 = clamp(f1 + rand(-0.15, 0.15), 0.3, 0.85);
      const [ax, ay] = at(a, f1);
      const [bx2, by2] = at(b, f2);
      polygon(ctx, tones[clamp(light + (i % 3 ? -1 : 1), 0, 6)], [ax, ay, ...(f1 < 0.5 ? a.mid : []), ...a.foot, ...b.foot,
        ...(f2 < 0.5 ? b.mid : []), bx2, by2]);
      line(ctx, tones[clamp(light + 2, 0, 6)], ax, ay, bx2, by2);
      // Conchoidal ripples, the mark of knapped glass.
      if (i % 3 === 1) {
        const [rx, ry] = at(a, rand(0.55, 0.8));
        for (let k = 1; k <= 3; k++) {
          for (let s = -4; s <= 4; s++) {
            const ang = -Math.PI / 2 + s * 0.2;
            rect(ctx, tones[clamp(light + 1, 0, 6)], rx + 6 + Math.cos(ang) * k * 4, ry + 6 + Math.sin(ang) * k * 3 + k * 3, 1, 1);
          }
        }
      }
      // Stars held in the glass.
      if (light >= 3) {
        for (let k = 0; k < 6; k++) {
          const [sx, sy] = at(rand() < 0.5 ? a : b, rand(0.2, 0.95));
          ctx.globalAlpha = rand(0.4, 0.9);
          rect(ctx, k % 3 ? "#b9a6ff" : "#ffffff", sx + rand(1, 8), sy + rand(-2, 6), 1, 1);
        }
        ctx.globalAlpha = 1;
      }
    }
    // Glints down the ridge lines, brightest near the tip, on the lit side.
    for (let i = 1; i < n; i++) {
      const lit = ridges[i].foot[0] > cx - half * 0.2;
      const reach = rand(0.2, 0.55);
      for (let f = 0.03; f < reach; f += 0.02) {
        const [x, y] = at(ridges[i], f);
        ctx.globalAlpha = 1 - f / reach;
        rect(ctx, lit ? "#8a80d8" : "#3a3466", x, y, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
  };
  const tooth = outline[17];
  fan(tooth[0], tooth[1], cx - half * 0.1, cx + half * 1.15, 6, 1);
  fan(cx, peak, cx - half * 1.1, cx + half * 0.9, 10, 0);
  // The polished mirror below the summit, with the moon in it.
  const mx = cx - 4;
  const my = peak + 34;
  polygon(ctx, "#2e2a5a", [mx, my, mx + 22, my + 18, mx + 18, my + 50, mx - 4, my + 36]);
  polygon(ctx, "#3d3878", [mx + 2, my + 4, mx + 18, my + 18, mx + 15, my + 32, mx, my + 20]);
  polygon(ctx, "#524a9a", [mx + 4, my + 7, mx + 13, my + 15, mx + 6, my + 14]);
  oval(ctx, "#e6dcff", mx + 9, my + 24, 4, 4);
  oval(ctx, "#3d3878", mx + 11, my + 23, 4, 4);
  line(ctx, "#e6dcff", mx, my, mx + 22, my + 18);
  rect(ctx, "#ffffff", mx, my, 2, 1);
  ctx.restore();
  // A rim of starlight on everything facing east, shadow on the west edge.
  for (let i = 1; i < outline.length; i++) {
    const [x0, y0] = outline[i - 1];
    const [x1, y1] = outline[i];
    line(ctx, y1 > y0 ? "#5a5288" : "#1a1630", x0, y0, x1, y1);
  }
  rect(ctx, "#ffffff", cx, peak, 1, 2);
  rect(ctx, "#d9c6ff", cx - 1, peak + 1, 3, 1);
  rect(ctx, "#d9c6ff", tooth[0], tooth[1], 1, 1);
}

// A lesser obsidian spire: a dark west face, a lit east face, a glint up
// the edge and a fracture across.
function spire(ctx, rand, x, base, h, w) {
  const tip = [x + rand(-2, 2), base - h];
  polygon(ctx, "#0b0a16", [x - w, base, ...tip, x + w * 0.2, base]);
  polygon(ctx, "#221e3e", [...tip, x + w * 0.7, base, x + w * 0.2, base]);
  const f = rand(0.35, 0.7);
  polygon(ctx, "#2e2a52", [tip[0] + (x + w * 0.7 - tip[0]) * f, tip[1] + h * f, x + w * 0.7, base, x + w * 0.35, base,
    tip[0] + (x + w * 0.2 - tip[0]) * f, tip[1] + h * f]);
  for (let k = 0; k < h * 0.5; k++) {
    ctx.globalAlpha = 1 - k / (h * 0.5);
    rect(ctx, "#b9a6ff", tip[0] + ((x + w * 0.2 - tip[0]) * k) / h, tip[1] + k, 1, 1);
  }
  ctx.globalAlpha = 1;
  rect(ctx, "#ffffff", tip[0], tip[1], 1, 1);
}

// A dead tree, its branches split and split again; `lean` bends it with the
// wind and `moss` hangs from its tips.
function deadTree(ctx, rand, x, base, h, color, { lean = 0, moss = null, width = 3 } = {}) {
  const top = [x + lean * h * 0.4, base - h];
  polygon(ctx, color, [x - width, base, x - width * 0.5, base - h * 0.5, top[0] - 1, top[1], top[0] + 1, top[1],
    x + width * 0.5, base - h * 0.5, x + width, base]);
  // Roots gripping the ground.
  line(ctx, color, x - width, base, x - width - 4, base + 1);
  line(ctx, color, x + width, base, x + width + 3, base + 1);
  const branch = (bx, by, a, length, depth) => {
    const ex = bx + Math.cos(a) * length;
    const ey = by + Math.sin(a) * length;
    line(ctx, color, bx, by, ex, ey, depth > 2 ? 2 : 1);
    if (moss && depth <= 2) {
      for (let k = 0; k < 2; k++) {
        const mx = bx + (ex - bx) * rand(0.3, 1);
        const my = by + (ey - by) * rand(0.3, 1);
        line(ctx, moss, mx, my, mx + rand(-1, 1), my + rand(4, 12));
      }
    }
    if (depth > 0) {
      const pull = lean * 0.5;
      branch(ex, ey, a - rand(0.25, 0.6) + pull, length * rand(0.6, 0.78), depth - 1);
      branch(ex, ey, a + rand(0.25, 0.6) + pull, length * rand(0.6, 0.78), depth - 1);
    }
  };
  const up = -Math.PI / 2 + lean;
  branch(x + lean * h * 0.2, base - h * 0.55, up - 0.7, h * 0.32, 3);
  branch(x + lean * h * 0.3, base - h * 0.72, up + 0.6, h * 0.3, 3);
  branch(top[0], top[1], up, h * 0.22, 2);
}

// A cluster of jungle leaves: dark at the back and bottom, lit at the top
// left, each one a pointed blade that droops.
function leafClump(ctx, rand, cx, cy, r, tones, hi) {
  const leaves = [];
  for (let i = 0; i < r * 2.4; i++) {
    const a = rand(0, tau);
    const d = Math.sqrt(rand()) * r;
    const x = cx + Math.cos(a) * d * 1.3;
    const y = cy + Math.sin(a) * d * 0.7;
    const light = clamp(0.5 - (y - cy) / (r * 1.4) - (x - cx) / (r * 3) + rand(-0.2, 0.2), 0, 1);
    leaves.push({ x, y, light, a: Math.PI / 2 + rand(-1.3, 1.3), length: rand(3, 6) });
  }
  leaves.sort((m, n) => m.light - n.light);
  for (const l of leaves) {
    const tone = l.light > 0.82 ? hi : tones[Math.min(tones.length - 1, Math.floor(l.light * tones.length))];
    leaf(ctx, tone, l.x, l.y, l.a, l.length, 1.4);
  }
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
  const wobble = noise(rand, h + 4, 7);
  const wobble2 = noise(rand, h + 4, 9);
  const bands = noise(rand, h + 4, 5);
  const sun = cx < 176 ? 1 : -1;
  const rows = [];
  for (let y = top; y < MESA_FOOT; y++) {
    const u = (y - top) / h;
    const skirt = u < 0.58 ? 0 : ((u - 0.58) / 0.42) ** 1.6 * w * 0.32;
    const left = cx - w / 2 + (wobble(y - top) - 0.5) * 5 - skirt + (u < 0.05 ? 3 - u * 60 : 0);
    const right = cx + w / 2 + (wobble2(y - top) - 0.5) * 5 + skirt - (u < 0.05 ? 3 - u * 60 : 0);
    rows.push([y, left, right]);
    const band = bands(y - top);
    rect(ctx, band > 0.62 ? "#3a1410" : band < 0.3 ? "#200807" : p.far, left, y, right - left, 1);
  }
  for (const [y, left, right] of rows) {
    const u = (y - top) / h;
    // Sunlit edge and shadowed edge.
    const litX = sun > 0 ? right - 1 : left;
    const darkX = sun > 0 ? left : right - 8;
    rect(ctx, u < 0.58 ? "#d0602a" : "#8a2a18", litX, y, 1, 1);
    ctx.globalAlpha = 0.5;
    rect(ctx, "#5a1e14", sun > 0 ? right - 6 : left + 1, y, 5, 1);
    rect(ctx, "#120303", darkX, y, 8, 1);
    ctx.globalAlpha = 1;
  }
  // Gullies down the cliff, and boulders on the skirt.
  for (let k = 0; k < w / 16; k++) {
    let gx = cx + rand(-w * 0.4, w * 0.4);
    for (let y = top + rand(3, 10); y < MESA_FOOT - h * 0.42; y += 2) {
      gx += rand(-0.6, 0.6);
      rect(ctx, "#160505", gx, y, 1, 2);
    }
  }
  for (let k = 0; k < w / 5; k++) {
    const [y, left, right] = rows[Math.floor(rand(h * 0.62, h - 1))];
    const bx = rand(left + 2, right - 2);
    oval(ctx, k % 3 ? p.far : "#3a1410", bx, y, rand(1, 3), 1);
    rect(ctx, "#8a2a18", bx, y - 1, 1, 1);
  }
  // The top catches the last of the sun.
  rect(ctx, "#ff8a3a", rows[0][1] + 1, top, rows[0][2] - rows[0][1] - 2, 1);
  rect(ctx, "#d0602a", rows[1][1] + 1, top + 1, rows[1][2] - rows[1][1] - 2, 1);
}

// The meeting place of the dead at Chiconauhmictlan: a twin temple across
// a still lake, two shrines on top, its braziers lit (levelWorld flickers
// them).
export const TEMPLE = { x: 196, foot: 228, braziers: [[183, 172], [209, 172]] };
function twinTemple(ctx) {
  const { x, foot } = TEMPLE;
  const body = "#1a1640";
  const lit = "#2c2662";
  const edge = "#4a4490";
  for (let t = 0; t < 6; t++) {
    const w = 132 - t * 16;
    const y = foot - (t + 1) * 9;
    rect(ctx, body, x - w / 2, y, w, 9);
    rect(ctx, lit, x - w / 2 + 2, y, w - 4, 2);
    rect(ctx, edge, x - w / 2 + 1, y, w - 2, 1);
    rect(ctx, "#100c2a", x + w / 2 - 6, y + 2, 6, 7);
  }
  // Two stairways side by side, a balustrade down each.
  for (const sx of [x - 13, x + 3]) {
    rect(ctx, "#241e52", sx, foot - 54, 10, 54);
    for (let y = foot - 54; y < foot; y += 2) rect(ctx, "#3a3478", sx, y, 10, 1);
    rect(ctx, edge, sx - 1, foot - 54, 1, 54);
    rect(ctx, edge, sx + 10, foot - 54, 1, 54);
  }
  // The shrines: their roofs, their doors lit from inside.
  for (const [sx, roof] of [[x - 30, "#5a2a5a"], [x + 30, "#2a4a6a"]]) {
    rect(ctx, body, sx - 11, foot - 70, 22, 16);
    rect(ctx, lit, sx - 11, foot - 70, 22, 2);
    polygon(ctx, roof, [sx - 13, foot - 70, sx - 9, foot - 80, sx + 9, foot - 80, sx + 13, foot - 70]);
    for (let k = -9; k <= 9; k += 3) rect(ctx, "#efe4cc", sx + k, foot - 79, 1, 1);
    rect(ctx, "#05040e", sx - 4, foot - 66, 8, 12);
    rect(ctx, "#ffe08a55", sx - 3, foot - 62, 6, 8);
  }
  // Braziers on the platform.
  for (const [bx, by] of TEMPLE.braziers) {
    rect(ctx, "#3a2a2a", bx - 3, by, 6, 3);
    rect(ctx, "#ffcc4d", bx - 1, by - 2, 2, 2);
  }
}

export function paintFar(ctx, id, p) {
  const rand = randomSeed(8100 + id.length * 17);
  if (id === "tepeme") {
    // Only the pass is ever seen between the two mountains, and levelWorld
    // paints the sunset beyond it; here just the low ground at its foot.
    const front = skyline(rand, { base: 250, amp: 4, period: 50, rough: 2 });
    fillSkyline(ctx, front, "#341c38");
  } else if (id === "iztepetl") {
    const back = skyline(rand, { base: 226, amp: 30, period: 60, rough: 10, detail: 6 });
    fillSkyline(ctx, back, "#0e0c1c");
    for (const [x, h, w] of [[16, 96, 14], [44, 70, 10], [372, 120, 18], [404, 84, 12], [452, 140, 20], [496, 76, 12],
      [548, 112, 16], [590, 64, 10], [634, 98, 14]]) spire(ctx, rand, x, 244, h, w);
    obsidianMountain(ctx, rand, 206, 52, 246, 150);
    const front = skyline(rand, { base: 246, amp: 8, period: 40, rough: 3 });
    fillSkyline(ctx, front, "#0b0a16");
    rimSkyline(ctx, front, "#3a3466");
  } else if (id === "itzehecayan") {
    const back = skyline(rand, { base: 214, amp: 96, period: 120, rough: 18, detail: 11 });
    fillSkyline(ctx, back, "#a2b4c6");
    // Snowfields on the high slopes, the rim lit by the cold sun.
    for (const [x, y] of back) {
      const depth = Math.max(0, 150 - y) * 0.35 + 2;
      rect(ctx, "#c8d4de", x, y, 2, depth);
      if ((x / 2) % 3 === 0) rect(ctx, "#a2b4c6", x, y + depth - 1, 2, 2);
    }
    rimSkyline(ctx, back, "#ffffff", "#e2eaf0", -1);
    // Snow streaming off the ridges to the west.
    for (let i = 0; i < back.length; i += 7) {
      const [x, y] = back[i];
      if (y < 170) brush(ctx, "#ffffff66", x, y, -rand(14, 44), rand(-3, 1), 1.2, 0.4);
    }
    const mid = skyline(rand, { base: 232, amp: 30, period: 70, rough: 7 });
    fillSkyline(ctx, mid, "#7a8ea2");
    rimSkyline(ctx, mid, "#e2eaf0", null, -1);
    // A rock arch the wind has worn through: rounded, layered, snow on top.
    const arch = new Path2D();
    arch.moveTo(92, 240);
    arch.bezierCurveTo(90, 196, 100, 156, 146, 150);
    arch.bezierCurveTo(186, 146, 204, 176, 204, 240);
    arch.lineTo(188, 240);
    arch.bezierCurveTo(188, 200, 176, 178, 150, 178);
    arch.bezierCurveTo(124, 178, 112, 200, 110, 240);
    arch.closePath();
    ctx.fillStyle = "#56687e";
    ctx.fill(arch);
    ctx.save();
    ctx.clip(arch);
    for (let y = 148; y < 240; y += 3) {
      rect(ctx, y % 9 ? "#62748a" : "#4a5c70", 88, y, 120, 1);
    }
    for (let i = 0; i < 40; i++) rect(ctx, "#7a8ca0", rand(90, 206), rand(150, 240), rand(3, 8), 1);
    ctx.fillStyle = "#3e4e62";
    ctx.fillRect(176, 150, 30, 90);
    ctx.restore();
    polygon(ctx, "#f4f8fb", [100, 172, 116, 156, 146, 150, 176, 152, 196, 166, 178, 158, 146, 154, 120, 160]);
    rect(ctx, "#2e3c4e", 112, 238, 76, 2);
    // Wind-carved towers, pinched in the middle, capped with harder stone.
    for (const [hx, hh, w] of [[258, 50, 7], [284, 66, 9], [306, 40, 6]]) {
      for (let y = 240; y > 240 - hh; y -= 2) {
        const u = (240 - y) / hh;
        const half = w * (0.65 + 0.35 * Math.abs(Math.sin(u * 5.5))) * (1 - u * 0.25);
        rect(ctx, "#56687e", hx - half, y, half * 2, 2);
        rect(ctx, "#7a8ca0", hx + half * 0.3, y, half * 0.7, 2);
        if (y % 6 === 0) rect(ctx, "#46586c", hx - half, y, half * 2, 1);
      }
      oval(ctx, "#46586c", hx, 240 - hh - 2, w + 3, 3);
      oval(ctx, "#62748a", hx + 1, 240 - hh - 3, w + 1, 2);
      rect(ctx, "#f4f8fb", hx - w - 1, 240 - hh - 5, w * 2 + 3, 1);
    }
    const front = skyline(rand, { base: 242, amp: 10, period: 50, rough: 3 });
    fillSkyline(ctx, front, p.far);
    rimSkyline(ctx, front, "#a2b4c6", null, -1);
    // Dead trees bent west, streaming like the wind itself.
    for (const [x, h] of [[44, 34], [228, 26], [360, 40], [470, 30], [612, 36]]) {
      deadTree(ctx, rand, x, 244, h, "#3e4e62", { lean: -0.7, width: 2 });
    }
  } else if (id === "paniecatacoyan") {
    const back = skyline(rand, { base: 226, amp: 22, period: 80, rough: 6 });
    fillSkyline(ctx, back, "#4a3a3c");
    rimSkyline(ctx, back, "#c8986a", null, -1);
    // The dry milpa on the far fields, row after row.
    for (let x = 0; x < W; x += rand(3, 6)) {
      const h = rand(8, 18);
      line(ctx, "#3a2e2c", x, 240, x + rand(-1, 1), 240 - h);
      if (rand() < 0.5) line(ctx, "#3a2e2c", x, 240 - h * 0.6, x + rand(2, 5), 240 - h * 0.4);
    }
    const front = skyline(rand, { base: 244, amp: 8, period: 60, rough: 2 });
    fillSkyline(ctx, front, p.far);
    // Gnarled dead trees with one long knotted line strung from tree to
    // tree, where the dead hang like flags; strips of cloth tied at the knots.
    for (const [i, x] of FLAG_POLES.entries()) {
      deadTree(ctx, rand, x, 247, 100 + (i % 2) * 12, "#1e161c", { width: 3, lean: (i % 2 ? 1 : -1) * 0.08 });
      for (const [dx, color] of [[-1, "#b23a2e"], [1, "#e8dcc4"], [2, "#3ba39a"]]) {
        line(ctx, color, x + dx, POLE_TOP + 4, x + dx - 3, POLE_TOP + 11 + (dx & 3));
      }
    }
    for (let x = FLAG_POLES[0]; x < W; x++) {
      const y = flagLineY(x);
      rect(ctx, x % 11 ? "#2a2026" : "#6a5040", x, y, 1, 1);
      if (x % 11 === 0) rect(ctx, "#2a2026", x, y + 1, 1, 2);
    }
  } else if (id === "timiminaloyan") {
    const back = skyline(rand, { base: 236, amp: 12, period: 60, rough: 4 });
    fillSkyline(ctx, back, "#3a1410");
    for (const m of MESAS) mesa(ctx, rand, m, p);
    // War banners on the mesa tops.
    const big = MESAS[2];
    for (const [bx, by] of [[MESAS[0].x + 40, MESA_FOOT - MESAS[0].h], [big.x + 150, MESA_FOOT - big.h]]) {
      line(ctx, "#1a0605", bx, by, bx, by - 18);
      polygon(ctx, "#b23a2e", [bx + 1, by - 18, bx + 9, by - 16, bx + 1, by - 12]);
      rect(ctx, "#e8dcc4", bx + 2, by - 16, 2, 1);
    }
    const front = skyline(rand, { base: 248, amp: 6, period: 40, rough: 2 });
    fillSkyline(ctx, front, p.far);
    rimSkyline(ctx, front, "#8a2a18");
  } else if (id === "teocoyocualoyan") {
    // An old temple swallowed by the jungle.
    for (let t = 0; t < 5; t++) {
      const w = 118 - t * 20;
      const y = 236 - (t + 1) * 14;
      rect(ctx, "#081810", 200 - w / 2, y, w, 14);
      rect(ctx, "#12301e", 200 - w / 2 + 2, y, w - 4, 1);
      for (let k = 0; k < w; k += 6) rect(ctx, "#0c2216", 200 - w / 2 + k, y + 6, 3, 1);
    }
    rect(ctx, "#081810", 186, 150, 28, 16);
    rect(ctx, "#020604", 196, 154, 8, 12);
    polygon(ctx, "#0c2216", [184, 150, 190, 142, 210, 142, 216, 150]);
    for (let k = 0; k < 8; k++) {
      leafClump(ctx, rand, 150 + rand(0, 100), 160 + rand(0, 70), rand(5, 10), ["#04120a", "#0a2416"], "#12301e");
    }
    // Far trunks with buttress roots and bark.
    for (const x of [30, 112, 292, 388, 468, 600, 650]) {
      const w = rand(8, 14);
      rect(ctx, "#030c07", x - w / 2, 60, w, 190);
      polygon(ctx, "#030c07", [x - w / 2, 250, x - w / 2 - 12, 250, x - w / 2, 214]);
      polygon(ctx, "#030c07", [x + w / 2, 250, x + w / 2 + 10, 250, x + w / 2, 218]);
      for (let k = 0; k < 4; k++) line(ctx, "#061810", x - w / 2 + 2 + k * (w / 4), 70, x - w / 2 + 2 + k * (w / 4) + rand(-1, 1), 248);
      rect(ctx, "#0e2a1a", x + w / 2 - 1, 60, 1, 190);
      for (let y = 80; y < 240; y += rand(14, 30)) leaf(ctx, "#0a2416", x + w / 2, y, rand(-0.4, 0.4), 5, 1.2);
    }
    // The canopy: one dark mass with a ragged lower edge, clump on clump.
    const hang = noise(rand, W + 20, 46);
    const ragged = noise(rand, W + 20, 9);
    for (let x = 0; x < W; x += 2) rect(ctx, "#020a06", x, 0, 2, 48 + hang(x) * 70 + ragged(x) * 16);
    for (let i = 0; i < 110; i++) {
      const x = rand(-10, W + 10);
      const edge = 48 + hang(clamp(x, 0, W)) * 70;
      leafClump(ctx, rand, x, rand(-6, edge + 4), rand(9, 20), ["#020a06", "#04120a", "#0a2416", "#0e2c1a"], "#1e4a2a");
    }
    // Vines hanging down out of the canopy, leaves along them.
    for (let i = 0; i < 34; i++) {
      const x = rand(0, W);
      const top = rand(60, 130);
      const length = rand(30, 110);
      for (let k = 0; k < length; k++) {
        const vx = x + Math.sin(k / 9 + i) * 2;
        rect(ctx, k % 7 ? "#03100a" : "#0c2a1a", vx, top + k, 1, 1);
        if (k % 11 === 5) leaf(ctx, k % 22 ? "#0a2416" : "#16402a", vx, top + k, Math.PI / 2 + (k % 2 ? 0.9 : -0.9), 4, 1.2);
      }
    }
    const front = skyline(rand, { base: 246, amp: 14, period: 40, rough: 6 });
    fillSkyline(ctx, front, p.far);
    // Moonlight falls through gaps in the canopy in long slanted shafts.
    for (const [x, w] of [[90, 22], [250, 14], [410, 26], [590, 16]]) {
      const beam = ctx.createLinearGradient(0, 60, 0, 250);
      beam.addColorStop(0, "#bfe8c826");
      beam.addColorStop(1, "#bfe8c800");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x, 70);
      ctx.lineTo(x + w, 70);
      ctx.lineTo(x + w + 60, 250);
      ctx.lineTo(x + 46, 250);
      ctx.closePath();
      ctx.fill();
    }
  } else if (id === "apochcalolca") {
    // Rows of dead ahuehuetes going back into the fog, each row paler.
    const rows = [
      { base: 232, color: "#7e7c8a", count: 9, h: [40, 70], fog: 0.3 },
      { base: 240, color: "#6a6876", count: 7, h: [56, 96], fog: 0.22 },
      { base: 248, color: "#545260", count: 5, h: [80, 130], fog: 0 },
    ];
    for (const row of rows) {
      const ground = skyline(rand, { base: row.base, amp: 6, period: 50, rough: 2 });
      fillSkyline(ctx, ground, row.color);
      for (let k = 0; k < row.count; k++) {
        deadTree(ctx, rand, rand(0, W), row.base + 2, rand(...row.h), row.color, { moss: shade(row.color, "#9aa89a", 0.4) });
      }
      if (row.base === 240) {
        // Stelae half sunk in the ground.
        for (const sx of [130, 270, 520]) {
          rect(ctx, row.color, sx - 5, row.base - 18, 10, 20);
          oval(ctx, row.color, sx, row.base - 18, 5, 3);
          rect(ctx, shade(row.color, "#000000", 0.2), sx - 3, row.base - 14, 6, 1);
          rect(ctx, shade(row.color, "#000000", 0.2), sx - 3, row.base - 10, 6, 1);
        }
      }
      if (row.fog) {
        ctx.globalAlpha = row.fog;
        rect(ctx, "#9a98a4", 0, row.base - 30, W, 40);
        ctx.globalAlpha = 1;
      }
    }
  } else if (id === "chicunamictlan") {
    const hills = skyline(rand, { base: 222, amp: 18, period: 80, rough: 4 });
    fillSkyline(ctx, hills, "#0c0a22");
    rimSkyline(ctx, hills, "#2a2458");
    twinTemple(ctx);
    // A still lake under the turning sky, holding the temple upside down.
    rect(ctx, "#0e0a32", 0, TEMPLE.foot, W, 30);
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.translate(0, TEMPLE.foot * 2 + 1);
    ctx.scale(1, -1);
    const r = ctx.canvas.res || 1;
    ctx.drawImage(ctx.canvas, 0, (TEMPLE.foot - 30) * r, W * r, 30 * r, 0, TEMPLE.foot - 30, W, 30);
    ctx.restore();
    for (let y = TEMPLE.foot + 2; y < TEMPLE.foot + 30; y += 3) {
      for (let x = rand(-20, 0); x < W; x += rand(20, 60)) rect(ctx, "#0e0a32", x, y, rand(6, 20), 1);
    }
    for (let i = 0; i < 80; i++) {
      rect(ctx, i % 2 ? "#ffe08a55" : "#7ff5e044", rand(0, W), rand(TEMPLE.foot + 1, TEMPLE.foot + 28), rand(2, 7), 1);
    }
    // The causeway out to the temple.
    rect(ctx, "#1a1640", 120, TEMPLE.foot + 12, 70, 2);
    rect(ctx, "#2c2662", 120, TEMPLE.foot + 12, 70, 1);
  }
}

// ---------------------------------------------------------------- the road

function cobbles(ctx, rand, p) {
  rect(ctx, p.gap, 266, W, 30);
  for (let row = 0; row < 5; row++) {
    const y = 266 + row * 4.6;
    for (let x = -12 + rand(-8, 8); x < W; ) {
      const w = rand(8, 20) + row;
      const h = rand(2, 4);
      const sy = y + rand(-1, 1);
      polygon(ctx, p.gap, [x, sy + 2, x + 2, sy, x + w, sy, x + w + 2, sy + 2, x + w - 2, sy + h + 1, x + 2, sy + h]);
      const tone = p.stones[Math.floor(rand(0, p.stones.length))];
      polygon(ctx, tone, [x, sy + 1, x + 3, sy - 1, x + w - 2, sy - 1, x + w, sy, x + w - 3, sy + h - 1, x + 1, sy + h - 1]);
      rect(ctx, p.hi, x + 3, sy - 1, rand(2, w * 0.6));
      // A darker belly under each stone, moss in a few seams, a crack in some.
      rect(ctx, shade(tone, p.gap, 0.5), x + 2, sy + h - 2, w - 5, 1);
      const roll = rand();
      if (roll < 0.12) rect(ctx, p.moss, x + rand(1, w - 4), sy + h - 1, rand(2, 5), 1);
      else if (roll < 0.2) line(ctx, p.gap, x + w * 0.4, sy, x + w * 0.5, sy + h - 2);
      x += w + rand(0, 3);
    }
  }
}

// The meadow behind the road: tufts in three tones with lit tips, leaning
// with the level's wind, and their edge cut against the far layer.
function meadow(ctx, rand, p, lean) {
  const tip = shade(p.meadow[1], p.hi, 0.35);
  for (let x = 0; x < W; x += 2) {
    const top = 252 + Math.sin(x / 19) * 1.5 + rand(-1.5, 1);
    rect(ctx, p.meadow[0], x, top, 2, 270 - top);
  }
  for (let i = 0; i < 260; i++) {
    const x = rand(0, W);
    const y = rand(250, 268);
    const blades = Math.floor(rand(3, 7));
    for (let k = 0; k < blades; k++) {
      const h = rand(3, 8) * (y < 256 ? 1.2 : 1);
      const dx = lean * h * 0.4 + rand(-2, 2);
      line(ctx, k % 2 ? p.meadow[1] : p.meadow[0], x + k - blades / 2, y, x + k - blades / 2 + dx, y - h);
      if (k === 1) rect(ctx, tip, x + k - blades / 2 + dx, y - h, 1, 1);
    }
  }
}

// Grass spilling over the road's top edge, so the road sits in the ground.
function roadLip(ctx, rand, p, lean) {
  for (let x = 0; x < W; x += rand(2, 5)) {
    const h = rand(1, 4);
    line(ctx, x % 3 ? p.meadow[1] : p.meadow[0], x, 268, x + lean + rand(-1, 1), 268 - h);
  }
}

// Cempasúchil clumps along the road: leaves, stems and layered heads.
function marigolds(ctx, rand, centers) {
  for (const cx of centers) {
    for (let i = 0; i < 10; i++) leaf(ctx, i % 2 ? "#2f4a2a" : "#3e5e34", cx + rand(-12, 12), 262 + rand(-2, 4), rand(-2.6, -0.5), rand(3, 6), 1.2);
    for (let i = 0; i < 9; i++) {
      const px = cx + rand(-11, 11);
      const py = 257 + rand(-4, 4);
      line(ctx, "#3e5e34", px, py, px + rand(-1, 1), py + 5);
      const r = rand(1.6, 2.6);
      oval(ctx, "#b8561a", px, py + 0.5, r + 0.5, r * 0.8);
      oval(ctx, i % 3 ? "#d9771f" : "#f49b2a", px, py, r, r * 0.75);
      rect(ctx, "#ffcc4d", px - 1, py - 1, 1, 1);
    }
    // Loose petals on the road.
    for (let i = 0; i < 8; i++) rect(ctx, i % 2 ? "#d9771f" : "#f49b2a", cx + rand(-20, 20), rand(270, 292), rand(1, 2), 1);
  }
}

// The jaguars' perches and the stone jaguar by her memory, painted before
// the meadow so the grass grows over their feet.
function jungleProps(ctx, spec) {
  const rand = randomSeed(77031);
  const [, stone, branch] = spec.jaguars;
  // A fallen temple stone, carved and mossy.
  const sx = stone.x;
  polygon(ctx, "#3e4c44", [sx - 26, 268, sx - 25, stone.y + 2, sx - 22, stone.y, sx + 22, stone.y, sx + 25, stone.y + 3, sx + 26, 268]);
  polygon(ctx, "#62746a", [sx - 22, stone.y + 1, sx + 22, stone.y + 1, sx + 20, stone.y + 5, sx - 20, stone.y + 5]);
  for (const [dx, dy] of [[-14, 12], [0, 10], [12, 13]]) {
    rect(ctx, "#26302a", sx + dx - 4, stone.y + dy, 8, 1);
    rect(ctx, "#26302a", sx + dx - 4, stone.y + dy, 1, 6);
    rect(ctx, "#26302a", sx + dx + 3, stone.y + dy, 1, 6);
    rect(ctx, "#26302a", sx + dx - 1, stone.y + dy + 3, 2, 2);
    rect(ctx, "#7a8c80", sx + dx - 3, stone.y + dy + 1, 6, 1);
  }
  for (let i = 0; i < 40; i++) rect(ctx, i % 3 ? "#2f5a3a" : "#4a7a4a", sx + rand(-24, 24), stone.y + rand(-1, 4), rand(1, 3), 1);
  // A big tree, its low branch reaching out over the road.
  const tx = branch.x + 60;
  polygon(ctx, "#0e1a12", [tx - 9, 268, tx - 7, 150, tx - 10, 90, tx + 8, 90, tx + 6, 150, tx + 9, 268]);
  for (let k = 0; k < 6; k++) line(ctx, "#081008", tx - 6 + k * 2.4, 262, tx - 5 + k * 1.8, 110 + (k % 3) * 20);
  polygon(ctx, "#0e1a12", [tx - 9, 268, tx - 20, 268, tx - 8, 246]);
  polygon(ctx, "#0e1a12", [tx + 9, 268, tx + 18, 268, tx + 8, 250]);
  rect(ctx, "#1e3a26", tx + 6, 100, 1, 160);
  polygon(ctx, "#122218", [tx - 6, branch.y - 4, branch.x - 44, branch.y - 2, branch.x - 50, branch.y + 1, branch.x - 44, branch.y + 4,
    tx - 6, branch.y + 6]);
  line(ctx, "#2a3e2e", branch.x - 44, branch.y - 2, tx - 6, branch.y - 4);
  for (let i = 0; i < 18; i++) {
    const x = rand(branch.x - 46, tx - 8);
    for (let k = 0; k < rand(6, 22); k++) rect(ctx, k % 5 ? "#0c2a1a" : "#1e4a2a", x + Math.sin(k / 4 + i) * 0.8, branch.y + 4 + k, 1, 1);
  }
  // Bromeliads and orchids on the trunk.
  for (const [bx, by] of [[tx - 8, 170], [tx + 7, 210], [tx - 7, 236]]) {
    for (let k = 0; k < 6; k++) leaf(ctx, k % 2 ? "#1e4a2a" : "#2f5a3a", bx, by, -Math.PI / 2 + (k - 2.5) * 0.45, 5, 1.2);
    rect(ctx, "#e8559a", bx, by - 3, 2, 2);
  }
  // The stone jaguar by her memory: red-painted, spotted with jade, as on
  // the old thrones.
  const jx = 636;
  polygon(ctx, "#3a2a22", [jx - 18, 268, jx - 18, 258, jx + 18, 258, jx + 18, 268]);
  polygon(ctx, "#6a2418", [jx - 14, 258, jx - 14, 246, jx - 10, 240, jx + 9, 240, jx + 13, 246, jx + 13, 258]);
  polygon(ctx, "#9a3a2a", [jx - 13, 250, jx - 12, 242, jx + 8, 241, jx + 12, 246, jx + 11, 250]);
  polygon(ctx, "#9a3a2a", [jx - 22, 243, jx - 20, 233, jx - 11, 232, jx - 9, 240, jx - 13, 246, jx - 20, 247]);
  polygon(ctx, "#c25a3a", [jx - 20, 236, jx - 12, 234, jx - 11, 238, jx - 19, 239]);
  rect(ctx, "#6a2418", jx - 21, 231, 3, 3);
  rect(ctx, "#6a2418", jx - 13, 230, 3, 3);
  rect(ctx, "#3ba39a", jx - 18, 237, 2, 2);
  rect(ctx, "#f2c14e", jx - 22, 243, 3, 1);
  for (const [dx, dy] of [[-8, 245], [-3, 243], [2, 246], [7, 244], [-5, 250], [4, 251]]) oval(ctx, "#3ba39a", jx + dx, dy, 1.4, 1.2);
  rect(ctx, "#6a2418", jx - 12, 256, 3, 2);
  rect(ctx, "#6a2418", jx + 8, 256, 3, 2);
  line(ctx, "#6a2418", jx + 13, 246, jx + 19, 252);
}

// A broken boulder: a dark body, a moonlit top, a warm rim on the side
// facing `lightX`, a hard shadow under it.
function boulder(ctx, x, y, r, lightX) {
  const toward = lightX > x ? 1 : -1;
  const pts = [];
  for (let k = 0; k < 7; k++) {
    const a = Math.PI + (k / 6) * Math.PI;
    const wob = 0.75 + ((k * 37 + Math.round(x)) % 5) * 0.08;
    pts.push(x + Math.cos(a) * r * 1.3 * wob, y + Math.sin(a) * r * wob);
  }
  oval(ctx, "#140b1c", x, y + 1, r * 1.4, r * 0.35);
  polygon(ctx, "#3a2a44", pts);
  polygon(ctx, "#5a4466", [x - r * 1.1, y - r * 0.2, x - r * 0.5, y - r * 0.85, x + r * 0.4, y - r * 0.9, x + r * 0.2, y - r * 0.3]);
  line(ctx, "#8a6a9a", x - r * 0.5, y - r * 0.85, x + r * 0.4, y - r * 0.9);
  const near = Math.max(0, 1 - Math.abs(lightX - x) / 160);
  if (near > 0.15) {
    line(ctx, near > 0.5 ? "#f0a070" : "#9a5058", x + toward * r * 1.2, y - r * 0.2, x + toward * r * 0.6, y - r * 0.8);
  }
  rect(ctx, "#241830", x - r, y, r * 2, 1);
}

// Itzehecayan's standing stones: tall, carved with Ehecatl's wind jewel,
// snow plastered on the windward (east) face and drifted into the shelter
// on the west side, where the dog can wait.
function windStone(ctx, rand, x) {
  const base = 288;
  const top = 226;
  // The drift in the lee, a pale wedge reaching west.
  polygon(ctx, "#c8d4de", [x - 26, base + 1, x - 8, base - 6, x - 4, base - 10, x - 2, base + 1]);
  polygon(ctx, "#eef4f8", [x - 22, base, x - 8, base - 5, x - 4, base - 9, x - 3, base - 7, x - 9, base - 3]);
  polygon(ctx, "#3a4a5c", [x - 8, base, x - 7, top + 8, x - 3, top + 1, x + 4, top, x + 8, top + 6, x + 9, base]);
  polygon(ctx, "#5a6c80", [x - 1, top + 1, x + 4, top, x + 8, top + 6, x + 9, base, x + 1, base]);
  polygon(ctx, "#4a5a6c", [x - 7, top + 12, x - 3, top + 4, x, top + 6, x - 2, base - 30, x - 7, base - 26]);
  // Wind-scoured streaks.
  for (let k = 0; k < 10; k++) {
    const y = top + rand(8, base - top - 4);
    rect(ctx, "#7a8ca0", x + rand(-6, 4), y, rand(2, 5), 1);
  }
  // The wind jewel: a cut conch spiral, jade at its heart.
  const cx = x;
  const cy = top + 22;
  for (let s = 0; s < 40; s++) {
    const a = s * 0.32;
    const r = 1 + s * 0.12;
    rect(ctx, "#26323e", cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, 1);
  }
  rect(ctx, "#3ba39a", cx - 1, cy - 1, 2, 2);
  rect(ctx, "#26323e", cx - 5, cy + 9, 11, 1);
  for (let k = -4; k <= 4; k += 2) rect(ctx, "#26323e", cx + k, cy + 10, 1, 3);
  // Snow: capped, plastered on the east face.
  polygon(ctx, "#f4f8fb", [x - 5, top + 3, x - 2, top - 1, x + 5, top - 1, x + 9, top + 5, x + 6, top + 4, x + 1, top + 2]);
  for (let k = 0; k < 14; k++) rect(ctx, "#eef4f8", x + 7 + rand(0, 2), top + rand(6, base - top - 6), 1, rand(1, 3));
}

// A teponaztli on its stand, where a drummer of the dead warns of arrows.
export const DRUM_X = 186;
function drum(ctx) {
  const x = DRUM_X;
  line(ctx, "#2a120c", x - 8, 266, x - 6, 258, 2);
  line(ctx, "#2a120c", x + 8, 266, x + 6, 258, 2);
  rect(ctx, "#5a2a18", x - 10, 252, 20, 7);
  rect(ctx, "#7a3a20", x - 10, 252, 20, 2);
  rect(ctx, "#3a1a10", x - 10, 258, 20, 1);
  // The H-shaped slit on top and painted ends.
  rect(ctx, "#1a0805", x - 6, 252, 12, 1);
  rect(ctx, "#1a0805", x - 6, 252, 1, 3);
  rect(ctx, "#1a0805", x + 5, 252, 1, 3);
  rect(ctx, "#b23a2e", x - 10, 253, 2, 5);
  rect(ctx, "#b23a2e", x + 8, 253, 2, 5);
  rect(ctx, "#e8dcc4", x - 10, 255, 2, 1);
  rect(ctx, "#e8dcc4", x + 8, 255, 2, 1);
}

// A fallen chimalli: a round shield with a feather fringe.
function shield(ctx, x, y, tilt) {
  oval(ctx, "#3a1a10", x, y + 1, 5, 3 + tilt);
  oval(ctx, "#b23a2e", x, y, 5, 3 + tilt);
  oval(ctx, "#e8dcc4", x, y, 3, 2 + tilt * 0.6);
  oval(ctx, "#b23a2e", x, y, 1.6, 1 + tilt * 0.4);
  for (let k = -4; k <= 4; k += 2) rect(ctx, k % 4 ? "#f2c14e" : "#3ba39a", x + k, y + 3 + tilt, 1, 2);
}

// An arrow stuck in the ground: obsidian head buried, fletching up.
function stuckArrow(ctx, x, y, lean, length, red) {
  line(ctx, "#4a2a18", x, y, x + lean, y - length);
  rect(ctx, "#6a3e24", x + lean * 0.5, y - length * 0.5, 1, 1);
  rect(ctx, red ? "#b23a2e" : "#e8dcc4", x + lean - 1, y - length - 1, 1, 3);
  rect(ctx, red ? "#e8dcc4" : "#b23a2e", x + lean + 1, y - length - 1, 1, 3);
  rect(ctx, "#3a2a18", x, y + 1, 1, 1);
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
  oval(ctx, "#f4ead8", x, y, 3.5, 3);
  rect(ctx, "#f4ead8", x - 2, y + 2, 5, 2);
  rect(ctx, sockets, x - 2, y - 1, 2, 2);
  rect(ctx, sockets, x + 1, y - 1, 2, 2);
  rect(ctx, "#2a1a2a", x, y + 1, 1, 1);
  for (let k = -2; k <= 2; k += 2) rect(ctx, "#2a1a2a", x + k, y + 3, 1, 1);
  oval(ctx, "#f49b2a", x, y - 4, 2, 1.5);
}
function boneArch(ctx, rand) {
  const { x, cy, rx, ry } = ARCH;
  // Petate under her feet.
  rect(ctx, "#8a6e3e", x - 18, 282, 36, 7);
  for (let yy = 282; yy < 289; yy++) {
    for (let xx = x - 18; xx < x + 18; xx += 2) if (((xx >> 1) + yy) % 2) rect(ctx, "#b89a5a", xx, yy, 2, 1);
  }
  rect(ctx, "#6a5230", x - 18, 289, 36, 1);
  // Bone pillars, vertebra on vertebra, with sugar-skull capitals.
  for (const side of [-1, 1]) {
    const px = x + side * rx;
    for (let yy = cy; yy < 286; yy += 4) {
      oval(ctx, "#c9bca2", px, yy + 1, 3, 1.6);
      oval(ctx, "#efe4cc", px, yy, 3, 1.4);
      rect(ctx, "#8a7e6a", px - 3, yy + 2, 6, 1);
    }
    sugarSkull(ctx, px, cy - 4, side < 0 ? "#3ba39a" : "#e8559a");
  }
  // The arch: a ring of small bones inside two rows of marigolds.
  for (let a = Math.PI + 0.12; a <= tau - 0.12; a += 0.07) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    oval(ctx, "#2f4a2a", x + c * (rx + 4), cy + s * (ry + 4), 2.4, 2);
    oval(ctx, "#b8561a", x + c * (rx + 3), cy + s * (ry + 3) + 1, 2.4, 2);
    oval(ctx, "#d9771f", x + c * (rx + 3), cy + s * (ry + 3), 2.2, 1.8);
    if (Math.round(a * 100) % 3 === 0) rect(ctx, "#ffcc4d", x + c * (rx + 3) - 1, cy + s * (ry + 3) - 1, 1, 1);
  }
  for (let a = Math.PI + 0.1; a <= tau - 0.1; a += 0.09) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    oval(ctx, "#f49b2a", x + c * (rx + 0.5), cy + s * (ry + 0.5), 1.8, 1.6);
    rect(ctx, "#ffe08a", x + c * (rx + 0.5), cy + s * (ry + 0.5) - 1, 1, 1);
  }
  // A rope of bone along the inside, knotted with small skulls of sugar.
  for (let a = Math.PI + 0.12; a <= tau - 0.12; a += 0.02) {
    rect(ctx, "#efe4cc", x + Math.cos(a) * (rx - 2.5), cy + Math.sin(a) * (ry - 2.5), 1, 1);
  }
  for (let a = Math.PI + 0.45; a <= tau - 0.4; a += 0.55) {
    const kx = x + Math.cos(a) * (rx - 3);
    const ky = cy + Math.sin(a) * (ry - 3);
    rect(ctx, "#f4ead8", kx - 1, ky - 1, 3, 2);
    rect(ctx, "#2a1a2a", kx - 1, ky - 1, 1, 1);
    rect(ctx, "#2a1a2a", kx + 1, ky - 1, 1, 1);
  }
  sugarSkull(ctx, x, cy - ry - 4, "#b9a6ff");
  // Papel picado strung from the keystone to two poles.
  const colors = ["#e8559a", "#f49b2a", "#b9a6ff", "#3ba39a", "#ffe08a"];
  for (const side of [-1, 1]) {
    const pole = x + side * 86;
    line(ctx, "#3a2a22", pole, 266, pole, 218, 1);
    for (let k = 0; k <= 12; k++) {
      const u = k / 12;
      const fx = x + side * (4 + u * 82);
      const fy = cy - ry - 2 + (218 - (cy - ry - 2)) * u + Math.sin(u * Math.PI) * 6;
      rect(ctx, "#3a2a22", fx, fy, 2, 1);
      if (k % 2) {
        const color = colors[(k + (side > 0 ? 2 : 0)) % colors.length];
        // A cut-paper flag: a diamond cut out, a scalloped hem.
        rect(ctx, color, fx - 1, fy + 1, 5, 4);
        rect(ctx, "#0e0c26", fx + 1, fy + 2, 1, 1);
        rect(ctx, "#0e0c26", fx, fy + 3, 3, 1);
        rect(ctx, color, fx - 1, fy + 5, 1, 1);
        rect(ctx, color, fx + 1, fy + 5, 1, 1);
        rect(ctx, color, fx + 3, fy + 5, 1, 1);
      }
    }
  }
  // Candles at the foot of the arch.
  for (const [cx, base, h] of CANDLES) {
    rect(ctx, "#c9bca2", cx - 1, base - h, 2, h);
    rect(ctx, "#f4ead8", cx - 1, base - h, 1, h);
    rect(ctx, "#2a1a1a", cx, base - h - 1, 1, 1);
  }
  // A copal censer, a little to the east (levelWorld lifts its smoke).
  const kx = x + 44;
  rect(ctx, "#6a3a22", kx - 4, 276, 9, 4);
  rect(ctx, "#8a4a2a", kx - 4, 276, 9, 1);
  rect(ctx, "#4a2a18", kx - 3, 280, 1, 3);
  rect(ctx, "#4a2a18", kx + 3, 280, 1, 3);
  rect(ctx, "#ffcc4d", kx - 1, 275, 3, 1);
  // A path of petals along the road, thickening toward her.
  for (let i = 0; i < 320; i++) {
    const px = 90 + (x - 20 - 90) * rand() ** 0.55;
    rect(ctx, ["#d9771f", "#f49b2a", "#ffcc4d"][i % 3], px, 276 + rand(-6, 10), rand(1, 2), 1);
  }
}
export const CENSER = { x: ARCH.x + 44, y: 274 };

function restingSoul(ctx, x, y) {
  ctx.globalAlpha = 0.55;
  oval(ctx, "#c8dcf0", x, y - 3, 2.5, 3);
  oval(ctx, "#e4f0ff", x, y - 7, 1.6, 1.6);
  ctx.globalAlpha = 1;
  rect(ctx, "#f4ead8", x + 4, y - 3, 1, 3);
  rect(ctx, "#ffcc4d", x + 4, y - 4, 1, 1);
}

// Where her lullaby lies in the fog: a dead ahuehuete with a rebozo cradle
// hanging from it (levelWorld swings the cradle), and things people dropped.
export const CRADLE = { x: 516, y: 214 };
function fogTree(ctx, rand) {
  const x = 556;
  polygon(ctx, "#3e3c48", [x - 9, 268, x - 6, 200, x - 4, 150, x + 4, 150, x + 6, 200, x + 10, 268]);
  for (let k = 0; k < 5; k++) line(ctx, "#33313c", x - 6 + k * 3, 266, x - 3 + k * 1.5, 160);
  polygon(ctx, "#3e3c48", [x - 9, 268, x - 22, 268, x - 7, 250]);
  polygon(ctx, "#3e3c48", [x + 10, 268, x + 20, 268, x + 8, 252]);
  // The branch the cradle hangs from, and others, all bearded with moss.
  line(ctx, "#3e3c48", x - 4, 196, CRADLE.x - 4, CRADLE.y - 6, 3);
  line(ctx, "#3e3c48", x + 2, 176, x + 40, 150, 2);
  line(ctx, "#3e3c48", x, 156, x - 20, 120, 2);
  line(ctx, "#3e3c48", x + 1, 152, x + 14, 112, 2);
  for (let i = 0; i < 40; i++) {
    const mx = rand(x - 44, x + 42);
    const my = rand(116, 200);
    line(ctx, "#6e7a6e", mx, my, mx + rand(-1, 1), my + rand(5, 16));
  }
  // A clay dog on wheels, a child's toy, left in the grass.
  const tx = 382;
  rect(ctx, "#a8643a", tx - 4, 259, 8, 3);
  rect(ctx, "#a8643a", tx + 3, 256, 3, 3);
  rect(ctx, "#c8845a", tx - 4, 259, 8, 1);
  rect(ctx, "#a8643a", tx + 5, 255, 1, 1);
  rect(ctx, "#a8643a", tx - 5, 258, 1, 1);
  oval(ctx, "#5a3a22", tx - 3, 263, 1, 1);
  oval(ctx, "#5a3a22", tx + 3, 263, 1, 1);
  rect(ctx, "#1a1418", tx + 4, 257, 1, 1);
  // One sandal on the road.
  oval(ctx, "#6a5236", 300, 284, 3, 1);
  line(ctx, "#4a3a26", 298, 283, 301, 282);
}

function withered(ctx, rand) {
  // The dry milpa behind the road, in clumps: stalks, broad leaves hanging
  // down, pale tassels, a forgotten ear here and there.
  for (let x = 74; x < W; x += rand(16, 30)) {
    for (let k = 0; k < 3; k++) {
      const sx = x + k * rand(3, 6);
      const h = rand(16, 30);
      const lean = rand(-3, 3);
      const top = 266 - h;
      line(ctx, "#4a3e2e", sx, 266, sx + lean, top);
      line(ctx, "#7a6a4a", sx + 1, 266, sx + lean + 1, top + 3);
      for (let j = 0; j < 3; j++) {
        const ly = 266 - h * (0.3 + j * 0.24);
        const dir = (j + k) % 2 ? 1 : -1;
        for (let s2 = 0; s2 < 8; s2++) {
          rect(ctx, s2 < 3 ? "#8a7a56" : "#6a5c40", sx + lean * 0.5 + dir * s2, ly + (s2 * s2) / 7, 1, 2);
        }
      }
      line(ctx, "#b8a26a", sx + lean, top, sx + lean - 2, top - 4);
      line(ctx, "#b8a26a", sx + lean, top, sx + lean + 2, top - 3);
      if (rand() < 0.2) {
        oval(ctx, "#a8905a", sx + lean * 0.6 + 2, 266 - h * 0.5, 1.5, 3);
        rect(ctx, "#d8c890", sx + lean * 0.6 + 2, 266 - h * 0.5 - 3, 1, 1);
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
      const x = rand(0, W);
      const y = rand(256, 268);
      const h = rand(6, 15);
      const w = rand(2.5, 4);
      const tip = x + rand(-2, 2);
      polygon(ctx, "#08070f", [x - w, y, tip, y - h, x + w, y]);
      polygon(ctx, "#1c1836", [tip, y - h, x + w, y, x + w * 0.2, y]);
      line(ctx, i % 3 ? "#3a3466" : "#8a80d8", tip, y - h, x + w * 0.5, y - h * 0.4);
      if (i % 5 === 0) rect(ctx, "#ffffff", tip, y - h, 1, 1);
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
  fineGrain(ctx, 9400 + id.length, { x1: W, y0: 266, y1: 296, light: p.hi, dark: p.gap, count: 2600 });
  if (id === "iztepetl") {
    // The obsidian field: black glass shards over the road, catching light.
    for (let i = 0; i < 190; i++) {
      const x = rand(spec.from, spec.to);
      const y = rand(268, 294);
      const s = rand(2, 5);
      polygon(ctx, "#08070f", [x - s, y, x, y - s * 1.4, x + s * 0.7, y]);
      polygon(ctx, "#221e3e", [x, y - s * 1.4, x + s * 0.7, y, x + s * 0.1, y]);
      line(ctx, i % 3 ? "#5a5288" : "#b9a6ff", x, y - s * 1.4, x + s * 0.3, y - s * 0.4);
      if (i % 7 === 0) rect(ctx, "#ffffff", x, y - s * 1.4, 1, 1);
    }
    // Flakes knapped off the edge of the field.
    for (let i = 0; i < 40; i++) rect(ctx, i % 2 ? "#3a3466" : "#0c0a18", rand(spec.from - 30, spec.to + 30), rand(270, 294), 2, 1);
  } else if (id === "itzehecayan") {
    for (let i = 0; i < 300; i++) rect(ctx, "#eef4f8", rand(0, W), rand(250, 300), 1, 1);
    // Snow combed into streaks along the road by the wind.
    for (let i = 0; i < 50; i++) brush(ctx, "#eef4f8aa", rand(0, W), rand(268, 294), -rand(6, 18), 0, 0.8, 0.2);
    for (const x of spec.stones) windStone(ctx, rand, x);
  } else if (id === "timiminaloyan") {
    for (let i = 0; i < 26; i++) stuckArrow(ctx, rand(spec.from - 20, spec.to + 20), rand(272, 294), rand(-4, 4), rand(8, 13), i % 2);
  } else if (id === "teocoyocualoyan") {
    // Big leaves bending over the road, and ferns.
    for (let i = 0; i < 40; i++) {
      const x = rand(0, W);
      const y = rand(236, 258);
      const r = rand(8, 18);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand(-0.8, 0.8));
      ctx.fillStyle = i % 2 ? "#0e3a22" : "#145030";
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.35, 0, 0, tau);
      ctx.fill();
      ctx.fillStyle = "#1e6a40";
      ctx.fillRect(-r, -0.5, r * 2, 1);
      for (let k = -r + 3; k < r - 2; k += 3) {
        ctx.fillRect(k, -r * 0.3, 1, r * 0.25);
        ctx.fillRect(k, r * 0.05, 1, r * 0.25);
      }
      ctx.restore();
    }
    for (let i = 0; i < 24; i++) {
      const fx = rand(0, W);
      for (let k = 0; k < 5; k++) leaf(ctx, k % 2 ? "#145030" : "#1e5a36", fx, 266, -Math.PI / 2 + (k - 2) * 0.5, rand(6, 10), 1.5);
    }
    // Roots crossing the road.
    for (let i = 0; i < 6; i++) {
      let rx = rand(0, W);
      let ry = 267;
      for (let k = 0; k < 14; k++) {
        const nx = rx + rand(-3, 3);
        const ny = ry + 2;
        line(ctx, "#1c1a12", rx, ry, nx, ny, 2);
        line(ctx, "#3a3626", rx, ry, nx, ny);
        rx = nx;
        ry = ny;
      }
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
      let x = rand(spec.from, spec.to);
      let y = rand(268, 290);
      for (let k = 0; k < 4; k++) {
        const nx = x + rand(-5, 5);
        const ny = y + rand(-2, 2);
        line(ctx, "#2a1e2a", x, y, nx, ny);
        x = nx;
        y = ny;
      }
    }
  }
  // Marigolds along the road, as everywhere in Mictlan.
  marigolds(ctx, rand, id === "chicunamictlan" ? [30, 150, 590, 650] : [30, 150, 560, 650]);
  // The bank down to the water.
  rect(ctx, p.bank, 0, 293, W, 67);
  for (let row = 0; row < 3; row++) {
    for (let x = -10; x < W; ) {
      const w = rand(9, 24);
      const y = 291 + row * 5.6 + 1.5 * Math.sin(x / 34) + rand(-1, 1.3);
      const tone = p.stones[Math.floor(rand(0, 4))];
      polygon(ctx, tone, [x - 1, y + 1, x + 3, y - 1, x + w - 3, y - 1, x + w, y + 2, x + w - 2, y + 5.7, x + 3, y + 5.9]);
      brush(ctx, `${p.hi}66`, x + 1, y + 0.5, w - 5, 0, 0.9, -0.4);
      rect(ctx, shade(tone, p.bank, 0.55), x + 3, y + 4.5, w - 6, 1);
      x += w;
    }
  }
  fineGrain(ctx, 9500 + id.length, { x1: W, y0: 293, y1: 306, light: p.hi, dark: p.bank, count: 900 });
  const water = ctx.createLinearGradient(0, 306, 0, H);
  p.water.forEach((color, i) => water.addColorStop(i / (p.water.length - 1), color));
  ctx.fillStyle = water;
  ctx.fillRect(0, 306, W, 54);
  // The wet edge where the bank meets the water.
  for (let x = 0; x < W; x += rand(3, 12)) rect(ctx, `${p.hi}55`, x, 306, rand(2, 8), 1);
  for (let i = 0; i < 600; i++) rect(ctx, i % 4 ? "#ffffff12" : "#7ff5e022", rand(0, W), rand(306, H), rand(1, 10));
}

// The nearest layer, passing in front of everything at 1.35× the camera:
// dark shapes along the bottom edge that frame the picture. Each level has
// its own; levels without one get nothing.
export const FRONT_W = 1000;
export function paintFront(ctx, id) {
  const rand = randomSeed(6203 + id.length * 7);
  if (id === "tepeme") {
    // Boulders thrown down by the mountains, rimmed with the pass's light.
    for (const [x, r] of [[60, 34], [330, 22], [520, 40], [820, 30], [960, 26]]) {
      const top = 360 - r * 0.9;
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const a = Math.PI + (k / 10) * Math.PI;
        pts.push([x + Math.cos(a) * r * 1.4 * rand(0.85, 1.1), H + 6 + Math.sin(a) * r * rand(0.8, 1.1)]);
      }
      polygon(ctx, "#0c0710", pts.flat());
      for (let k = 1; k < pts.length; k++) {
        const lit = k < pts.length / 2 ? "#6a3a52" : "#3a2240";
        line(ctx, lit, pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1]);
      }
      for (let k = 0; k < 6; k++) rect(ctx, "#2a1830", x + rand(-r, r), top + rand(8, r), rand(3, 8), 1);
      // Dry grass growing out of the cracks.
      for (let k = 0; k < 8; k++) {
        const gx = x + rand(-r * 1.2, r * 1.2);
        line(ctx, "#1c1222", gx, H, gx + rand(-4, 4), H - rand(r * 0.6, r * 1.2));
      }
    }
  } else if (id === "iztepetl") {
    // Blades of black glass right in front of the eye, starlight on edges.
    for (const [x, h, w] of [[30, 50, 16], [62, 30, 9], [300, 38, 12], [520, 58, 18], [560, 34, 10], [800, 46, 14], [960, 36, 12]]) {
      const tip = [x + rand(-6, 6), H - h];
      polygon(ctx, "#05040a", [x - w, H + 2, ...tip, x + w * 0.8, H + 2]);
      polygon(ctx, "#100e20", [...tip, x + w * 0.8, H + 2, x + w * 0.2, H + 2]);
      line(ctx, "#6a62a8", ...tip, x + w * 0.8, H + 2);
      for (let k = 0; k < h * 0.4; k++) {
        ctx.globalAlpha = 1 - k / (h * 0.4);
        rect(ctx, "#d9c6ff", tip[0] + ((x - w - tip[0]) * k) / h, tip[1] + k, 1, 1);
      }
      ctx.globalAlpha = 1;
      rect(ctx, "#ffffff", ...tip, 1, 1);
    }
  } else if (id === "itzehecayan") {
    // Drifts of snow along the bottom, wind-bent branches poking out of them.
    for (const [x, r] of [[50, 46], [330, 30], [600, 52], [900, 40]]) {
      oval(ctx, "#a2b4c6", x, H + 4, r * 1.6, r * 0.5);
      oval(ctx, "#c8d4de", x - 4, H + 2, r * 1.4, r * 0.4);
      for (let k = -r; k < r; k += 2) rect(ctx, "#f4f8fb", x - 4 + k * 1.4, H + 2 - r * 0.4 * Math.sqrt(1 - (k / r) ** 2), 2, 1);
      deadTree(ctx, rand, x + rand(-10, 10), H + 4, r * 1.1, "#2e3c4e", { lean: -0.8, width: 2 });
    }
  } else if (id === "paniecatacoyan") {
    // Dry corn up close, its edges lit by the last of the sun.
    for (const x of [24, 300, 560, 860]) {
      for (let k = 0; k < 4; k++) {
        const sx = x + k * rand(6, 12);
        const h = rand(34, 58);
        const lean = rand(-6, 6);
        line(ctx, "#1e161c", sx, H + 2, sx + lean, H - h, 2);
        rect(ctx, "#c8986a", sx + lean + 1, H - h, 1, h * 0.4);
        for (let j = 0; j < 4; j++) {
          const ly = H - h * (0.25 + j * 0.2);
          const dir = (j + k) % 2 ? 1 : -1;
          for (let s = 0; s < 16; s++) rect(ctx, "#1e161c", sx + lean * 0.5 + dir * s, ly + (s * s) / 14, 2, 2);
          rect(ctx, "#a87850", sx + lean * 0.5 + dir * 3, ly - 1, 4, 1);
        }
        line(ctx, "#6a5040", sx + lean, H - h, sx + lean - 3, H - h - 7);
      }
    }
  } else if (id === "timiminaloyan") {
    // Arrows stuck in the near ground, a fallen shield, dry grass, all dark
    // against the red light.
    for (const [x, lean, h] of [[40, 8, 50], [72, 3, 38], [330, -6, 46], [600, 10, 56], [628, -2, 36], [900, -8, 48]]) {
      line(ctx, "#1a0605", x, H + 2, x + lean, H - h, 2);
      polygon(ctx, "#1a0605", [x + lean, H - h, x + lean - 4, H - h - 9, x + lean - 1, H - h - 2]);
      polygon(ctx, "#b23a2e", [x + lean, H - h, x + lean + 4, H - h - 9, x + lean + 1, H - h - 2]);
      rect(ctx, "#d0602a", x + lean + 1, H - h + 4, 1, h * 0.5);
    }
    oval(ctx, "#1a0605", 470, H + 4, 26, 12);
    oval(ctx, "#3a1410", 470, H + 2, 22, 9);
    rect(ctx, "#d0602a", 452, H - 6, 36, 1);
    for (let i = 0; i < 60; i++) {
      const gx = rand(0, FRONT_W);
      line(ctx, "#1a0605", gx, H + 2, gx + rand(-5, 5), H - rand(8, 24));
    }
  } else if (id === "teocoyocualoyan") {
    // Great leaves in front, black-green, a pale midrib catching the moon.
    for (const [x, r, a] of [[20, 34, -0.5], [90, 24, -0.9], [420, 30, -0.35], [700, 36, -0.6], [760, 22, -1.1], [980, 32, -0.45]]) {
      ctx.save();
      ctx.translate(x, H + 6);
      ctx.rotate(a);
      ctx.fillStyle = "#020805";
      ctx.beginPath();
      ctx.ellipse(r, 0, r, r * 0.42, 0, 0, tau);
      ctx.fill();
      ctx.fillStyle = "#16402a";
      ctx.fillRect(0, -0.5, r * 1.9, 1);
      for (let k = 6; k < r * 1.8; k += 6) {
        ctx.fillRect(k, -r * 0.36, 1, r * 0.3);
        ctx.fillRect(k, r * 0.08, 1, r * 0.28);
      }
      ctx.restore();
    }
  } else if (id === "apochcalolca") {
    // Dead branches and moss close by, sharp in front of the fog.
    for (const [x, h] of [[30, 56], [420, 40], [760, 62], [980, 46]]) {
      deadTree(ctx, rand, x, H + 6, h, "#24222c", { moss: "#4a5248", width: 4 });
    }
  } else if (id === "chicunamictlan") {
    // Marigold bushes and candles in front, the near edge of her garden.
    for (const x of [40, 330, 620, 900]) {
      for (let i = 0; i < 12; i++) oval(ctx, "#08061a", x + rand(-34, 34), H - rand(0, 10), rand(6, 10), rand(5, 8));
      for (let i = 0; i < 10; i++) {
        const px = x + rand(-30, 30);
        const py = H - rand(10, 22);
        oval(ctx, "#6a2a12", px, py + 1, 3, 2);
        oval(ctx, i % 3 ? "#d9771f" : "#f49b2a", px, py, 3, 2);
        rect(ctx, "#ffcc4d", px - 1, py - 1, 1, 1);
      }
      for (let i = 0; i < 3; i++) {
        const cx = x + rand(-20, 20);
        const h = rand(6, 12);
        rect(ctx, "#c9bca2", cx, H - 8 - h, 3, h);
        rect(ctx, "#f4ead8", cx, H - 8 - h, 1, h);
        rect(ctx, "#ffcc4d", cx + 1, H - 11 - h, 1, 2);
        rect(ctx, "#fff0c4", cx + 1, H - 12 - h, 1, 1);
      }
    }
  }
}

export function paintReeds(ctx, p) {
  const rand = randomSeed(4417);
  for (const x of [20, 200, 420, 610, 800]) {
    for (let i = 0; i < 16; i++) {
      const px = x + rand(-20, 20);
      const py = rand(348, 365);
      const h = rand(6, 24);
      const tip = px + rand(-9, 9);
      polygon(ctx, i % 2 ? p.bank : p.water[2], [px - 2, py, tip, py - h, px + 2, py]);
      if (i % 5 === 0) {
        // A cattail.
        line(ctx, p.bank, px, py, px + (tip - px) * 0.3, py - h - 6);
        rect(ctx, "#2a1a14", px + (tip - px) * 0.3 - 1, py - h - 9, 2, 4);
      }
    }
  }
}
