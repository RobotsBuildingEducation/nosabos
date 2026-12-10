import { snap } from "./smoothArt.js";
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
const skinLit = "#b8744f";
const skinShade = "#774530";
const manta = "#f1e9d6";
const mantaShade = "#d3c7ab";
const mantaDeep = "#b3a68a";
const straw = "#d6b36a";
const strawLit = "#eed28d";
const strawShade = "#a7854a";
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
    fill(ctx, "#ef9133", () => {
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
  fill(ctx, manta, () => {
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
  const [vx, vy] = up(1.8, -40.8);
  fill(ctx, skinShade, () => {
    ctx.moveTo(vx - 1.4, vy);
    ctx.lineTo(vx + 1.8, vy);
    ctx.lineTo(vx + 0.4, vy + 2.8);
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
  const [neckX, neckY] = up(2.2, -41.4);
  fill(ctx, skinShade, () => ctx.ellipse(neckX, neckY - 1.2, 1.7, 2, 0, 0, tau));
  ctx.save();
  ctx.translate(neckX + 0.4, neckY - 1.6);
  ctx.scale(1.29, 1.25);
  ctx.rotate(-0.2 * skyward - 0.08 * hello + Math.sin(t * 0.8) * 0.02);
  fill(ctx, silver, () => ctx.ellipse(-0.8, -4.8, 4, 4.2, 0, 0, tau));
  const face = () => {
    ctx.moveTo(-2.6, -7.4);
    ctx.quadraticCurveTo(-3.2, -2.2, -0.8, -0.2);
    ctx.quadraticCurveTo(1.8, 0.9, 3.6, -0.6);
    ctx.quadraticCurveTo(4.6, -1.8, 4.6, -3.2);
    ctx.lineTo(5.9, -4.4);
    ctx.lineTo(4.9, -5.8);
    ctx.quadraticCurveTo(4.9, -8.6, 1.4, -9.4);
    ctx.quadraticCurveTo(-2.4, -9.2, -2.6, -7.4);
  };
  fill(ctx, skin, face);
  // The ear is the face's own tone, with a fold of shade inside.
  fill(ctx, skin, () => ctx.ellipse(-1.9, -4.8, 1.1, 1.5, 0, 0, tau));
  crease(ctx, skinShade, 0.4, -2.4, -4.8, -1.8, -5.8, -1.5, -4.7);
  dot(ctx, silver, -1.4, -7.6, 1.2, 3.2);
  ctx.strokeStyle = skinShade;
  ctx.lineWidth = 0.5;
  for (const [x0, y0, cx, cy, x1, y1] of [
    [0.8, -7.6, 2.2, -8, 3.8, -7.8],
    [4.2, -4, 4.4, -2.8, 3.6, -1.6],
    [1.6, -5.6, 1.2, -5, 1.4, -4.4],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
  }
  // Crow's feet and the line from nose to mustache.
  crease(ctx, skinShade, 0.28, 4.2, -5.6, 4.6, -5.2, 4.9, -5.6);
  crease(ctx, skinShade, 0.28, 4.1, -4.9, 4.5, -4.5, 4.9, -4.6);
  crease(ctx, skinShade, 0.3, 3.7, -3.9, 3.2, -3.2, 2.6, -2.6);
  // Eyes narrowed against the light, open wide when he looks up or greets.
  const blink = t % 5.3 > 5.16;
  if ((hello || skyward > 0.5) && !blink) {
    fill(ctx, ink, () => ctx.ellipse(3.1, -5.4, 0.55, 0.8, 0, 0, tau));
    dot(ctx, "#fff8ea", 3.2, -6, 0.45, 0.45);
  } else {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(2.4, -5.3);
    ctx.lineTo(3.9, -5.1);
    ctx.stroke();
  }
  ctx.strokeStyle = silver;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(2, -6.6);
  ctx.lineTo(4.2, -6.8);
  ctx.stroke();
  // A white mustache, drooping at the ends.
  fill(ctx, silver, () => {
    ctx.moveTo(0.9, -1.8);
    ctx.quadraticCurveTo(1.4, -3.7, 3.8, -3.7);
    ctx.quadraticCurveTo(5.8, -4.1, 5.9, -2.4);
    ctx.lineTo(5.7, -1.9);
    ctx.quadraticCurveTo(4.8, -2.6, 4, -2.7);
    ctx.quadraticCurveTo(2.4, -1.5, 0.9, -1.8);
    ctx.closePath();
  });
  dot(ctx, silverShade, 3.4, -2.2, 2, 0.4);
  ctx.strokeStyle = "#6a2e2a";
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  if (hello) {
    ctx.moveTo(3.2, -1.4);
    ctx.quadraticCurveTo(4, -0.7, 4.8, -1.3);
  } else {
    ctx.moveTo(3.4, -1.2);
    ctx.lineTo(4.4, -1.2);
  }
  ctx.stroke();
  for (const [sx, sy] of [[1.2, -0.6], [2.4, -0.2], [0.2, -1.2], [3.4, -0.3]]) dot(ctx, silverShade, sx, sy, 0.5, 0.5);

  // The brim's shadow across his brow.
  within(ctx, face, () => {
    ctx.fillStyle = "rgba(60,30,20,0.32)";
    ctx.beginPath();
    ctx.ellipse(1.4, -8, 5.4, 1.8, -0.04, 0, tau);
    ctx.fill();
  });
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
    fill(ctx, strawShade, () => ctx.ellipse(-3, -12, 2.6, 5, 0.38, 0, tau));
    fill(ctx, strawLit, () => ctx.ellipse(4.8, -13, 1.6, 4, -0.32, 0, tau));
    for (let row = 0; row < 4; row++) {
      const yy = -14.2 + row * 1.15;
      crease(ctx, strawShade, 0.35, -4, yy, 0.5, yy + 1.3, 6.2, yy - 0.6);
      for (let xx = -3.6 + (row % 2) * 0.65; xx < 6; xx += 1.6) dot(ctx, strawLit, xx, yy, 0.55, 0.4);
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
