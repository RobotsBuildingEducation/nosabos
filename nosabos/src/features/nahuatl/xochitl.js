import { blit } from "./pixelArt.js";
import { glowSprite } from "./villageMagic.js";
import { snap } from "./smoothArt.js";

export const xochitl = {
  id: "xochitl",
  name: "Xochitl",
  x: 596,
  width: 26,
  height: 54,
};

// Xochitl is drawn the way the xolo is: smooth shapes on a small rig, in a
// three-quarter view turned toward `facing`. Native game pixels, feet at
// y = 0, up is negative. About five heads tall.
const skin = "#b97552";
const skinLit = "#d4916b";
const skinShade = "#94573f";
const hair = "#271d29";
const hairSheen = "#4d3d52";
const cotton = "#f6eedc";
const cottonShade = "#d9cbb2";
const indigo = "#2d3657";
const ink = "#2a1c24";
const thread = ["#d24f7a", "#f0913a", "#3ba39a", "#f4c542"];
const tau = 2 * Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;

function fill(ctx, color, draw) {
  ctx.fillStyle = color;
  ctx.beginPath();
  draw();
  ctx.fill();
}

// A thin curved line: a crease, a fold, a strand.
function crease(ctx, color, width, x0, y0, cx, cy, x1, y1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

function dot(ctx, color, x, y, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// Tapered limb through joints, round at every joint.
function limb(ctx, color, points, widths) {
  ctx.fillStyle = color;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i],
      [x1, y1] = points[i + 1];
    const l = Math.hypot(x1 - x0, y1 - y0) || 1e-6;
    const nx = -(y1 - y0) / l,
      ny = (x1 - x0) / l;
    const w0 = widths[i] / 2,
      w1 = widths[i + 1] / 2;
    ctx.beginPath();
    ctx.moveTo(x0 + nx * w0, y0 + ny * w0);
    ctx.lineTo(x1 + nx * w1, y1 + ny * w1);
    ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
    ctx.lineTo(x0 - nx * w0, y0 - ny * w0);
    ctx.fill();
  }
  for (let i = 0; i < points.length; i++) {
    ctx.beginPath();
    ctx.arc(points[i][0], points[i][1], widths[i] / 2, 0, tau);
    ctx.fill();
  }
}

// Two-bone solve; bend > 0 puts the elbow behind the reach line.
function elbow(ax, ay, bx, by, upper, lower, bend) {
  const dx = bx - ax,
    dy = by - ay;
  const distance = Math.hypot(dx, dy) || 1e-6;
  const d = Math.min(distance, upper + lower - 0.02);
  const along = (upper * upper - lower * lower + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along)) * bend;
  const ux = dx / distance,
    uy = dy / distance;
  return [ax + ux * along - uy * out, ay + uy * along + ux * out];
}

// A plait: alternating lobes down a swaying line, a ribbon woven through,
// and a yarn tie at the end.
function braid(ctx, x, y, length, time, phase, lean) {
  let px = x,
    py = y,
    angle = Math.PI / 2 + lean;
  const lobes = [];
  for (let i = 0; i < length; i++) {
    angle += Math.sin(time * 1.6 + phase - i * 0.55) * 0.045 * (i / length + 0.3);
    px += Math.cos(angle) * 1.9;
    py += Math.sin(angle) * 1.9;
    lobes.push([px, py, i]);
  }
  for (const [bx, by, i] of lobes) {
    const side = i % 2 ? 0.45 : -0.45;
    const width = lerp(1.55, 1.05, i / length);
    fill(ctx, hair, () => ctx.ellipse(bx + side, by, width, 1.25, side, 0, tau));
    if (i % 2) dot(ctx, hairSheen, bx + side - 0.3, by - 0.8, 0.9, 0.6);
    crease(ctx, "#6a5a74", 0.25, bx + side - width * 0.6, by - 0.5, bx + side, by - 1, bx + side + width * 0.5, by - 0.4);
    if (i % 2 === 0 && i < length - 1) dot(ctx, "#c2415e", bx - 0.5, by - 0.2, 1, 0.8);
  }
  const [ex, ey] = lobes[lobes.length - 1];
  fill(ctx, "#c2415e", () => ctx.ellipse(ex, ey + 1.6, 1.4, 1.2, 0, 0, tau));
  fill(ctx, "#f4c542", () => ctx.ellipse(ex - 0.2, ey + 2.8, 0.9, 1.1, 0, 0, tau));
}

