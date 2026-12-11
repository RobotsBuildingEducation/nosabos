import { bakeSmooth, band, blit, randomSeed, surface, viewW } from "./pixelArt.js";
import { GROUND_GRADES, MOUNTAIN_GRADES, graded, gradedLayer } from "./villageDaylight.js";
import { SKY_LOOKS } from "./villageSky.js";
import { moonHare } from "./villageVisitors.js";
import { createEagle, createIslets, drawFallingFeather, eagleAt, paintYoungMoon, riverX, skyRiver } from "./villageMagic.js";
import { celFill, clamp, curveThrough, disc, frac, glow, paintRange, rgba, snap, tau, vgrad } from "./smoothArt.js";

// The village's sky, mountains and foothills, painted smooth: the same
// looks for each time of day (villageSky.js keeps the palettes), soft
// clouds, a glowing sun and moon, the sky river, and the sky's travellers
// (the fish, the eagle, the drifting islets) baked at the screen's detail.

const W = 1080;
// The finest the sky (soft, so it needs less) and the hills are baked.
const SKY_RES = 2.5;
const HILL_RES = 3;
const CLOUDS = [[-18, 88, 14], [120, 102, 8], [306, 112, 11], [383, 90, 5], [490, 68, 13], [682, 99, 9], [841, 78, 18]];
const MOON = new Path2D("M369 51 C381 50 393 61 395 73 Q399 88 386 99 C378 108 359 106 351 99 Q338 88 343 71 Q348 54 365 51Z");
const hex = (color) => color.slice(0, 7);

// A cloud of overlapping lobes along a low arch: a shadowed underside, a
// lit top, and warm bellies, with soft edges.
function softCloud(ctx, x, y, size, palette, rand, res) {
  const lobes = Array.from({ length: 10 }, (_, i) => ({
    x: x + i * size * 0.55, y: y - Math.sin((i * Math.PI) / 9) * size * 0.6, r: rand(0.6, 1.25) * size,
  }));
  ctx.save();
  for (const [dy, color, blur] of [[4, palette.lobes[0], 0.5], [0, palette.lobes[1], 0.35], [-3, palette.lobes[2], 0.25]]) {
    ctx.shadowColor = color;
    ctx.shadowBlur = size * blur * res;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const lobe of lobes) {
      ctx.moveTo(lobe.x + lobe.r * 1.18, lobe.y + dy);
      ctx.ellipse(lobe.x, lobe.y + dy, lobe.r * 1.18, lobe.r * 0.53, 0, 0, tau);
    }
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  for (const [index, lobe] of lobes.entries()) {
    const r = lobe.r, level = lobe.y + size * 0.1 + Math.sin(index * 2) * 2;
    disc(ctx, rgba(palette.belly[0], 0.8), lobe.x, level, r * 0.9, r * 0.27);
    disc(ctx, rgba(palette.belly[1], 0.8), lobe.x - r * 0.22, level - 2, r * 0.74, r * 0.22);
    if (index % 2 === 0) disc(ctx, rgba(palette.belly[2], 0.85), lobe.x - r * 0.38, level - 4, r * 0.46, r * 0.19);
  }
  ctx.restore();
}

