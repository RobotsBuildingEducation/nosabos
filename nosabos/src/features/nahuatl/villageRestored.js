import { blit, line, oval, polygon, rect } from "./pixelArt.js";
import { celFill } from "./smoothArt.js";
import { glowSprite } from "./villageMagic.js";

// What comes back to life up top as Huitzilin's notes come home (map
// coordinates; the scene draws these over the place, behind its people):
//   nixtamal   a clay olla of corn soaking on the kitchen fire, steaming
//   embroidery a new embroidered cloth on the courtyard line, by her shawl
//   ofrenda    an ofrenda in the courtyard with her photo, marigolds, candles
//   slate      a slate of Nahuatl words Xochitl is studying, by the house
//   lullaby    Xochitl hums: small lights drift up from her
//   photo      (the ending) the dog's photo beside hers, a tortilla and water
//   eats       a bowl and a cup by Weyitatah: he eats again
//   beans      beans and squash planted at the edge of the milpa
export const RESTORED = {
  village: { olla: { x: 166, y: 266 }, cloth: { x: 486, y: 196 }, ofrenda: { x: 424, y: 264 }, slate: { x: 622, y: 266 } },
  farm: { bowl: { x: 606, y: 276 }, beans: { from: 300, to: 540, y: 272 } },
};

const tau = 2 * Math.PI;
let flame = null;
let warm = null;

function steam(ctx, x, y, t, n = 5) {
  for (let i = 0; i < n; i++) {
    const age = (t * 0.25 + i / n) % 1;
    ctx.globalAlpha = 0.35 * (1 - age);
    oval(ctx, "#f4ece0", x + Math.sin(age * 6 + i) * 3, y - age * 24, 1 + age * 3, 1 + age * 2);
  }
  ctx.globalAlpha = 1;
}

function olla(ctx, { x, y }, t) {
  flame ||= glowSprite(8, "255,170,90", 0.6);
  // Three hearth stones and the fire between them.
  ctx.globalAlpha = 0.8 + Math.sin(t * 9) * 0.1;
  blit(ctx, flame, Math.round(x - 8), Math.round(y - 10));
  ctx.globalAlpha = 1;
  for (const dx of [-7, 0, 7]) oval(ctx, "#5a4a44", x + dx, y - 1, 2.5, 2);
  rect(ctx, Math.sin(t * 11) > 0 ? "#ffb347" : "#ff8a2a", x - 3, y - 4, 6, 2);
  // The olla, with the corn showing at its mouth.
  oval(ctx, celFill(ctx, x - 6, y - 14, x + 6, y - 9, "#ca8552", "#964c32", "#5c3030"), x, y - 10, 7, 6);
  rect(ctx, "#6a3420", x - 5, y - 17, 10, 2);
  oval(ctx, "#f2c14e", x, y - 17, 4, 1);
  rect(ctx, "#ffe08a", x - 2, y - 18, 1, 1);
  rect(ctx, "#fff3c4", x + 1, y - 18, 1, 1);
  steam(ctx, x, y - 20, t);
}

function cloth({ x, y }, ctx, t) {
  const sway = Math.round(Math.sin(t * 1.2) * 0.6);
  rect(ctx, celFill(ctx, x - 8 + sway, y, x + 8 + sway, y + 3, "#fff6dd", "#efe3cd", "#c6b6ac"), x - 8 + sway, y, 16, 18);
  rect(ctx, "#d6cab2", x - 8 + sway, y + 16, 16, 2);
  // Flowers in four colors, and a hummingbird in the middle: her stitch.
  const thread = ["#d24f7a", "#f0913a", "#3ba39a", "#f4c542"];
  for (let i = 0; i < 4; i++) {
    rect(ctx, thread[i], x - 6 + sway + i * 4, y + 2, 2, 2);
    rect(ctx, thread[(i + 2) % 4], x - 6 + sway + i * 4, y + 13, 2, 2);
  }
  rect(ctx, "#2f8a6a", x - 2 + sway, y + 7, 4, 2);
  rect(ctx, "#2f8a6a", x - 3 + sway, y + 6, 1, 1);
  rect(ctx, "#e0304a", x + 2 + sway, y + 8, 1, 1);
  rect(ctx, "#2a1c24", x + 3 + sway, y + 8, 2, 1);
  for (let i = 0; i < 8; i++) line(ctx, "#bf877e", x - 7 + sway + i * 2, y + 18, x - 7 + sway + i * 2, y + 20 + (i % 2));
}

