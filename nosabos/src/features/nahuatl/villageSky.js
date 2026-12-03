import { brush, line, oval, polygon, randomSeed, rect, surface } from "./pixelArt.js";

import { moonHare } from "./villageVisitors.js";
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

function cloud(ctx, x, y, size, rand) {
  const lobes = Array.from({ length: 10 }, (_, i) => ({
    x: x + i * size * 0.55,
    y: y - Math.sin((i * Math.PI) / 9) * size * 0.6,
    r: rand(0.6, 1.25) * size,
  }));
  for (const [dy, color] of [
    [4, "#bd8aa9"],
    [0, "#e9b2ac"],
    [-3, "#ffd8ae"],
  ]) {
    for (const lobe of lobes) {
      oval(ctx, color, lobe.x, lobe.y + dy, lobe.r * 1.18, lobe.r * 0.53);
    }
  }
  for (const [index, lobe] of lobes.entries()) {
    const r = lobe.r,
      level = lobe.y + size * 0.1 + Math.sin(index * 2) * 2;
    oval(ctx, "#f2b4a3", lobe.x, level, r * 0.9, r * 0.27);
    oval(ctx, "#facaac", lobe.x - r * 0.22, level - 2, r * 0.74, r * 0.22);
    if (index % 2 === 0) oval(ctx, "#ffe4bc", lobe.x - r * 0.38, level - 4, r * 0.46, r * 0.19);
  }
  for (let i = 0; i < 26; i++) {
    rect(
      ctx,
      i % 3 ? "#f2c7b4" : "#ffdfbc",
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

function drawDistance(ctx) {
  const rand = randomSeed(6377);
  const grad = ctx.createLinearGradient(0, 0, 0, 205);
  for (const [stop, color] of [
    [0, "#213579"],
    [0.25, "#5963a6"],
    [0.5, "#c28faf"],
    [0.75, "#ffb499"],
    [1, "#ffd99f"],
  ])
    grad.addColorStop(stop, color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (let i = 0; i < 230; i++) {
    const x = rand(0, WIDTH),
      y = rand(1, 94);
    rect(ctx, i % 4 ? "#a8b5d1" : "#ffedc4", x, y);
    if (i % 21 === 0) {
      rect(ctx, "#cfd6e5", x - 2, y, 5);
      rect(ctx, "#fff2cf", x, y - 2, 1, 5);
    }
  }
  // Thin gouache across the sky catches the last light in broad, imperfect strokes.
  for (let i = 0; i < 370; i++) {
    const x = rand(-60, WIDTH),
      y = rand(0, 151);
    brush(
      ctx,
      i % 3 ? "#f5c0bb12" : "#686a9d18",
      x,
      y,
      rand(15, 112),
      rand(-3, 4),
      rand(0.7, 4),
      rand(-4, 4),
    );
  }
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
  for (const [x, y, s] of [
    [-18, 88, 14],
    [120, 102, 8],
    [306, 112, 11],
    [383, 90, 5],
    [490, 68, 13],
    [682, 99, 9],
    [841, 78, 18],
  ])
    cloud(ctx, x, y, s, rand);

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

// Small plantings, terraces and windows give scale to the far side of the valley.
function drawFoothills(ctx) {
  const rand = randomSeed(8573);
  for (let layer = 0; layer < 2; layer++) {
    const colors = layer ? ["#486b75", "#335d66", "#587c80"] : ["#78889a", "#718299", "#85949f"];
    const base = layer ? 197 : 171;
    for (let x = 0; x < WIDTH; x += 2) {
      const y = base + Math.sin(x / 53 + layer * 3) * 15 + Math.cos(x / 19) * 5;
      rect(ctx, colors[0], x, y, 3, HEIGHT - y);
      const rise = rand(3, 8);
      polygon(ctx, colors[1], [x - 3, y + 3, x, y - rise, x + 3, y + 3]);
      if (x % 6 === 0) rect(ctx, colors[2], x - 1, y - rise + 2, 2, 3);
      if (x % 24 === 0) {
        rect(ctx, colors[2], x, y + 9, rand(6, 19));
        rect(ctx, colors[1], x - 4, y + 12, 17);
      }
    }
  }
  for (let i = 0; i < 350; i++) {
    const x = rand(0, WIDTH);
    const floor = 197 + Math.sin(x / 53 + 3) * 15 + Math.cos(x / 19) * 5;
    const y = floor + rand(6, 49),
      w = rand(2, 7);
    line(ctx, i % 3 ? "#52767a" : "#3e626b", x, y, x + w, y - rand(0, 2));
  }
  for (let i = 0; i < 62; i++) {
    const x = rand(0, WIDTH),
      y = 205 + Math.sin(x / 53 + 3) * 12 + rand(0, 9);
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

export function createSky() {
  const distance = surface(WIDTH, HEIGHT, drawDistance);
  const hills = surface(WIDTH, HEIGHT, drawFoothills);
  const fish = fishSprite();
  const islets = createIslets();
  const eagle = createEagle();
  return (ctx, camera, t) => {
    ctx.drawImage(distance, -Math.round(camera * 0.16), 0);
    drawSkyRiver(ctx, -Math.round(camera * 0.16), t);
    // Keep the lead fish in view as the courtyard opens on a portrait screen.
    const portraitOffset = Math.max(0, 320 - ctx.canvas.width) * 0.44;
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
      for (let sx = 0; sx < fish.width; sx += 3) {
        const tailBend = (1 - sx / fish.width) ** 2;
        const offset = Math.round(Math.sin(t * 2.2 + sx / 21) * tailBend * 4);
        const w = Math.min(3, fish.width - sx);
        ctx.drawImage(fish, sx, 0, w, fish.height, sx - 50, offset - 25, w, fish.height);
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
    ctx.drawImage(hills, -Math.round(camera * 0.48), 0);
  };
}
