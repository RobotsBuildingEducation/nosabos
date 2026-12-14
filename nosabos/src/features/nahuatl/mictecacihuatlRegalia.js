// Her Mexica form. The red-striped paper, star eyes and moon on the blue
// skirt draw on the death goddess in the Codex Borgia. The feather fan
// follows the curve of the marigold arch in this scene.
import { celFill, disc, leaf, lerp, tau } from "./smoothArt.js";

const obsidian = "#10142a";
const red = "#d53931";
const garnet = "#862236";
const gold = "#ffbe41";
const sun = "#fff1a3";
const shell = "#fff6dc";
const jade = "#00746d";
const turquoise = "#29dfca";
const glint = "#b0fff2";

function trace(ctx, path, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(path);
}

function enamel(ctx, shape, color, edge = obsidian, width = 0.7) {
  const path = new Path2D(shape);
  trace(ctx, path, edge, width * 2);
  ctx.fillStyle = color;
  ctx.fill(path);
}

function starEye(ctx, x, y, size) {
  disc(ctx, obsidian, x, y, size * 1.2);
  disc(ctx, red, x, y, size);
  disc(ctx, shell, x, y + size * 0.18, size * 0.88, size * 0.73);
  disc(ctx, obsidian, x, y + size * 0.32, size * 0.44);
}

// Painted once behind the moving head. The short inner fan is folded
// paper with a double red band, the long outer one two ranks of feathers.
export function featherFan(ctx) {
  for (let i = -9; i <= 9; i++) {
    ctx.save();
    const a = i * 0.203;
    ctx.rotate(a);
    const length = 34 + 5 * Math.sin(a) ** 2 - (i % 2 ? 3 : 0);
    const dark = i % 2 ? "#103957" : "#035e60";
    const lit = i % 2 ? "#0cb8ac" : "#55f1c5";
    ctx.scale(1, length / 34);
    ctx.transform(1, 0, Math.sin(a * 2) * 0.09, 1, 0, 0);
    enamel(ctx, "M0 -9 Q-7 -26 0 -34 Q6 -28 3 -20 L1 -21 L2 -18 Z", dark, obsidian, 0.45);
    enamel(ctx, "M0 -14 Q-1 -24 0 -34 Q5 -27 2 -22 L.5 -23 L2 -20 Z", i % 2 ? jade : "#11ac91", dark, 0.2);
    leaf(ctx, lit, 0, -34, 17, 1.35, Math.PI / 2 + 0.07);
    leaf(ctx, lit, 0, -28, 4.5, 0.72, 0.91);
    leaf(ctx, lit, 0, -26, 3.6, 0.52, 0.84);
    disc(ctx, i % 2 ? shell : sun, 0, -28, 0.7, 1.35);
    leaf(ctx, i % 2 ? garnet : red, 0, -25, 18, 4.6, Math.PI / 2);
    leaf(ctx, gold, 0, -25, 16, 1, Math.PI / 2);
    ctx.restore();
  }
  for (let i = -8; i <= 8; i++) {
    ctx.save();
    ctx.rotate(i * 0.245);
    enamel(ctx, "M-1 -6 L-2.7 -20 L0 -22 L2.7 -20 L1 -6 Z", shell, obsidian, 0.45);
    ctx.fillStyle = "#c8ad91";
    ctx.fill(new Path2D("M0 -22 L2.7 -20 L1 -6 L0 -6 Z"));
    ctx.fillStyle = red;
    ctx.fillRect(-2.35, -18.7, 4.7, 1.6);
    ctx.fillRect(-2.1, -16.4, 4.2, 0.7);
    disc(ctx, shell, 0, -22, 0.9);
    if (Math.abs(i) >= 5) starEye(ctx, 0, -13.4, 1.65);
    ctx.restore();
  }
}

