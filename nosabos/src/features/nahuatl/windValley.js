// Itzehecayan, the place of the wind of obsidian.
//
// The far layer: the cold sun low in a pass, the great arch the wind wore
// through framing it, and the wind-cut towers beside it. The walls: long walls of fitted stone the dead
// built across the valley against the wind (the trial's `stones`). The road
// breaks through each one: a tall stretch behind the road runs back into the
// blowing snow, and a low broken stretch in front runs down into the water.
// They are drawn every frame in perspective from the eye at the middle of
// the screen, so they turn as the dog walks past. Snow is packed on their
// windward (east) faces and knives of obsidian are driven into them; snow
// drifts and hangs in cornices in their lee. And the wind itself: streaks,
// snow, tumbling glass, a gust front, snow snaking along the road. It dies in
// the lee of each wall, where the dog shelters.

import { randomSeed, viewH, viewW } from "./pixelArt.js";
import { many } from "./villageDetail.js";
import {
  curveThrough, disc, glow, glowSprite, horizontalCel, mix, rgba, sampleCurve, stamp, verticalCel,
} from "./smoothArt.js";

const tau = Math.PI * 2;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const frac = (v) => v - Math.floor(v);
const hash = (i) => frac(Math.sin(i * 127.1 + 311.7) * 43758.5453);

// ---------------------------------------------------------------- the far layer

// The sun sits low in the pass the arch frames (it moves with the far layer).
export const WIND_SUN = { x: 184, y: 148 };

// How far the far range dips into the pass behind the arch.
export const windSaddle = (x) => 62 * Math.exp(-(((x - WIND_SUN.x) / 46) ** 2));

// The cold sun, its ring of ice and the two sun dogs on the ring, and a
// pillar of light under it. Painted first, behind the range.
export function paintWindSun(ctx) {
  const { x, y } = WIND_SUN;
  glow(ctx, x, y, 80, "#ffffff", 0.5, 64);
  glow(ctx, x, y + 20, 5, "#ffffff", 0.35, 70);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 32 / 34);
  for (const [width, alpha] of [[6, 0.08], [0.8, 0.45]]) {
    ctx.strokeStyle = rgba("#ffffff", alpha);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, tau);
    ctx.stroke();
  }
  ctx.restore();
  for (const side of [-1, 1]) {
    glow(ctx, x + side * 34, y, 6, "#ffffff", 0.75, 4);
    disc(ctx, rgba("#fff4e4", 0.85), x + side * 34, y, 1.6, 1);
  }
  disc(ctx, "#f4f8fb", x, y, 14);
  disc(ctx, "#ffffff", x - 1, y - 1, 11);
}

// The arch: rugged outside, its layers broken back in ledges; smooth
// inside, where the wind polished it. A massive west leg, the span thinning
// to a ribbon, a slim east leg glazed with ice. Clockwise from the west foot.
const ARCH_OUT = [[34, 238], [38, 226], [46, 222], [44, 206], [50, 200], [48, 184], [54, 178], [52, 160], [58, 154], [57, 138],
  [64, 132], [66, 118], [76, 112], [80, 100], [92, 96], [98, 86], [116, 82], [124, 74], [150, 72], [158, 66], [196, 64],
  [204, 70], [228, 72], [234, 80], [250, 84], [256, 96], [264, 104], [266, 124], [262, 140], [266, 164], [270, 190],
  [276, 214], [284, 238]];
const ARCH_IN = [[258, 238], [252, 214], [246, 190], [244, 166], [242, 140], [236, 116], [222, 96], [202, 86], [180, 86],
  [158, 92], [140, 104], [126, 120], [118, 142], [114, 166], [118, 190], [112, 212], [114, 238]];
// Its top, west to east, where the snow lies.
const ARCH_TOP = ARCH_OUT.slice(10, 27);

function archPath(ctx) {
  ctx.beginPath();
  ARCH_OUT.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.lineTo(ARCH_IN[0][0], ARCH_IN[0][1]);
  curveThrough(ctx, ARCH_IN, { move: false });
  ctx.closePath();
}

// The wind-cut towers: [x, height, half width, lean], hazy ones far behind
// first.
const TOWERS = [
  { x: 300, h: 66, w: 8, lean: -2, haze: 0.55 },
  { x: 414, h: 82, w: 9, lean: 2, haze: 0.55 },
  { x: 488, h: 54, w: 7, lean: -1, haze: 0.5 },
  { x: 322, h: 112, w: 12, lean: -4 },
  { x: 358, h: 150, w: 14, lean: -6 },
  { x: 396, h: 92, w: 11, lean: -11, broken: true },
  { x: 438, h: 126, w: 13, lean: -3 },
  { x: 470, h: 72, w: 10, lean: -2 },
];
const TOWER_FOOT = 238;
const capOf = (o) => ({ x: o.x + o.lean, y: TOWER_FOOT - o.h });
// Where snow streams off: the cap of every near tower, and along the
// arch's top.
const PLUMES = [
  ...TOWERS.filter((o) => !o.haze && !o.broken).map((o) => {
    const cap = capOf(o);
    return [cap.x - o.w * 1.3, cap.y - 2, 1];
  }),
  [98, 84, 1], [140, 70, 0.8], [178, 62, 1], [216, 68, 0.8], [252, 82, 1],
];

