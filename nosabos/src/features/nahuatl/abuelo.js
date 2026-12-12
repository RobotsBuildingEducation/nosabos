import { surface } from "./pixelArt.js";
import { celFill, disc, glow, snap, vgrad } from "./smoothArt.js";
import { drawArm, limb } from "./villageArms.js";

// Abuelo, Huitzilin's husband, out in his milpa at dawn. He stands at the
// edge of the corn (`lift` sets him back from the path) leaning on his coa.
export const abuelo = {
  id: "abuelo",
  name: "Weyitatah",
  x: 580,
  lift: -10,
  width: 40,
  height: 63,
};

// Drawn like Xochitl: smooth shapes on a small rig, three-quarter view
// turned toward `facing`. Native game pixels, feet at y = 0, up negative.
// Taller than she is, a little stooped, in a palm sombrero.
const skin = "#9a5d41";
const skinLit = "#b77b58";
const skinShade = "#76483a";
const manta = "#f1e9d6";
const mantaShade = "#c6b299";
const mantaDeep = "#b3a68a";
const straw = "#d6b36a";
const strawLit = "#edd099";
const strawShade = "#997948";
const strawDeep = "#86693c";
const silver = "#e3ded6";
const silverShade = "#b9b2a6";
const ink = "#2a1c24";
const sash = "#a83a3a";
const wool = ["#7a3b5a", "#e0b04a", "#3d6a8a", "#c8553a"];
// Hands match their forearms so the skin reads as one tone.
const nearArm = { sleeve: manta, hem: mantaShade, skin, hand: skin };
const farArm = { sleeve: mantaShade, hem: mantaDeep, skin: skinShade, hand: skinShade };
const tau = 2 * Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const ease = (u) => u * u * (3 - 2 * u);
const window01 = (t, start, end, ramp) =>
  ease(clamp((t - start) / ramp, 0, 1)) * ease(clamp((end - t) / ramp, 0, 1));

const faceOutline = new Path2D(
  "M-2.6 -7.4 C-3 -5.8 -2.8 -2.4 -1.55 -1.05 C-.8 -.25 .2 .18 1.2 .2 "
  + "C2.45 .45 3.85 -.1 4.2 -.9 Q4.52 -1.38 4.27 -1.72 Q4.88 -2.25 4.62 -2.68 "
  + "Q4.35 -2.96 4.65 -3.3 C5.45 -3.27 5.96 -3.58 5.85 -4.03 "
  + "C5.72 -4.58 5.03 -4.6 4.91 -5.55 Q4.85 -8.65 1.4 -9.4 Q-2.4 -9.2 -2.6 -7.4Z"
);
let facePainting;

// The brim shades his brow. The cheek and nose share the same broad band of light.
function paintFace(c) {
  c.translate(3.5, 10);
  c.clip(faceOutline);
  c.fillStyle = vgrad(c, -7.2, 0.4, [
    [0, "#714537"], [0.3, skin], [0.5, "#a8694a"], [0.78, "#9f6246"], [1, "#804b39"],
  ]);
  c.fillRect(-3.5, -10, 10, 11);
  glow(c, -2.25, -4.1, 5.2, "#603b32", 0.68, 6.8);
  glow(c, 3, -5.55, 2.25, "#60382f", 0.58, 1.1);
  c.lineCap = "round";
  // A hooded eye casts a short shadow onto the upper cheek.
  crease(c, "#784532", 0.16, 1.9, -4.9, 2.85, -4.32, 3.72, -4.67);
  crease(c, skinLit, 0.12, 2.16, -4.68, 2.92, -4.29, 3.56, -4.51);
  crease(c, "#713f31", 0.15, 1.96, -5.05, 1.48, -5.18, 1.13, -5.46);
  crease(c, "#804833", 0.14, 1.85, -4.89, 1.42, -4.76, 1.07, -4.79);
  crease(c, "#ab6e4c", 0.15, 4.05, -5.57, 4.21, -4.83, 4.78, -4.42);
  crease(c, "#693e33", 0.19, 4.28, -3.65, 4.62, -3.91, 4.96, -3.71);
  crease(c, "#8c5542", 0.18, 3.85, -3.56, 3.12, -3.38, 2.79, -2.64);
  crease(c, "#bf8461", 0.12, 3.5, -3.43, 3.02, -3.16, 2.92, -2.8);
  for (const [x, y, r] of [[0.28,-4.23,0.13], [0.64,-4.06,0.09], [0.99,-4.2,0.15], [1.22,-3.81,0.08]]) {
    disc(c, "#67392670", x, y, r, r * 0.7);
  }
}

