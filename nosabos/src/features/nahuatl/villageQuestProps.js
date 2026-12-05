import { glowSprite } from "./villageMagic.js";
import { oval, rect } from "./pixelArt.js";

// The ripple portals sit on the water, one at the east end of the village
// canal and one on the black river of Mictlan. The dog crosses from the lane
// above them. The bone for Xolotl turns up on the lane by the kitchen.
// `arrive` is where the dog stands after coming through, facing away from it.
export const portals = {
  village: { x: 934, y: 323, to: "mictlan", arrive: 910, face: -1 },
  mictlan: { x: 84, y: 323, to: "village", arrive: 110, face: 1 },
};
export const villageBone = { x: 158, y: 283 };

const frac = (v) => v - Math.floor(v);
let portalGlow = null;
let boneGlow = null;

// An ellipse traced in single pixels, so the rings stay on the game grid.
function ring(ctx, x, y, rx, ry, colors) {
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
  ctx.drawImage(portalGlow, Math.round(x - 30), Math.round(y - 30));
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

// A bone lying on the cobbles, catching the lantern light now and then.
export function drawGroundBone(ctx, x, y, t) {
  boneGlow ||= glowSprite(9, "255,236,190", 0.55);
  ctx.globalAlpha = 0.55 + Math.sin(t * 2.4) * 0.2;
  ctx.drawImage(boneGlow, Math.round(x - 9), Math.round(y - 10));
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
