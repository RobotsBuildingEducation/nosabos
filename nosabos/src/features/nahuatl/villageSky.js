import { band, blit, brush, line, oval, polygon, randomSeed, rect, surface, viewW } from "./pixelArt.js";
import { GROUND_GRADES, MOUNTAIN_GRADES, daylightLayers, drawDaylit, graded } from "./villageDaylight.js";

import { moonHare } from "./villageVisitors.js";
import { edgeLight } from "./sceneLight.js";
import {
  createEagle,
  drawFallingFeather,
  eagleAt,
  createIslets,
  drawSkyRiver,
  paintSkyRiver,
  paintYoungMoon,
  riverX,
  skyRiver,
} from "./villageMagic.js";

const WIDTH = 1080;
const HEIGHT = 360;

// How each look lights the village's edges against the sky: the dawn sun
// from up and to the left, the noon sun from above, the moon faintly from
// above, and dusk (the original painting) only a breath of peach.
export const VILLAGE_RIMS = {
  dawn: { dx: -1, dy: -1, color: "#ffdcb4", depth: 1, strength: 0.55 },
  day: { dx: 0, dy: -1, color: "#fffbea", depth: 1, strength: 0.35 },
  dusk: { dx: 0, dy: -1, color: "#ffd2b4", depth: 1, strength: 0.25 },
  night: { dx: 0, dy: -1, color: "#c4ccff", depth: 1, strength: 0.35 },
};

export const DUSK_CLOUD = {
  lobes: ["#8d4475", "#ff998c", "#ffe5a5"],
  belly: ["#f2b4a3", "#facaac", "#ffe4bc"],
  flecks: ["#f2c7b4", "#ffdfbc"],
};

function cloud(ctx, x, y, size, rand, palette = DUSK_CLOUD) {
  const lobes = Array.from({ length: 10 }, (_, i) => ({
    x: x + i * size * 0.55,
    y: y - Math.sin((i * Math.PI) / 9) * size * 0.6,
    r: rand(0.6, 1.25) * size,
  }));
  for (const [dy, color] of [
    [4, palette.lobes[0]],
    [0, palette.lobes[1]],
    [-3, palette.lobes[2]],
  ]) {
    for (const lobe of lobes) {
      oval(ctx, color, lobe.x, lobe.y + dy, lobe.r * 1.18, lobe.r * 0.53);
    }
  }
  for (const [index, lobe] of lobes.entries()) {
    const r = lobe.r,
      level = lobe.y + size * 0.1 + Math.sin(index * 2) * 2;
    oval(ctx, palette.belly[0], lobe.x, level, r * 0.9, r * 0.27);
    oval(ctx, palette.belly[1], lobe.x - r * 0.22, level - 2, r * 0.74, r * 0.22);
    if (index % 2 === 0) oval(ctx, palette.belly[2], lobe.x - r * 0.38, level - 4, r * 0.46, r * 0.19);
  }
  for (let i = 0; i < 26; i++) {
    rect(
      ctx,
      palette.flecks[i % 3 ? 0 : 1],
      x + rand(-15, size * 5.6),
      y + rand(2, size * 0.65),
      rand(3, 21),
    );
  }
}

function ridge(ctx, points, shadow, light, rock, rand) {
  const silhouette = new Path2D();
  silhouette.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1],
      [x1, y1] = points[i];
    const steps = Math.max(1, Math.ceil((x1 - x0) / 8));
    for (let j = 1; j <= steps; j++) {
      const u = j / steps,
        drift = j === steps ? 0 : rand(-2.4, 2.4);
      silhouette.lineTo(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + drift);
    }
  }
  silhouette.lineTo(WIDTH, HEIGHT);
  silhouette.lineTo(0, HEIGHT);
  silhouette.closePath();
  ctx.fillStyle = shadow;
  ctx.fill(silhouette);
  ctx.save();
  ctx.clip(silhouette);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i],
      [left, lower] = points[i - 1];
    if (lower <= y) continue;
    // Broken planes of light follow individual scree slopes down from each summit.
    for (let j = 0; j < 27; j++) {
      const f = rand(),
        px = x + (left - x) * f,
        py = y + (lower - y) * f;
      const run = rand(5, 18),
        fall = rand(8, 39) * (1 - f * 0.55);
      ctx.globalAlpha = rand(0.28, 0.68);
      brush(ctx, light, px + rand(-4, 3), py - 1, -run, fall, rand(4, 11), rand(-3, 4));
      ctx.globalAlpha = 0.43;
      brush(ctx, rock, px, py + rand(0, 5), -run * 0.74, fall * 0.61, rand(0.8, 2.4), 1.4);
    }
  }
  for (let i = 0; i < 325; i++) {
    const x = rand(0, WIDTH),
      y = rand(105, 197);
    ctx.globalAlpha = rand(0.1, 0.24);
    brush(ctx, i % 3 ? light : rock, x, y, -rand(4, 17), rand(1, 7), rand(0.6, 2.6), rand(-2, 2));
  }
  ctx.restore();
}

