import { celFill, curveThrough, disc, glow, leaf, rgba, tau } from "./smoothArt.js";

// Pancuecuetlacayan's trial: the wind that blows the dead out like flags
// along the line is carrying off the last of the withered milpa's crops.
// Each of the four (corn, beans, squash, chili) is held up spinning in its
// own little whirlwind of torn milpa leaves and marigold petals, tumbling,
// for the dog to catch. Drawn about (x, y) in game pixels.

function line(ctx, color, width, pts) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  curveThrough(ctx, pts);
  ctx.stroke();
}

// An ear of native corn: husks torn back and flapping, gold kernels with a
// few blue and red ones, silk streaming off downwind.
function corn(ctx, t, i) {
  const flap = Math.sin(t * 9 + i) * 0.18;
  for (const side of [-1, 1]) {
    leaf(ctx, "#8a7a44", 0, 3.6, 7.2, 1.7, Math.PI / 2 + side * (0.95 + flap * side));
    leaf(ctx, "#c8b878", 0, 3.4, 6.2, 1.2, Math.PI / 2 + side * (0.6 - flap * side));
  }
  ctx.fillStyle = celFill(ctx, -2, -5, 2, 4, "#fff0a0", "#f2c84a", "#c8902a");
  ctx.beginPath();
  ctx.ellipse(0, -0.6, 2.3, 5.2, 0, 0, tau);
  ctx.fill();
  for (let row = -4; row <= 3; row++) {
    const w = Math.sqrt(Math.max(0, 1 - ((row + 0.6) / 5.2) ** 2)) * 2.1;
    for (let col = -1; col <= 1; col++) {
      const kx = col * w * 0.62, ky = row * 1.05 - 0.6 + (col % 2 ? 0.45 : 0);
      const hue = (row * 7 + col * 3 + i) % 11;
      const color = hue === 0 ? "#3a3a8a" : hue === 5 ? "#a8302a" : row % 2 ? "#ffe07a" : "#f6cc52";
      disc(ctx, color, kx, ky, 0.48, 0.4);
    }
  }
  for (let k = 0; k < 4; k++) {
    const wave = Math.sin(t * 6 + k) * 0.6;
    line(ctx, "rgba(240,224,170,0.85)", 0.25, [[0, -5.6], [1.4 + k * 0.4, -6.6 + wave], [3.2 + k * 0.6, -6.2 + wave * 1.4]]);
  }
}

// A bean pod split open on its dark beans, its tendril curling.
function beans(ctx, t, i) {
  ctx.fillStyle = celFill(ctx, 0, -2, 0, 2, "#a8cc6a", "#6f9a4a", "#4a6e30");
  ctx.beginPath();
  curveThrough(ctx, [[-5.6, -0.6], [-2.6, -2.6], [1.0, -2.8], [4.6, -1.4], [5.8, 0.4], [3.8, 1.4], [0.4, 1.4], [-3.4, 1.0]], { closed: true });
  ctx.fill();
  ctx.fillStyle = "#2e3a1e";
  ctx.beginPath();
  curveThrough(ctx, [[-3.8, -0.3], [-0.6, -1.6], [3.4, -0.9], [4.4, 0.2], [0.6, 0.4], [-2.6, 0.4]], { closed: true });
  ctx.fill();
  for (const [bx, by] of [[-2.4, -0.4], [0, -0.7], [2.4, -0.4]]) {
    disc(ctx, "#6a1e30", bx, by, 1.2, 0.85, -0.15);
    disc(ctx, "rgba(255,200,210,0.5)", bx - 0.35, by - 0.3, 0.38, 0.2, -0.15);
  }
  line(ctx, "#6f9a4a", 0.35, [[5.6, 0.2], [7.0, -0.8], [7.4, -2.2], [6.6, -2.6], [6.4, -1.8]]);
  // Two that fell out tumble beside it.
  for (const k of [0, 1]) {
    const a = t * 3 + k * Math.PI + i;
    disc(ctx, "#6a1e30", Math.cos(a) * 6, 3.4 + Math.sin(a) * 1.4, 0.9, 0.65, a);
  }
}