function paintSky(ctx, look, res) {
  const rand = randomSeed(6377);
  ctx.fillStyle = vgrad(ctx, 0, 205, look.gradient.map((color, i) => [i / 4, color]));
  ctx.fillRect(0, 0, W, 250);
  // Broad soft washes of the last (or first) light.
  for (let i = 0; i < 30; i++) {
    glow(ctx, rand(-60, W + 60), rand(0, 150), rand(60, 170), hex(look.gouache[i % 3 ? 0 : 1]), 0.5, rand(10, 28));
  }
  if (look.stars > 0) {
    for (let i = 0; i < 260; i++) {
      const x = rand(0, W), y = rand(1, 110);
      const big = i % 21 === 0;
      const color = i % 4 ? "#c8d2ea" : "#ffedc4";
      const alpha = look.stars * rand(0.4, 1) * (1 - y / 140);
      if (big) {
        glow(ctx, x, y, 5, color, 0.45 * alpha);
        ctx.strokeStyle = rgba("#fff2cf", 0.5 * alpha);
        ctx.lineWidth = 0.25;
        ctx.beginPath();
        ctx.moveTo(x - 2.4, y);
        ctx.lineTo(x + 2.4, y);
        ctx.moveTo(x, y - 2.4);
        ctx.lineTo(x, y + 2.4);
        ctx.stroke();
      }
      disc(ctx, rgba(color, alpha), x, y, big ? 0.55 : rand(0.18, 0.4));
    }
  }
  if (look.sun) {
    const { x, y, r, core, lit, glow: halo, reach } = look.sun;
    glow(ctx, x, y, reach * 1.4, halo, 0.5);
    glow(ctx, x, y, reach * 0.55, halo, 0.6);
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, lit);
    g.addColorStop(0.7, core);
    g.addColorStop(1, core);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
  }
  // The moon (and its hare), pale by day.
  if (look.moon > 0) {
    ctx.globalAlpha = look.moon;
    glow(ctx, 369, 78, 52, "#ffcead", 0.5);
    const face = ctx.createRadialGradient(360, 70, 4, 369, 78, 28);
    face.addColorStop(0, "#fff3dc");
    face.addColorStop(1, "#f2cfa6");
    ctx.fillStyle = face;
    ctx.fill(MOON);
    ctx.save();
    ctx.clip(MOON);
    for (const [mx, my, mr] of [[378, 66, 7], [361, 92, 6], [385, 88, 4], [356, 70, 4]]) glow(ctx, mx, my, mr, "#d9b08c", 0.35);
    moonHare(ctx);
    ctx.restore();
    paintYoungMoon(ctx);
    ctx.globalAlpha = 1;
  }
  for (const [x, y, size] of CLOUDS) softCloud(ctx, x, y, size, look.cloud, rand, res);
}

// The river that leaves the highest summit and runs up into a cloud.
function paintSkyRiver(ctx, res) {
  const { base, top } = skyRiver;
  const span = base - top;
  const width = (s) => 5.4 - s * 2.6 + Math.max(0, s - 0.78) * 14;
  const left = [], right = [], middle = new Path2D();
  for (let k = 0; k <= 48; k++) {
    const s = k / 48, y = base - s * span, x = riverX(s), w = width(s) / 2;
    left.push([x - w, y]);
    right.push([x + w, y]);
    if (k === 0) middle.moveTo(x, y);
    else middle.lineTo(x, y);
  }
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (const [w, a] of [[14, 0.05], [8, 0.08]]) {
    ctx.strokeStyle = rgba("#d4efe9", a);
    ctx.lineWidth = w;
    ctx.stroke(middle);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.beginPath();
  ctx.moveTo(...left[0]);
  for (const p of left) ctx.lineTo(...p);
  for (const p of right.slice().reverse()) ctx.lineTo(...p);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, top, base, [[0, rgba("#a7d2d9", 0.2)], [0.25, rgba("#a7d2d9", 0.85)], [1, "#93bfd2"]]);
  ctx.fill();
  ctx.strokeStyle = rgba("#6f93b6", 0.7);
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.strokeStyle = rgba("#effcf6", 0.75);
  ctx.lineWidth = 0.6;
  ctx.save();
  ctx.translate(-0.6, 0);
  ctx.stroke(middle);
  ctx.restore();
  // Spray where it leaves the summit.
  glow(ctx, skyRiver.x, base + 1, 9, "#dff6ef", 0.6, 3);
  for (const [dx, dy] of [[-5, -2], [-6, 0], [5, -1], [6, 1], [-3, -4], [4, -4]]) disc(ctx, "#effcf6", skyRiver.x + dx, base + dy, 0.45);
  softCloud(ctx, riverX(1) - 20, top + 3, 7, SKY_LOOKS.dusk.cloud, randomSeed(7719), res);
}