// Each time of day repaints the sky from the same seed, so the stars,
// strokes and clouds keep their places. Dusk is the original painting.
// Only x 0–576 of this layer ever shows (it moves at 0.16 of the camera),
// so the suns sit inside that, clear of the jacaranda: dawn's low over the islet.
export const SKY_LOOKS = {
  dusk: {
    gradient: ["#332879", "#8447b1", "#f6789b", "#ff9e53", "#ffe993"],
    stars: 1, moon: 1, gouache: ["#f5c0bb12", "#686a9d18"], cloud: DUSK_CLOUD,
  },
  night: {
    gradient: ["#080824", "#111057", "#25237b", "#393990", "#685ab4"],
    stars: 1, moon: 1, gouache: ["#7f95d812", "#05081c1c"],
    cloud: {
      lobes: ["#2c3266", "#3d4479", "#56598c"],
      belly: ["#474d82", "#525790", "#6d70a3"],
      flecks: ["#4b5086", "#62669a"],
    },
  },
  dawn: {
    gradient: ["#38249c", "#8d63ce", "#f28eab", "#ffab6c", "#fff098"],
    stars: 0.3, moon: 0.5, gouache: ["#ffd0c214", "#7d80c018"],
    sun: { x: 296, y: 92, r: 15, core: "#ffe2a8", lit: "#fff4d6", glow: "#ffb98a", reach: 110 },
    cloud: {
      lobes: ["#c391b6", "#eeb2bd", "#ffdcc6"],
      belly: ["#f4bcc0", "#ffcfc2", "#ffecd6"],
      flecks: ["#f6cdc6", "#ffe6d0"],
    },
  },
  day: {
    gradient: ["#1956c6", "#167fed", "#49c2fc", "#99e3ff", "#fff6bd"],
    stars: 0, moon: 0.28, gouache: ["#ffffff16", "#6aa2dc18"],
    sun: { x: 232, y: 34, r: 13, core: "#fff3cf", lit: "#ffffff", glow: "#fff1c4", reach: 72 },
    cloud: {
      lobes: ["#719cca", "#b8ecff", "#ffffff"],
      belly: ["#cfdff0", "#ebf3fb", "#ffffff"],
      flecks: ["#e2edf8", "#ffffff"],
    },
  },
};

function paintSun(ctx, { x, y, r, core, lit, glow, reach }) {
  const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, reach);
  halo.addColorStop(0, `${glow}aa`);
  halo.addColorStop(0.35, `${glow}44`);
  halo.addColorStop(1, `${glow}00`);
  ctx.fillStyle = halo;
  ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
  oval(ctx, core, x, y, r, r);
  oval(ctx, lit, x - r * 0.2, y - r * 0.2, r * 0.6, r * 0.6);
}

// Every look draws the same strokes in the same order (a hidden star still
// takes its random numbers), so the mountains after it stay the same.
function paintSky(ctx, look, rand) {
  const grad = ctx.createLinearGradient(0, 0, 0, 205);
  look.gradient.forEach((color, index) => grad.addColorStop(index / 4, color));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.globalAlpha = look.stars;
  for (let i = 0; i < 230; i++) {
    const x = rand(0, WIDTH),
      y = rand(1, 94);
    rect(ctx, i % 4 ? "#a8b5d1" : "#ffedc4", x, y);
    if (i % 21 === 0) {
      rect(ctx, "#cfd6e5", x - 2, y, 5);
      rect(ctx, "#fff2cf", x, y - 2, 1, 5);
    }
  }
  ctx.globalAlpha = 1;
  // Thin gouache across the sky catches the last light in broad, imperfect strokes.
  for (let i = 0; i < 370; i++) {
    const x = rand(-60, WIDTH),
      y = rand(0, 151);
    brush(
      ctx,
      look.gouache[i % 3 ? 0 : 1],
      x,
      y,
      rand(15, 112),
      rand(-3, 4),
      rand(0.7, 4),
      rand(-4, 4),
    );
  }
  if (look.sun) paintSun(ctx, look.sun);
  // By day the moon (and its hare) hangs pale in the blue.
  ctx.globalAlpha = look.moon;
  const halo = ctx.createRadialGradient(369, 78, 18, 369, 78, 49);
  halo.addColorStop(0, "#ffcead8c");
  halo.addColorStop(1, "#ffcfb000");
  ctx.fillStyle = halo;
  ctx.fillRect(319, 28, 100, 100);
  const moon = new Path2D(
    "M369 51 C381 50 393 61 395 73 Q399 88 386 99 C378 108 359 106 351 99 Q338 88 343 71 Q348 54 365 51Z",
  );
  ctx.fillStyle = "#ffe5be";
  ctx.fill(moon);
  ctx.save();
  ctx.clip(moon);
  for (let i = 0; i < 90; i++) {
    brush(
      ctx,
      i % 3 ? "#e7c39d55" : "#fff4d38c",
      rand(339, 397),
      rand(51, 105),
      rand(2, 12),
      rand(-2, 3),
      rand(1, 4),
      1,
    );
  }
  moonHare(ctx);
  ctx.restore();
  paintYoungMoon(ctx);
  ctx.globalAlpha = 1;
  for (const [x, y, s] of [
    [-18, 88, 14],
    [120, 102, 8],
    [306, 112, 11],
    [383, 90, 5],
    [490, 68, 13],
    [682, 99, 9],
    [841, 78, 18],
  ])
    cloud(ctx, x, y, s, rand, look.cloud);
}