// The diadem sits just above the sockets, with the central ornament set
// off-centre to follow the turn of the skull.
export function diadem(ctx) {
  enamel(ctx, "M-10 -3 L-12 -14 L-6 -14 L-6 -17 L-1 -17 L-1 -20 L7 -20 L7 -17 L11 -17 L11 -9 L10 -5 Q2 -9 -10 -3Z", obsidian);
  enamel(ctx, "M-9 -6 L-10 -12 H-4 V-15 H1 V-18 H5 V-15 H9 V-8 Q1 -11 -9 -6Z", jade, gold, 0.8);
  for (let i = 0; i < 9; i++) {
    const x = -8 + 2 * i;
    const y = -7 - Math.sin(i * 0.32) * 2.5;
    ctx.fillStyle = i % 2 ? turquoise : glint;
    ctx.fillRect(x - 0.65, y - 2.8, 1.4, 2.5);
    disc(ctx, gold, x, y + 0.8, 0.65);
  }
  enamel(ctx, "M-2 -12 L3 -18 L8 -12 L3 -5 Z", gold);
  starEye(ctx, 3, -11.5, 3.25);
  enamel(ctx, "M3 -8 L5 -5 L3 -2.8 L1 -5Z", turquoise, obsidian, 0.4);
}

// Paper strips tied at her back turn in the wind. Both edges follow
// the same curve so the painted stripes travel with the paper.
export function paperTrain(ctx, t, rise) {
  for (let i = 0; i < 3; i++) {
    const x = -24 - i * 10 + Math.sin(t * 1.4 + i) * 3;
    const y = -22 - i * 12 + Math.sin(t * 1.2 + i) * 3;
    const path = new Path2D();
    path.moveTo(-7, -113 + rise);
    path.bezierCurveTo(-21 - i * 6, -93, x + 7, y - 10, x, y);
    ctx.lineCap = "butt";
    trace(ctx, path, obsidian, 8.4);
    trace(ctx, path, i === 1 ? shell : "#dccba9", 7.4);
    trace(ctx, path, celFill(ctx, -19, -102, -30, -27, garnet, red, garnet), 4.2);
    trace(ctx, path, i === 1 ? shell : "#dcb99a", 1.7);
    ctx.lineCap = "round";
    disc(ctx, gold, x, y, 1.4);
    leaf(ctx, turquoise, x, y + 1, 6, 2, 2.1);
  }
}

const skirt = new Path2D("M-13 -65 Q-18 -50 -18 -32 L-21 -5 Q0 0 19 -5 L15 -38 L11 -65Z");
const moon = new Path2D("M-8 -40 Q-6 -30 1 -32 Q8 -33 7 -42 Q12 -32 5 -27 Q-3 -22 -9 -31 Q-11 -36 -8 -40Z");
const hem = new Path2D("M-23 -17 Q0 -12 22 -17");
const fret = new Path2D("M-4 2 H-1 V-1 H1 V1 H4 V-3 H-3 V-1");

// The blue skirt, a white crescent holding a star and a stepped fret.
export function moonSkirt(ctx) {
  trace(ctx, skirt, "#ffce81", 1.1);
  ctx.fillStyle = celFill(ctx, 18, -40, -19, -38, "#178baf", "#11577e", "#152d59");
  ctx.fill(skirt);
  ctx.save();
  ctx.clip(skirt);
  const panel = celFill(ctx, 15, -28, -15, -36, "#184566", "#133456", "#112240");
  enamel(ctx, "M-10 -64 H10 L14 -12 H-15 Z", panel, turquoise, 1.2);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    enamel(ctx, "M12 -60 H14 L19 -16 H16Z", red, shell, 0.55);
    for (let j = 0; j < 7; j++) disc(ctx, gold, 8 + j * 0.55, -56 + j * 6, 0.7);
    ctx.restore();
  }
  for (let i = 0; i < 9; i++) {
    const a = i * tau / 9;
    disc(ctx, turquoise, Math.sin(a) * 10.5, -36 - Math.cos(a) * 13, 0.65);
  }
  trace(ctx, moon, gold, 1.5);
  ctx.fillStyle = celFill(ctx, 8, -40, -8, -31, shell, "#ffe5ac", "#e6b76b");
  ctx.fill(moon);
  starEye(ctx, 0, -38, 3.1);
  trace(ctx, hem, obsidian, 12);
  trace(ctx, hem, gold, 10);
  trace(ctx, hem, jade, 8);
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(i * 9, -14 - i * i * 0.42);
    trace(ctx, fret, shell, 1.1);
    ctx.restore();
  }
  // Folds cast a shadow across the woven border as well as the cloth.
  ctx.fillStyle = "#1812334d";
  ctx.fill(new Path2D("M-12 -62 L-14 0 L-18 0 Z M9 -66 L14 0 L11 0 Z M-5 -65 L-6 -47 L-9 -57Z"));
  ctx.fillStyle = "#ffecd329";
  ctx.fill(new Path2D("M-12 -58 L-18 0 L-19 0 Z M8 -52 L10 0 L11 0 Z"));
  ctx.restore();
  for (let i = -7; i <= 7; i++) {
    const x = i * 2.75 - 1, y = -3.2 - i * i * 0.047;
    disc(ctx, gold, x, y, 1);
    disc(ctx, i % 2 ? turquoise : shell, x, y + 2, 0.85, 1.55);
  }
}