function paintMountains(ctx, res) {
  paintRange(ctx, [
    [0, 169], [43, 145], [72, 150], [111, 126], [139, 134], [170, 119], [197, 95], [206, 95], [218, 84], [224, 87],
    [232, 83], [244, 99], [280, 115], [315, 152], [362, 139], [406, 114], [428, 110], [455, 95], [470, 94], [483, 108],
    [515, 115], [542, 140], [600, 123], [663, 91], [687, 99], [708, 88], [773, 149], [890, 118], [953, 126], [1080, 107],
  ], {
    seed: 6411, bottom: 250, rough: 2.2, body: "#8c80aa", foot: "#a493b4", shade: "#5d5384", shadeAlpha: 0.4,
    rim: "#ffd6cc", rimAlpha: 0.55, fog: "#d2adbf", haze: 0.55, snow: 98,
  });
  paintSkyRiver(ctx, res);
  paintRange(ctx, [
    [0, 158], [35, 145], [87, 177], [138, 164], [174, 145], [206, 165], [241, 152], [281, 166], [329, 149], [360, 126],
    [375, 124], [393, 115], [404, 129], [421, 136], [449, 166], [493, 174], [524, 150], [538, 143], [549, 145], [581, 119],
    [608, 125], [638, 148], [715, 178], [787, 143], [830, 155], [916, 123], [971, 147], [1080, 151],
  ], {
    seed: 6427, bottom: 250, rough: 2, body: "#65719a", foot: "#7d8aa8", shade: "#414a75", shadeAlpha: 0.36,
    rim: "#e9c2cc", rimAlpha: 0.45, fog: "#a3a6c0", haze: 0.5,
  });
}

// The foothills' tops: a slow swell and a rougher edge from value noise.
function foothillTop(seed, base, swell, rough) {
  const rand = randomSeed(seed);
  const knots = (period) => {
    const k = Array.from({ length: Math.ceil(W / period) + 3 }, () => rand());
    return (x) => {
      const i = Math.floor(x / period), f = x / period - i, s = f * f * (3 - 2 * f);
      return k[i] + (k[i + 1] - k[i]) * s;
    };
  };
  const big = knots(105), small = knots(34);
  return (x) => base + (big(Math.max(0, x)) - 0.5) * swell * 2 + (small(Math.max(0, x)) - 0.5) * rough * 2;
}