// The ridges and the sky river, on their own transparent layer, continuing
// the sky's random stream.
function paintMountains(ctx, rand) {
  ridge(
    ctx,
    [
      [0, 169],
      [43, 145],
      [72, 150],
      [111, 126],
      [139, 134],
      [170, 119],
      [197, 95],
      [206, 95],
      [218, 84],
      [224, 87],
      [232, 83],
      [244, 99],
      [280, 115],
      [315, 152],
      [362, 139],
      [406, 114],
      [428, 110],
      [455, 95],
      [470, 94],
      [483, 108],
      [515, 115],
      [542, 140],
      [600, 123],
      [663, 91],
      [687, 99],
      [708, 88],
      [773, 149],
      [890, 118],
      [953, 126],
      [1080, 107],
    ],
    "#867ba4",
    "#c39ab2",
    "#d3a9b5",
    rand,
  );
  paintSkyRiver(ctx);
  cloud(ctx, riverX(1) - 20, skyRiver.top + 3, 7, randomSeed(7719));
  ridge(
    ctx,
    [
      [0, 158],
      [35, 145],
      [87, 177],
      [138, 164],
      [174, 145],
      [206, 165],
      [241, 152],
      [281, 166],
      [329, 149],
      [360, 126],
      [375, 124],
      [393, 115],
      [404, 129],
      [421, 136],
      [449, 166],
      [493, 174],
      [524, 150],
      [538, 143],
      [549, 145],
      [581, 119],
      [608, 125],
      [638, 148],
      [715, 178],
      [787, 143],
      [830, 155],
      [916, 123],
      [971, 147],
      [1080, 151],
    ],
    "#606d95",
    "#a18cad",
    "#b29ab7",
    rand,
  );
}

// The foothills' tops: a slow swell and a rougher edge from value noise, so
// they roll irregularly instead of repeating like a wave.
function foothillLine(seed, base, swell, rough) {
  const rand = randomSeed(seed);
  const knots = (period) => {
    const k = Array.from({ length: Math.ceil(WIDTH / period) + 3 }, () => rand());
    return (x) => {
      const i = Math.floor(x / period);
      const f = x / period - i;
      const s = f * f * (3 - 2 * f);
      return k[i] + (k[i + 1] - k[i]) * s;
    };
  };
  const big = knots(105);
  const small = knots(34);
  return (x) => Math.round(base + (big(Math.max(0, x)) - 0.5) * swell * 2 + (small(Math.max(0, x)) - 0.5) * rough * 2);
}

