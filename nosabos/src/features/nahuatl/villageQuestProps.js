import { door, glowSprite } from "./villageMagic.js";
import { blit, line, oval, polygon, rect, viewH, viewW } from "./pixelArt.js";

// The lone door stands at the west end of the village and, on its other
// side, at the east end of Abuelo's farm: farm, then village, then the pool
// to Mictlan. `base` is its threshold.
export const doors = {
  village: { x: door.x, base: door.base, to: "farm", arrive: door.x + 26, face: 1 },
  farm: { x: 950, base: 256, to: "village", arrive: 924, face: -1 },
};

// Keeps the part of a polygon where side(point) >= 0.
function clipPolygon(points, side) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    const sa = side(a),
      sb = side(b);
    if (sa >= 0) out.push(a);
    if (sa >= 0 !== sb >= 0) {
      const k = sa / (sa - sb);
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    }
  }
  return out;
}

function trace(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

// Walking through the lone door turns the scene like a page of a codex. The
// place being left (`page`, a picture of the last frame) peels away from the
// side the dog is heading, corner first, its gesso back showing as it folds
// over, and the new place lies underneath.
export function drawPageTurn(ctx, page, amount, heading, plain) {
  const width = viewW(ctx);
  const height = viewH(ctx);
  if (plain) {
    ctx.globalAlpha = 1 - amount;
    ctx.drawImage(page, 0, 0, width, height);
    ctx.globalAlpha = 1;
    return;
  }
  const p = amount * amount * (3 - 2 * amount);
  // Worked out as a page peeling from the right edge; mirrored for the left.
  ctx.save();
  if (heading < 0) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  const lean = Math.sin(p * Math.PI) * height * 0.22;
  const fx = width + 2 - p * (width + 4);
  const A = [fx + lean, 0],
    B = [fx - lean, height];
  const dx = B[0] - A[0],
    dy = B[1] - A[1];
  const length = Math.hypot(dx, dy);
  const ux = dx / length,
    uy = dy / length;
  const side = ([x, y]) => dx * (y - A[1]) - dy * (x - A[0]);
  const reflect = ([x, y]) => {
    const along = (x - A[0]) * ux + (y - A[1]) * uy;
    return [2 * (A[0] + ux * along) - x, 2 * (A[1] + uy * along) - y];
  };
  const sheet = [[0, 0], [width, 0], [width, height], [0, height]];
  const flat = clipPolygon(sheet, side);
  const flap = clipPolygon(sheet, (point) => -side(point)).map(reflect);

  // The lifted page shades the new place along the fold.
  for (let k = 0; k < 4; k++) {
    ctx.globalAlpha = 0.2 * (1 - k / 4);
    ctx.fillStyle = "#1b1222";
    trace(ctx, [[A[0], 0], [A[0] + (k + 1) * 4, 0], [B[0] + (k + 1) * 4, height], [B[0], height]]);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // What hasn't turned yet still lies flat.
  if (flat.length > 2) {
    ctx.save();
    trace(ctx, flat);
    ctx.clip();
    if (heading < 0) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(page, 0, 0, width, height);
    ctx.restore();
  }
  if (flap.length > 2) {
    // The flap's shadow on the page beneath it.
    ctx.save();
    trace(ctx, flat);
    ctx.clip();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = "#1b1222";
    trace(ctx, flap.map(([x, y]) => [x - 5, y + 2]));
    ctx.fill();
    ctx.restore();
    // The back of the page: lime gesso, darker in the crease, with the
    // codex's cochineal frame and black rule along its edges.
    ctx.save();
    trace(ctx, flap);
    ctx.clip();
    const mid = [(A[0] + B[0]) / 2, height / 2];
    const shade = ctx.createLinearGradient(mid[0], mid[1], mid[0] - uy * width * 0.6, mid[1] + ux * width * 0.6);
    shade.addColorStop(0, "#cdbb95");
    shade.addColorStop(0.18, "#e9dcc0");
    shade.addColorStop(1, "#fbf4e4");
    ctx.fillStyle = shade;
    ctx.fillRect(-width, 0, width * 3, height);
    // The picture shows faintly through the paper, reversed.
    ctx.save();
    ctx.globalAlpha = 0.12;
    const a = ux * ux - uy * uy,
      b = 2 * ux * uy;
    ctx.transform(a, b, b, -a, A[0] - (a * A[0] + b * A[1]), A[1] - (b * A[0] - a * A[1]));
    if (heading < 0) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(page, 0, 0, width, height);
    ctx.restore();
    const top = reflect([width, 0]),
      bottom = reflect([width, height]);
    for (const [color, weight] of [["#2a1c24", 10], ["#b23a2e", 7], ["#fbf4e4", 1]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.beginPath();
      ctx.moveTo(...A);
      ctx.lineTo(...top);
      ctx.lineTo(...bottom);
      ctx.lineTo(...B);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "#fff8ea";
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(...A);
    ctx.lineTo(...B);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// The ripple portals sit on the water, one at the east end of the village
// canal and one on the black river of Mictlan. The dog crosses from the lane
// above them. The bone for Xolotl turns up on the lane by the kitchen.
// `arrive` is where the dog stands after coming through, facing away from it.
export const portals = {
  village: { x: 934, y: 323, to: "mictlan", arrive: 910, face: -1 },
  mictlan: { x: 84, y: 323, to: "village", arrive: 110, face: 1 },
};
// The deeper portal: called by the hummingbird, it arrives at the east end
// of the black river and leads down to Apanohuayan, the river crossing; its
// twin lies at the west end there.
export const descents = {
  mictlan: { x: 712, y: 323, to: "apanohuayan", arrive: 686, face: -1 },
  apanohuayan: { x: 50, y: 323, to: "mictlan", arrive: 76, face: 1 },
};
export const villageBone = { x: 158, y: 283 };
// Three ears of corn for Abuelo's quest: two fallen at the edge of his milpa,
// the last in front of his house.
export const farmEars = [
  { x: 352, y: 280 },
  { x: 474, y: 279 },
  { x: 156, y: 280 },
];

const frac = (v) => v - Math.floor(v);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const ease = (u) => u * u * (3 - 2 * u);
const tau = 2 * Math.PI;
let portalGlow = null;
let boneGlow = null;

// An ellipse traced in single pixels, so the rings stay on the game grid.
function ring(ctx, x, y, rx, ry, colors) {
  if (ctx.canvas.smooth) {
    // A smooth ring, its colors alternating along it.
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.ellipse(x + 0.5, y + 0.5, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, tau);
    ctx.strokeStyle = colors[0];
    ctx.stroke();
    if (colors.length > 1) {
      ctx.setLineDash([1.6, 1.6 * (colors.length - 1)]);
      for (let i = 1; i < colors.length; i++) {
        ctx.lineDashOffset = -1.6 * i;
        ctx.strokeStyle = colors[i];
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
    }
    return;
  }
  const steps = Math.max(12, Math.ceil(rx * 2.4));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    rect(ctx, colors[i % colors.length], x + Math.cos(a) * rx, y + Math.sin(a) * ry, 1, 1);
  }
}

// A small round of water that has started to open onto somewhere else.
export function drawRipplePortal(ctx, x, y, t, near = 0) {
  portalGlow ||= glowSprite(30, "160,130,255", 0.6);
  const breathe = 0.75 + Math.sin(t * 1.7) * 0.15 + near * 0.25;
  ctx.globalAlpha = Math.min(1, breathe);
  blit(ctx, portalGlow, Math.round(x - 30), Math.round(y - 30));
  ctx.globalAlpha = 1;
  // Rings spread out over the water, flattened by the low view.
  for (let k = 0; k < 4; k++) {
    const age = frac(t * 0.42 + k / 4);
    const rx = 9 + age * 24;
    ctx.globalAlpha = (1 - age) * 0.85;
    ring(ctx, x, y, rx, rx * 0.28, k % 2 ? ["#b9f3ff", "#7fb8e8"] : ["#c9a6ff", "#9a7fe0"]);
  }
  ctx.globalAlpha = 1;
  // The opening: night sky and marigold sparks seen from above.
  oval(ctx, "#2a1c4a", x, y, 13, 4);
  oval(ctx, "#140c2a", x, y, 11, 3);
  for (let i = 0; i < 7; i++) {
    const twinkle = Math.sin(t * 3 + i * 2.1);
    if (twinkle < -0.2) continue;
    const sx = x - 8 + ((i * 37) % 17),
      sy = y - 1 + ((i * 13) % 3);
    rect(ctx, i % 3 ? "#ffe08a" : "#bff7ee", sx, sy, 1, 1);
  }
  ring(ctx, x, y, 13, 4, ["#f6c66b", "#ffe4a0", "#e79b45"]);
  // Petals circle and are drawn down into it.
  for (let i = 0; i < 6; i++) {
    const p = frac(t * 0.28 + i / 6);
    const a = t * 1.3 + i * 1.05 + p * 4;
    const r = 22 * (1 - p);
    ctx.globalAlpha = Math.min(1, p * 4) * (1 - p * 0.4);
    rect(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", x + Math.cos(a) * r, y + Math.sin(a) * r * 0.3 - (1 - p) * 2, 2, 1);
  }
  // Motes rise out of it, slowly.
  for (let i = 0; i < 4; i++) {
    const p = frac(t * 0.2 + i * 0.27);
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
    rect(ctx, i % 2 ? "#d9c6ff" : "#bff7ee", x - 4 + i * 3 + Math.sin(t + i) * 2, y - 3 - p * 26, 1, 1);
  }
  ctx.globalAlpha = 1;
}

// The deeper portal is a whirlpool of jade water turning inward, down to
// where the dead cross. `open` (0 to 1) is its arrival: a star falls into
// the river, the water rings out, and the whirlpool opens.
let deepGlow = null;
let starGlow = null;
export function drawDeepPortal(ctx, x, y, t, near = 0, open = 1) {
  deepGlow ||= glowSprite(32, "110,240,200", 0.55);
  starGlow ||= glowSprite(12, "230,255,240", 0.9);
  if (open <= 0) return;
  if (open < 1) {
    // The falling star.
    const fall = clamp(open / 0.32, 0, 1);
    if (fall < 1) {
      const sy = 120 + (y - 120) * fall * fall;
      ctx.globalAlpha = 0.9;
      blit(ctx, starGlow, Math.round(x - 12), Math.round(sy - 12));
      for (let k = 1; k < 9; k++) {
        ctx.globalAlpha = 0.8 - k * 0.09;
        rect(ctx, k % 2 ? "#bff7ee" : "#fff4c4", x, sy - k * 3 * (0.4 + fall), 1, 2);
      }
      rect(ctx, "#ffffff", x - 1, sy - 1, 3, 3);
      ctx.globalAlpha = 1;
    }
    // The splash: rings out over the black water, and drops thrown up.
    const splash = clamp((open - 0.3) / 0.35, 0, 1);
    if (splash > 0 && splash < 1) {
      for (let k = 0; k < 3; k++) {
        const r = 6 + (splash * 40 - k * 7);
        if (r <= 0) continue;
        ctx.globalAlpha = (1 - splash) * (0.9 - k * 0.25);
        ring(ctx, x, y, r, r * 0.28, k % 2 ? ["#7ff5e0", "#3fe0b0"] : ["#fff4c4", "#9fe9dc"]);
      }
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI * (0.15 + (i / 9) * 0.7);
        const d = splash * (10 + (i % 3) * 5);
        ctx.globalAlpha = 1 - splash;
        rect(ctx, i % 2 ? "#bff7ee" : "#e8fff8", x + Math.cos(a) * d, y + Math.sin(a) * d + splash * splash * 14, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
  }
  const s = ease(clamp((open - 0.45) / 0.55, 0, 1));
  if (s <= 0) return;
  if (ctx.canvas.smooth) {
    smoothDeepPortal(ctx, x, y, t, near, s);
    return;
  }
  const breathe = 0.7 + Math.sin(t * 1.5) * 0.15 + near * 0.25;
  ctx.globalAlpha = Math.min(1, breathe * s);
  blit(ctx, deepGlow, Math.round(x - 32), Math.round(y - 32));
  ctx.globalAlpha = 1;
  // Rings drawn inward, unlike the ripple's, which spread out.
  for (let k = 0; k < 4; k++) {
    const age = frac(t * 0.38 + k / 4);
    const rx = (34 - age * 22) * s;
    ctx.globalAlpha = age * 0.8 * s;
    ring(ctx, x, y, rx, rx * 0.28, k % 2 ? ["#7ff5e0", "#1fa58a"] : ["#3fe0b0", "#c8fff0"]);
  }
  ctx.globalAlpha = 1;
  // The opening: the dark of deeper water, with lights far down in it.
  oval(ctx, "#0b3a3e", x, y, 14 * s, 4.4 * s);
  oval(ctx, "#05161e", x, y, 11.5 * s, 3.4 * s);
  for (let i = 0; i < 6; i++) {
    if (Math.sin(t * 2.6 + i * 1.9) < -0.1) continue;
    rect(ctx, i % 2 ? "#7ff5e0" : "#ffe08a", x - 8 * s + ((i * 29) % 17) * s, y - 1 + ((i * 7) % 3), 1, 1);
  }
  // Three arms of light turning inward.
  for (let arm = 0; arm < 3; arm++) {
    for (let i = 0; i < 9; i++) {
      const a = -t * 1.9 + arm * (tau / 3) + i * 0.42;
      const r = (3 + i * 1.5) * s;
      ctx.globalAlpha = (1 - i / 10) * 0.95;
      rect(ctx, i < 3 ? "#e8fff8" : i < 6 ? "#7ff5e0" : "#3fe0b0", x + Math.cos(a) * r, y + Math.sin(a) * r * 0.3, 1, 1);
    }
  }
  ctx.globalAlpha = 1;
  ring(ctx, x, y, 14 * s, 4.4 * s, ["#f6c66b", "#3fe0b0", "#ffe4a0", "#1fa58a"]);
  // Marigold petals drawn round and down into it.
  for (let i = 0; i < 6; i++) {
    const p = frac(t * 0.24 + i / 6);
    const a = -t * 1.4 - i * 1.05 - p * 5;
    const r = 24 * (1 - p) * s;
    ctx.globalAlpha = Math.min(1, p * 4) * (1 - p * 0.4);
    rect(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", x + Math.cos(a) * r, y + Math.sin(a) * r * 0.3, 2, 1);
  }
  // Turquoise motes rise out of it.
  for (let i = 0; i < 5; i++) {
    const p = frac(t * 0.22 + i * 0.23);
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9 * s;
    rect(ctx, i % 2 ? "#7ff5e0" : "#e8fff8", x - 5 + i * 2.5 + Math.sin(t + i) * 2, y - 3 - p * 30, 1, 1);
  }
  ctx.globalAlpha = 1;
}

// The deep portal for the smooth places: the same parts, painted with soft
// light and smooth rings instead of single pixels.
function smoothDeepPortal(ctx, x, y, t, near, s) {
  const breathe = 0.7 + Math.sin(t * 1.5) * 0.15 + near * 0.25;
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.min(1, breathe * s);
  ctx.drawImage(deepGlow, x - 32, y - 32, 64, 64);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  const ellipse = (rx, ry) => {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, tau);
  };
  // Rings drawn inward, unlike the ripple's, which spread out.
  ctx.lineWidth = 0.55;
  for (let k = 0; k < 4; k++) {
    const age = frac(t * 0.38 + k / 4);
    const rx = (34 - age * 22) * s;
    ctx.strokeStyle = k % 2 ? `rgba(127,245,224,${age * 0.7 * s})` : `rgba(200,255,240,${age * 0.6 * s})`;
    ellipse(rx, rx * 0.28);
    ctx.stroke();
  }
  // The opening: the dark of deeper water, with lights far down in it.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.31);
  const deep = ctx.createRadialGradient(0, 0, 0, 0, 0, 14 * s);
  deep.addColorStop(0, "#020a10");
  deep.addColorStop(0.7, "#05161e");
  deep.addColorStop(1, "#0f4a4c");
  ctx.fillStyle = deep;
  ctx.beginPath();
  ctx.arc(0, 0, 14 * s, 0, tau);
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 6; i++) {
    const a = Math.sin(t * 2.6 + i * 1.9);
    if (a < -0.1) continue;
    ctx.fillStyle = i % 2 ? `rgba(127,245,224,${0.4 + a * 0.5})` : `rgba(255,224,138,${0.4 + a * 0.5})`;
    ctx.beginPath();
    ctx.arc(x - 8 * s + ((i * 29) % 17) * s, y - 1 + ((i * 7) % 3) * 0.7, 0.4, 0, tau);
    ctx.fill();
  }
  // Three arms of light turning inward.
  ctx.lineCap = "round";
  for (let arm = 0; arm < 3; arm++) {
    for (let i = 0; i < 8; i++) {
      const a0 = -t * 1.9 + arm * (tau / 3) + i * 0.42, a1 = a0 + 0.42;
      const r0 = (3 + i * 1.5) * s, r1 = (3 + (i + 1) * 1.5) * s;
      ctx.strokeStyle = i < 3 ? "#e8fff8" : i < 6 ? "#7ff5e0" : "#3fe0b0";
      ctx.globalAlpha = (1 - i / 9) * 0.9;
      ctx.lineWidth = 0.75 - i * 0.06;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a0) * r0, y + Math.sin(a0) * r0 * 0.3);
      ctx.lineTo(x + Math.cos(a1) * r1, y + Math.sin(a1) * r1 * 0.3);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // The rim, gold where the light falls on it and jade in the shadow.
  const rim = ctx.createLinearGradient(x - 14 * s, y, x + 14 * s, y);
  rim.addColorStop(0, "#3fe0b0");
  rim.addColorStop(0.35, "#ffe4a0");
  rim.addColorStop(0.65, "#f6c66b");
  rim.addColorStop(1, "#1fa58a");
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.7;
  ellipse(14 * s, 4.4 * s);
  ctx.stroke();
  // Marigold petals drawn round and down into it.
  for (let i = 0; i < 6; i++) {
    const p = frac(t * 0.24 + i / 6);
    const a = -t * 1.4 - i * 1.05 - p * 5;
    const r = 24 * (1 - p) * s;
    ctx.globalAlpha = Math.min(1, p * 4) * (1 - p * 0.4);
    ctx.fillStyle = i % 2 ? "#f49b2a" : "#ffcc4d";
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.3, 1.1, 0.5, a + Math.PI / 2, 0, tau);
    ctx.fill();
  }
  // Turquoise motes rise out of it.
  for (let i = 0; i < 5; i++) {
    const p = frac(t * 0.22 + i * 0.23);
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9 * s;
    ctx.fillStyle = i % 2 ? "#7ff5e0" : "#e8fff8";
    ctx.beginPath();
    ctx.arc(x - 5 + i * 2.5 + Math.sin(t + i) * 2, y - 3 - p * 30, 0.45, 0, tau);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// A bone lying on the cobbles, catching the lantern light now and then.
export function drawGroundBone(ctx, x, y, t) {
  boneGlow ||= glowSprite(9, "255,236,190", 0.55);
  ctx.globalAlpha = 0.55 + Math.sin(t * 2.4) * 0.2;
  blit(ctx, boneGlow, Math.round(x - 9), Math.round(y - 10));
  ctx.globalAlpha = 1;
  rect(ctx, "#5c4a4a66", x - 6, y + 1, 13, 1);
  rect(ctx, "#8f7d6a", x - 4, y - 1, 9, 2);
  rect(ctx, "#efe4cc", x - 4, y - 2, 9, 2);
  for (const [bx, by] of [[-6, -3], [-6, -1], [5, -3], [5, -1]]) {
    rect(ctx, "#efe4cc", x + bx, y + by, 2, 2);
    rect(ctx, "#8f7d6a", x + bx, y + by + 1.5, 2, 1);
  }
  rect(ctx, "#fffaf0", x - 3, y - 2, 5, 1);
  // A glint walks along it every few seconds.
  const glint = frac(t / 3.2);
  if (glint < 0.25) {
    const gx = x - 5 + glint * 44;
    rect(ctx, "#ffffff", gx, y - 4, 1, 3);
    rect(ctx, "#ffffff", gx - 1, y - 3, 3, 1);
  }
}

// One of Huitzilin's memories, sunk this far: a folded amate page with her
// hummingbird on it, glowing on the road and rising a little as it breathes.
let memoryGlow = null;
export function drawGroundNote(ctx, x, y, t) {
  memoryGlow ||= glowSprite(14, "160,245,225", 0.6);
  const lift = Math.round(Math.sin(t * 1.6) * 1.5) - 2;
  ctx.globalAlpha = 0.6 + Math.sin(t * 2.2) * 0.2;
  blit(ctx, memoryGlow, Math.round(x - 14), Math.round(y - 16 + lift));
  ctx.globalAlpha = 1;
  rect(ctx, "#5c4a4a66", x - 6, y + 1, 13, 1);
  rect(ctx, "#a67647", x - 5, y - 7 + lift, 11, 8);
  rect(ctx, "#cda16b", x - 5, y - 8 + lift, 11, 8);
  rect(ctx, "#e2bb85", x - 5, y - 4 + lift, 11, 1);
  for (const [dx, dy, w] of [[-3, -6, 4], [2, -6, 2], [-3, -3, 6]]) rect(ctx, "#2a1d17", x + dx, y + dy + lift, w, 1);
  rect(ctx, "#2f8a6a", x + 1, y - 2 + lift, 2, 1);
  rect(ctx, "#c8443a", x + 3, y - 2 + lift, 1, 1);
  // Motes rise from it, the way words leave the dead.
  for (let i = 0; i < 3; i++) {
    const p = frac(t * 0.4 + i / 3);
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
    rect(ctx, i % 2 ? "#7ff5e0" : "#e8fff8", x - 3 + i * 3, y - 10 - p * 14 + lift, 1, 1);
  }
  ctx.globalAlpha = 1;
}

// An ear of corn lying on the path, its husk folded back from the kernels.
let cornGlow = null;
export function drawGroundCorn(ctx, x, y, t, i = 0) {
  cornGlow ||= glowSprite(9, "255,220,140", 0.55);
  ctx.globalAlpha = 0.55 + Math.sin(t * 2.4 + i * 1.7) * 0.2;
  blit(ctx, cornGlow, Math.round(x - 9), Math.round(y - 10));
  ctx.globalAlpha = 1;
  rect(ctx, "#5c4a4a66", x - 6, y + 1, 15, 1);
  oval(ctx, "#c98a2a", x - 1, y - 1, 5, 2);
  oval(ctx, "#f2c14e", x - 1, y - 2, 4.5, 1.5);
  for (let k = -4; k <= 2; k += 2) rect(ctx, "#ffe08a", x + k, y - 3, 1, 1);
  for (let k = -3; k <= 3; k += 2) rect(ctx, "#d99a2e", x + k, y - 1, 1, 1);
  polygon(ctx, "#b8b27a", [x + 3, y - 3, x + 9, y - 5, x + 7, y - 1, x + 3, y]);
  polygon(ctx, "#8f9a5a", [x + 3, y - 1, x + 9, y + 1, x + 4, y + 1]);
  line(ctx, "#d9d3a0", x + 4, y - 3, x + 8, y - 4);
  // A glint walks along it every few seconds.
  const glint = frac(t / 3.2 + i * 0.3);
  if (glint < 0.25) {
    const gx = x - 5 + glint * 36;
    rect(ctx, "#fffbe8", gx, y - 4, 1, 3);
    rect(ctx, "#fffbe8", gx - 1, y - 3, 3, 1);
  }
}

// Crossing over: the water closes over the screen from the portal, then
// opens again from the other portal.
export function drawCrossing(ctx, cx, cy, amount, closing, t, plain) {
  const { width, height } = ctx.canvas;
  const reach = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) + 8;
  if (plain) {
    ctx.globalAlpha = closing ? amount : 1 - amount;
    ctx.fillStyle = "#120b22";
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    return;
  }
  const eased = amount * amount * (3 - 2 * amount);
  const radius = closing ? eased * reach : (1 - eased) * reach;
  ctx.save();
  ctx.fillStyle = "#120b22";
  ctx.beginPath();
  if (closing) {
    ctx.ellipse(cx, cy, radius, radius * 0.82, 0, 0, Math.PI * 2);
  } else {
    // The dark recedes into the arriving portal.
    ctx.rect(0, 0, width, height);
    ctx.ellipse(cx, cy, Math.max(0, reach - radius), Math.max(0, (reach - radius) * 0.82), 0, 0, Math.PI * 2);
  }
  ctx.fill(closing ? "nonzero" : "evenodd");
  // Ripples ride the edge of the dark.
  const edge = closing ? radius : reach - radius;
  for (let k = 0; k < 3; k++) {
    const r = edge + k * 5 * (closing ? -1 : 1);
    if (r <= 0) continue;
    ctx.globalAlpha = 0.7 - k * 0.2;
    ring(ctx, cx, cy, r, r * 0.82, k % 2 ? ["#c9a6ff", "#7fb8e8"] : ["#f6c66b", "#b9f3ff"]);
  }
  ctx.globalAlpha = 1;
  // A few petals tumble through.
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4 + t * 1.5;
    const r = edge * (0.3 + ((i * 37) % 60) / 100);
    rect(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.82, 2, 1);
  }
  ctx.restore();
}