// A wind-cut tower of layered rock: hard bands stand out, soft ones are
// scoured in, the wind cuts a neck under the hard cap, and the foot flares.
// Lit on the west by the low sun.
function tower(ctx, rand, o) {
  const { x, h, w, lean } = o;
  const fog = o.haze ?? 0;
  const tone = (c) => mix(c, "#b6c6d4", fog);
  // The cap slab's thickness; the shaft reaches up under it.
  const ct = 3 + h * 0.05;
  const shaft = o.broken ? 1 : (h - ct + 1.5) / h;
  // Its layers, foot to top, each a share of the height: hard ones stand
  // out, soft ones are scoured in, with a short slope between.
  const layers = [];
  for (let u = 0; u < 1;) {
    const th = rand(0.07, 0.2);
    layers.push({ from: u, to: Math.min(1, u + th), width: layers.length % 2 ? rand(0.5, 0.66) : rand(0.82, 1) });
    u += th;
  }
  const widthAt = (u) => {
    const i = layers.findIndex((l) => u <= l.to);
    const l = layers[Math.max(0, i)], next = layers[i + 1];
    if (!next || u < l.to - 0.025) return l.width;
    const s = clamp((u - (l.to - 0.025)) / 0.05, 0, 1);
    return l.width + (next.width - l.width) * s * s * (3 - 2 * s);
  };
  const left = [], right = [];
  for (let k = 0; k <= 64; k++) {
    const u = k / 64;
    const y = TOWER_FOOT - u * h * shaft;
    let half = w * 0.86 * widthAt(u) * (1 - u * 0.25);
    if (!o.broken && u > 0.8) half *= 1 - (u - 0.8) * 2.3;
    if (u < 0.14) half *= 1 + (0.14 - u) * 2.6;
    const cx = x + lean * u * u;
    left.push([cx - half + rand(-0.35, 0.35), y]);
    right.push([cx + half + rand(-0.35, 0.35), y]);
  }
  if (o.broken) {
    // Snapped off: a jagged top.
    const [lx, ly] = left.at(-1), [rx, ry] = right.at(-1);
    left.push([lx + (rx - lx) * 0.3, ly - 7], [lx + (rx - lx) * 0.45, ly - 2], [lx + (rx - lx) * 0.62, ly - 9]);
    right.push([rx, ry + 4]);
  }
  const outline = [...left, ...right.slice().reverse()];
  const path = () => {
    ctx.beginPath();
    outline.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
  };
  path();
  ctx.fillStyle = horizontalCel(ctx, x - w * 1.2, x + w * 1.2, [
    [0, tone("#dfe8f0")], [0.16, tone("#94a8bc")], [0.55, tone("#5c7088")], [1, tone("#36465c")]
  ]);
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  // The strata: a dark seam under each hard band, a lit lip on top of it,
  // and snow caught on the lip's west end.
  for (const layer of layers.slice(0, -1)) {
    if (layer.width < 0.7) continue;
    const y = TOWER_FOOT - layer.to * h * shaft;
    const cx = x + lean * layer.to ** 2;
    ctx.strokeStyle = rgba(tone("#26324a"), 0.45);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - w * 1.4, y + 0.8);
    ctx.quadraticCurveTo(cx, y + 1.8, cx + w * 1.4, y + 0.4);
    ctx.stroke();
    ctx.strokeStyle = rgba(tone("#e2eaf0"), 0.4);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(cx - w * 1.4, y - 0.4);
    ctx.quadraticCurveTo(cx, y + 0.6, cx + w * 1.4, y - 0.8);
    ctx.stroke();
    if (!fog) disc(ctx, rgba("#f4f8fb", 0.9), cx - w * 0.55, y - 0.6, w * 0.35, 0.8);
  }
  // Pits the wind has scoured (tafoni), with lit lower lips.
  for (let k = 0; k < Math.round(h / 14); k++) {
    const u = rand(0.15, 0.75), y = TOWER_FOOT - u * h * shaft, cx = x + lean * u * u + rand(-w * 0.5, w * 0.4);
    const r = rand(0.8, 2);
    disc(ctx, rgba(tone("#1e2a3c"), 0.6), cx, y, r, r * 0.75);
    disc(ctx, rgba(tone("#c8d4de"), 0.35), cx + 0.2, y + r * 0.7, r * 0.8, 0.3);
  }
  // Vertical flutes down the shadowed side.
  for (let k = 0; k < 5; k++) {
    const fx = x + rand(0, w * 0.8);
    ctx.strokeStyle = rgba(tone("#26324a"), 0.25);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(fx, TOWER_FOOT - h * rand(0.5, 0.8));
    ctx.quadraticCurveTo(fx + 1, TOWER_FOOT - h * 0.3, fx + rand(-1, 1), TOWER_FOOT);
    ctx.stroke();
  }
  ctx.restore();
  // The low sun along the west edge.
  ctx.strokeStyle = rgba("#ffffff", 0.6 * (1 - fog));
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  left.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke();
  const cap = capOf(o);
  if (!o.broken) {
    // The hard cap slab, wider than the neck under it, snow piled on it and
    // blown out over its west edge.
    const cw = w * 1.45, cy = cap.y + ct;
    ctx.beginPath();
    ctx.moveTo(cap.x - cw, cy);
    ctx.lineTo(cap.x - cw * 0.92, cap.y + 0.6);
    ctx.lineTo(cap.x + cw * 0.9, cap.y);
    ctx.lineTo(cap.x + cw, cy - 0.6);
    ctx.quadraticCurveTo(cap.x, cy + 1.8, cap.x - cw, cy);
    ctx.closePath();
    ctx.fillStyle = verticalCel(ctx, cap.y, cy + 2, [[0, tone("#6a7e96")], [1, tone("#2e3c50")]]);
    ctx.fill();
    disc(ctx, rgba(tone("#dfe8f0"), 0.7), cap.x - cw * 0.8, cap.y + ct * 0.5, 1, ct * 0.4);
    ctx.fillStyle = tone("#f4f8fb");
    ctx.beginPath();
    ctx.moveTo(cap.x - cw - 3, cap.y + 1.4);
    ctx.quadraticCurveTo(cap.x - cw * 0.6, cap.y - 3.4, cap.x, cap.y - 3);
    ctx.quadraticCurveTo(cap.x + cw * 0.7, cap.y - 2.6, cap.x + cw * 0.95, cap.y + 0.2);
    ctx.lineTo(cap.x - cw * 0.9, cap.y + 1);
    ctx.quadraticCurveTo(cap.x - cw - 1, cap.y + 2.8, cap.x - cw - 3, cap.y + 1.4);
    ctx.fill();
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = rgba("#ffffff", (0.5 - k * 0.12) * (1 - fog));
      ctx.lineWidth = 1.6 - k * 0.4;
      ctx.beginPath();
      ctx.moveTo(cap.x - cw * 0.4, cap.y - 2.4 + k);
      ctx.quadraticCurveTo(cap.x - cw - 10 - k * 8, cap.y - 4 - k * 2, cap.x - cw - 26 - k * 14, cap.y + rand(-3, 2));
      ctx.stroke();
    }
  }
}