// Small plantings, terraces and windows give scale to the far side of the valley.
function drawFoothills(ctx) {
  const rand = randomSeed(8573);
  const tops = [foothillLine(8591, 171, 24, 5), foothillLine(8593, 197, 19, 4)];
  for (let layer = 0; layer < 2; layer++) {
    const colors = layer ? ["#486b75", "#335d66", "#587c80"] : ["#78889a", "#718299", "#85949f"];
    const rim = layer ? "#6f9090" : "#97a5b0";
    const top = tops[layer];
    for (let x = 0; x < WIDTH; x += 2) {
      const y = top(x);
      rect(ctx, colors[0], x, y, 3, HEIGHT - y);
      // The crest catches the sky's light where it turns toward the west.
      if (top(x + 4) >= y) rect(ctx, rim, x, y, 2, 1);
      const rise = rand(3, 8);
      polygon(ctx, colors[1], [x - 3, y + 3, x, y - rise, x + 3, y + 3]);
      if (x % 6 === 0) rect(ctx, colors[2], x - 1, y - rise + 2, 2, 3);
      if (x % 24 === 0) {
        rect(ctx, colors[2], x, y + 9, rand(6, 19));
        rect(ctx, colors[1], x - 4, y + 12, 17);
      }
    }
    // Shadowed hollows under each crest, and terraces stepping down.
    for (let x = 0; x < WIDTH; x += 2) {
      const y = top(x);
      if (top(x - 6) < y - 2) {
        ctx.globalAlpha = 0.35;
        rect(ctx, colors[1], x, y + 4, 2, 12);
        ctx.globalAlpha = 1;
      }
      if (layer && x % 40 < 22) rect(ctx, "#557a7c", x, y + 22 + Math.round(Math.sin(x / 40) * 2), 2, 1);
    }
  }
  const floor = tops[1];
  for (let i = 0; i < 350; i++) {
    const x = rand(0, WIDTH);
    const y = floor(x) + rand(6, 49),
      w = rand(2, 7);
    line(ctx, i % 3 ? "#52767a" : "#3e626b", x, y, x + w, y - rand(0, 2));
  }
  // Orchards in rows on the near slope.
  for (let i = 0; i < 40; i++) {
    const x = rand(0, WIDTH);
    const y = floor(x) + rand(14, 40);
    for (let k = 0; k < 4; k++) {
      oval(ctx, "#3a5c60", x + k * 5, y + 1, 2, 1.5);
      rect(ctx, "#62888a", x + k * 5 - 1, y - 1, 1, 1);
    }
  }
  for (let i = 0; i < 62; i++) {
    const x = rand(0, WIDTH),
      y = floor(x) + 8 + rand(0, 9);
    rect(ctx, "#9a9390", x, y, 5, 4);
    polygon(ctx, "#786274", [x - 1, y, x + 2, y - 3, x + 6, y]);
    rect(ctx, "#ffc88a", x + 1, y + 1);
  }
}

// A river fish in the sky. Fin rays, individual scales and trailing whiskers
// share one local coordinate system, so the body and fins can move separately.
export function fishSprite() {
  return surface(102, 51, (ctx) => {
    polygon(ctx, "#72a4b1", [16, 27, 0, 11, 4, 23, 1, 34, 9, 31, 18, 29]);
    polygon(ctx, "#f5c6aa", [0, 11, 8, 18, 17, 25, 14, 26, 4, 20]);
    polygon(ctx, "#829eb6", [28, 20, 40, 7, 47, 4, 45, 10, 57, 9, 65, 13, 70, 19]);
    for (let i = 0; i < 8; i++) line(ctx, "#c6bfca", 33 + i * 4, 19, 42 + i * 3, 10 + (i % 3));
    polygon(
      ctx,
      "#517f9e",
      [
        14, 26, 27, 21, 43, 15, 66, 14, 82, 17, 95, 22, 98, 25, 92, 29, 82, 32, 67, 34, 48, 34, 30, 30, 20,
        29,
      ],
    );
    polygon(
      ctx,
      "#88c5ca",
      [15, 25, 33, 20, 48, 16, 67, 15, 81, 18, 94, 23, 88, 23, 77, 21, 60, 22, 39, 24, 24, 27],
    );
    polygon(ctx, "#ebc9b0", [36, 28, 55, 29, 74, 27, 94, 24, 92, 28, 77, 32, 57, 33, 45, 31]);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 12; i++) {
        const x = 30 + i * 4 + (row % 2) * 2,
          y = 21 + row * 3 - Math.sin((i / 11) * Math.PI) * 4;
        rect(ctx, row === 0 ? "#ffe5b3" : "#b3c3c7", x, y, 2);
        rect(ctx, "#7e9db1", x + 2, y + 1);
      }
    }
    polygon(ctx, "#bbc3ce", [68, 26, 61, 34, 45, 45, 47, 39, 54, 31]);
    line(ctx, "#f9ddc1", 66, 27, 45, 44);
    line(ctx, "#ebd6c7", 62, 30, 51, 39);
    line(ctx, "#c1aaba", 77, 21, 75, 27);
    rect(ctx, "#ffe7ba", 84, 20, 4, 3);
    rect(ctx, "#514c70", 86, 21, 2, 2);
    rect(ctx, "#ffe9d1", 86, 20);
    line(ctx, "#f6d6bb", 90, 26, 101, 30);
    line(ctx, "#d5bfcb", 90, 27, 98, 33);
  });
}