// The far side of the valley: two folds of hills with trees along their
// crests, terraces, orchards, fields and small houses with lit windows.
function paintFoothills(ctx) {
  const rand = randomSeed(8573);
  const tops = [foothillTop(8591, 171, 24, 5), foothillTop(8593, 197, 19, 4)];
  const looks = [
    { body: "#7d8da0", foot: "#718297", tree: "#6c7d93", lit: "#a9b6c2" },
    { body: "#4d707a", foot: "#375e68", tree: "#335a64", lit: "#79a09a" },
  ];
  for (let layer = 0; layer < 2; layer++) {
    const top = tops[layer], c = looks[layer];
    ctx.beginPath();
    ctx.moveTo(-2, 256);
    for (let x = -2; x <= W + 2; x += 2) ctx.lineTo(x, top(x));
    ctx.lineTo(W + 2, 256);
    ctx.closePath();
    ctx.fillStyle = vgrad(ctx, 150 + layer * 26, 256, [[0, c.body], [1, c.foot]]);
    ctx.fill();
    // Trees along the crest, lit on their western side.
    for (let x = -2; x < W + 2; x += rand(2.2, 4.2)) {
      const y = top(x) + 1.6, h = rand(3, 8.5), w = rand(1.3, 2.5);
      disc(ctx, c.tree, x, y - h / 2, w, h / 2 + 0.5);
      disc(ctx, rgba(c.lit, 0.5), x - w * 0.35, y - h / 2 - 0.3, w * 0.42, h * 0.38);
    }
    // Shadowed hollows under the crest where it dips.
    for (let x = 0; x < W; x += 6) {
      if (top(x - 6) < top(x) - 2) glow(ctx, x, top(x) + 9, 10, layer ? "#2a4a55" : "#5e6d84", 0.35, 6);
    }
    if (layer) {
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = rgba(c.lit, 0.22);
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 4) {
          const y = top(x) + 22 + k * 9 + Math.sin(x / 40 + k) * 2;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else {
      // Mist between the two folds.
      ctx.fillStyle = vgrad(ctx, 168, 214, [[0, rgba("#c9b8c8", 0)], [0.6, rgba("#c9b8c8", 0.28)], [1, rgba("#c9b8c8", 0)]]);
      ctx.fillRect(0, 168, W, 46);
    }
  }
  const floor = tops[1];
  for (let i = 0; i < 300; i++) {
    const x = rand(0, W), y = floor(x) + rand(6, 52), w = rand(2, 8);
    ctx.strokeStyle = rgba(i % 3 ? "#5c8284" : "#3e626b", 0.6);
    ctx.lineWidth = rand(0.4, 0.9);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y - rand(0, 1.5));
    ctx.stroke();
  }
  for (let i = 0; i < 40; i++) {
    const x = rand(0, W), y = floor(x) + rand(14, 42);
    for (let k = 0; k < 4; k++) {
      disc(ctx, "#355860", x + k * 5, y + 1, 2.1, 1.6);
      disc(ctx, rgba("#6f9694", 0.7), x + k * 5 - 0.6, y + 0.2, 1, 0.6);
    }
  }
  for (let i = 0; i < 62; i++) {
    const x = rand(0, W), y = floor(x) + 8 + rand(0, 9);
    ctx.fillStyle = "#a9a09c";
    ctx.fillRect(x, y, 5, 3.6);
    ctx.fillStyle = "#7a6476";
    ctx.beginPath();
    ctx.moveTo(x - 0.8, y + 0.3);
    ctx.lineTo(x + 2.5, y - 2.6);
    ctx.lineTo(x + 5.8, y + 0.3);
    ctx.closePath();
    ctx.fill();
    glow(ctx, x + 1.6, y + 1.6, 2.6, "#ffc88a", 0.5);
    disc(ctx, "#ffd9a0", x + 1.6, y + 1.6, 0.5);
  }
}

