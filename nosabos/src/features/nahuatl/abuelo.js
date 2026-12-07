// Abuelo, Huitzilin's husband, out in his milpa at dawn. He stands at the
// edge of the corn (`lift` sets him back from the path) leaning on his coa.
export const abuelo = {
  id: "abuelo",
  name: "Weyitatah",
  x: 580,
  lift: -10,
  width: 30,
  height: 58,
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

// A monarch resting on the brim, opening and closing its wings slowly.
function restingMonarch(ctx, x, y, t) {
  const open = Math.sin(t * 0.9) > -0.2;
  dot(ctx, ink, x, y - 1, 0.8, 2.4);
  if (open) {
    fill(ctx, "#2b1d1a", () => ctx.ellipse(x - 1.6, y - 1.2, 1.8, 1.4, 0.3, 0, tau));
    fill(ctx, "#2b1d1a", () => ctx.ellipse(x + 2.2, y - 1.2, 1.8, 1.4, -0.3, 0, tau));
    fill(ctx, "#ec8a2b", () => ctx.ellipse(x - 1.4, y - 1.2, 1.2, 0.9, 0.3, 0, tau));
    fill(ctx, "#f6a83c", () => ctx.ellipse(x + 2, y - 1.2, 1.2, 0.9, -0.3, 0, tau));
    dot(ctx, "#fff3e0", x - 3, y - 2, 0.6, 0.6);
    dot(ctx, "#fff3e0", x + 3.4, y - 2, 0.6, 0.6);
  } else {
    fill(ctx, "#ec8a2b", () => ctx.ellipse(x + 0.4, y - 2.4, 0.9, 2, 0, 0, tau));
    dot(ctx, "#2b1d1a", x + 0.2, y - 4.2, 0.8, 0.6);
  }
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
  ctx.translate(Math.round(x), Math.round(y));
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
  const shoulderNear = up(5, -39.4),
    shoulderFar = up(-3.6, -39.6);

  // Far arm: a hand at the small of his back, or raised in greeting.
  {
    const [sx, sy] = shoulderFar;
    const hand = hello ? [-10 + Math.sin(t * 5) * 0.8, -45.5] : [-6.6 + sway * 0.2, -28.4];
    const [ex, ey] = elbow(sx, sy, hand[0], hand[1], 7, 6.6, hello ? 1 : -1);
    limb(ctx, mantaShade, [[sx, sy], [lerp(sx, ex, 0.6), lerp(sy, ey, 0.6)]], [4.2, 3.6]);
    limb(ctx, skinShade, [[lerp(sx, ex, 0.6), lerp(sy, ey, 0.6)], [ex, ey], hand], [2.3, 2.1, 1.8]);
    fill(ctx, skinShade, () => ctx.ellipse(hand[0], hand[1] + (hello ? -0.6 : 0.6), 1.2, 1.6, 0, 0, tau));
  }

  // His morral hangs at the far hip: striped wool with a fringe.
  fill(ctx, wool[2], () => {
    ctx.moveTo(-9, -27);
    ctx.lineTo(-4, -27.4);
    ctx.lineTo(-3.8, -19);
    ctx.lineTo(-8.6, -18.6);
    ctx.closePath();
  });
  for (let i = 0; i < 4; i++) dot(ctx, wool[(i + 1) % 4], -8.8 + i * 0.1, -25.6 + i * 1.8, 4.8, 0.9);
  for (let i = 0; i < 5; i++) dot(ctx, wool[i % 2 ? 1 : 3], -8.4 + i * 1, -18.6, 0.6, 1.4);

  // Calzón: loose white cotton trousers, rolled at the ankle; huaraches.
  fill(ctx, mantaShade, () => {
    ctx.moveTo(-4.6, -27.4);
    ctx.lineTo(0.6, -27.4);
    ctx.lineTo(0.2, -14);
    ctx.lineTo(-0.2, -3);
    ctx.lineTo(-3.8, -3);
    ctx.lineTo(-4.8, -14);
    ctx.closePath();
  });
  fill(ctx, manta, () => {
    ctx.moveTo(-1, -27.6);
    ctx.lineTo(5.2, -27.6);
    ctx.lineTo(5, -14);
    ctx.lineTo(4.6, -3);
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
  dot(ctx, mantaDeep, -4, -4.4, 4, 1.3);
  dot(ctx, mantaShade, 0.8, -4.4, 4.2, 1.3);
  fill(ctx, skinShade, () => ctx.ellipse(-1.8, -1.5, 1.7, 1.5, 0, 0, tau));
  dot(ctx, "#4a2e1e", -4, -0.7, 4.6, 0.8);
  fill(ctx, skin, () => ctx.ellipse(3, -1.4, 2, 1.5, 0, 0, tau));
  fill(ctx, skinLit, () => ctx.ellipse(4.4, -1, 1.1, 0.7, 0, 0, tau));
  dot(ctx, "#4a2e1e", 0.8, -0.7, 5.6, 0.8);
  dot(ctx, "#7a4a30", 1.6, -2.4, 3.6, 0.6);
  dot(ctx, "#7a4a30", -3, -2.4, 2.6, 0.6);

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
  const [vx, vy] = up(1.8, -40.8);
  fill(ctx, skinShade, () => {
    ctx.moveTo(vx - 1.4, vy);
    ctx.lineTo(vx + 1.8, vy);
    ctx.lineTo(vx + 0.4, vy + 2.8);
    ctx.closePath();
  });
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
  ctx.scale(1.12, 1.12);
  ctx.rotate(-0.2 * skyward - 0.08 * hello + Math.sin(t * 0.8) * 0.02);
  fill(ctx, silver, () => ctx.ellipse(-0.8, -4.8, 4, 4.2, 0, 0, tau));
  fill(ctx, skin, () => {
    ctx.moveTo(-2.6, -7.4);
    ctx.quadraticCurveTo(-3.2, -2.2, -0.8, -0.2);
    ctx.quadraticCurveTo(1.8, 0.9, 3.6, -0.6);
    ctx.quadraticCurveTo(4.6, -1.8, 4.6, -3.2);
    ctx.lineTo(5.9, -4.4);
    ctx.lineTo(4.9, -5.8);
    ctx.quadraticCurveTo(4.9, -8.6, 1.4, -9.4);
    ctx.quadraticCurveTo(-2.4, -9.2, -2.6, -7.4);
  });
  fill(ctx, skinLit, () => ctx.ellipse(2.2, -4.4, 2.4, 2.6, 0, 0, tau));
  fill(ctx, skinShade, () => ctx.ellipse(-1.9, -4.8, 1.1, 1.5, 0, 0, tau));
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
    ctx.moveTo(2.6, -2.8);
    ctx.lineTo(4.4, -3.7);
    ctx.lineTo(5.7, -3.4);
    ctx.lineTo(5.6, -2.2);
    ctx.lineTo(4.8, -1.6);
    ctx.lineTo(3.6, -2.2);
    ctx.lineTo(2.7, -1.6);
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

  // Palm sombrero: a wide brim, a dented crown, a dark band.
  fill(ctx, strawShade, () => ctx.ellipse(1.6, -8.2, 11.2, 2.4, -0.04, 0, tau));
  fill(ctx, straw, () => ctx.ellipse(1.6, -8.8, 10.6, 1.8, -0.04, 0, tau));
  fill(ctx, strawLit, () => ctx.ellipse(6.8, -8.9, 4.6, 1, -0.04, 0, tau));
  for (let i = 0; i < 12; i++) dot(ctx, strawDeep, -8 + i * 1.6, -8.4 + Math.sin(i * 1.7) * 0.6, 0.6, 0.5);
  fill(ctx, straw, () => {
    ctx.moveTo(-3.2, -9);
    ctx.lineTo(-2.8, -12.6);
    ctx.quadraticCurveTo(-2.2, -15.2, 1.6, -15.2);
    ctx.quadraticCurveTo(5.4, -15.2, 5.8, -12.6);
    ctx.lineTo(6.2, -9);
    ctx.closePath();
  });
  fill(ctx, strawLit, () => ctx.ellipse(3.6, -12.4, 1.6, 2.2, 0, 0, tau));
  fill(ctx, strawShade, () => ctx.ellipse(-1.6, -11.8, 1, 2.4, 0, 0, tau));
  dot(ctx, strawShade, -0.6, -14.8, 4.6, 0.6);
  fill(ctx, "#5c3328", () => {
    ctx.moveTo(-3.2, -10.6);
    ctx.lineTo(6.1, -10.6);
    ctx.lineTo(6.2, -9.2);
    ctx.lineTo(-3.3, -9.2);
    ctx.closePath();
  });
  dot(ctx, wool[3], 4.2, -10.4, 1, 1);
  restingMonarch(ctx, 9.4, -9.6, t);
  ctx.restore();

  // The coa: a long digging stick shod with a curved iron blade.
  {
    const top = [9 + sway * 0.4, -43.4],
      foot = [12, -3.6];
    limb(ctx, "#6e4c31", [top, foot], [1.4, 1.2]);
    ctx.strokeStyle = "#a87d52";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(top[0] - 0.4, top[1] + 1);
    ctx.lineTo(foot[0] - 0.4, foot[1]);
    ctx.stroke();
    fill(ctx, "#4a4448", () => ctx.ellipse(11.8, -4.4, 1.2, 0.8, 0, 0, tau));
    fill(ctx, "#6e6a70", () => {
      ctx.moveTo(10.8, -4.2);
      ctx.lineTo(14.8, -3.2);
      ctx.quadraticCurveTo(15.8, -1.6, 15.2, -0.2);
      ctx.lineTo(11.4, 0.2);
      ctx.closePath();
    });
    ctx.strokeStyle = "#c4c1c8";
    ctx.beginPath();
    ctx.moveTo(14.8, -3.2);
    ctx.quadraticCurveTo(15.8, -1.6, 15.2, -0.2);
    ctx.stroke();
  }

  // Near arm: his hand rests over the top of the coa.
  {
    const [sx, sy] = shoulderNear;
    const hx = 9.4 + sway * 0.3,
      hy = -35.4;
    const [ex, ey] = elbow(sx, sy, hx, hy, 6.6, 6.2, -1);
    const cuffX = lerp(sx, ex, 0.62),
      cuffY = lerp(sy, ey, 0.62);
    limb(ctx, skin, [[cuffX, cuffY], [ex, ey], [hx, hy]], [2.5, 2.3, 2]);
    limb(ctx, manta, [[sx, sy], [cuffX, cuffY]], [4.6, 3.8]);
    dot(ctx, mantaShade, cuffX - 1.4, cuffY - 0.4, 2.6, 0.8);
    fill(ctx, skinLit, () => ctx.ellipse(hx + 0.2, hy + 0.2, 1.6, 1.4, 0, 0, tau));
    dot(ctx, skinShade, hx - 0.8, hy + 0.8, 1.8, 0.5);
  }
  ctx.restore();
}