// A small framed photo: `who` is "her" (silver braids) or "dog".
function photo(ctx, x, y, who) {
  rect(ctx, "#6a4a2e", x - 4, y - 6, 8, 9);
  rect(ctx, "#e8dcc0", x - 3, y - 5, 6, 7);
  if (who === "her") {
    oval(ctx, "#e6e2dc", x, y - 2, 2, 2);
    rect(ctx, "#a8694a", x - 1, y - 2, 2, 2);
    rect(ctx, "#3a4f86", x - 2, y, 4, 2);
  } else {
    rect(ctx, "#3a3038", x - 2, y - 1, 4, 2);
    rect(ctx, "#3a3038", x - 2, y - 3, 1, 2);
    rect(ctx, "#3a3038", x + 1, y - 3, 1, 2);
    rect(ctx, "#e6b65e", x - 1, y + 1, 2, 1);
  }
}

function ofrenda(ctx, { x, y }, t, dogToo) {
  flame ||= glowSprite(8, "255,170,90", 0.6);
  warm ||= glowSprite(22, "255,190,110", 0.3);
  ctx.globalAlpha = 0.7 + Math.sin(t * 2) * 0.1;
  blit(ctx, warm, Math.round(x - 22), Math.round(y - 34));
  ctx.globalAlpha = 1;
  // Two steps under a white cloth, with papel picado above.
  rect(ctx, "#5a3a2e", x - 16, y - 8, 32, 8);
  rect(ctx, "#6e4a3a", x - 11, y - 15, 22, 7);
  rect(ctx, "#f4eee0", x - 16, y - 9, 32, 2);
  rect(ctx, "#f4eee0", x - 11, y - 16, 22, 2);
  for (let i = 0; i < 6; i++) rect(ctx, ["#d84f8a", "#f49b2a", "#5fc9c0"][i % 3], x - 15 + i * 5, y - 36 + (i % 2), 4, 4);
  line(ctx, "#5a4466", x - 16, y - 36, x + 16, y - 36);
  // Marigolds, candles, her photo; at the end, his beside it.
  for (let i = 0; i < 9; i++) oval(ctx, i % 2 ? "#f49b2a" : "#e0662a", x - 16 + i * 4, y - 9, 1.5, 1.5);
  photo(ctx, dogToo ? x - 4 : x, y - 18, "her");
  if (dogToo) {
    photo(ctx, x + 6, y - 18, "dog");
    // A tortilla before his photo, and a bowl of water nobody drinks.
    oval(ctx, "#e8c88a", x + 6, y - 11, 3, 1);
    oval(ctx, "#6a8aa8", x + 13, y - 10, 2, 1);
    rect(ctx, "#bfe6ee", x + 12, y - 11, 2, 1);
  }
  for (const dx of [-13, 13]) {
    rect(ctx, "#efe4cc", x + dx, y - 14, 1, 5);
    const flick = Math.sin(t * 9 + dx) > 0.3 ? 1 : 0;
    blit(ctx, flame, Math.round(x + dx - 8), Math.round(y - 24));
    rect(ctx, "#ffb347", x + dx, y - 16 - flick, 1, 2);
  }
}

function slate({ x, y }, ctx) {
  polygon(ctx, "#4a3428", [x - 7, y, x - 5, y - 16, x + 6, y - 16, x + 8, y]);
  rect(ctx, "#26302c", x - 5, y - 14, 11, 12);
  // Chalk words: short lines of practice.
  for (const [dx, dy, w] of [[-4, -12, 6], [-4, -10, 8], [-4, -7, 5], [-4, -5, 7]]) rect(ctx, "#e8eee8", x + dx, y + dy, w, 1);
}

function humming(ctx, t, x) {
  for (let i = 0; i < 4; i++) {
    const age = (t * 0.3 + i / 4) % 1;
    ctx.globalAlpha = Math.sin(age * Math.PI) * 0.8;
    const px = x + 4 + Math.sin(age * 5 + i) * 5,
      py = 236 - age * 30;
    rect(ctx, i % 2 ? "#ffe08a" : "#bff7ee", px, py, 1, 1);
    rect(ctx, i % 2 ? "#ffe08a" : "#bff7ee", px + 1, py - 1, 1, 2);
  }
  ctx.globalAlpha = 1;
}

function bowl({ x, y }, ctx, t) {
  oval(ctx, "#8a4a2e", x, y - 2, 4, 2);
  oval(ctx, "#5a2e1e", x, y - 3, 3, 1);
  rect(ctx, "#6a3a2a", x + 6, y - 5, 3, 4);
  steam(ctx, x, y - 4, t, 3);
}

function beans({ from, to, y }, ctx, t) {
  for (let x = from; x < to; x += 22) {
    // A pole with a bean vine, and a squash flower at its foot.
    line(ctx, "#6e4c31", x, y, x, y - 18);
    for (let k = 0; k < 6; k++) {
      const vx = x + Math.sin(k * 1.4 + x) * 2;
      rect(ctx, k % 2 ? "#4f8a3a" : "#3f7a2e", vx, y - 3 - k * 3, 2, 2);
    }
    oval(ctx, "#3f7a2e", x + 8, y, 4, 2);
    const open = Math.sin(t * 0.5 + x) > -0.3;
    rect(ctx, "#f4b44a", x + 7, y - 2 - (open ? 1 : 0), open ? 3 : 2, 2);
  }
}