const DUSK = { from: "dusk", to: "dusk", mix: 0 };

export function createSky() {
  let mountains = null;
  const mountainLayer = () => mountains ||= surface(WIDTH, HEIGHT, (ctx) => {
    const rand = randomSeed(6377);
    // Replay the sky's strokes on a 1-pixel scratch canvas to reach the
    // same point in the random stream the ridges have always started from.
    const scratch = document.createElement("canvas");
    scratch.width = scratch.height = 1;
    paintSky(scratch.getContext("2d"), SKY_LOOKS.dusk, rand);
    paintMountains(ctx, rand);
  });
  // Kept only for the rows that can ever show above the foothills.
  const distance = daylightLayers((phase) => band(WIDTH, 0, 250, (ctx) => {
    paintSky(ctx, SKY_LOOKS[phase], randomSeed(6377));
    blit(ctx, graded(mountainLayer(), MOUNTAIN_GRADES[phase]), 0, 0);
  }));
  const plainHills = band(WIDTH, 130, 256, drawFoothills);
  const hills = daylightLayers((phase) => graded(plainHills, GROUND_GRADES[phase]));
  const hillRim = daylightLayers((phase) => edgeLight(graded(plainHills, GROUND_GRADES[phase]),
    { ...VILLAGE_RIMS[phase], strength: VILLAGE_RIMS[phase].strength * 0.8, from: 140, to: 250 }));
  const fish = fishSprite();
  const islets = createIslets();
  const eagle = createEagle();
  return (ctx, camera, t, look = DUSK) => {
    drawDaylit(ctx, distance, look, -Math.round(camera * 0.16), 0);
    drawSkyRiver(ctx, -Math.round(camera * 0.16), t);
    // Keep the lead fish in view as the courtyard opens on a portrait screen.
    const portraitOffset = Math.max(0, 320 - viewW(ctx)) * 0.44;
    const drift = Math.sin(t / 27) * 63 - portraitOffset;
    for (const [x, y, scale] of [
      [267, 59, 1.4],
      [167, 73, 0.47],
      [145, 66, 0.29],
      [758, 76, 0.6],
    ]) {
      const fx = x + drift - camera * 0.29;
      const fy = y + Math.sin(t / 3.7 + x) * 3;
      ctx.save();
      ctx.globalAlpha = 0.93;
      ctx.translate(Math.round(fx), Math.round(fy));
      ctx.scale(scale, scale);
      const fr = fish.res || 1;
      for (let sx = 0; sx < fish.w; sx += 3) {
        const tailBend = (1 - sx / fish.w) ** 2;
        const offset = Math.round(Math.sin(t * 2.2 + sx / 21) * tailBend * 4);
        const w = Math.min(3, fish.w - sx);
        ctx.drawImage(fish, sx * fr, 0, w * fr, fish.height, sx - 50, offset - 25, w, fish.h);
      }
      for (let i = 0; i < 11; i++) {
        const phase = t * 0.48 + i * 0.61;
        rect(ctx, "#fce4bd", -41 - i * 4, 4 + Math.sin(phase) * 3, i % 3 === 0 ? 2 : 1);
      }
      ctx.restore();
    }
    // The eagle circles the valley, shedding gold dust and, now and then,
    // a feather that becomes a marigold petal on the way down.
    const here = eagleAt(t),
      ahead = eagleAt(t + 0.25);
    const dir = ahead.x >= here.x ? 1 : -1;
    const bank = Math.max(-0.14, Math.min(0.14, (ahead.y - here.y) * 0.05 * dir));
    for (let k = 1; k <= 14; k++) {
      const p = eagleAt(t - k * 0.14);
      ctx.globalAlpha = (1 - k / 14) * 0.75;
      rect(ctx, k % 3 ? "#ffd77a" : "#8ff7e6", p.x - camera * 0.3 - dir * 6, p.y + 2 + Math.sin(k * 1.7 + t) * 2.5, 1, 1);
    }
    ctx.globalAlpha = 1;
    eagle(ctx, here.x - camera * 0.3, here.y, t, dir, bank);
    const dropped = Math.floor(t / 13) * 13,
      age = t - dropped;
    const from = eagleAt(dropped);
    drawFallingFeather(ctx, from.x - camera * 0.3 + Math.sin(age * 1.4) * 7 + age * 3, from.y + 4 + age * 9, age);
    islets(ctx, camera, t);
    drawDaylit(ctx, hills, look, -Math.round(camera * 0.48), 0);
    drawDaylit(ctx, hillRim, look, -Math.round(camera * 0.48), 0);
  };
}
