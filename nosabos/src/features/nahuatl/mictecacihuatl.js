import { snap } from "./smoothArt.js";
import { blit } from "./pixelArt.js";
import { glowSprite } from "./villageMagic.js";

// Mictecacihuatl, lady of Chicunamictlan, the ninth level, where the dead
// rest. She stands under her arch of bone and marigolds: a calavera face
// painted with marigold and turquoise, a crown of cempasúchil and quetzal
// plumes, a long dark huipil scattered with small bones, and a skirt that
// ends in mist. Kind, not frightening. Drawn on the same small rig as the
// others: feet at y = 0, up negative, turned toward `facing`.
export const mictecacihuatl = {
  id: "mictecacihuatl",
  name: "Mictecacihuatl",
  x: 470,
  lift: -2,
  width: 30,
  height: 60,
};

const tau = 2 * Math.PI;
const bone = "#f1e8d6";
const boneShade = "#c9bca2";
const robe = "#221a3a";
const robeLit = "#3a2e5e";
const ink = "#120a1a";

// A thin curved line: a fold, a barb.
function crease(ctx, color, width, x0, y0, cx, cy, x1, y1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

function fill(ctx, color, draw) {
  ctx.fillStyle = color;
  ctx.beginPath();
  draw();
  ctx.fill();
}

let aura = null;

export function drawMictecacihuatl(ctx, x, y, facing, time, greeting) {
  aura ||= glowSprite(30, "190,160,255", 0.3);
  const t = time || 0;
  const breath = Math.sin(t * 1.2) * 0.4;
  const open = greeting ? 1 : 0.35 + Math.sin(t * 0.6) * 0.1;
  ctx.save();
  ctx.translate(snap(ctx, x), snap(ctx, y));
  ctx.globalAlpha = 0.8 + Math.sin(t * 0.9) * 0.15;
  blit(ctx, aura, -30, -62);
  ctx.globalAlpha = 1;
  ctx.scale(facing, 1);

  // The skirt, flaring and moving like water, ending in mist instead of
  // feet.
  const hem = Array.from({ length: 13 }, (_, i) => {
    const u = i / 12;
    return [12.5 - u * 25, -2.4 + Math.sin(t * 1.6 + u * 9) * 0.7 + Math.sin(u * Math.PI) * 0.6];
  });
  const skirt = () => {
    ctx.moveTo(-8, -28);
    ctx.lineTo(7, -28);
    ctx.quadraticCurveTo(11, -14, hem[0][0], hem[0][1]);
    for (const [hx, hy] of hem) ctx.lineTo(hx, hy);
    ctx.quadraticCurveTo(-11, -14, -8, -28);
  };
  fill(ctx, robe, skirt);
  ctx.save();
  ctx.beginPath();
  skirt();
  ctx.clip();
  // Shadow on the far side, light on the near; folds falling from the
  // sash, each with a lit edge; a step-fret border above the hem.
  ctx.globalAlpha = 0.55;
  fill(ctx, "#120c24", () => ctx.ellipse(-9.5, -13, 4, 16, -0.1, 0, tau));
  fill(ctx, robeLit, () => ctx.ellipse(8, -14, 3, 15, 0.1, 0, tau));
  ctx.globalAlpha = 1;
  for (const [x0, x1, i] of [[-5.6, -9.4, 0], [-2.8, -4.6, 1], [0, 0.4, 2], [2.8, 4.6, 3], [5.4, 9, 4]]) {
    const sway = Math.sin(t * 1.6 + i * 1.8) * 0.6;
    crease(ctx, "#120c24", 0.5, x0, -27.4, (x0 + x1) / 2 - 0.6, -14, x1 + sway, -3);
    crease(ctx, "#4a3e7a", 0.3, x0 + 0.7, -27.4, (x0 + x1) / 2 + 0.2, -14, x1 + sway + 0.7, -3);
  }
  for (let k = -12; k < 13; k += 2) {
    const y = -7.4 + Math.sin(t * 1.6 + (k + 12) / 25 * 9) * 0.5;
    ctx.fillStyle = (k / 2) % 2 ? "#f49b2a" : "#3fe0b0";
    ctx.fillRect(k, y, 1, 0.5);
    ctx.fillRect(k + 0.5, y - 0.5, 0.5, 0.5);
    ctx.fillRect(k + 1, y + 0.5, 1, 0.5);
  }
  ctx.restore();
  for (let i = 0; i < 9; i++) {
    const mx = -11 + i * 2.8 + Math.sin(t * 1.4 + i) * 0.8;
    ctx.globalAlpha = 0.6;
    fill(ctx, "#b9a6ff", () => ctx.ellipse(mx, -1 + Math.sin(t * 2 + i) * 0.6, 2.2, 1.2, 0, 0, tau));
    ctx.globalAlpha = 1;
  }
  // Small bones scattered over the cloth, embroidered in bone-white.
  for (const [bx, by] of [[-6, -22], [3, -18], [-3, -12], [6, -10.5], [-8, -16], [1, -25.5], [7, -23.5]]) {
    ctx.fillStyle = boneShade;
    ctx.fillRect(bx, by, 2.2, 0.5);
    ctx.fillRect(bx - 0.3, by - 0.3, 0.6, 0.5);
    ctx.fillRect(bx - 0.3, by + 0.3, 0.6, 0.5);
    ctx.fillRect(bx + 2, by - 0.3, 0.6, 0.5);
    ctx.fillRect(bx + 2, by + 0.3, 0.6, 0.5);
    ctx.fillStyle = bone;
    ctx.fillRect(bx + 0.4, by, 1.4, 0.25);
  }
  // A marigold sash.
  fill(ctx, "#e0662a", () => {
    ctx.moveTo(-8.4, -30);
    ctx.lineTo(7.6, -30);
    ctx.lineTo(7.8, -27);
    ctx.lineTo(-8.2, -27);
    ctx.closePath();
  });
  for (let i = 0; i < 6; i++) fill(ctx, "#ffcc4d", () => ctx.arc(-6.6 + i * 2.6, -28.5, 0.8, 0, tau));

  // The huipil above it.
  fill(ctx, robeLit, () => {
    ctx.moveTo(-8.6, -30);
    ctx.lineTo(8, -30);
    ctx.lineTo(8.6, -40 + breath);
    ctx.quadraticCurveTo(0, -44 + breath, -8.4, -40 + breath);
    ctx.closePath();
  });
  // Its embroidered yoke, and the folds where it falls over the sash.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = ["#7ff5e0", "#f49b2a", "#e8559a"][i % 3];
    ctx.fillRect(-4.2 + i * 1, -40.4 + breath + (i % 2) * 0.5, 0.6, 0.6);
  }
  ctx.fillStyle = "#7ff5e0";
  for (let i = 0; i < 5; i++) ctx.fillRect(-4 + i * 2, -39 + breath, 0.5, 0.5);
  crease(ctx, robe, 0.35, -5, -31.4, 0, -32.2, 5.4, -31.4);
  crease(ctx, robe, 0.3, 3, -38 + breath, 4, -35, 3.4, -31.6);

  // Arms: bone hands, open in welcome when he speaks with her.
  for (const side of [-1, 1]) {
    const sx = side * 8.4,
      sy = -39 + breath;
    const hx = side * (10 + open * 6),
      hy = -30 - open * 6;
    ctx.strokeStyle = robeLit;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo((sx + hx) / 2 + side, (sy + hy) / 2 + 2);
    ctx.stroke();
    ctx.strokeStyle = bone;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo((sx + hx) / 2 + side, (sy + hy) / 2 + 2);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    for (let f = -1; f <= 1; f++) {
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + side * 1.6, hy - 1.4 + f * 1.1);
      ctx.stroke();
    }
  }

  // Calavera face.
  ctx.save();
  ctx.translate(0.5, -48 + breath);
  fill(ctx, bone, () => ctx.ellipse(0, 0, 4.6, 5.2, 0, 0, tau));
  fill(ctx, boneShade, () => ctx.ellipse(-2, 1.4, 1.8, 2.4, 0, 0, tau));
  // Shade under the cheekbones and a curl painted on the chin.
  crease(ctx, boneShade, 0.4, -3.6, 1.8, -2.4, 2.8, -1, 2.2);
  crease(ctx, boneShade, 0.4, 3.8, 1.8, 2.8, 2.8, 1.6, 2.2);
  crease(ctx, "#e8559a", 0.3, -0.8, 4.6, 0.4, 5.2, 1.6, 4.6);
  fill(ctx, ink, () => ctx.ellipse(-1.6, -0.4, 1.4, 1.5, 0, 0, tau));
  fill(ctx, ink, () => ctx.ellipse(2, -0.4, 1.4, 1.5, 0, 0, tau));
  // Her eyes are two small lights.
  ctx.fillStyle = greeting ? "#ffe08a" : "#b9a6ff";
  ctx.fillRect(-1.9, -0.8, 0.8, 0.8);
  ctx.fillRect(1.7, -0.8, 0.8, 0.8);
  fill(ctx, ink, () => {
    ctx.moveTo(0.2, 1.2);
    ctx.lineTo(-0.6, 2.4);
    ctx.lineTo(1, 2.4);
    ctx.closePath();
  });
  ctx.fillStyle = ink;
  for (let k = -2; k <= 2; k++) ctx.fillRect(k * 0.9 - 0.2, 3.4, 0.5, 1);
  // Painted petals around the eyes, turquoise on the brow.
  ctx.fillStyle = "#f49b2a";
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * tau;
    ctx.fillRect(-1.6 + Math.cos(a) * 2.2 - 0.3, -0.4 + Math.sin(a) * 2.2 - 0.3, 0.6, 0.6);
    ctx.fillRect(2 + Math.cos(a) * 2.2 - 0.3, -0.4 + Math.sin(a) * 2.2 - 0.3, 0.6, 0.6);
  }
  ctx.fillStyle = "#3fe0b0";
  ctx.fillRect(-0.6, -4, 1.4, 1.4);
  ctx.restore();

  // Crown of cempasúchil and long green plumes.
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k - 2) * 0.34;
    ctx.strokeStyle = k % 2 ? "#1fa58a" : "#3fe0b0";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0.5, -52 + breath);
    const cx = 0.5 + Math.cos(a) * 6;
    const cy = -56 + breath;
    const ex = 0.5 + Math.cos(a) * 12 + Math.sin(t + k) * 0.6;
    const ey = -52 + breath + Math.sin(a) * 12;
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();
    // Barbs along the quill, catching the light.
    for (let u = 0.3; u < 1; u += 0.1) {
      const bx = (1 - u) ** 2 * 0.5 + 2 * (1 - u) * u * cx + u * u * ex;
      const by = (1 - u) ** 2 * (-52 + breath) + 2 * (1 - u) * u * cy + u * u * ey;
      crease(ctx, k % 2 ? "#3fe0b0" : "#9ff5e0", 0.25, bx, by, bx - 0.6, by - 0.4, bx - 1.2, by + 0.2);
    }
  }
  for (let k = 0; k < 5; k++) {
    // Each cempasúchil in layers of petals, lit at the top.
    fill(ctx, "#b8481a", () => ctx.arc(-4 + k * 2.2, -52.6 + breath, 1.6, 0, tau));
    fill(ctx, k % 2 ? "#e0662a" : "#f49b2a", () => ctx.arc(-4 + k * 2.2, -53 + breath, 1.35, 0, tau));
    fill(ctx, "#ffb347", () => ctx.arc(-4.2 + k * 2.2, -53.5 + breath, 0.8, 0, tau));
    ctx.fillStyle = "#ffe08a";
    ctx.fillRect(-4.5 + k * 2.2, -53.9 + breath, 0.5, 0.5);
  }
  ctx.restore();
}