// Draws what's back for this place. `xochitlX` is where she stands.
export function drawRestored(ctx, place, set, t, xochitlX = 596) {
  if (!set?.size) return;
  const spots = RESTORED[place];
  if (!spots) return;
  if (place === "village") {
    if (set.has("nixtamal")) olla(ctx, spots.olla, t);
    if (set.has("embroidery")) cloth(spots.cloth, ctx, t);
    if (set.has("ofrenda")) ofrenda(ctx, spots.ofrenda, t, set.has("photo"));
    if (set.has("slate")) slate(spots.slate, ctx);
    if (set.has("lullaby")) humming(ctx, t, xochitlX);
  } else if (place === "farm") {
    if (set.has("beans")) beans(spots.beans, ctx, t);
    if (set.has("eats")) bowl(spots.bowl, ctx, t);
  }
}

// Huitzilin's bundle at the river: what she still carries. `left` is 0 to 1.
export function drawBundle(ctx, x, y, left) {
  if (left <= 0.01) return;
  const s = 0.4 + left * 0.6;
  if (ctx.canvas.smooth) {
    smoothBundle(ctx, x, y, s, left);
    return;
  }
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(s, s);
  oval(ctx, "#3a4f86", 0, -5, 7, 5);
  oval(ctx, "#283a66", -2, -4, 4, 3);
  rect(ctx, "#c9d6f0", -6, -7, 12, 1);
  polygon(ctx, "#3a4f86", [-2, -10, 0, -14, 2, -10]);
  ctx.fillStyle = "#e8dcc0";
  for (let i = 0; i < Math.ceil(left * 4); i++) ctx.fillRect(-4 + i * 2.5, -11 - (i % 2), 2, 3);
  ctx.restore();
}

// The same bundle, painted smooth: an indigo cloth tied at the top, the
// notes tucked into its fold.
function smoothBundle(ctx, x, y, s, left) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(0.5, 0.2, 8, 1.4, 0, 0, tau);
  ctx.fill();
  const notes = Math.ceil(left * 4);
  for (let i = 0; i < notes; i++) {
    ctx.save();
    ctx.translate(-3.8 + i * 2.5, -9.5 - (i % 2) * 0.8);
    ctx.rotate((i - 1.5) * 0.18);
    ctx.fillStyle = "#efe4c8";
    ctx.beginPath();
    ctx.roundRect(-1, -2, 2.1, 4.2, 0.4);
    ctx.fill();
    ctx.fillStyle = "rgba(120,96,64,0.45)";
    ctx.fillRect(-0.55, -1, 1.2, 0.25);
    ctx.fillRect(-0.55, -0.2, 1, 0.25);
    ctx.restore();
  }
  ctx.fillStyle = celFill(ctx, -7, -10, 6, 0, "#5a72b0", "#3a4f86", "#202c52");
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.bezierCurveTo(-8.2, -4, -6.5, -8.4, -2.2, -8.8);
  ctx.quadraticCurveTo(0, -7.6, 2.2, -8.8);
  ctx.bezierCurveTo(6.5, -8.4, 8.2, -4, 7, 0);
  ctx.closePath();
  ctx.fill();
  // The folds of the cloth, and its embroidered hem.
  ctx.strokeStyle = "rgba(18,26,52,0.5)";
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.moveTo(-3.6, -7.6);
  ctx.quadraticCurveTo(-4.6, -3.8, -3, -0.3);
  ctx.moveTo(2.6, -7.8);
  ctx.quadraticCurveTo(4.2, -4, 3.2, -0.3);
  ctx.stroke();
  ctx.strokeStyle = "rgba(201,214,240,0.75)";
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(-6.6, -1.6);
  ctx.quadraticCurveTo(0, -0.4, 6.6, -1.6);
  ctx.stroke();
  for (let i = -5; i <= 5; i += 2.5) {
    ctx.fillStyle = i % 5 ? "#e2603a" : "#f2b84a";
    ctx.beginPath();
    ctx.arc(i, -1.05 + Math.abs(i) * 0.05, 0.35, 0, tau);
    ctx.fill();
  }
  // The knot and its two ears.
  ctx.fillStyle = "#2c3d6c";
  ctx.beginPath();
  ctx.ellipse(0, -9, 1.6, 1.1, 0, 0, tau);
  ctx.fill();
  ctx.fillStyle = "#4a62a0";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 0.8, -9.4);
    ctx.quadraticCurveTo(side * 3.4, -12.4, side * 2.8, -13.2);
    ctx.quadraticCurveTo(side * 1.4, -11.6, side * 0.2, -9.8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export { tau };