// A river fish of the sky, the shape of the old pixel one (same sprite size,
// same parts), painted smooth: fins with rays, a scaled body shading from a
// blue back to a pale belly, an eye with a glint, trailing whiskers.
function smoothFish(res) {
  const shape = (ctx, fill, pts, round = false) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    if (round) curveThrough(ctx, pts, { closed: true });
    else {
      ctx.moveTo(...pts[0]);
      for (const p of pts) ctx.lineTo(...p);
      ctx.closePath();
    }
    ctx.fill();
  };
  const rays = (ctx, color, from, tips) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    for (const [x, y] of tips) {
      ctx.moveTo(...from);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  };
  return surface(102, 51, (ctx) => {
    shape(ctx, "#6f9fb0", [[17, 27], [1, 10], [5, 23], [1, 35], [10, 31], [19, 29]]);
    rays(ctx, rgba("#cfe6ea", 0.55), [17, 27], [[3, 13], [5, 18], [5, 24], [4, 30], [6, 33]]);
    shape(ctx, rgba("#f5c6aa", 0.8), [[2, 12], [9, 18], [17, 25], [14, 26], [5, 20]]);
    shape(ctx, "#7f9bb5", [[28, 20], [40, 7], [47, 4], [45, 10], [57, 9], [65, 13], [70, 19]]);
    rays(ctx, rgba("#d6d2dc", 0.7), [50, 19], [[40, 8], [44, 7], [48, 9], [53, 10], [58, 11], [63, 14]]);
    const body = [[14, 26], [27, 21], [43, 15.5], [66, 14], [82, 17], [95, 22], [98, 25], [92, 29], [82, 32], [67, 34], [48, 34], [30, 30], [20, 28.5]];
    ctx.save();
    ctx.beginPath();
    curveThrough(ctx, body, { closed: true });
    ctx.fillStyle = celFill(ctx, 54, 14, 53, 34, "#598ca7", "#9cc9c8", "#e3b99c");
    ctx.fill();
    ctx.clip();
    // Rows of scales, catching the light along the back.
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 15; i++) {
        const x = 26 + i * 4.2 + (row % 2) * 2.1, y = 19 + row * 3.4 - Math.sin((i / 14) * Math.PI) * 3.5;
        ctx.strokeStyle = rgba(row === 0 ? "#ffe9c2" : "#d9ecef", row === 0 ? 0.55 : 0.32);
        ctx.lineWidth = 0.35;
        ctx.beginPath();
        ctx.arc(x, y, 1.9, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.fillStyle = vgrad(ctx, 14, 22, [[0, rgba("#bfe6e6", 0.55)], [1, rgba("#bfe6e6", 0)]]);
    ctx.fillRect(14, 14, 86, 8);
    ctx.restore();
    shape(ctx, rgba("#c3c9d4", 0.95), [[68, 26], [61, 34], [45, 45], [47, 39], [54, 31]]);
    rays(ctx, rgba("#fbe2c8", 0.8), [67, 27], [[46, 44], [50, 40], [54, 36]]);
    ctx.strokeStyle = rgba("#2f5470", 0.6);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(78, 18.5);
    ctx.quadraticCurveTo(75.5, 23.5, 77.5, 28.5);
    ctx.stroke();
    disc(ctx, "#ffe7ba", 86.5, 21.5, 2);
    disc(ctx, "#3c3858", 87, 21.6, 1.2);
    disc(ctx, "#fff6e6", 86.4, 21, 0.4);
    ctx.strokeStyle = rgba("#f6d6bb", 0.9);
    ctx.lineWidth = 0.45;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(90, 26);
    ctx.quadraticCurveTo(96, 27, 101, 30);
    ctx.moveTo(90, 27);
    ctx.quadraticCurveTo(94, 29.5, 98, 33);
    ctx.stroke();
  }, res);
}