// The arch, its towers and the light the sun throws through the arch.
// (Also painted small in the ninth level's tier of Itzehecayan.)
export function paintWindArch(ctx, rand) {
  for (const o of TOWERS.filter((t) => t.haze)) tower(ctx, rand, o);
  archPath(ctx);
  ctx.fillStyle = verticalCel(ctx, 64, 238, [[0, "#7a8ea4"], [0.3, "#5a6c84"], [0.75, "#44546a"], [1, "#3a4a60"]]);
  ctx.fill();
  ctx.save();
  archPath(ctx);
  ctx.clip();
  // Layered rock, the layers bending gently, light and dark by turns.
  for (let k = 0; k < 28; k++) {
    const y0 = 62 + k * 6.4 + rand(-1, 1);
    ctx.strokeStyle = rgba(k % 2 ? "#9aaec4" : "#26344a", rand(0.12, 0.26));
    ctx.lineWidth = rand(1.2, 3.4);
    ctx.beginPath();
    for (let x = 40; x <= 300; x += 10) {
      const y = y0 + Math.sin(x / 37 + k * 0.7) * 1.6 + (x - 170) * 0.018;
      ctx[x === 40 ? "moveTo" : "lineTo"](x, y);
    }
    ctx.stroke();
  }
  // Flutes the wind has carved down the legs.
  for (let k = 0; k < 26; k++) {
    const west = k < 16;
    const fx = west ? rand(58, 116) : rand(248, 280);
    const y0 = rand(128, 180);
    ctx.strokeStyle = rgba(k % 2 ? "#a8bacc" : "#22304a", 0.28);
    ctx.lineWidth = rand(0.5, 1.2);
    ctx.beginPath();
    ctx.moveTo(fx, y0);
    ctx.bezierCurveTo(fx + rand(-3, 3), y0 + 30, fx + rand(-4, 4), y0 + 60, fx + rand(-2, 2), 238);
    ctx.stroke();
  }
  // Hollows scoured into the legs, in clusters, each with a lit lower lip.
  for (const [cx, cy, n] of [[80, 190, 8], [88, 160, 6], [66, 214, 5], [96, 122, 4], [256, 176, 4], [254, 144, 3], [262, 212, 3]]) {
    for (let k = 0; k < n; k++) {
      const x = cx + rand(-9, 9), y = cy + rand(-8, 8), r = rand(0.8, 2.6);
      disc(ctx, rgba("#2a3850", 0.45), x, y, r, r * 0.7);
      disc(ctx, rgba("#c8d4de", 0.3), x + 0.3, y + r * 0.6, r * 0.85, 0.35);
    }
  }
  // The ledges' undersides in shadow, their lips catching the light.
  for (let k = 1; k + 1 < ARCH_OUT.length; k++) {
    const [x0, y0] = ARCH_OUT[k], [x1, y1] = ARCH_OUT[k + 1];
    if (Math.abs(y1 - y0) > Math.abs(x1 - x0)) continue;
    ctx.fillStyle = rgba("#22304a", 0.28);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x1 + (x0 < 150 ? 4 : -4), y1 + 9);
    ctx.lineTo(x0 + (x0 < 150 ? 6 : -6), y0 + 9);
    ctx.closePath();
    ctx.fill();
  }
  // Ice glazed on the east leg, where the wind hits it.
  for (let k = 0; k < 16; k++) {
    const y = rand(100, 236);
    ctx.strokeStyle = rgba("#e2eef8", rand(0.2, 0.45));
    ctx.lineWidth = rand(0.5, 1.6);
    ctx.beginPath();
    ctx.moveTo(276 - (y - 100) * 0.02, y);
    ctx.lineTo(264 + rand(-4, 2), y + rand(4, 12));
    ctx.stroke();
  }
  // Backlit: the opening's edge is the brightest; the shade deepens away
  // from it.
  const shade = ctx.createRadialGradient(WIND_SUN.x, WIND_SUN.y, 50, WIND_SUN.x, WIND_SUN.y, 190);
  shade.addColorStop(0, "rgba(232,242,250,0.28)");
  shade.addColorStop(0.45, "rgba(232,242,250,0)");
  shade.addColorStop(1, "rgba(20,30,48,0.3)");
  ctx.fillStyle = shade;
  ctx.fillRect(40, 50, 260, 200);
  ctx.restore();
  // The rim of light around the opening.
  const rim = ctx.createRadialGradient(WIND_SUN.x, WIND_SUN.y, 20, WIND_SUN.x, WIND_SUN.y, 150);
  rim.addColorStop(0, "rgba(255,255,255,1)");
  rim.addColorStop(0.5, "rgba(244,250,255,0.75)");
  rim.addColorStop(1, "rgba(220,234,246,0.2)");
  for (const [width, alpha] of [[5, 0.22], [1.4, 1]]) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = rim;
    ctx.lineWidth = width;
    ctx.beginPath();
    curveThrough(ctx, ARCH_IN);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Icicles hanging from the span, lit through.
  const under = sampleCurve(ARCH_IN, 6).filter(([x]) => x > 124 && x < 238);
  for (let k = 0; k < under.length; k += 2) {
    const [x, y] = under[k];
    const len = rand(3, 13) * (1 - Math.abs(x - 182) / 90);
    if (len < 2) continue;
    ctx.fillStyle = verticalCel(ctx, y, y + len, [[0, "#ffffff"], [1, rgba("#cfe4f4", 0.4)]]);
    ctx.beginPath();
    ctx.moveTo(x - 0.9, y - 0.5);
    ctx.lineTo(x + 0.9, y - 0.5);
    ctx.lineTo(x + 0.2, y + len);
    ctx.closePath();
    ctx.fill();
  }
  // Snow on every ledge of the top, blown out west over each lip, and
  // streaming off.
  const top = ARCH_TOP;
  for (let k = 0; k + 1 < top.length; k++) {
    const [x0, y0] = top[k], [x1, y1] = top[k + 1];
    if (Math.abs(y1 - y0) > Math.abs(x1 - x0)) continue;
    ctx.fillStyle = "#f4f8fb";
    ctx.beginPath();
    ctx.moveTo(x0 - 3, y0 + 1.6);
    ctx.quadraticCurveTo(x0 - 1, y0 - 2.4, x0 + 3, y0 - 2.2);
    ctx.lineTo(x1 - 1, y1 - 2);
    ctx.quadraticCurveTo(x1 + 1, y1 - 0.6, x1, y1 + 1.4);
    ctx.lineTo(x0 + 1, y0 + 1.8);
    ctx.quadraticCurveTo(x0 - 1, y0 + 3.2, x0 - 3, y0 + 1.6);
    ctx.fill();
  }
  for (let k = 0; k < 14; k++) {
    const [x, y] = top[Math.floor(rand(0, top.length))];
    ctx.strokeStyle = rgba("#ffffff", rand(0.2, 0.45));
    ctx.lineWidth = rand(0.8, 2);
    ctx.beginPath();
    ctx.moveTo(x, y - 2);
    ctx.quadraticCurveTo(x - rand(14, 24), y - rand(4, 8), x - rand(30, 60), y + rand(-4, 6));
    ctx.stroke();
  }
  // Snow lying on the ledges of the legs.
  for (const [x, y, w] of [[42, 223, 4], [47, 201, 3], [51, 179, 3], [55, 155, 3], [268, 190, 2], [272, 214, 2]]) {
    disc(ctx, "#eef4f8", x + w * 0.6, y, w, 1.1);
  }
  for (const o of TOWERS.filter((t) => !t.haze)) tower(ctx, rand, o);
  // Light thrown through the arch, toward the valley.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + (k - 1) * 0.36, spread = 0.26;
    const g = ctx.createRadialGradient(WIND_SUN.x, WIND_SUN.y, 16, WIND_SUN.x, WIND_SUN.y, 210);
    g.addColorStop(0, "rgba(255,255,255,0.06)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(WIND_SUN.x, WIND_SUN.y);
    ctx.lineTo(WIND_SUN.x + Math.cos(a - spread) * 220, WIND_SUN.y + Math.sin(a - spread) * 220);
    ctx.lineTo(WIND_SUN.x + Math.cos(a + spread) * 220, WIND_SUN.y + Math.sin(a + spread) * 220);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// The far layer's live part: snow streaming off the arch and the caps, a
// veil blowing through the arch, the light through it breathing, and the
// fire in the temple. `shift` is the far layer's offset; `way` the
// wind's (windWalls.way: -1 west to 1 east, near 0 while it turns round).
export function drawWindFar(ctx, shift, t, strength, way = -1) {
  const dir = way < 0 ? -1 : 1, fade = Math.min(1, Math.abs(way));
  for (const [i, [sx, sy, k]] of PLUMES.entries()) {
    for (let n = 0; n < 6; n++) {
      const u = frac(t * (0.35 + strength * 0.5) + n / 6 + i * 0.13);
      const reach = (34 + strength * 50) * k;
      const x = sx + shift + dir * u * reach, y = sy - u * 4 + Math.sin(t * 2 + n + i) * 1.4 * u;
      ctx.fillStyle = rgba("#ffffff", (1 - u) * (0.28 + strength * 0.4) * fade);
      ctx.beginPath();
      ctx.ellipse(x, y, 1 + u * 4, 0.6 + u * 1.6, 0, 0, tau);
      ctx.fill();
    }
  }
  // Veils of snow blowing through the opening and past the towers.
  for (let i = 0; i < 7; i++) {
    const u = frac(t * (0.05 + strength * 0.08) + i * 0.31);
    const x = (dir < 0 ? 560 - u * 620 : 120 + u * 620) + shift, y = 110 + ((i * 37) % 110);
    ctx.strokeStyle = rgba("#ffffff", Math.sin(u * Math.PI) * (0.06 + strength * 0.12) * fade);
    ctx.lineWidth = 3 + (i % 3) * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dir * 40, y - 4, x + dir * 90, y + 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const breath = 0.05 + 0.04 * Math.sin(t * 0.6);
  glow(ctx, WIND_SUN.x + shift, WIND_SUN.y + 24, 60, "#ffffff", breath, 50);
  ctx.restore();
}

// ---------------------------------------------------------------- the walls

const GROUND = 284;
// The eye: where the horizon is on screen, how high it stands over the road
// and how far back from the dog's plane (in game pixels). Nearer (+z) is
// bigger by D / (D - z).
const HZ = 200;
const EYE = GROUND - HZ;
const D = 300;
// The road runs from z -150 (its back edge, y 256 on screen) to 40 (its
// front edge, y 297). Each wall's tall stretch comes forward onto the road
// as far as its pier, and its low stretch starts just in front of the dog,
// so the gap the road goes through is narrow. Water from z 56 (y 303).
const Z_PIER = -60;
const Z_GATE = 40;
const Z_WATER = 56;
const T = 28;
const COURSE = 12;
const FOG = "#c8d4de";
// The wind's way: across the valley (always against the dog: west while
// he's going east, east while he's going west, as levelTrials pushes him;
// it turns round with him) and down it out of the far
// distance toward the eye, WIND_SLANT (radians) off the road's line. So its
// streaks come out of a point on the horizon, the way the walls run off
// into it, and the walls' tall stretches behind the road are upwind of where
// the dog shelters. WIND_Z is the wind's way in depth: 1 toward the eye,
// -1 away from it into the valley.
// That point is D / tan(WIND_SLANT) (439) to the windward side of the
// screen's middle, out past the edge of the widest view (700, so 350 each
// way, and the motes' 100 of margin): everything on screen moves downwind,
// back against the dog, none of it fanning out the other way.
const WIND_SLANT = 0.6;
const WIND_Z = 1;

// Each wall's top, [z, h], from far to near: the tall stretch behind the
// road, crumbling into the snow at its far end, with a pier at the road; and
// the low stretch in front, broken down toward the water.
const FAR = [
  [[-400, 20], [-388, 34], [-380, 30], [-370, 52], [-350, 58], [-342, 78], [-318, 84], [-312, 100], [-286, 104], [-280, 96],
    [-262, 98], [-256, 112], [-226, 116], [-220, 108], [-200, 110], [-196, 120], [-90, 122], [-86, 132], [-60, 132]],
  [[-400, 26], [-384, 44], [-372, 42], [-362, 66], [-336, 72], [-328, 92], [-300, 98], [-294, 116], [-268, 120], [-260, 100],
    [-248, 96], [-240, 118], [-180, 122], [-176, 114], [-150, 116], [-146, 126], [-84, 128], [-84, 140], [-60, 140]],
  [[-400, 16], [-390, 32], [-372, 38], [-364, 60], [-340, 66], [-332, 86], [-304, 90], [-298, 106], [-240, 112], [-234, 104],
    [-214, 106], [-208, 120], [-82, 124], [-82, 134], [-60, 134]],
];
const NEAR = [
  [[40, 14], [52, 18], [56, 22], [72, 24], [76, 20], [84, 22], [88, 30], [104, 32], [108, 26], [118, 28], [122, 20], [134, 18]],
  [[40, 12], [50, 16], [64, 20], [68, 28], [80, 30], [84, 24], [94, 26], [98, 32], [114, 34], [118, 24], [134, 22]],
  [[40, 16], [56, 20], [60, 16], [70, 18], [74, 26], [90, 28], [94, 34], [110, 36], [114, 28], [134, 24]],
];

const heightOn = (profile, z) => {
  for (let k = 0; k + 1 < profile.length; k++) {
    const [za, ha] = profile[k], [zb, hb] = profile[k + 1];
    if (z >= za && z <= zb && zb > za) return ha + ((hb - ha) * (z - za)) / (zb - za);
  }
  return profile.at(-1)[1];
};

function buildWall(X, i) {
  const rand = randomSeed(6100 + i * 97);
  const wall = { X, xa: X - T / 2, xb: X + T / 2 };
  const stretch = (profile) => {
    const z0 = profile[0][0], z1 = profile.at(-1)[0];
    const top = Math.max(...profile.map((p) => p[1]));
    // The vertical joints of each course, and blocks a shade off the rest.
    const courses = [];
    for (let h = 0; h < top; h += COURSE) {
      const joints = [];
      for (let z = z0 + rand(3, 18); z < z1 - 3; z += rand(15, 27)) joints.push([z, rand() < 0.3 ? rand(-1, 1) : 0]);
      courses.push(joints);
    }
    // Obsidian knives the wind has driven into its windward face.
    const knives = [];
    for (let k = 0; k < (z1 - z0) / 9; k++) {
      const z = rand(z0 + 4, z1 - 3);
      knives.push([z, rand(4, heightOn(profile, z) - 4), rand(2.5, 6), rand(-0.5, 0.5)]);
    }
    // Icicles under the cornice on the lee face.
    const icicles = [];
    for (let z = z0 + rand(2, 8); z < z1 - 2; z += rand(5, 11)) icicles.push([z, rand(2.5, 9)]);
    return { profile, z0, z1, top, courses, knives, icicles };
  };
  wall.far = stretch(FAR[i % FAR.length]);
  wall.near = stretch(NEAR[i % NEAR.length]);
  // The pier's face at the road: fitted blocks, row by row (from the
  // ground up: the row's top and where it's split).
  wall.rows = [];
  for (let y = 0; y < wall.far.profile.at(-1)[1] - 6;) {
    const rh = rand(9, 16);
    wall.rows.push([y, Math.min(y + rh, wall.far.profile.at(-1)[1]), rand(5, T - 5), rand() < 0.5 ? rand(3, T - 3) : null]);
    y += rh;
  }
  wall.frontRows = [];
  for (let y = 0; y < wall.near.profile.at(-1)[1];) {
    const rh = rand(8, 13);
    wall.frontRows.push([y, Math.min(y + rh, wall.near.profile.at(-1)[1]), rand(5, T - 5), null]);
    y += rh;
  }
  wall.spin = rand(0, tau);
  return wall;
}

// Which way the wind blows: against the dog, whichever way he's going
// (levelTrials' heading): -1 west, 1 east.
const blowing = (view) => -(view?.heading ?? (view?.homeward ? -1 : 1));

// How the wind blows now: its strength (a little always, rising before a
// gust, full in one), the gust's own amount and progress, which way (dir)
// and how much of it shows (fade: it dies away as it turns round, `way`
// from -1 to 1).
function gustOf(view, way = blowing(view)) {
  if (!view?.state) return null;
  const { phase, amount = 0, warn = 0, u = 0 } = view.state;
  const strength = phase === "danger" ? 0.4 + 0.6 * amount : phase === "warn" ? 0.12 + warn * 0.25 : 0.08;
  return { strength, amount: phase === "danger" ? amount : 0, phase, u, dir: way < 0 ? -1 : 1, fade: Math.min(1, Math.abs(way)) };
}
export const windStrength = (view) => gustOf(view)?.strength ?? 0;

export function createWindWalls(spec) {
  const walls = spec.stones.map((x, i) => buildWall(x, i));
  let X0 = 0;
  // The wind turns round with the dog: it dies away and rises again from
  // the other side over about two thirds of a second (by the trial's clock,
  // which runs even with reduced motion), rather than flipping at once.
  let way = null, wayAt = null;
  function steer(view) {
    const target = blowing(view), at = view?.clock ?? 0;
    if (way === null || wayAt === null || at < wayAt) way = target;
    else {
      const step = (at - wayAt) * 3;
      way = target > way ? Math.min(target, way + step) : Math.max(target, way - step);
    }
    wayAt = at;
    return way;
  }
  const P = (x, h, z) => {
    const s = D / (D - z);
    return [X0 + (x - X0) * s, HZ + (EYE - h) * s];
  };
  const poly = (ctx, pts) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.closePath();
  };
  // 0 at the road, rising into the blowing snow at the far end.
  const hazeAt = (z, extra) => clamp((Z_PIER - z) / 290, 0, 1) * (0.66 + extra * 0.25);
  const scaleAt = (z) => D / (D - z);
  // The world point (x, h) at depth z that shows at (sx, sy) on screen.
  const unP = (sx, sy, z) => {
    const s = scaleAt(z);
    return [X0 + (sx - X0) / s, EYE - (sy - HZ) / s];
  };
  // The wind's step in the ground plane, [x, z], one long.
  const wayOf = (dir) => [dir * Math.cos(WIND_SLANT), WIND_Z * Math.sin(WIND_SLANT)];
  // A wall's top at depth z (where the road broke through it, its footing).
  const topOf = (w, z) => (z >= w.far.z0 && z <= w.far.z1 ? heightOn(w.far.profile, z)
    : z >= w.near.z0 && z <= w.near.z1 ? heightOn(w.near.profile, z) : 0);
  // How open to the wind a point is: 0 in a wall's lee, opening up from 24
  // downwind of its middle (the dog shelters from 2 to 24, levelTrials) to
  // 1 at 94, wherever the air that reaches it crossed the wall's line below
  // the wall's top (followed back up the wind to that line). Across the
  // road the pier's lee holds: that's where the dog shelters.
  const leeAt = (x, h, z, dir) => {
    let open = 1;
    const back = -WIND_Z * Math.tan(WIND_SLANT);
    for (const w of walls) {
      const d = (x - w.X) * dir;
      if (d <= -T / 2 || d >= 94) continue;
      const zw = z + back * Math.max(0, d);
      const top = zw > w.far.z1 && zw < w.near.z0 ? w.far.profile.at(-1)[1] : topOf(w, zw);
      if (h < top + 8) open = Math.min(open, clamp((d - 24) / 70, 0, 1));
    }
    return open;
  };
  // Is a point hidden from the eye behind a wall? Its sight line crosses
  // the wall's side toward the eye, or the end of a stretch, under the top.
  const hidden = (x, h, z) => {
    for (const w of walls) {
      const face = X0 < w.xa ? w.xa : X0 > w.xb ? w.xb : null;
      if (face !== null && (x - face) * (X0 - face) < 0) {
        const k = (face - X0) / (x - X0);
        if (EYE + (h - EYE) * k < topOf(w, D + (z - D) * k)) return true;
      }
      for (const st of [w.far, w.near]) {
        if (z >= st.z1) continue;
        const k = (D - st.z1) / (D - z);
        const xc = X0 + (x - X0) * k;
        if (xc > w.xa && xc < w.xb && EYE + (h - EYE) * k < st.profile.at(-1)[1]) return true;
      }
    }
    return false;
  };

  // One stretch of wall: its top (where it's below the eye) and its steps
  // toward the eye, far to near; the side face the eye can see; the end
  // that faces the eye.
  function stretch(ctx, w, st, { far, glowing, extra }) {
    const { profile, z0, z1 } = st;
    const west = X0 < w.xa, east = X0 > w.xb;
    const drift = () => {
      const pts = [];
      // Banked up against the wall in long low swells.
      for (let z = z0; z <= z1 + 0.1; z += (z1 - z0) / 24) pts.push(P(w.xa, 9 + 4 * Math.sin(z * 0.022 + w.spin), z));
      for (let z = z1; z >= z0 - 0.1; z -= (z1 - z0) / 24) pts.push(P(w.xa - 18 - 8 * Math.sin(z * 0.017 + w.spin), 0, z));
      poly(ctx, pts);
      const [, ya] = P(w.xa, 12, z1), [, yb] = P(w.xa, 0, z1);
      ctx.fillStyle = verticalCel(ctx, ya, yb, [[0, "#f4f8fb"], [1, "#b6c6d4"]]);
      ctx.fill();
    };
    if (!west && far) drift();
    for (let k = 0; k + 1 < profile.length; k++) {
      const [za, ha] = profile[k], [zb, hb] = profile[k + 1];
      const dz = zb - za, dh = hb - ha;
      if (-dh * (D - (za + zb) / 2) + dz * (EYE - (ha + hb) / 2) <= 0) continue;
      poly(ctx, [P(w.xa, ha, za), P(w.xb, ha, za), P(w.xb, hb, zb), P(w.xa, hb, zb)]);
      const haze = far ? hazeAt((za + zb) / 2, extra) : 0;
      // A step or a steep break faces the eye as broken stone; a top is
      // under snow.
      const broken = Math.abs(dh) > dz * 1.2;
      ctx.fillStyle = mix(broken ? "#6a7c92" : far ? "#eef4f8" : "#c4d0dc", FOG, haze);
      ctx.fill();
      if (!far && !broken) {
        // Its top stones show through the thin snow, snow drifted in their
        // joints along the wind.
        ctx.beginPath();
        for (let z = za + 7; z < zb - 2; z += 13) {
          const [ax, ay] = P(w.xa + 2, (ha + hb) / 2, z), [bx, by] = P(w.xb - 2, (ha + hb) / 2, z + 1.5);
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
        }
        const [mx0, my0] = P(w.X, ha, za), [mx1, my1] = P(w.X + 1, hb, zb);
        ctx.moveTo(mx0, my0);
        ctx.lineTo(mx1, my1);
        ctx.strokeStyle = rgba("#5a6c82", 0.55);
        ctx.lineWidth = 0.7;
        ctx.stroke();
        poly(ctx, [P(w.xa, ha, za), P(w.xa + 9, ha, za), P(w.xa + 6, hb, zb), P(w.xa, hb, zb)]);
        ctx.fillStyle = rgba("#f4f8fb", 0.9);
        ctx.fill();
      }
      if (!broken) {
        const [x1, y1] = P(w.xa, ha, za), [x2, y2] = P(w.xb, ha, za);
        ctx.strokeStyle = rgba("#ffffff", 0.7 * (1 - haze));
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }
    if (west || east) {
      const xs = west ? w.xa : w.xb;
      const face = [P(xs, 0, z0), ...profile.map(([z, h]) => P(xs, h, z)), P(xs, 0, z1)];
      poly(ctx, face);
      const [fx0] = P(xs, 40, z0), [fx1] = P(xs, 40, z1);
      // The lee face takes the low sun; the windward face is in shadow.
      ctx.fillStyle = horizontalCel(ctx, fx0, fx1, [[0, west ? "#8296ac" : "#3c4c62"], [1, west ? "#a2b4c6" : "#4a5a70"]]);
      ctx.fill();
      ctx.save();
      poly(ctx, face);
      ctx.clip();
      // Courses of fitted stone, a joint at every block, a few blocks a
      // shade off.
      ctx.beginPath();
      for (let k = 1; k * COURSE < st.top; k++) {
        const [ax, ay] = P(xs, k * COURSE, z0), [bx, by] = P(xs, k * COURSE, z1);
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      st.courses.forEach((joints, k) => {
        for (const [z] of joints) {
          const [ax, ay] = P(xs, k * COURSE, z), [bx, by] = P(xs, (k + 1) * COURSE, z);
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
        }
      });
      ctx.strokeStyle = rgba(west ? "#3a4a60" : "#1c2638", 0.55);
      ctx.lineWidth = 0.7;
      ctx.stroke();
      for (const tone of [-1, 1]) {
        ctx.beginPath();
        st.courses.forEach((joints, k) => {
          for (let j = 0; j + 1 < joints.length; j++) {
            if (joints[j][1] * tone <= 0.2) continue;
            const za = joints[j][0], zb = joints[j + 1][0];
            const pts = [P(xs, k * COURSE + 0.5, za + 0.5), P(xs, k * COURSE + 0.5, zb - 0.5), P(xs, (k + 1) * COURSE - 0.5, zb - 0.5),
              P(xs, (k + 1) * COURSE - 0.5, za + 0.5)];
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (const [px, py] of pts.slice(1)) ctx.lineTo(px, py);
            ctx.closePath();
          }
        });
        ctx.fillStyle = tone > 0 ? "rgba(255,255,255,0.12)" : "rgba(10,16,28,0.16)";
        ctx.fill();
      }
      if (east) {
        // The windward face: snow packed into it in streaks.
        for (let k = 0; k < st.knives.length; k += 2) {
          const [z, h] = st.knives[k];
          const len = 10 + (k % 5) * 4;
          poly(ctx, [P(xs, h + 1.2, z), P(xs, h + 2.2, z + len), P(xs, h - 0.6, z + len * 0.8), P(xs, h - 1, z + 1)]);
          ctx.fillStyle = rgba("#eef4f8", 0.5);
          ctx.fill();
        }
      }
      if (far) {
        const haze = ctx.createLinearGradient(fx0, 0, fx1, 0);
        haze.addColorStop(0, rgba(FOG, hazeAt(z0, extra)));
        haze.addColorStop(1, rgba(FOG, 0));
        ctx.fillStyle = haze;
        ctx.fillRect(Math.min(fx0, fx1) - 20, 120, Math.abs(fx1 - fx0) + 40, 200);
      }
      ctx.restore();
      if (east) {
        // Knives of obsidian driven into it, butts out into the wind.
        for (const [z, h, len, tilt] of st.knives) {
          const tip = P(xs + len, h + tilt * len, z + len * 0.3);
          const a = P(xs, h + 1.3, z - 1.2), b = P(xs, h - 1.3, z + 1.2);
          poly(ctx, [a, tip, b]);
          ctx.fillStyle = "#0c0a14";
          ctx.fill();
          ctx.strokeStyle = rgba("#e8f0ff", 0.8);
          ctx.lineWidth = 0.35;
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(tip[0], tip[1]);
          ctx.stroke();
        }
      }
      // Snow along the top edge; on the lee face it hangs out in a cornice
      // with icicles under it.
      ctx.beginPath();
      for (let k = 0; k + 1 < profile.length; k++) {
        const [za, ha] = profile[k], [zb, hb] = profile[k + 1];
        if (zb === za) continue;
        const lip = west ? -2.4 : 0;
        const pts = [P(xs + lip, ha + 1.8, za), P(xs + lip, hb + 1.8, zb), P(xs, hb - 2.6, zb), P(xs, ha - 2.6, za)];
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (const [px, py] of pts.slice(1)) ctx.lineTo(px, py);
        ctx.closePath();
      }
      ctx.fillStyle = mix("#f4f8fb", FOG, far ? 0.2 : 0);
      ctx.fill();
      if (west) {
        ctx.beginPath();
        for (const [z, len] of st.icicles) {
          const h = heightOn(profile, z) - 2.4;
          const [ax, ay] = P(xs - 1.2, h, z - 1), [bx, by] = P(xs - 1.2, h, z + 1), [cx, cy] = P(xs - 0.6, h - len, z);
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.lineTo(cx, cy);
          ctx.closePath();
        }
        ctx.fillStyle = rgba("#f4faff", 0.9);
        ctx.fill();
      }
    }
    if (west && far) drift();
    endFace(ctx, w, st, { far, glowing });
  }

  // The end of a stretch that faces the eye, flat to it, so it is simply
  // scaled: the pier's fitted blocks with the wind jewel carved in it, snow
  // on top blown out west, rime feathered into the wind and knives in its
  // east edge. (The low stretch's end is plainer.)
  function endFace(ctx, w, st, { far, glowing }) {
    const z = st.z1, h = st.profile.at(-1)[1];
    const s = D / (D - z);
    const [ox, oy] = P(w.xa, 0, z);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(s, s);
    ctx.fillStyle = verticalCel(ctx, -h, 0, [[0, "#9aaec2"], [0.5, "#74879c"], [1, "#55677e"]]);
    ctx.fillRect(0, -h, T, h);
    // Fitted blocks, a bevel of light on each one's top edge.
    ctx.beginPath();
    for (const [y0, y1, split, split2] of far ? w.rows : w.frontRows) {
      ctx.moveTo(0, -y1);
      ctx.lineTo(T, -y1 + 0.6);
      ctx.moveTo(split, -y0);
      ctx.lineTo(split + 0.8, -y1);
      if (split2 !== null) {
        ctx.moveTo(split2, -y0);
        ctx.lineTo(split2 - 0.6, -y1);
      }
    }
    ctx.strokeStyle = rgba("#26324a", 0.7);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.beginPath();
    for (const [, y1] of far ? w.rows : w.frontRows) {
      ctx.moveTo(0.5, -y1 + 1);
      ctx.lineTo(T - 0.5, -y1 + 1.5);
    }
    ctx.strokeStyle = rgba("#dfe8f0", 0.35);
    ctx.lineWidth = 0.6;
    ctx.stroke();
    // The shadow side of the end, and the lit one.
    ctx.fillStyle = "rgba(14,22,36,0.22)";
    ctx.fillRect(T - 4, -h, 4, h);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(0, -h, 2.4, h);
    if (far) {
      // The wind jewel: a cut conch spiral in a sunken panel, jade at its
      // heart, glowing while the dog shelters behind it.
      const cy = -h * 0.6, cx = T / 2;
      ctx.fillStyle = "rgba(20,28,44,0.4)";
      ctx.fillRect(cx - 9, cy - 9, 18, 18);
      ctx.strokeStyle = rgba("#dfe8f0", 0.45);
      ctx.lineWidth = 0.6;
      ctx.strokeRect(cx - 9, cy - 9, 18, 18);
      ctx.beginPath();
      for (let k = 0; k < 46; k++) {
        const a = k * 0.3, r = 0.8 + k * 0.15;
        ctx[k ? "lineTo" : "moveTo"](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.strokeStyle = "#1c2638";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.strokeStyle = rgba("#c8d4de", 0.5);
      ctx.lineWidth = 0.4;
      ctx.stroke();
      glow(ctx, cx, cy, 7, "#3ba39a", 0.35 + glowing * 0.6);
      disc(ctx, "#3ba39a", cx, cy, 1.3);
      disc(ctx, rgba("#d8fff4", 0.5 + glowing * 0.5), cx - 0.3, cy - 0.3, 0.5);
      for (let k = -2; k <= 2; k++) {
        ctx.fillStyle = "#1c2638";
        ctx.fillRect(cx + k * 3 - 0.6, cy + 11, 1.2, 4);
      }
    }
    // Snow on top, blown out west over the edge.
    ctx.fillStyle = "#f4f8fb";
    ctx.beginPath();
    ctx.moveTo(-4, -h + 2.6);
    ctx.quadraticCurveTo(-3, -h - 2.2, 4, -h - 2.6);
    ctx.quadraticCurveTo(T * 0.6, -h - 3.6, T + 0.6, -h - 0.6);
    ctx.lineTo(T, -h + 1.6);
    ctx.quadraticCurveTo(T * 0.5, -h + 0.4, 2, -h + 2);
    ctx.quadraticCurveTo(-1, -h + 4.6, -4, -h + 2.6);
    ctx.fill();
    for (let k = 0; k < 4; k++) disc(ctx, "#eef4f8", -1.8 + k * 0.9, -h + 3 + k * 1.4, 0.5, 1.2);
    // Rime feathered out into the wind along the east edge, knives in it.
    ctx.beginPath();
    for (let y = 3 + hash(w.X) * 4; y < h - 2; y += 3 + hash(y * 1.7 + w.X) * (far ? 7 : 9)) {
      const r = 1 + hash(y * 2.3) ** 2 * 4.5;
      ctx.moveTo(T, -y - 0.5 - r * 0.15);
      ctx.lineTo(T + r, -y + 0.1 - r * 0.1);
      ctx.lineTo(T, -y + 0.7);
      ctx.closePath();
    }
    ctx.fillStyle = rgba("#eef6fc", 0.85);
    ctx.fill();
    if (far) {
      for (let k = 0; k < 5; k++) {
        const y = 12 + hash(k + w.X) * (h - 24), len = 2.5 + hash(k * 3 + w.X) * 4.5;
        ctx.fillStyle = "#0c0a14";
        ctx.beginPath();
        ctx.moveTo(T - 1, -y - 1);
        ctx.lineTo(T + len, -y - 0.2 + (k % 2) * 0.8);
        ctx.lineTo(T - 1, -y + 1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgba("#e8f0ff", 0.7);
        ctx.lineWidth = 0.3;
        ctx.beginPath();
        ctx.moveTo(T - 1, -y - 1);
        ctx.lineTo(T + len, -y - 0.2 + (k % 2) * 0.8);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Is any part of this stretch on screen?
  const onScreen = (w, st, left, right) => {
    const xs = [P(w.xa, 0, st.z0)[0], P(w.xb, 0, st.z0)[0], P(w.xa, 0, st.z1)[0], P(w.xb, 0, st.z1)[0]];
    return Math.max(...xs) > left - 30 && Math.min(...xs) < right + 30;
  };
  // The walls run side by side into the distance, so one further out to
  // the side than another can only be hidden by it, never hide it: paint
  // the furthest from the eye first and the nearest to it last.
  const byReach = () => [...walls].sort((a, b) => Math.abs(b.X - X0) - Math.abs(a.X - X0));

  // In world coordinates (the caller has translated by -camera).
  function drawBehind(ctx, camera, t, view, playerX) {
    const vw = viewW(ctx);
    X0 = camera + vw / 2;
    const g = gustOf(view, steer(view));
    for (const w of byReach()) {
      if (!onScreen(w, w.far, camera, camera + vw)) continue;
      const lee = g ? (g.dir < 0 ? w.xa - playerX : playerX - w.xb) : 99;
      const glowing = g?.amount > 0 && lee > -12 && lee < 24 ? g.amount : 0;
      stretch(ctx, w, w.far, { far: true, glowing, extra: g?.amount ?? 0 });
    }
    // The wall's footing, left across the road where the road broke
    // through: one course of stone, flush with the road, snow in its joints.
    for (const w of walls) {
      if (!onScreen(w, { z0: Z_PIER, z1: Z_GATE }, camera, camera + vw)) continue;
      const lift = 1.6;
      const xs = X0 < w.xa ? w.xa : X0 > w.xb ? w.xb : null;
      if (xs !== null) {
        poly(ctx, [P(xs, 0, Z_PIER), P(xs, lift, Z_PIER), P(xs, lift, Z_GATE), P(xs, 0, Z_GATE)]);
        ctx.fillStyle = "#46566c";
        ctx.fill();
      }
      poly(ctx, [P(w.xa, lift, Z_PIER), P(w.xb, lift, Z_PIER), P(w.xb, lift, Z_GATE), P(w.xa, lift, Z_GATE)]);
      ctx.fillStyle = "#8a9aac";
      ctx.fill();
      ctx.beginPath();
      for (let z = Z_PIER + 16; z < Z_GATE; z += 18) {
        const [ax, ay] = P(w.xa, lift, z), [bx, by] = P(w.xb, lift, z);
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      for (let z = Z_PIER, k = 0; z < Z_GATE; z += 18, k++) {
        const [ax, ay] = P(w.X + (k % 2 ? 5 : -4), lift, z), [bx, by] = P(w.X + (k % 2 ? 5 : -4), lift, Math.min(Z_GATE, z + 18));
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.strokeStyle = rgba("#eef4f8", 0.8);
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    if (!g) return;
    // Snow snaking over the road on the wind, slanting off across it with
    // the wind's way; each time round somewhere new.
    const [ux, uz] = wayOf(g.dir);
    const reach = 260;
    for (let i = 0; i < Math.round(5 + g.strength * 16); i++) {
      const n = (t * (70 + hash(i + 900) * 50) * (0.6 + g.strength)) / reach + hash(i + 901);
      const cycle = Math.floor(n), p = n - cycle, k = i * 7.7 + cycle * 31.3;
      const zc = -62 + hash(k + 902) * 96;
      const [cx] = unP(camera - 60 + hash(k + 905) * (vw + 120), HZ, zc);
      const along = (p - 0.5) * reach;
      const x = cx + ux * along, z = zc + uz * along;
      // Only over the road, in front of the walls' tall stretches.
      const onRoad = clamp(Math.min(z + 70, 40 - z) / 16, 0, 1);
      const alpha = (0.1 + g.strength * 0.32) * leeAt(x, 1, z, g.dir) * Math.sin(p * Math.PI) * onRoad * g.fade;
      if (alpha < 0.01 || hidden(x, 1, z)) continue;
      const len = 20 + g.strength * 54 + hash(k + 903) * 24;
      ctx.strokeStyle = rgba("#ffffff", alpha);
      ctx.lineWidth = (1 + hash(k + 904) * 2.2) * scaleAt(z);
      ctx.beginPath();
      for (let j = 0; j <= 6; j++) {
        const back = len * (j / 6);
        const sway = Math.sin((x - ux * back) * 0.09 + t * 7 + i) * 1.6 * (j / 6);
        const [px, py] = P(x - ux * back - uz * sway, 0.4 + j * 0.3, z - uz * back + ux * sway);
        ctx[j ? "lineTo" : "moveTo"](px, py);
      }
      ctx.stroke();
    }
  }

  // The low stretches in front of the road, standing out into the water,
  // each over its own reflection. World coordinates.
  function drawFront(ctx, camera) {
    const vw = viewW(ctx);
    X0 = camera + vw / 2;
    const shown = byReach().filter((w) => onScreen(w, w.near, camera, camera + vw));
    // Their reflections first, all under the stone: the same stone
    // mirrored under the water line, dark and broken by ripples.
    ctx.save();
    ctx.beginPath();
    ctx.rect(camera - 10, 303, vw + 20, 80);
    ctx.clip();
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = "#1c2838";
    for (const w of shown) {
      const { profile, z0, z1 } = w.near;
      const xs = X0 < w.xa ? w.xa : X0 > w.xb ? w.xb : null;
      if (xs !== null) poly(ctx, [P(xs, 0, z0), ...profile.map(([z, h]) => P(xs, -h - 6, z)), P(xs, 0, z1)]);
      else poly(ctx, [P(w.xa, 0, z1), P(w.xb, 0, z1), P(w.xb, -profile.at(-1)[1] - 6, z1), P(w.xa, -profile.at(-1)[1] - 6, z1)]);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    for (const w of shown) {
      const { z1 } = w.near;
      const xs = X0 < w.xa ? w.xa : X0 > w.xb ? w.xb : null;
      stretch(ctx, w, w.near, { far: false, glowing: 0, extra: 0 });
      // The water line around its foot.
      const line = xs === null
        ? [P(w.xa, 0, z1), P(w.xb, 0, z1)]
        : [P(xs, 0, Z_WATER), P(xs, 0, z1), P(xs === w.xa ? w.xb : w.xa, 0, z1)];
      ctx.strokeStyle = rgba("#eef4f8", 0.55);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      line.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.stroke();
    }
  }

  // The wind, drawn last, over everything, all of it in the valley's own
  // space and carried along the wind's way (across the valley and down it
  // toward the eye), so it comes out of a point on the horizon, small and
  // slow far off, big and quick as it nears, and goes behind the walls: a gust
  // front of driven snow, sheets of blowing snow, streaks, flakes, knives of
  // glass tumbling past (big ones close by), the air flowing up and over
  // each wall and snow pouring off its top into the lee, where a few flakes
  // just drift down, and frost at the edges of the eye. Screen-space view;
  // world inside.
  let puff = null;
  function drawGale(ctx, camera, t, view) {
    const g = gustOf(view, steer(view));
    if (!g) return;
    const vw = viewW(ctx), vh = viewH(ctx);
    const top = -ctx.getTransform().f / (ctx.canvas.res || 1);
    X0 = camera + vw / 2;
    const s = g.strength, dir = g.dir;
    const [ux, uz] = wayOf(dir);
    ctx.save();
    ctx.translate(-camera, 0);
    ctx.lineCap = "round";
    const left = camera - 60, right = camera + vw + 60;
    // Mote i of a kind on the wind: picked halfway along its way at a spot
    // on the screen (anywhere across, y0 to y1 down but not under the
    // ground) at a depth from z0 to z1, and carried `reach` along the wind
    // at `speed`; each time round it's somewhere new. Where it is now, how
    // far along (p), and its number for the rest of its looks (k).
    const mote = (i, speed, reach, y0, y1, z0, z1) => {
      const n = (t * speed) / reach + hash(i * 3.17 + 0.5);
      const cycle = Math.floor(n), p = n - cycle, k = i * 17.3 + cycle * 61.7;
      const zc = z0 + (z1 - z0) * hash(k + 3);
      const sy = Math.min(y0 + hash(k + 2) * (y1 - y0), HZ + (EYE - 1) * scaleAt(zc));
      const [cx, ch] = unP(left + hash(k + 1) * (right - left), sy, zc);
      const along = (p - 0.5) * reach;
      return { x: cx + ux * along, h: ch, z: zc + uz * along, p, k };
    };
    // Gone as it comes right up to the eye, and fading into the haze far off.
    // (And all of it dies away while the wind turns round.)
    const depthFade = (z) => clamp((D - 40 - z) / 70, 0, 1) * clamp((z + 760) / 360, 0.2, 1) * g.fade;
    const shown = (px) => px > left - 40 && px < right + 40;
    // The gust front: a wall of driven snow across the wind's way, rolling
    // over the valley out of the distance and past the eye as it hits.
    if (g.phase === "danger" && g.u < 0.45) {
      const p = g.u / 0.45;
      // Along the wind, a = (x - X0)·ux + z·uz; across it, q.
      const reachOf = (sx, z) => (unP(sx, HZ, z)[0] - X0) * ux + z * uz;
      const ends = [[left, 240], [right, 240], [left, -560], [right, -560]].map(([sx, z]) => reachOf(sx, z));
      const a0 = Math.min(...ends), a1 = Math.max(...ends);
      const af = a0 + (a1 - a0) * p;
      const strength = 0.3 * (1 - p * 0.5);
      puff ??= glowSprite(24, "#f0f6fc", 0.9, 2);
      for (const [back, part] of [[110, 0.3], [50, 0.6], [0, 1]]) {
        const a = af - back;
        for (let q = -1400; q <= 1400; q += 34) {
          const x = X0 + ux * a - uz * q, z = uz * a + ux * q;
          if (z > D - 40 || z < -620) continue;
          const sc = scaleAt(z);
          for (const [h, r, rise] of [[6, 30, 1], [42, 34, 0.75], [88, 38, 0.5]]) {
            const hh = h + Math.sin(q * 0.05 + t * 2) * 6;
            const [px, py] = P(x, hh, z);
            const rr = r * sc;
            if (px + rr < left || px - rr > right || py + rr < top) continue;
            const alpha = strength * part * rise * depthFade(z) * (0.35 + 0.65 * leeAt(x, hh, z, dir));
            stamp(ctx, puff, px, py, alpha, rr / 24);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    // Sheets of blowing snow: wide soft ribbons, thick in the middle,
    // thinning to nothing at both ends, rising and falling as they go.
    const sheets = many(Math.round(3 + s * 11));
    for (let i = 0; i < sheets; i++) {
      const m = mote(i + 40, (150 + hash(i + 40) * 110) * (0.5 + s * 1.4), 760, 130, 320, -320, 150);
      const len = 90 + hash(m.k + 42) * 120 + s * 80;
      const lift = (hash(m.k + 43) - 0.5) * 26;
      const mx = m.x - ux * len * 0.5, mz = m.z - uz * len * 0.5;
      const fade = Math.sin(m.p * Math.PI) * depthFade(mz) * leeAt(mx, m.h, mz, dir);
      if (fade < 0.03 || hidden(mx, m.h, mz)) continue;
      const at = (f, dh) => P(m.x - ux * len * f, m.h + dh, m.z - uz * len * f);
      const sc = scaleAt(mz);
      for (const [width, alpha, cut] of [[14 + s * 12, 0.05, 0.3], [7 + s * 6, 0.07, 0.15], [2.4, 0.12, 0]]) {
        const [ax, ay] = at(cut, -lift * cut), [cx, cy] = at(0.5, 8 - lift * 0.5), [bx, by] = at(1 - cut, -lift * (1 - cut));
        ctx.globalAlpha = alpha * fade * (0.5 + s);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = width * sc;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(cx, cy, bx, by);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // Streaks: a bright head and a fading tail; a few long soft ones close.
    const streaks = many(Math.round(16 + s * 90));
    for (let i = 0; i < streaks; i++) {
      const near = hash(i + 13) > 0.85;
      const m = near
        ? mote(i, (380 + hash(i + 3) * 300) * (0.45 + s * 1.3), 620, 150, 360, 110, 210)
        : mote(i, (260 + hash(i + 3) * 240) * (0.45 + s * 1.3), 560, 90, 340, -300, 110);
      const alpha = (0.3 + s * 0.65) * Math.sin(m.p * Math.PI) * depthFade(m.z) * leeAt(m.x, m.h, m.z, dir) * (near ? 0.5 : 1);
      if (alpha < 0.03 || hidden(m.x, m.h, m.z)) continue;
      const [hx, hy] = P(m.x, m.h, m.z);
      if (!shown(hx)) continue;
      const len = (14 + s * 60 + hash(m.k + 11) * 26) * (near ? 1.6 : 1);
      const width = (near ? 3 : 0.7 + hash(m.k + 17) * 0.9 + s * 0.5) * Math.min(scaleAt(m.z), 2.4);
      const wave = Math.sin(i * 2.1 + t * 3) * 2.2;
      const at = (f, dh) => P(m.x - ux * len * f, m.h + dh, m.z - uz * len * f);
      const [t0x, t0y] = at(0.4, 1), [t1x, t1y] = at(0.7, 1.8), [t2x, t2y] = at(1, -wave);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha * 0.35;
      ctx.beginPath();
      ctx.moveTo(t0x, t0y);
      ctx.quadraticCurveTo(t1x, t1y, t2x, t2y);
      ctx.stroke();
      const [h1x, h1y] = at(0.2, 0.6), [h2x, h2y] = at(0.42, 1);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(h1x, h1y, h2x, h2y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Flakes: dashes along the wind the harder it blows, bigger ones
    // nearer (stroked by how near: far, middling, close).
    const dash = 1 + s * 12;
    const thick = [0.6, 1, 1.8];
    for (const [n0, size, alpha, low, zNear] of [[30, 0.5, 0.85, 80, 120], [8, 1.3, 0.9, 200, 200]]) {
      const flakes = many(Math.round(n0 + s * n0 * 4));
      const bands = [[], [], []];
      for (let i = 0; i < flakes; i++) {
        const m = mote(i + n0 * 31, (200 + hash(i + n0 * 31) * 320) * (0.4 + s * 1.4) * (size > 1 ? 1.4 : 1),
          520, low, 360, -320, zNear);
        const h = m.h + Math.sin(t * 3 + i) * 4 * (1 - s);
        if (leeAt(m.x, h, m.z, dir) < hash(m.k + 4) || depthFade(m.z) < hash(m.k + 5) || hidden(m.x, h, m.z)) continue;
        const r = size * (0.6 + hash(m.k + 6) * 0.8);
        const a = P(m.x, h, m.z);
        if (!shown(a[0])) continue;
        const sc = scaleAt(m.z);
        bands[sc < 0.75 ? 0 : sc < 1.3 ? 1 : 2].push(a, P(m.x - ux * dash * r, h - 0.4 * r, m.z - uz * dash * r));
      }
      bands.forEach((ends, j) => {
        if (!ends.length) return;
        ctx.beginPath();
        for (let e = 0; e < ends.length; e += 2) {
          ctx.moveTo(ends[e][0], ends[e][1]);
          ctx.lineTo(ends[e + 1][0], ends[e + 1][1]);
        }
        ctx.strokeStyle = rgba("#ffffff", alpha);
        ctx.lineWidth = size * 1.4 * thick[j];
        ctx.stroke();
      });
    }
    // Knives of glass tumbling on the wind, a few big ones close by with a
    // smear of dark behind them.
    const knives = many(Math.round(4 + s * 26));
    for (let i = 0; i < knives; i++) {
      const big = hash(i + 701) > 0.8;
      const m = big
        ? mote(i + 700, (300 + hash(i + 700) * 260) * (0.5 + s * 1.4), 620, 250, 360, 90, 200)
        : mote(i + 700, (200 + hash(i + 700) * 260) * (0.5 + s * 1.4), 520, 100, 310, -260, 90);
      const open = leeAt(m.x, m.h, m.z, dir) * depthFade(m.z);
      if (open < 0.3 || hidden(m.x, m.h, m.z)) continue;
      const sc = scaleAt(m.z);
      const reachBack = (big ? 3.5 + hash(m.k + 703) * 3 : 1.4 + hash(m.k + 703) * 2.6) * 7;
      const size = (reachBack / 7) * sc;
      const spin = t * (3 + hash(i + 704) * 7) * (big ? 0.6 : 1) + i;
      const bob = Math.sin(t * 5 + i) * 1.5 * sc;
      const [x, y0] = P(m.x, m.h, m.z);
      if (!shown(x)) continue;
      const y = y0 + bob;
      if (big || s > 0.5) {
        const [tx, ty] = P(m.x - ux * reachBack, m.h - 0.6, m.z - uz * reachBack);
        const trail = ctx.createLinearGradient(x, y, tx, ty + bob);
        trail.addColorStop(0, rgba("#0c0a14", 0.28 * open));
        trail.addColorStop(1, rgba("#0c0a14", 0));
        ctx.strokeStyle = trail;
        ctx.lineWidth = size * 0.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(tx, ty + bob);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(spin);
      ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(spin * 0.7)));
      ctx.globalAlpha = open;
      ctx.fillStyle = "#0c0a14";
      ctx.beginPath();
      ctx.moveTo(-size, -size * 0.3);
      ctx.lineTo(-size * 0.2, -size * 0.42);
      ctx.lineTo(size * 1.15, 0);
      ctx.lineTo(-size * 0.5, size * 0.4);
      ctx.closePath();
      ctx.fill();
      const flash = Math.sin(spin * 1.3);
      if (flash > 0) {
        ctx.strokeStyle = rgba("#f0f6ff", 0.4 + flash * 0.6);
        ctx.lineWidth = big ? 0.9 : 0.45;
        ctx.beginPath();
        ctx.moveTo(-size * 0.2, -size * 0.42);
        ctx.lineTo(size * 1.15, 0);
        ctx.stroke();
      }
      ctx.restore();
      if (big && flash > 0.92) {
        // A glint off the glass.
        ctx.strokeStyle = rgba("#ffffff", (flash - 0.92) * 10);
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(x - 5, y);
        ctx.lineTo(x + 5, y);
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x, y + 5);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // At each wall: the air flowing up its windward face and over its top
    // a little way back from the road, snow bursting off the windward edge
    // and pouring off the top into the lee, and in the lee itself a few
    // flakes drifting straight down. (Whatever's round the far side of a
    // wall from the eye stays hidden behind it.)
    const puffAt = (x, h, z, rx, ry, alpha) => {
      if (alpha * g.fade < 0.01 || h < 0 || z > D - 40 || hidden(x, h, z)) return;
      const [px, py] = P(x, h, z), sc = scaleAt(z);
      ctx.fillStyle = rgba("#ffffff", alpha * g.fade);
      ctx.beginPath();
      ctx.ellipse(px, py, rx * sc, ry * sc, 0, 0, tau);
      ctx.fill();
    };
    for (const w of walls) {
      const h = w.far.profile.at(-1)[1];
      const windward = dir < 0 ? w.xb : w.xa;
      const lee = dir < 0 ? w.xa : w.xb;
      const [ex] = P(windward, h, Z_PIER);
      if (ex < camera - 160 || ex > camera + vw + 160) continue;
      if (s > 0.15) {
        ctx.setLineDash([18 + s * 22, 14 + (1 - s) * 30]);
        for (let k = 0; k < 3; k++) {
          // Up the face low along the wind, over the top where it stands
          // at zE, and on downwind, sinking a little.
          const zE = Z_PIER - 14 - k * 34;
          const over = topOf(w, zE) + 8 + k * 4;
          const low = 10 + k * over * 0.3;
          const from = -(120 + k * 16), to = 150 + k * 20;
          ctx.lineDashOffset = -t * (60 + s * 140) - k * 13;
          ctx.strokeStyle = rgba("#ffffff", (0.14 + s * 0.3) * (1 - k * 0.15) * g.fade);
          ctx.lineWidth = (1.2 + s * 1.2 - k * 0.2) * scaleAt(zE);
          ctx.beginPath();
          let pen = false;
          for (let j = 0; j <= 28; j++) {
            const run = from + ((to - from) * j) / 28;
            const up = clamp(1 + run / 70, 0, 1);
            const hh = run < 0
              ? low + (over - low) * up * up * (3 - 2 * up)
              : over + 5 * Math.sin((Math.min(1, run / 40) * Math.PI) / 2) - (run / to) ** 2 * (12 + k * 3);
            const x = windward + ux * run, z = zE + uz * run;
            if (z > D - 40 || hidden(x, hh, z)) {
              pen = false;
              continue;
            }
            const [px, py] = P(x, hh, z);
            ctx[pen ? "lineTo" : "moveTo"](px, py);
            pen = true;
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
        for (let k = 0; k < 8; k++) {
          const p = frac(t * 1.4 + k * 0.125 + w.spin);
          const run = -2 + p * 9;
          puffAt(windward + ux * run, h * (k / 8) + p * 14, Z_PIER - 6 + uz * run, 2 + p * 7, 1.2 + p * 3, (1 - p) * 0.45 * s);
        }
        for (let k = 0; k < 16; k++) {
          const p = frac(t * (0.6 + s * 0.6) + k / 16 + w.spin);
          const run = p * (50 + s * 60);
          const hh = h + 2 + Math.sin(p * Math.PI) * 9 - p * p * 72;
          puffAt(lee + dir + ux * run, hh, Z_PIER - 8 + uz * run, 1.2 + p * 6, 1 + p * 3.4, (1 - p) * 0.6 * s);
        }
        // Snow bursting off the low stretch in front, over the road.
        const nz = Z_GATE + 14, nh = topOf(w, nz);
        for (let k = 0; k < 6; k++) {
          const p = frac(t * 1.6 + k / 6 + w.spin);
          puffAt(windward + ux * 20 * p, nh + p * 15, nz + uz * 20 * p, 2 + p * 8, 1.2 + p * 3, (1 - p) * 0.38 * s);
        }
      }
      // The calm: big flakes drifting straight down in the lee.
      for (let k = 0; k < 7; k++) {
        const p = frac(t * 0.12 + hash(k + w.X));
        const x = w.X + dir * (8 + hash(k * 3 + w.X) * 40) + Math.sin(t * 0.9 + k) * 3;
        const r = 0.9 + hash(k + 5) * 0.8;
        puffAt(x, (1 - p) * 116, -40 + hash(k * 5 + w.X) * 70, r, r, Math.sin(p * Math.PI) * 0.8);
      }
    }
    ctx.restore();
    // Frost creeping in at the edges of the eye in a gust.
    if (s > 0.3) {
      const cx = vw / 2, cy = top + vh / 2;
      const frost = ctx.createRadialGradient(cx, cy, Math.min(vw, vh) * 0.4, cx, cy, Math.max(vw, vh) * 0.75);
      frost.addColorStop(0, "rgba(232,242,250,0)");
      frost.addColorStop(1, `rgba(232,242,250,${(0.4 * (s - 0.3) / 0.7).toFixed(3)})`);
      ctx.fillStyle = frost;
      ctx.fillRect(0, top, vw, vh);
    }
  }

  // The wind's way now, -1 west to 1 east (for the far layer, drawWindFar).
  return { drawBehind, drawFront, drawGale, way: steer };
}