// A round squash, ribbed, its stem, a curling tendril and its blossom.
function squash(ctx, t) {
  ctx.fillStyle = celFill(ctx, -3, -4, 3, 4, "#ffc46a", "#f08a2a", "#b8561a");
  ctx.beginPath();
  ctx.ellipse(0, 0.4, 5.0, 4.1, 0, 0, tau);
  ctx.fill();
  ctx.strokeStyle = "rgba(140,60,20,0.45)";
  ctx.lineWidth = 0.35;
  for (const dx of [-2.6, -0.9, 0.9, 2.6]) {
    ctx.beginPath();
    ctx.ellipse(dx * 0.35, 0.4, Math.abs(dx) + 0.5, 3.9, 0, -Math.PI / 2, Math.PI / 2, dx < 0);
    ctx.stroke();
  }
  disc(ctx, "rgba(255,240,200,0.5)", -2, -1.8, 1.2, 0.6, -0.4);
  line(ctx, "#4a6e30", 1.0, [[0, -3.4], [0.4, -4.8], [1.2, -5.6]]);
  line(ctx, "#6f9a4a", 0.3, [[1.0, -5.2], [2.6, -6.0], [3.0, -5.0], [2.2, -4.6]]);
  // The blossom.
  const bx = -4.2, by = -3.6;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * tau + Math.sin(t * 2) * 0.1;
    leaf(ctx, k % 2 ? "#ffd84a" : "#f6c030", bx, by, 2.6, 1.1, a);
  }
  disc(ctx, "#e8a020", bx, by, 0.6);
}

// A red chili, glossy, its green cap and stem.
function chili(ctx) {
  ctx.fillStyle = celFill(ctx, -1.5, -4, 1.5, 4, "#ff7a5a", "#d82a1a", "#901010");
  ctx.beginPath();
  curveThrough(ctx, [[-1.6, -3.6], [1.4, -3.8], [1.8, -1.0], [1.0, 2.6], [-0.4, 5.6], [-0.8, 4.0], [-1.6, 0.6]], { closed: true });
  ctx.fill();
  line(ctx, "rgba(255,220,210,0.7)", 0.35, [[-0.6, -2.8], [-0.7, 0.4], [-0.9, 2.4]]);
  ctx.fillStyle = "#4a7a30";
  ctx.beginPath();
  curveThrough(ctx, [[-1.9, -3.4], [0, -4.6], [1.9, -3.6], [0, -3.0]], { closed: true });
  ctx.fill();
  line(ctx, "#4a6e30", 0.7, [[0, -4.4], [0.6, -5.8], [1.6, -6.4]]);
}

const PAINTERS = { corn, bean: beans, squash, chili };

export function drawWindCrop(ctx, item, x, y, t, i) {
  const spin = t * 2.2 + i * 1.7;
  const cy = y + 1;
  // The whirlwind's arcs, and what it has caught: torn milpa leaves and
  // marigold petals going round, the ones behind it first.
  const arcs = (front) => {
    const from = front ? 0 : Math.PI;
    ctx.strokeStyle = rgba("#f4ead8", front ? 0.45 : 0.25);
    ctx.lineWidth = 0.5;
    ctx.lineCap = "round";
    for (const [k, r, ry] of [[0, 9.5, 3.2], [1, 12, 4], [2, 7.5, 2.4]]) {
      const offset = (((spin * (0.35 + k * 0.1) + k * 0.4) % 1) + 1) % 1;
      const start = from + offset * Math.PI * 0.55;
      ctx.beginPath();
      ctx.ellipse(x, cy + 1 - k, r, ry, 0, start, start + Math.PI * 0.45);
      ctx.stroke();
    }
  };
  const caught = (front) => {
    for (let k = 0; k < 8; k++) {
      const a = spin * (1 + (k % 3) * 0.15) + (k / 8) * tau;
      const depth = Math.sin(a);
      if ((depth > 0) !== front) continue;
      const r = 8 + (k % 3) * 2;
      const px = x + Math.cos(a) * r, py = cy + depth * 3 - (k % 4) * 1.6;
      if (k % 3 === 0) leaf(ctx, front ? "#f49b2a" : "#b86a20", px, py, 1.8, 0.7, a * 2 + k);
      else leaf(ctx, front ? "#b8a868" : "#7a6e44", px, py, 3.2, 0.9, a * 1.4 + k);
    }
  };
  arcs(false);
  caught(false);
  // Its light, so it reads as something to catch.
  glow(ctx, x, cy, 11, "#fff2c8", 0.32, 8);
  ctx.save();
  ctx.translate(x, y - 1 + Math.sin(t * 3 + i) * 0.7);
  ctx.rotate(Math.sin(t * 1.6 + i) * 0.5);
  ctx.scale(1.35, 1.35);
  PAINTERS[item]?.(ctx, t, i);
  ctx.restore();
  caught(true);
  arcs(true);
}