export function createHeavens() {
  let res = 0;
  let mountains = null;
  let hills = null;
  const skies = new Map();
  let fish = null, eagle = null, islets = null;
  // Painted on first use at the screen's detail, and again only if the
  // screen gets finer.
  function ensure(ctx) {
    const want = clamp(ctx.canvas.res || 2, 2, 4);
    if (hills && want <= res + 0.25) return;
    res = want;
    skies.clear();
    mountains = band(W, 0, 250, (c) => paintMountains(c, Math.min(res, SKY_RES)), Math.min(res, SKY_RES));
    hills = gradedLayer(band(W, 130, 256, paintFoothills, Math.min(res, HILL_RES)), GROUND_GRADES);
    fish = smoothFish(res);
    bakeSmooth(res, () => {
      eagle = createEagle();
      islets = createIslets();
    });
  }
  const skyFor = (phase) => {
    if (!skies.has(phase)) {
      const r = Math.min(res, SKY_RES);
      skies.set(phase, band(W, 0, 250, (c) => {
        paintSky(c, SKY_LOOKS[phase], r);
        blit(c, graded(mountains, MOUNTAIN_GRADES[phase]), 0, 0);
      }, r));
    }
    return skies.get(phase);
  };

  return (ctx, camera, t, look) => {
    ensure(ctx);
    for (const phase of skies.keys()) if (phase !== look.from && phase !== look.to) skies.delete(phase);
    const skyX = -snap(ctx, camera * 0.16);
    blit(ctx, skyFor(look.from), skyX, 0);
    if (look.mix > 0) {
      ctx.globalAlpha = look.mix;
      blit(ctx, skyFor(look.to), skyX, 0);
      ctx.globalAlpha = 1;
    }
    // Light runs up the sky river, and small golden fish swim up with it.
    const { base, top } = skyRiver;
    const span = base - top;
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 16; i++) {
      const s = frac(t * 0.07 + i / 16);
      disc(ctx, rgba("#f6fff9", Math.sin(Math.PI * s) * 0.8), skyX + riverX(s) + ((i % 2) - 0.5) * 1.2, base - s * span, 0.35, 0.9);
    }
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 3; i++) {
      const s = frac(t * 0.022 + i / 3);
      const x = skyX + riverX(s) + Math.sin(t * 9 + i * 2) * 0.4, y = base - s * span;
      ctx.globalAlpha = Math.min(1, Math.sin(Math.PI * s) * 2.5);
      disc(ctx, "#f2c58e", x, y + 1.2, 0.55, 1.4);
      disc(ctx, "#fff0c6", x, y + 0.4, 0.35, 0.5);
      disc(ctx, "#d79d6c", x + Math.sin(t * 9 + i * 2) * 0.6, y + 3, 0.8, 0.35);
    }
    ctx.globalAlpha = 1;
    // The river fish fly over the valley, their tails bending.
    const vw = viewW(ctx);
    const portraitOffset = Math.max(0, 320 - vw) * 0.44;
    const drift = Math.sin(t / 27) * 63 - portraitOffset;
    for (const [x, y, scale] of [[267, 59, 1.4], [167, 73, 0.47], [145, 66, 0.29], [758, 76, 0.6]]) {
      const fx = snap(ctx, x + drift - camera * 0.29);
      if (fx + 70 * scale < -10 || fx - 95 * scale > vw + 10) continue;
      ctx.save();
      ctx.globalAlpha = 0.95;
      ctx.translate(fx, snap(ctx, y + Math.sin(t / 3.7 + x) * 3));
      ctx.scale(scale, scale);
      const fr = fish.res;
      for (let sx = 0; sx < fish.w; sx += 4) {
        const bend = (1 - sx / fish.w) ** 2;
        const w = Math.min(4, fish.w - sx);
        ctx.drawImage(fish, sx * fr, 0, w * fr, fish.height, sx - 50, Math.sin(t * 2.2 + sx / 21) * bend * 4 - 25, w + 0.1, fish.h);
      }
      for (let i = 0; i < 11; i++) {
        disc(ctx, rgba("#fce4bd", 0.9 - i * 0.06), -41 - i * 4, 4.5 + Math.sin(t * 0.48 + i * 0.61) * 3, i % 3 === 0 ? 0.9 : 0.6);
      }
      ctx.restore();
    }
    // The eagle circles the valley, shedding gold dust and now and then a
    // feather that becomes a marigold petal on the way down.
    const here = eagleAt(t), ahead = eagleAt(t + 0.25);
    const dir = ahead.x >= here.x ? 1 : -1;
    const bank = Math.max(-0.14, Math.min(0.14, (ahead.y - here.y) * 0.05 * dir));
    ctx.globalCompositeOperation = "lighter";
    for (let k = 1; k <= 14; k++) {
      const p = eagleAt(t - k * 0.14);
      disc(ctx, rgba(k % 3 ? "#ffd77a" : "#8ff7e6", (1 - k / 14) * 0.75), p.x - camera * 0.3 - dir * 6, p.y + 2 + Math.sin(k * 1.7 + t) * 2.5, 0.5);
    }
    ctx.globalCompositeOperation = "source-over";
    eagle(ctx, here.x - camera * 0.3, here.y, t, dir, bank);
    const dropped = Math.floor(t / 13) * 13, age = t - dropped;
    const from = eagleAt(dropped);
    drawFallingFeather(ctx, from.x - camera * 0.3 + Math.sin(age * 1.4) * 7 + age * 3, from.y + 4 + age * 9, age);
    islets(ctx, camera, t);
    blit(ctx, hills(look), -snap(ctx, camera * 0.48), 0);
  };
}