// A rib cage against the night. The gold-rimmed obsidian mirror in her
// collar is the same one she wears over the huipil.
export function ribsAndCollar(ctx) {
  enamel(ctx, "M-15 -95 Q-2 -106 12 -96 L10 -81 L6 -72 L9 -65 H-10 L-7 -74 L-13 -85 Z", obsidian);
  const ivory = celFill(ctx, 0, -90, -13, -88, shell, "#e8d9c3", "#b19e98");
  for (let i = 0; i < 5; i++) {
    const y = -88 + i * 3.6;
    const r = 11.7 - i * 1.2;
    const rib = new Path2D();
    rib.moveTo(-r - 1.5, y - 2);
    rib.quadraticCurveTo(-r - 1, y + 4, 1, y);
    rib.quadraticCurveTo(r + 1, y + 3.5, r, y - 2);
    trace(ctx, rib, "#967567", 2.7);
    trace(ctx, rib, ivory, 1.65);
    disc(ctx, shell, 1, y, 1.9, 2);
  }
  const collar = new Path2D("M-15 -96 Q1 -80 13 -96 L7 -100 Q2 -96 -6 -100Z");
  trace(ctx, collar, gold, 2.6);
  ctx.fillStyle = celFill(ctx, 8, -99, -11, -94, "#189989", jade, "#07485b");
  ctx.fill(collar);
  for (let i = 0; i < 11; i++) {
    const x = -10 + i * 1.9;
    disc(ctx, i % 2 ? gold : glint, x, -98 + Math.sin(i * Math.PI / 10) * 3.4, 0.72);
  }
  for (let i = 0; i < 15; i++) {
    const u = i / 14, x = lerp(-14, 12.4, u);
    const y = -96 + Math.sin(u * Math.PI) * 6.5;
    disc(ctx, i % 3 ? turquoise : sun, x, y, 0.78, 1.85, (0.5 - u) * 1.9);
    disc(ctx, gold, x, y + 3.3, 0.62);
  }
  disc(ctx, gold, 1, -88, 4.4);
  disc(ctx, obsidian, 1, -88, 3.3);
  leaf(ctx, glint, -1.5, -88.4, 3.7, 0.8, -0.55);
}

export function waist(ctx, t) {
  const sash = celFill(ctx, 13, -68, -14, -63, "#e85739", red, garnet);
  enamel(ctx, "M-14 -70 Q0 -67 12 -70 L13 -61 Q0 -58 -15 -61 Z", sash, gold, 1);
  for (let i = -3; i <= 3; i++) {
    const x = i * 3.8 - 1;
    const y = -64 - i * i * 0.18;
    disc(ctx, garnet, x, y, 1.9);
    disc(ctx, shell, x, y, 1.15);
    leaf(ctx, gold, x, y + 4, 4.5, 2.2, 1.6 + Math.sin(t * 1.8 + i) * 0.18);
  }
  enamel(ctx, "M-6 -64 L0 -70 L6 -64 L0 -55 Z", jade, gold, 1);
  enamel(ctx, "M-3 -64 L0 -67 L3 -64 L0 -59 Z", turquoise);
  disc(ctx, glint, 0, -64, 1.2);
}