function marigold(ctx, x, y, r) {
  fill(ctx, "#c8561f", () => ctx.arc(x, y + 0.3, r + 0.3, 0, tau));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * tau;
    fill(ctx, i % 2 ? "#f08a2a" : "#ffa83a", () => ctx.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, 0, tau));
  }
  fill(ctx, "#ffd36a", () => ctx.arc(x - 0.2, y - 0.3, r * 0.42, 0, tau));
}

let flowerGlow = null;
let footGlow = null;

export function drawXochitl(ctx, x, y, facing, time, greeting) {
  flowerGlow ||= glowSprite(9, "255,190,100", 0.75);
  footGlow ||= glowSprite(5, "255,200,110", 0.6);
  const t = time || 0;
  const wave = greeting ? 1 : 0;
  const breath = Math.sin(t * 2.2) * 0.28;
  const sway = Math.sin(t * 0.7) * 0.35;

  ctx.save();
  ctx.translate(snap(ctx, x), snap(ctx, y));

  // Marigolds open at her feet wherever she stands.
  for (const [fx, h, p] of [[-9, 3, 0], [-6.5, 2, 1.7], [7.5, 2.5, 0.8], [10, 3.5, 2.4]]) {
    const bend = Math.sin(t * 1.3 + p) * 0.5;
    ctx.globalAlpha = 0.85;
    blit(ctx, footGlow, Math.round(fx + bend - 5), Math.round(-h - 5));
    ctx.globalAlpha = 1;
    dot(ctx, "#4f7d4e", fx, -h + 1, 0.8, h);
    dot(ctx, "#f08a2a", fx - 0.6 + bend, -h - 0.6, 1.8, 1.4);
    dot(ctx, "#ffd36a", fx - 0.1 + bend, -h - 0.4, 0.8, 0.8);
  }

  ctx.fillStyle = "#463c433d";
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 1.6, 0, 0, tau);
  ctx.fill();
  ctx.scale(facing, 1);

  // Everything above the waist rides on her breath and a slow sway.
  const up = (px, py) => {
    const above = Math.min(1, Math.max(0, (-27 - py) / 11));
    return [px + sway * above, py - breath * above];
  };
  const shoulderNear = up(5.2, -36.4),
    shoulderFar = up(-4.8, -36.4);

  // Back braid, behind everything.
  const [hbx, hby] = up(-3.4, -43.5);
  braid(ctx, hbx, hby, 9, t, 0.8, 0.22);

  // Far arm hangs at her side, a shade darker.
  {
    const [sx, sy] = shoulderFar;
    const hand = [-6.6 + sway * 0.2, -24.6];
    const [ex, ey] = elbow(sx, sy, hand[0], hand[1], 6.4, 6.2, -1);
    limb(ctx, cottonShade, [[sx, sy], [lerp(sx, ex, 0.55), lerp(sy, ey, 0.55)]], [4, 3.4]);
    limb(ctx, skinShade, [[lerp(sx, ex, 0.55), lerp(sy, ey, 0.55)], [ex, ey], hand], [2.2, 2, 1.7]);
    fill(ctx, skinShade, () => ctx.ellipse(hand[0], hand[1] + 1, 1.1, 1.5, 0, 0, tau));
  }

  // Huaraches and bare ankles below the hem.
  fill(ctx, skinShade, () => ctx.ellipse(-2.6, -1.4, 1.5, 1.6, 0, 0, tau));
  dot(ctx, "#6b3f28", -4.2, -0.6, 4.4, 0.8);
  fill(ctx, skin, () => ctx.ellipse(2.2, -1.3, 1.6, 1.6, 0, 0, tau));
  fill(ctx, skinLit, () => ctx.ellipse(3.6, -0.8, 1.2, 0.8, 0, 0, tau));
  dot(ctx, "#7a4a30", 0.6, -0.6, 4.8, 0.8);
  dot(ctx, "#9a6a40", 1.4, -2, 0.6, 1.4);

  // Enredo: an indigo wrap skirt, pleated, with a woven border at the hem.
  const hem = [];
  for (let i = 0; i <= 8; i++) {
    const f = i / 8;
    hem.push([lerp(9.4, -8.8, f), -2.6 + Math.sin(t * 1.9 + i * 0.9) * 0.35 + Math.sin(f * Math.PI) * 0.5]);
  }
  const skirt = () => {
    ctx.moveTo(-4.8, -27.4);
    ctx.lineTo(5.2, -27.4);
    ctx.quadraticCurveTo(6.6, -16, hem[0][0], hem[0][1]);
    for (const [hx, hy] of hem) ctx.lineTo(hx, hy);
    ctx.quadraticCurveTo(-6, -16, -4.8, -27.4);
  };
  fill(ctx, indigo, skirt);
  // Light from the side she faces, shadow on the other.
  ctx.save();
  ctx.beginPath();
  skirt();
  ctx.clip();
  fill(ctx, "#3b4770", () => ctx.ellipse(6.2, -14, 3.2, 14, 0.12, 0, tau));
  fill(ctx, "#222a45", () => ctx.ellipse(-7.4, -13, 3, 15, -0.1, 0, tau));
  for (const y of [-7.2, -8.4]) {
    ctx.fillStyle = y === -7.2 ? "#6b78a3" : "#4f5c88";
    ctx.fillRect(-10, y, 20, 0.6);
  }
  ctx.restore();
  ctx.strokeStyle = "#45527c";
  ctx.lineWidth = 0.7;
  for (const [x0, x1] of [[-2.6, -5], [0.4, 0.6], [3.2, 5.8]]) {
    ctx.beginPath();
    ctx.moveTo(x0, -26);
    ctx.lineTo(x1, -4.2);
    ctx.stroke();
  }
  ctx.strokeStyle = "#5a6894";
  ctx.beginPath();
  ctx.moveTo(4.4, -26.4);
  ctx.quadraticCurveTo(6.6, -16, 8.2, -3.6);
  ctx.stroke();
  ctx.strokeStyle = "#1e2540";
  ctx.beginPath();
  ctx.moveTo(-4.4, -25);
  ctx.quadraticCurveTo(-5.6, -14, -7.4, -3.4);
  ctx.stroke();
  // Light catching the edge of each pleat.
  for (const [x0, x1] of [[-1.4, -3.4], [1.6, 2.4], [4.2, 7]]) crease(ctx, "#6a78a8", 0.28, x0, -25.6, (x0 + x1) / 2 + 0.3, -15, x1, -4.4);
  for (let i = 0; i < 8; i++) {
    const [hx, hy] = hem[i];
    dot(ctx, "#b8394a", hx - 2, hy - 1.6, 2.2, 0.8);
    if (i % 2) dot(ctx, "#f4c542", hx - 1.2, hy - 1.7, 0.8, 0.8);
  }

  // Huipil: loose cotton, a little bloused over the sash.
  const [cx0, cy0] = up(-5, -38),
    [cx1, cy1] = up(5.2, -38);
  fill(ctx, cotton, () => {
    ctx.moveTo(cx0, cy0);
    ctx.quadraticCurveTo(lerp(cx0, cx1, 0.5), cy0 - 1.2, cx1, cy1);
    ctx.lineTo(...up(6.6, -35.6));
    ctx.quadraticCurveTo(...up(7, -30), ...up(6.2, -27.4));
    ctx.quadraticCurveTo(0.6, -26, -5.8, -27.4);
    ctx.quadraticCurveTo(...up(-6.8, -31), ...up(-6.4, -35.6));
    ctx.closePath();
  });
  fill(ctx, cottonShade, () => {
    ctx.moveTo(...up(-6.3, -35.4));
    ctx.quadraticCurveTo(...up(-6.6, -31), -5.6, -27.6);
    ctx.lineTo(-3.4, -27.2);
    ctx.quadraticCurveTo(...up(-4.4, -31), ...up(-4.4, -35.8));
    ctx.closePath();
  });
  ctx.strokeStyle = cottonShade;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(...up(2.6, -33));
  ctx.quadraticCurveTo(...up(3.4, -30), ...up(2.8, -27.6));
  ctx.stroke();
  // Folds under the arm and across the blouse; light on her near side.
  crease(ctx, cottonShade, 0.32, ...up(-2.2, -36.6), ...up(-1.4, -33.6), -2.2, -29.4);
  crease(ctx, cottonShade, 0.28, ...up(0.6, -34.6), ...up(1.6, -32.4), 0.8, -29.2);
  crease(ctx, cottonShade, 0.3, -5.2, -29.6, 0.4, -30.6, 5.8, -29.8);
  crease(ctx, "#fffaf0", 0.32, ...up(5.8, -36), ...up(6.7, -31.4), ...up(6, -28.4));
  // Square neckline and yoke, embroidered with small flowers.
  const [nx, ny] = up(0.6, -38.2);
  fill(ctx, skin, () => {
    ctx.moveTo(nx - 2.4, ny);
    ctx.lineTo(nx + 2.6, ny);
    ctx.lineTo(nx + 2.2, ny + 2.6);
    ctx.lineTo(nx - 2, ny + 2.6);
    ctx.closePath();
  });
  for (let i = 0; i < 7; i++) {
    dot(ctx, thread[i % 4], nx - 3.2 + i * 1.05, ny + 2.8, 0.9, 0.9);
    if (i % 2 === 0) dot(ctx, "#4f8a55", nx - 2.8 + i * 1.05, ny + 3.6, 0.7, 0.6);
  }
  for (let i = 0; i < 3; i++) {
    dot(ctx, thread[(i + 1) % 4], nx - 3.2, ny - 0.2 + i * 1, 0.8, 0.8);
    dot(ctx, thread[(i + 2) % 4], nx + 3, ny - 0.2 + i * 1, 0.8, 0.8);
  }
  for (let i = 0; i < 5; i++) dot(ctx, thread[i % 4], -3.6 + i * 2.2, -31.4 - breath * 0.4, 1, 1);

  // Faja: a woven red sash, knotted at the hip, tassels swinging.
  fill(ctx, "#b8394a", () => {
    ctx.moveTo(-5.8, -29);
    ctx.quadraticCurveTo(0.4, -27.8, 6.4, -29);
    ctx.lineTo(6.2, -26.6);
    ctx.quadraticCurveTo(0.4, -25.4, -5.7, -26.6);
    ctx.closePath();
  });
  for (let i = 0; i < 6; i++) dot(ctx, i % 2 ? "#f4c542" : "#3ba39a", -4.4 + i * 2, -28.1 + Math.sin(i) * 0.2, 0.9, 0.9);
  const tassel = Math.sin(t * 2.1) * 0.6;
  limb(ctx, "#b8394a", [[-5.4, -27.6], [-6.2 + tassel * 0.4, -23.5], [-6.6 + tassel, -19.6]], [1.4, 1.1, 0.9]);
  limb(ctx, "#9c2f40", [[-4.6, -27.2], [-4.9 + tassel * 0.3, -23.8], [-5 + tassel * 0.7, -20.6]], [1.2, 1, 0.8]);
  dot(ctx, "#f4c542", -7.2 + tassel, -19.8, 1.4, 1.6);
  dot(ctx, "#3ba39a", -5.6 + tassel * 0.7, -20.8, 1.2, 1.4);

  // Head on a short neck. She tips it toward whoever she's greeting.
  const [neckX, neckY] = up(0.6, -38.6);
  fill(ctx, skinShade, () => ctx.ellipse(neckX, neckY - 1.4, 1.5, 2, 0, 0, tau));
  ctx.save();
  ctx.translate(neckX, neckY - 1.8);
  ctx.scale(1.18, 1.18);
  ctx.rotate(-0.06 * wave + Math.sin(t * 0.9) * 0.025 + (wave ? Math.sin(t * 4.5) * 0.025 : 0));
  // Back of the hair, then the face, then the parted hair over it.
  fill(ctx, hair, () => ctx.ellipse(-0.6, -5.6, 5.4, 5.6, 0, 0, tau));
  fill(ctx, skin, () => {
    ctx.moveTo(-3.6, -7);
    ctx.quadraticCurveTo(-3.9, -2.4, -1.2, -0.6);
    ctx.quadraticCurveTo(1.4, 0.6, 3.4, -1);
    ctx.quadraticCurveTo(4.8, -2.6, 4.7, -4.8);
    ctx.lineTo(5.3, -5.6);
    ctx.lineTo(4.8, -6.4);
    ctx.quadraticCurveTo(4.7, -9.6, 1, -10.2);
    ctx.quadraticCurveTo(-3.4, -10, -3.6, -7);
  });
  // The ear is the face's own tone, with a fold of shade inside.
  fill(ctx, skin, () => ctx.ellipse(-3.3, -4.4, 0.9, 1.4, 0, 0, tau));
  crease(ctx, skinShade, 0.35, -3.7, -4.4, -3.2, -5.3, -2.9, -4.3);
  dot(ctx, "#f4c542", -3.6, -2.6, 0.8, 1);
  fill(ctx, hair, () => {
    ctx.moveTo(-5.6, -3);
    ctx.quadraticCurveTo(-6.4, -11, 0.6, -11.4);
    ctx.quadraticCurveTo(5.6, -11.4, 5.2, -6.6);
    ctx.quadraticCurveTo(4.4, -8.6, 1.6, -9);
    ctx.quadraticCurveTo(-1.8, -8.6, -3.2, -6);
    ctx.quadraticCurveTo(-3.6, -4.2, -3.8, -2.6);
    ctx.closePath();
  });
  ctx.strokeStyle = hairSheen;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-3.4, -9.6);
  ctx.quadraticCurveTo(-0.6, -11.4, 2.6, -10.6);
  ctx.stroke();
  // Strands of shine following the part, and a fine highlight on top.
  crease(ctx, "#6a5a74", 0.28, -4.4, -6.4, -4.4, -10, -0.6, -10.9);
  crease(ctx, "#6a5a74", 0.25, -2.6, -8.2, -0.6, -9.8, 3.4, -9.6);
  crease(ctx, "#8a7a94", 0.25, -1.6, -10.9, 0.6, -11.5, 2.8, -11);
  // Face: soft blush, dark eyes with a catchlight, a small mouth.
  ctx.globalAlpha = 0.3;
  fill(ctx, "#e47f74", () => ctx.ellipse(-1.8, -2.8, 1.2, 0.7, 0, 0, tau));
  fill(ctx, "#e47f74", () => ctx.ellipse(3.6, -2.8, 0.9, 0.7, 0, 0, tau));
  ctx.globalAlpha = 1;
  const blink = t % 4.8 > 4.66;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.65;
  for (const [ex, wide] of [[-0.9, 1], [2.9, 0.8]]) {
    if (wave || blink) {
      // Smiling eyes when she greets; a closed line when she blinks.
      ctx.beginPath();
      if (wave) {
        ctx.moveTo(ex - 0.8 * wide, -4.2);
        ctx.quadraticCurveTo(ex, -5.4, ex + 0.8 * wide, -4.2);
      } else {
        ctx.moveTo(ex - 0.8 * wide, -4.4);
        ctx.lineTo(ex + 0.8 * wide, -4.4);
      }
      ctx.stroke();
    } else {
      fill(ctx, ink, () => ctx.ellipse(ex, -4.5, 0.62 * wide, 0.95, 0, 0, tau));
      dot(ctx, "#fff8ea", ex + 0.05, -5.2, 0.5, 0.5);
    }
    ctx.beginPath();
    ctx.moveTo(ex - 0.8 * wide, -6.3);
    ctx.lineTo(ex + 0.7 * wide, -6.5);
    ctx.stroke();
  }
  // A soft line for the nose, lashes at the outer corners, colour in the lips.
  crease(ctx, skinShade, 0.4, 4.4, -4.3, 4, -3.5, 4.7, -3.3);
  if (!wave) {
    crease(ctx, ink, 0.25, -0.2, -5.3, 0.2, -5.6, 0.5, -5.5);
    crease(ctx, ink, 0.25, 3.6, -5.3, 3.9, -5.6, 4.1, -5.5);
    fill(ctx, "#c26a62", () => ctx.ellipse(1.65, -1.55, 0.75, 0.32, 0, 0, tau));
  }
  ctx.strokeStyle = "#8f3f3b";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  if (wave) {
    ctx.moveTo(0.4, -2.1);
    ctx.quadraticCurveTo(1.5, -0.9, 2.8, -2);
    ctx.stroke();
    fill(ctx, "#7a2f33", () => ctx.ellipse(1.6, -1.6, 0.8, 0.45, 0, 0, tau));
  } else {
    ctx.moveTo(0.8, -1.8);
    ctx.quadraticCurveTo(1.6, -1.4, 2.5, -1.8);
    ctx.stroke();
  }
  // Her flower: a cempasúchil tucked behind the ear, giving off light.
  const pulse = 0.55 + Math.sin(t * 1.8) * 0.15;
  ctx.globalAlpha = pulse;
  blit(ctx, flowerGlow, -13.6, -16.4);
  ctx.globalAlpha = 1;
  fill(ctx, "#4f7d4e", () => ctx.ellipse(-3.2, -6.4, 1.6, 0.7, -0.6, 0, tau));
  marigold(ctx, -4.6, -7.6, 2.3);
  ctx.restore();

  // Front braid falls over her shoulder.
  const [fbx, fby] = up(-2.4, -39.4);
  braid(ctx, fbx, fby, 6, t, 2.1, -0.08);

  // Near arm: at rest by the sash, or raised in a wave from the elbow.
  {
    const [sx, sy] = shoulderNear;
    let ex, ey, hx, hy;
    if (wave) {
      ex = sx + 4.2;
      ey = sy - 2.2;
      const swing = -Math.PI / 2 + 0.42 * Math.sin(t * 9);
      hx = ex + Math.cos(swing) * 5.6;
      hy = ey + Math.sin(swing) * 5.6;
    } else {
      hx = 6.8 + sway * 0.3;
      hy = -25;
      [ex, ey] = elbow(sx, sy, hx, hy, 6.4, 6.2, -1);
    }
    const cuffX = lerp(sx, ex, 0.55),
      cuffY = lerp(sy, ey, 0.55);
    limb(ctx, skin, [[cuffX, cuffY], [ex, ey], [hx, hy]], [2.3, 2.1, 1.8]);
    limb(ctx, cotton, [[sx, sy], [cuffX, cuffY]], [4.4, 3.6]);
    dot(ctx, thread[0], cuffX - 1.2, cuffY - 0.4, 0.9, 0.9);
    dot(ctx, thread[1], cuffX, cuffY - 0.2, 0.9, 0.9);
    if (wave) {
      // The waving hand matches her forearm.
      fill(ctx, skin, () => ctx.ellipse(hx, hy - 0.8, 1.35, 1.7, 0.2 * Math.sin(t * 9), 0, tau));
      fill(ctx, skin, () => ctx.ellipse(hx + 1.4, hy - 0.1, 0.6, 0.45, 0.5, 0, tau));
    } else {
      fill(ctx, skin, () => ctx.ellipse(hx + 0.2, hy + 1, 1.15, 1.5, 0, 0, tau));
    }
  }

  // Petals lift off her flower and drift up out of sight.
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.11 + i / 3) % 1;
    const px = -5 + Math.sin(p * 6 + i * 2) * 3.5 - p * 4;
    const py = -50 - p * 26;
    ctx.globalAlpha = Math.sin(Math.PI * p) * 0.9;
    dot(ctx, i % 2 ? "#ffa83a" : "#f08a2a", px, py, Math.sin(t * 3 + i) > 0 ? 1.6 : 0.9, 1);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