function fill(ctx, color, draw) {
  ctx.fillStyle = color;
  ctx.beginPath();
  draw();
  ctx.fill();
}

// A thin curved line: a crease, a fold, a wrinkle.
function crease(ctx, color, width, x0, y0, cx, cy, x1, y1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

// Draws `inner` clipped to the shape `draw` traces.
function within(ctx, draw, inner) {
  ctx.save();
  ctx.beginPath();
  draw();
  ctx.clip();
  inner();
  ctx.restore();
}

function dot(ctx, color, x, y, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// A monarch resting on the brim, opening and closing its wings slowly.
function restingMonarch(ctx, x, y, t) {
  const spread = 0.24 + 0.76 * (0.5 + 0.5 * Math.sin(t * 0.9));
  ctx.save();
  ctx.translate(x + 0.4, y - 0.1);
  ctx.scale(spread, 1);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    fill(ctx, "#402723", () => {
      ctx.moveTo(0, -0.3);
      ctx.quadraticCurveTo(0.3, -2.1, 2.8, -3.6);
      ctx.quadraticCurveTo(4.2, -3.8, 3.2, -1.7);
      ctx.quadraticCurveTo(3.6, 0.4, 1.8, 0.2);
      ctx.closePath();
    });
    fill(ctx, celFill(ctx, 3, -3, 1, -1, "#ffd18a", "#ef9133", "#b75b27"), () => {
      ctx.moveTo(0.5, -0.7);
      ctx.lineTo(2.8, -3);
      ctx.quadraticCurveTo(3.2, -1.5, 2.1, -1);
      ctx.closePath();
    });
    dot(ctx, "#ffe3b1", 2.8, -3.1, 0.4, 0.45);
    ctx.restore();
  }
  ctx.restore();
  crease(ctx, ink, 0.55, x + 0.2, y + 0.3, x + 0.3, y - 1.1, x + 0.8, y - 2);
}

export function drawAbuelo(ctx, x, y, facing, time, greeting) {
  const t = time || 0;
  const hello = greeting ? 1 : 0;
  const breath = Math.sin(t * 1.7) * 0.3;
  const sway = Math.sin(t * 0.5) * 0.3;
  // Every so often he looks up at the sky, the way farmers do.
  const skyward = hello ? 0 : window01(t % 13, 8.6, 11.6, 0.7);
  const stoop = 1.1;

  ctx.save();
  ctx.translate(snap(ctx, x), snap(ctx, y));
  ctx.fillStyle = "#463c433d";
  ctx.beginPath();
  ctx.ellipse(1, 0, 11, 1.7, 0, 0, tau);
  ctx.fill();
  ctx.scale(facing, 1);

  // Everything above the waist rides on his breath; his shoulders sit a
  // little forward of his hips.
  const up = (px, py) => {
    const above = clamp((-29 - py) / 12, 0, 1);
    return [px + (sway + stoop) * above, py - breath * above];
  };
  const shoulderNear = up(-0.8, -38.8),
    shoulderFar = up(-3.6, -39.6);

  // Far arm: a hand at the small of his back, or raised in greeting.
  {
    const wave = Math.sin(t * 5);
    const elbow = hello ? up(-10, -35.6) : up(-7.8, -33.6);
    const wrist = hello ? up(-12.8 + wave * 0.7, -41.5) : up(-6.8, -28.4);
    drawArm(ctx, shoulderFar, elbow, wrist, farArm, hello ? -1.7 + wave * 0.15 : 0.9);
  }

  // His morral hangs at the far hip: striped wool with a fringe.
  const bag = () => {
    ctx.moveTo(-10.5, -26.8);
    ctx.quadraticCurveTo(-7.2, -28.1, -3.8, -27.2);
    ctx.lineTo(-3.5, -19.6);
    ctx.quadraticCurveTo(-5.5, -17.3, -10.2, -18.9);
    ctx.closePath();
  };
  fill(ctx, wool[0], bag);
  within(ctx, bag, () => {
    dot(ctx, wool[2], -11, -24.5, 8, 4.4);
    for (const bx of [-9.8, -6.4]) {
      crease(ctx, "#ead39d", 0.8, bx, -23.5, bx + 0.8, -22.5, bx + 1.5, -21.6);
      crease(ctx, wool[1], 0.8, bx + 1.5, -21.6, bx + 2.5, -22.6, bx + 3.2, -23.5);
    }
    crease(ctx, "#c87962", 1.3, -11, -25.4, -7.6, -24.8, -3.5, -26);
  });
  for (let i = 0; i < 5; i++) dot(ctx, wool[i % 2 ? 1 : 3], -10 + i * 1.3, -18.8, 0.65, 1.7);

  // Calzón: loose white cotton trousers, rolled at the ankle; huaraches.
  fill(ctx, mantaShade, () => {
    ctx.moveTo(-4.6, -27.4);
    ctx.lineTo(0.6, -27.4);
    ctx.lineTo(0.2, -14);
    ctx.lineTo(-1.3, -3);
    ctx.lineTo(-5.3, -3);
    ctx.quadraticCurveTo(-4.6, -8.2, -5.7, -13.4);
    ctx.closePath();
  });
  fill(ctx, manta, () => {
    ctx.moveTo(-1, -27.6);
    ctx.lineTo(5.2, -27.6);
    ctx.quadraticCurveTo(6.8, -21, 5.3, -14);
    ctx.quadraticCurveTo(5.7, -7, 4.6, -3);
    ctx.lineTo(1, -3);
    ctx.lineTo(0.2, -14);
    ctx.closePath();
  });
  ctx.strokeStyle = mantaShade;
  ctx.lineWidth = 0.6;
  for (const [x0, y0, x1, y1] of [[2.4, -26, 1.8, -15], [3.8, -12, 3.2, -4], [-2.4, -25, -2.2, -16]]) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  // Loose cotton: creases behind the knees and at the ankles, light down
  // the near leg, the shirt's shadow at the waist.
  for (const [x0, y0, cx, cy, x1, y1] of [
    [0.8, -16.6, 2.6, -15.3, 4.6, -16.4], [1.2, -14.6, 2.8, -13.6, 4.4, -14.4], [-4.2, -15.8, -2.6, -14.8, -0.6, -15.6],
    [1, -9.2, 2.6, -8.4, 4.4, -9], [-3.8, -8.6, -2.4, -7.8, -0.4, -8.4],
  ]) crease(ctx, mantaDeep, 0.35, x0, y0, cx, cy, x1, y1);
  crease(ctx, "#fffaf0", 0.3, 4.4, -26.6, 4.9, -15, 4.2, -4.8);
  ctx.globalAlpha = 0.35;
  dot(ctx, mantaDeep, -4.6, -27.4, 9.8, 1.4);
  ctx.globalAlpha = 1;
  dot(ctx, mantaDeep, -5.4, -4.8, 4.5, 1.8);
  dot(ctx, mantaShade, 0.8, -4.4, 4.2, 1.3);
  fill(ctx, skinShade, () => ctx.ellipse(-3.4, -1.6, 2, 1.6, 0, 0, tau));
  dot(ctx, "#4a2e1e", -5.5, -0.7, 5.2, 0.8);
  fill(ctx, skin, () => ctx.ellipse(3, -1.4, 2, 1.5, 0, 0, tau));
  fill(ctx, skinLit, () => ctx.ellipse(4.4, -1, 1.1, 0.7, 0, 0, tau));
  dot(ctx, "#4a2e1e", 0.8, -0.7, 5.6, 0.8);
  dot(ctx, "#7a4a30", 1.6, -2.4, 3.6, 0.6);
  dot(ctx, "#7a4a30", -4.7, -2.4, 3.2, 0.6);

  // Camisa de manta, bloused over a red sash.
  fill(ctx, celFill(ctx, 5, -38, -5, -33, "#fff6df", manta, mantaShade), () => {
    ctx.moveTo(-5.6, -28.6);
    ctx.lineTo(6, -28.8);
    ctx.quadraticCurveTo(...up(7.4, -34), ...up(6.4, -38.8));
    ctx.quadraticCurveTo(...up(3.2, -41.2), ...up(-0.6, -41));
    ctx.quadraticCurveTo(...up(-5, -40.4), ...up(-5.8, -36.4));
    ctx.quadraticCurveTo(-6.6, -31.6, -5.6, -28.6);
  });
  fill(ctx, mantaShade, () => {
    ctx.moveTo(...up(-5.6, -36.6));
    ctx.quadraticCurveTo(-6.4, -32, -5.4, -28.8);
    ctx.lineTo(-3.4, -28.6);
    ctx.quadraticCurveTo(...up(-4.2, -33), ...up(-3.6, -39.6));
    ctx.closePath();
  });
  ctx.strokeStyle = mantaShade;
  ctx.beginPath();
  ctx.moveTo(...up(3.4, -36.4));
  ctx.quadraticCurveTo(...up(4.6, -32.4), 3.6, -29.2);
  ctx.stroke();
  // Folds where the shirt blouses over the sash and pulls at the chest,
  // and the light along his near side.
  crease(ctx, mantaShade, 0.35, -5.2, -30.9, 0.4, -31.8, 5.8, -31.1);
  crease(ctx, mantaShade, 0.3, ...up(0.4, -38.2), ...up(1.6, -36), ...up(0.8, -33.6));
  crease(ctx, mantaShade, 0.3, ...up(-2.4, -37.6), ...up(-1.6, -35), ...up(-2.2, -32.4));
  crease(ctx, "#fffcf4", 0.35, ...up(5.4, -38.4), ...up(6.6, -34), 5.6, -29.8);
  // A continuous neckline from behind the jaw into the V of his shirt.
  const [neckX, neckY] = up(2.2, -41.4);
  fill(ctx, vgrad(ctx, neckY - 2, neckY + 1, [[0, "#683c32"], [1, "#90553d"]]), () => {
    ctx.moveTo(neckX - 2.2, neckY - 4.9);
    ctx.quadraticCurveTo(neckX - 1.3, neckY - 1.9, neckX - 1.8, neckY + 0.6);
    ctx.lineTo(neckX, neckY + 3.4);
    ctx.lineTo(neckX + 1.4, neckY + 0.6);
    ctx.quadraticCurveTo(neckX + 1.25, neckY - 1.6, neckX + 1.9, neckY - 3.8);
    ctx.closePath();
  });
  // The cotton collar folds over a sun-faded neckerchief.
  fill(ctx, "#983e34", () => {
    ctx.moveTo(...up(-3.4, -40.2));
    ctx.quadraticCurveTo(...up(1.2, -38.6), ...up(5.5, -40.2));
    ctx.lineTo(...up(4.8, -37.8));
    ctx.lineTo(...up(2.7, -34.8));
    ctx.quadraticCurveTo(...up(-0.5, -36.2), ...up(-3.4, -40.2));
  });
  crease(ctx, "#e18b63", 0.65, ...up(-2.2, -39.8), ...up(1.8, -36.4), ...up(4.6, -38.9));
  // The morral's strap crosses his chest.
  {
    const [ax, ay] = up(4.4, -39.2);
    limb(ctx, wool[0], [[ax, ay], [-5.4, -27.6]], [1.4, 1.4]);
    for (let i = 1; i < 6; i++) dot(ctx, wool[1], lerp(ax, -5.4, i / 6) - 0.3, lerp(ay, -27.6, i / 6) - 0.3, 0.7, 0.7);
  }
  fill(ctx, sash, () => {
    ctx.moveTo(-5.8, -30);
    ctx.quadraticCurveTo(0.4, -29, 6.2, -30.2);
    ctx.lineTo(6.2, -27.4);
    ctx.quadraticCurveTo(0.4, -26.4, -5.6, -27.2);
    ctx.closePath();
  });
  for (let i = 0; i < 6; i++) dot(ctx, i % 2 ? wool[1] : "#e7d7b4", -4.6 + i * 2, -29 + Math.sin(i) * 0.2, 0.9, 0.7);
  const tassel = Math.sin(t * 1.6) * 0.4;
  limb(ctx, sash, [[-5.4, -28.2], [-6 + tassel * 0.4, -24.6], [-6.3 + tassel, -21.8]], [1.4, 1.1, 0.9]);
  dot(ctx, wool[1], -7 + tassel, -22, 1.3, 1.4);

  // Head on a short neck, carried a little forward. Lifts toward the sky
  // now and then, and toward whoever he's greeting.
  ctx.save();
  ctx.translate(neckX + 0.4, neckY - 1.6);
  ctx.scale(1.29, 1.25);
  ctx.rotate(-0.2 * skyward - 0.08 * hello + Math.sin(t * 0.8) * 0.02);
  // Wisps emerge from the brim and taper down behind the ear.
  fill(ctx, vgrad(ctx, -8.5, -0.65, [[0, "#8d8077"], [0.48, "#c4bcb0"], [1, "#dbd1be"]]), () => {
    ctx.moveTo(-4.4, -7.5);
    ctx.bezierCurveTo(-5.07, -5.9, -4.6, -4.5, -4.82, -3.7);
    ctx.quadraticCurveTo(-4.37, -3.71, -4.1, -4.1);
    ctx.quadraticCurveTo(-4.36, -2.6, -3.48, -1.71);
    ctx.quadraticCurveTo(-3.59, -2.16, -3.42, -2.48);
    ctx.quadraticCurveTo(-2.9, -1.16, -1.5, -0.79);
    ctx.quadraticCurveTo(0.85, -3.8, 1, -7.91);
    ctx.closePath();
  });
  crease(ctx, "#e0d9cb", 0.17, -4.12, -6.52, -4.53, -4.85, -4.04, -3.7);
  crease(ctx, "#aaa093", 0.16, -3.62, -6.74, -4.16, -4.27, -3.48, -2.85);
  facePainting ||= surface(10, 11, paintFace, 22);
  ctx.drawImage(facePainting, -3.5, -10, 10, 11);
  ctx.lineCap = "round";
  // Light catches the helix and the short sideburn above his ear.
  disc(ctx, skin, -1.95, -4.67, 0.93, 1.46, -0.16);
  crease(ctx, skinLit, 0.18, -2.47, -4.38, -2.72, -5.9, -1.92, -5.74);
  crease(ctx, "#81503e", 0.24, -2.26, -4.95, -1.65, -5.58, -1.65, -4.65);
  disc(ctx, "#8c5844", -1.82, -4.48, 0.25, 0.36, 0.25);
  crease(ctx, silverShade, 0.32, -1.11, -7.1, -1.52, -6.09, -1.14, -5.32);

  const blink = t % 5.3 > 5.16;
  const opening = hello || skyward > 0.5 ? 0.75 : 0.43;
  if (!blink) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(1.93, -5.26);
    ctx.quadraticCurveTo(2.8, -5.4 - opening, 3.98, -5.32);
    ctx.quadraticCurveTo(3.22, -5.28 + opening, 1.93, -5.26);
    ctx.fillStyle = "#d9bea0";
    ctx.fill();
    ctx.clip();
    const gazeY = -5.31 - skyward * 0.13;
    disc(ctx, "#543b2f", 3.12, gazeY, 0.43, 0.5);
    disc(ctx, ink, 3.16, gazeY, 0.24, 0.32);
    disc(ctx, "#f0d9b6", 3.32, gazeY - 0.05, 0.08);
    ctx.restore();
  }
  crease(ctx, ink, 0.23, 1.93, -5.26, 2.8, blink ? -5.05 : -5.4 - opening, 3.98, -5.32);
  crease(ctx, "#825646", 0.15, 1.94, -5.63, 2.78, -6.13, 3.83, -5.72);
  fill(ctx, silverShade, () => {
    ctx.moveTo(1.64, -6.2);
    ctx.bezierCurveTo(2.15, -6.75, 3.18, -6.87, 4.05, -6.56);
    ctx.quadraticCurveTo(3.88, -6.2, 3.18, -6.38);
    ctx.quadraticCurveTo(2.48, -6.55, 1.64, -6.2);
  });
  crease(ctx, silver, 0.14, 2.12, -6.48, 2.87, -6.8, 3.65, -6.62);

  // The mouth sits behind two sweeps of silver hair.
  crease(ctx, "#734539", 0.24, 2.76, -1.47, 3.55, hello ? -0.88 : -1.2, 4.43, -1.54);
  fill(ctx, "#b7a698", () => {
    ctx.moveTo(0.74, -1.74);
    ctx.bezierCurveTo(1.23, -2.33, 1.47, -3.42, 3.18, -3.51);
    ctx.quadraticCurveTo(3.91, -3.68, 4.12, -3.36);
    ctx.bezierCurveTo(5.04, -3.85, 5.68, -3.14, 5.61, -2.22);
    ctx.quadraticCurveTo(5.09, -2.82, 4.02, -2.74);
    ctx.bezierCurveTo(2.87, -2.84, 2.24, -1.8, 0.74, -1.74);
  });
  for (const [x, y, cx, cy, ex, ey] of [
    [3.79,-3.38,2.86,-3.53,1.52,-2.24], [3.83,-3.13,2.91,-3.11,2.11,-2.39],
    [4.25,-3.37,5.07,-3.62,5.43,-2.72],
  ]) crease(ctx, silver, 0.18, x, y, cx, cy, ex, ey);
  for (const [sx, sy] of [[1.2,-0.71], [2.18,-0.44], [0.48,-1.17], [3.02,-0.62]]) {
    crease(ctx, "#b68b72", 0.12, sx, sy - 0.18, sx + 0.05, sy, sx + 0.13, sy + 0.13);
  }

  // Palm sombrero: a wide brim, a dented crown, a dark band.
  fill(ctx, strawDeep, () => {
    ctx.moveTo(-9.5, -9.7);
    ctx.quadraticCurveTo(-6, -7.8, 0.5, -8.5);
    ctx.quadraticCurveTo(8.9, -10.6, 12.8, -9.8);
    ctx.quadraticCurveTo(12, -7.8, 3.5, -7.1);
    ctx.quadraticCurveTo(-6.8, -5.7, -9.5, -9.7);
  });
  crease(ctx, strawLit, 0.8, -9.2, -9.5, -5, -6.2, 2, -8);
  crease(ctx, straw, 0.85, 2, -8, 8.2, -10.1, 12.6, -9.9);
  const crown = () => {
    ctx.moveTo(-4.2, -8.4);
    ctx.lineTo(-3.5, -13.2);
    ctx.quadraticCurveTo(-3.1, -15.3, -1, -14.6);
    ctx.quadraticCurveTo(0.8, -13.7, 2.7, -15.2);
    ctx.quadraticCurveTo(5.2, -15.9, 5.9, -12.6);
    ctx.lineTo(6.4, -9.4);
    ctx.quadraticCurveTo(1, -7.6, -4.2, -8.4);
  };
  fill(ctx, straw, crown);
  within(ctx, crown, () => {
    fill(ctx, strawShade, () => {
      ctx.moveTo(-5, -16);
      ctx.quadraticCurveTo(-2.9, -13.5, -0.7, -13.1);
      ctx.quadraticCurveTo(1.1, -13.15, 2.8, -14.4);
      ctx.quadraticCurveTo(0.9, -12.2, -1.45, -12.25);
      ctx.quadraticCurveTo(-2.2, -10.9, -2.35, -8);
      ctx.lineTo(-5, -7);
    });
    ctx.globalAlpha = 0.58;
    for (let row = 0; row < 4; row++) {
      const yy = -14 + row * 1.03;
      for (let xx = -4 + (row % 2) * 0.7; xx < 6.5; xx += 1.5) {
        const weaveY = yy + 0.52 - (xx - 0.4) ** 2 * 0.025;
        crease(ctx, strawLit, 0.22, xx, weaveY, xx + 0.29, weaveY + 0.15, xx + 0.64, weaveY - 0.09);
      }
    }
  });
  fill(ctx, "#5c3328", () => {
    ctx.moveTo(-3.2, -10.6);
    ctx.quadraticCurveTo(1, -10, 6.1, -11.1);
    ctx.lineTo(6.2, -9.2);
    ctx.quadraticCurveTo(0.4, -8, -3.8, -8.9);
    ctx.closePath();
  });
  dot(ctx, wool[3], 4.2, -10.4, 1, 1);
  restingMonarch(ctx, 9.4, -9.6, t);
  ctx.restore();

  // The coa: a long digging stick shod with a curved iron blade.
  const top = [11.5 + sway * 0.4, -43.4];
  const foot = [12, -3.6];
  {
    limb(ctx, "#6e4c31", [top, foot], [1.4, 1.2]);
    ctx.strokeStyle = "#a87d52";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(top[0] - 0.4, top[1] + 1);
    ctx.lineTo(foot[0] - 0.4, foot[1]);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      crease(ctx, "#bf9a66", 0.65, 11.1, -8 + i, 12, -7.4 + i, 12.9, -7.8 + i);
    }
    fill(ctx, "#49494f", () => {
      ctx.moveTo(11, -6.1);
      ctx.lineTo(13.1, -6);
      ctx.quadraticCurveTo(13.4, -3.8, 16, -2.6);
      ctx.quadraticCurveTo(15.1, -0.3, 11.8, 0.2);
      ctx.quadraticCurveTo(10.8, -2.6, 11, -6.1);
    });
    crease(ctx, "#bcada0", 0.7, 11.8, -0.2, 14.3, -0.9, 15.7, -2.5);
  }

  // His fingers curl across the shaft, with his elbow below the grip.
  const gripHeight = 0.25;
  const gripX = lerp(top[0], foot[0], gripHeight);
  const gripY = lerp(top[1], foot[1], gripHeight);
  drawArm(ctx, shoulderNear, up(2.4, -31.2), [gripX - 1.6, gripY], nearArm, -0.08);
  crease(ctx, skinShade, 0.4, gripX, gripY + 0.1, gripX + 0.5, gripY + 0.3, gripX + 0.9, gripY + 0.2);
  ctx.restore();
}
