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
  ctx.translate(Math.round(x), Math.round(y));
  ctx.globalAlpha = 0.8 + Math.sin(t * 0.9) * 0.15;
  ctx.drawImage(aura, -30, -62);
  ctx.globalAlpha = 1;
  ctx.scale(facing, 1);

  // The skirt, ending in mist instead of feet.
  fill(ctx, robe, () => {
    ctx.moveTo(-8, -28);
    ctx.lineTo(7, -28);
    ctx.quadraticCurveTo(11, -14, 12, -2);
    ctx.lineTo(-12, -2);
    ctx.quadraticCurveTo(-11, -14, -8, -28);
  });
  for (let i = 0; i < 9; i++) {
    const mx = -11 + i * 2.8 + Math.sin(t * 1.4 + i) * 0.8;
    ctx.globalAlpha = 0.6;
    fill(ctx, "#b9a6ff", () => ctx.ellipse(mx, -1 + Math.sin(t * 2 + i) * 0.6, 2.2, 1.2, 0, 0, tau));
    ctx.globalAlpha = 1;
  }
  // Small bones scattered over the cloth.
  ctx.fillStyle = boneShade;
  for (const [bx, by] of [[-6, -22], [3, -18], [-3, -12], [6, -8], [-8, -6], [1, -26], [8, -24]]) {
    ctx.fillRect(bx, by, 2.4, 0.7);
    ctx.fillRect(bx - 0.4, by - 0.3, 0.7, 1.3);
    ctx.fillRect(bx + 2.2, by - 0.3, 0.7, 1.3);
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
  ctx.fillStyle = "#7ff5e0";
  for (let i = 0; i < 5; i++) ctx.fillRect(-4 + i * 2, -40 + breath, 1, 1);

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
    ctx.quadraticCurveTo(0.5 + Math.cos(a) * 6, -56 + breath, 0.5 + Math.cos(a) * 12 + Math.sin(t + k) * 0.6, -52 + breath + Math.sin(a) * 12);
    ctx.stroke();
  }
  for (let k = 0; k < 5; k++) {
    fill(ctx, k % 2 ? "#e0662a" : "#f49b2a", () => ctx.arc(-4 + k * 2.2, -53 + breath, 1.5, 0, tau));
    ctx.fillStyle = "#ffcc4d";
    ctx.fillRect(-4.3 + k * 2.2, -53.4 + breath, 0.7, 0.7);
  }
  ctx.restore();
}
