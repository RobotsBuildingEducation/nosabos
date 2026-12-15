import {
  celFill, clamp, curveThrough, disc, glowSprite, leaf, lerp, marigoldBloom, mistSprite, rgba, snap, stamp, tau, vgrad,
} from "./smoothArt.js";
import { surface } from "./pixelArt.js";
import { many } from "./villageDetail.js";
import { formChange } from "./mictecacihuatlMotion.js";
import { revealForms } from "./mictecacihuatlMagic.js";
import { diadem, featherFan, moonSkirt, paperTrain, ribsAndCollar, waist } from "./mictecacihuatlRegalia.js";

// Mictecacihuatl, lady of Chicunamictlan, the ninth level, where the dead
// rest. She is far taller than anyone above: she floats under her arch of
// bone and marigolds, and her skirt pours into mist on the road. A calavera
// face painted with marigold petals and turquoise, lit from inside by two
// small lights; a pleated paper fan at her nape, a crown of cempasúchil and
// long quetzal plumes; black hair full of stars streaming behind her with a
// violet rebozo; a dark huipil and enagua embroidered with bones and little
// skulls. Bone hands come out of her wide sleeves and cradle a soul's light
// at her waist; when she speaks she opens her arms to him and the light
// rises. Monarchs (the dead come home as butterflies) circle her and petals
// fall. Kind, not frightening. Where her feet would be is y = 0, up
// negative, three-quarter view turned toward `facing`. The soul she carries
// lights up to reveal her other form, in the regalia of the Mexica.
export const mictecacihuatl = {
  id: "mictecacihuatl",
  name: "Mictecacihuatl",
  x: 470,
  lift: -2,
  width: 64,
  height: 156,
};

const bone = "#f1e8d6";
const boneLit = "#fff8ea";
const boneShade = "#b8a99b";
const robe = "#221a3a";
const robeLit = "#493769";
const robeHi = "#70588e";
const robeDeep = "#130d24";
const panel = "#1a1230";
const ink = "#120a1a";
const marigold = "#f49b2a";
const marigoldDeep = "#e0662a";
const ember = "#b8481a";
const gold = "#ffcc4d";
const goldPale = "#ffe08a";
const turquoise = "#3fe0b0";
const jade = "#1fa58a";
const jadeDeep = "#0e5c4a";
const jadePale = "#9ff5e0";
const rose = "#e8559a";
const lilac = "#b9a6ff";
const shawl = "#4b3a86";
const shawlLit = "#9175d2";
const shawlShade = "#2c2258";
const hair = "#0c0918";
const hairSheen = "#2e3266";
const paper = "#efe6d2";
const paperShade = "#c4b69a";
const warm = "#ffb866";
const moon = "#9d8cf0";

// Her elbows and wrists: resting, cradling the light at her waist, and open
// to welcome him. Near arm, then far.
const ARMS = {
  rest: { near: [[-17.5, -75], [-4.5, -69]], far: [[14.5, -76], [5.5, -70]] },
  open: { near: [[-29, -83], [-45, -88]], far: [[26, -84], [42, -90]] },
};
const SHOULDERS = { near: [-15, -93.6], far: [11.2, -94.4] };
// Her sleeves, a lighter violet than the huipil: light, base, shade.
const SLEEVE = { near: ["#6a5aa6", "#4a3c7c", "#2c2352"], far: ["#4a3c7c", "#33295c", "#1d1638"] };
// Crossed bones and small flowers embroidered over the enagua, by turns.
const EMBROIDERY = [
  [-8, -55], [3, -56], [-13, -45], [-2, -46], [9, -44], [-18, -34], [-7, -35], [4, -34], [15, -33], [-22, -25],
  [-11, -25], [0, -25], [11, -24], [22, -24],
];

const ease = (u) => u * u * (3 - 2 * u);
const frac = (v) => v - Math.floor(v);
const along = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
const offset = (p, n, d, dy = 0) => [p[0] + n[0] * d, p[1] + n[1] * d + dy];

function unit(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
}

// The perpendicular to a direction that points up the screen.
function upward([ux, uy]) {
  return ux <= 0 ? [-uy, ux] : [uy, -ux];
}

function smoothPath(pts) {
  const path = new Path2D();
  curveThrough(path, pts, { closed: true });
  return path;
}

function paint(ctx, style, path) {
  ctx.fillStyle = style;
  ctx.fill(path);
}

// A shape whose back edge catches the warm light of her arch, and whose
// front edge catches the cool light of the sky.
function rimmed(ctx, path, style, rim = 0.6) {
  ctx.save();
  ctx.translate(-0.9, -0.5);
  ctx.globalAlpha = rim;
  paint(ctx, warm, path);
  ctx.translate(1.6, 0.2);
  ctx.globalAlpha = rim * 0.75;
  paint(ctx, moon, path);
  ctx.restore();
  paint(ctx, style, path);
}

// A smooth line through `pts`: a fold, a strand, a stitch.
function strand(ctx, color, width, pts, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  curveThrough(ctx, pts);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

// Many small round shapes in one color, filled at once: [x, y, rx, ry?].
function dots(ctx, color, items) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y, rx, ry = rx] of items) {
    ctx.moveTo(x + rx, y);
    ctx.ellipse(x, y, rx, ry, 0, 0, tau);
  }
  ctx.fill();
}

// Many straight strokes in one color and width, stroked at once.
function lines(ctx, color, width, pairs, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const [[x0, y0], [x1, y1]] of pairs) {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

// Several smooth lines of one color and width, stroked at once.
function strands(ctx, color, width, list, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const pts of list) curveThrough(ctx, pts);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

// Petals pointing away from (cx, cy), `sx` squashing them sideways: one
// path, one fill.
function petalRing(ctx, color, cx, cy, sx, items) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [a, r, length, width] of items) {
    const ux = Math.cos(a) * sx, uy = Math.sin(a);
    const x = cx + ux * r, y = cy + uy * r;
    const nx = -uy * width, ny = ux * width;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + ux * length * 0.45 + nx, y + uy * length * 0.45 + ny, x + ux * length, y + uy * length);
    ctx.quadraticCurveTo(x + ux * length * 0.45 - nx, y + uy * length * 0.45 - ny, x, y);
  }
  ctx.fill();
}

function rhombus(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x - w, y);
  ctx.closePath();
  ctx.fill();
}

// The two edges of a band (cloth, hair, a feather) along `spine`,
// `widths[i]` across at each point.
function ribbon(spine, widths) {
  const a = [], b = [];
  for (let i = 0; i < spine.length; i++) {
    const [ux, uy] = unit(spine[Math.max(0, i - 1)], spine[Math.min(spine.length - 1, i + 1)]);
    const w = widths[i] / 2;
    a.push([spine[i][0] - uy * w, spine[i][1] + ux * w]);
    b.push([spine[i][0] + uy * w, spine[i][1] - ux * w]);
  }
  return [a, b];
}

function band(ctx, style, spine, widths) {
  const [a, b] = ribbon(spine, widths);
  ctx.fillStyle = style;
  ctx.beginPath();
  curveThrough(ctx, [...a, ...b.reverse()], { closed: true });
  ctx.fill();
}

// Lights and mist, baked once.
function lights() {
  return {
    aura: glowSprite(84, "#7f6ae0", 0.32),
    halo: glowSprite(30, "#ffbe78", 0.4),
    soul: glowSprite(16, "#7ff5e0", 0.75),
    eyeWarm: glowSprite(4, "#ffd88a", 0.95),
    eyeCool: glowSprite(4, "#c9b8ff", 0.95),
    eyeJade: glowSprite(4, turquoise, 0.95),
    star: glowSprite(3, "#e6dcff", 0.9),
    pool: mistSprite(130, 16, "#b9a6ff", 0.55),
    wisp: mistSprite(46, 11, "#cdbfff", 0.45),
  };
}

// A monarch, its wings opening and closing (`flap` 0 shut, 1 open).
function monarch(ctx, x, y, size, flap, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(size, size);
  const spread = 0.12 + 0.88 * flap;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * spread, 1);
    disc(ctx, "#1a0e0a", 1.3, -0.5, 1.65, 1.1, -0.45);
    disc(ctx, "#f08a24", 1.2, -0.45, 1.35, 0.85, -0.45);
    disc(ctx, "#1a0e0a", 0.9, 0.7, 1.15, 0.85, 0.5);
    disc(ctx, "#e8761c", 0.85, 0.65, 0.9, 0.62, 0.5);
    disc(ctx, "#fff4e0", 2.5, -1, 0.18);
    disc(ctx, "#fff4e0", 1.6, 1.3, 0.16);
    ctx.restore();
  }
  disc(ctx, "#1a0e0a", 0, 0, 0.28, 1.1);
  ctx.restore();
}

// Monarchs circling her: those on the far side of the circle are drawn
// behind her, the rest in front.
function butterflies(ctx, t, front) {
  for (let i = 0; i < many(3); i++) {
    const a = t * (0.3 + i * 0.06) + i * 2.1;
    const z = Math.sin(a);
    if ((z >= 0) !== front) continue;
    const x = Math.cos(a) * (32 + i * 6);
    const y = -100 + i * 15 + Math.sin(t * 1.7 + i) * 4 + z * 5;
    const flap = Math.abs(Math.sin(t * 10 + i * 1.3));
    monarch(ctx, x, y, 1.45 + z * 0.3, flap, -Math.sign(Math.sin(a) || 1) * 0.5);
  }
}

// Marigold petals falling around her, turning as they fall.
function petals(ctx, t, front) {
  for (let i = 0; i < many(10); i++) {
    if ((i % 2 === 0) !== front) continue;
    const u = frac(t / (11 + (i % 4) * 2.3) + i * 0.137);
    const x = Math.sin(i * 12.9898) * 32 + Math.sin(t * 0.9 + i) * 4 - u * 6;
    const y = -132 + u * 130;
    ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9;
    leaf(ctx, i % 3 ? marigold : marigoldDeep, x, y, 2.2, 0.9, t * 1.8 + i);
  }
  ctx.globalAlpha = 1;
}

// A quetzal plume: a long lens bowed along the curve from its quill (`p0`)
// through `c` to its tip, `width` across at its widest, the quill drawn
// down its middle.
function feather(ctx, style, p0, c, p1, width) {
  const [ux, uy] = unit(p0, p1);
  const nx = -uy * width, ny = ux * width;
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.quadraticCurveTo(c[0] + nx, c[1] + ny, p1[0], p1[1]);
  ctx.quadraticCurveTo(c[0] - nx, c[1] - ny, p0[0], p0[1]);
  ctx.fill();
}
function plume(ctx, root, c, tip, width, deep) {
  feather(ctx, deep ? jadeDeep : jade, root, c, tip, width);
  feather(ctx, deep ? jade : turquoise, root, c, tip, width * 0.45);
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = jadePale;
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(...along(root, c, 0.15));
  ctx.quadraticCurveTo(c[0], c[1], ...along(c, tip, 0.8));
  ctx.stroke();
  ctx.globalAlpha = 1;
}
// Long quetzal plumes rise out of her crown and arc back over her shoulders
// like a train, the longest streaming out behind her with the rebozo; a
// short crest stands up in front. All of them ripple in the river wind.
function plumes(ctx, t, root, fold) {
  for (let i = 6; i >= 0; i--) {
    const wave = Math.sin(t * 1.1 - i * 0.6) * (1.5 + i * 0.5);
    const r = [root[0] - i * 0.4, root[1] + i * 0.3];
    const c = [r[0] - 6 - i * 3.2, r[1] - 26 + i * 2.2 + wave * 0.3];
    const tip = [r[0] - 20 - i * 5.5 + wave, r[1] - 8 + i * 10.5 + wave * 0.4];
    // Sweep the trailing feathers into the fan before the wave reaches
    // the crown, so their tips stay joined to the changing headdress.
    const folded = [r[0] - 10 - i * 3.6, r[1] - 15 + i * 4.2];
    plume(ctx, r, along(c, [folded[0] * 0.7, folded[1] - 4], fold), along(tip, folded, fold), 5 + i * 0.4, i % 2 === 1);
  }
  for (let j = 2; j >= 0; j--) {
    const wave = Math.sin(t * 1.3 + j * 1.1) * 1.2;
    const r = [root[0] + 1 + j, root[1]];
    plume(ctx, r, [r[0] + 3 + j * 4, r[1] - 21 + j * 3], [r[0] + 8 + j * 8 + wave, r[1] - 19 + j * 9], 4 - j * 0.4, j === 1);
  }
}

// The amacuexpalli: a fan of pleated paper at her nape, each pleat tipped
// with red and a tuft of down. Only its back half shows past her head, and
// seen turned it is narrower than it is tall.
function rosette(ctx) {
  ctx.save();
  ctx.rotate(-0.12);
  ctx.scale(0.62, 1);
  const n = 13, radius = 19;
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI * (0.42 + (i / n) * 1.16), a1 = Math.PI * (0.42 + ((i + 1) / n) * 1.16), am = (a0 + a1) / 2;
    const r = radius + (i % 3) * 0.3;
    const wedge = (from, to, style) => {
      ctx.fillStyle = style;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * from, Math.sin(a0) * from);
      ctx.lineTo(Math.cos(a0) * to, Math.sin(a0) * to);
      ctx.lineTo(Math.cos(am) * (to + 1.4), Math.sin(am) * (to + 1.4));
      ctx.lineTo(Math.cos(a1) * to, Math.sin(a1) * to);
      ctx.lineTo(Math.cos(a1) * from, Math.sin(a1) * from);
      ctx.closePath();
      ctx.fill();
    };
    wedge(2, r, i % 2 ? paper : paperShade);
    wedge(r * 0.68, r * 0.78, i % 2 ? "#c43c3c" : "#9a2c30");
    disc(ctx, i % 2 ? paper : "#e2d8c2", Math.cos(am) * (r + 2), Math.sin(am) * (r + 2), 1.35);
  }
  ctx.restore();
}

// Her black hair streams down her back, full of small stars, as if a
// river wind moved it.
function hairFall(ctx, t, rise, light, still) {
  const spine = [], widths = [];
  for (let i = 0; i <= 9; i++) {
    const s = i / 9;
    const wave = Math.sin(t * 1.05 - s * 3.6) * 3.4 * s;
    spine.push([-6 - s * 22 - Math.sin(s * Math.PI) * 5 + wave, -128 + rise * (1 - s) + s * 78 + wave * 0.3]);
    widths.push((13 - s * 3) * (1 - s ** 3 * 0.85));
  }
  band(ctx, vgrad(ctx, -128, -50, [[0, hairSheen], [0.35, hair], [1, hair]]), spine, widths);
  // Loose strands lifting off the end.
  for (const [k, phase] of [[0, 0], [1, 1.9]]) {
    const end = spine[9];
    strand(ctx, hair, 0.6, [spine[6 + k], spine[8], [end[0] - 4 - k * 3 + Math.sin(t * 1.3 + phase) * 2.4, end[1] + 6 + k * 2]]);
  }
  strands(ctx, hairSheen, 0.45, [-0.3, 0.05, 0.4].map((o) => ribbon(spine, widths.map((w) => w * o * 2))[0].slice(1, 8)), 0.8);
  if (still) return;
  const stars = [];
  for (let j = 0; j < many(9); j++) {
    const s = 0.12 + j * 0.095;
    const i = Math.min(8, Math.floor(s * 9));
    const p = along(spine[i], spine[i + 1], s * 9 - i);
    const x = p[0] + Math.sin(j * 7.3) * widths[i] * 0.32;
    stamp(ctx, light.star, x, p[1], (0.5 + 0.5 * Math.sin(t * 2.3 + j * 1.9)) * 0.8);
    stars.push([x, p[1], 0.35]);
  }
  dots(ctx, "#ffffff", stars);
}

// The rebozo: its far end streams out behind her like a veil, edged and
// fringed.
function shawlBack(ctx, t, rise) {
  const spine = [], widths = [];
  for (let i = 0; i <= 9; i++) {
    const s = i / 9;
    const billow = Math.sin(t * 1.2 - s * 4.2) * 4.5 * s;
    spine.push([-9 - s * 38 - s * s * 6 + billow * 0.8, -97 + rise * (1 - s) + s * 60 + billow * 0.6]);
    widths.push(9 + s * 12);
  }
  const g = ctx.createLinearGradient(-9, -97, -50, -40);
  g.addColorStop(0, shawlLit);
  g.addColorStop(0.45, shawl);
  g.addColorStop(1, shawlShade);
  ctx.globalAlpha = 0.9;
  band(ctx, g, spine, widths);
  ctx.globalAlpha = 1;
  const [outer, inner] = ribbon(spine, widths);
  strand(ctx, shawlLit, 0.5, outer.slice(1), 0.8);
  for (const o of [-0.36, 0.36]) {
    const [a] = ribbon(spine, widths.map((w) => w * o * 2));
    strand(ctx, lilac, 0.55, a.slice(1), 0.5);
  }
  for (let i = 1; i < 9; i += 2) rhombus(ctx, rgba(paper, 0.65), spine[i][0], spine[i][1], 0.8, 1.1);
  const [ux, uy] = unit(spine[8], spine[9]);
  for (let j = 0; j <= 6; j++) {
    const p = along(outer[9], inner[9], j / 6);
    strand(ctx, shawlLit, 0.4, [p, [p[0] + ux * 3.4 + Math.sin(t * 2 + j) * 0.8, p[1] + uy * 3.4 + 1]]);
  }
}

function skirt(ctx, t) {
  const hem = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    hem.push([lerp(30, -33, u) + Math.sin(t * 1.3 + u * 7) * 0.8, -2.5 + Math.sin(u * Math.PI) * 3 + Math.sin(t * 1.5 + u * 9) * 1.2]);
  }
  const path = smoothPath([[10.4, -64], [13.4, -54], [18.8, -32], [24.6, -14], ...hem, [-28.4, -14], [-23.4, -32], [-15.6, -54], [-11.8, -64]]);
  rimmed(ctx, path, celFill(ctx, 16, -60, -22, -8, robeLit, robe, robeDeep));
  ctx.save();
  ctx.clip(path);
  // Light down the far side, shadow down the near; folds falling from the
  // sash, each with a lit edge, swinging more toward the hem.
  ctx.globalAlpha = 0.5;
  disc(ctx, robeDeep, -20, -24, 8, 30, 0.22);
  disc(ctx, robeHi, 18, -28, 3.6, 26, -0.22);
  ctx.globalAlpha = 1;
  const folds = [], edges = [];
  for (let i = 0; i < 8; i++) {
    const u = i / 7;
    const top = lerp(-10, 9, u), bottom = lerp(-30, 27, u) + Math.sin(t * 1.4 + i * 1.3) * 1.4;
    const mid = lerp(top, bottom, 0.55);
    folds.push([[top, -62], [mid - 0.8, -32], [bottom, -2]]);
    edges.push([[top + 0.9, -62], [mid + 0.2, -32], [bottom + 1.1, -2]]);
  }
  strands(ctx, robeDeep, 1.5, folds, 0.65);
  strands(ctx, "#4c3f82", 0.5, edges, 0.8);
  const sway = (x, y) => Math.sin(t * 1.4 + x * 0.25) * 0.9 * ((y + 64) / 62);
  // Crossed bones in bone-white, and four-petalled flowers; then a band of
  // little skulls with marigolds between them.
  const bones = [], knobs = [], petalsA = [], petalsB = [], hearts = [];
  for (const [i, [bx, by]] of EMBROIDERY.entries()) {
    const x = bx + sway(bx, by);
    if (i % 2) {
      for (let p = 0; p < 4; p++) {
        const a = (p / 4) * tau + 0.4;
        (p % 2 ? petalsA : petalsB).push([x + Math.cos(a) * 0.9, by + Math.sin(a) * 0.9, 0.6]);
      }
      hearts.push([x, by, 0.45]);
      continue;
    }
    for (const s of [-1, 1]) {
      bones.push([[x - 1.3, by - s], [x + 1.3, by + s]]);
      knobs.push([x - 1.3, by - s, 0.42], [x + 1.3, by + s, 0.42]);
    }
  }
  const skulls = [], sockets = [], blooms = [];
  for (let j = 0; j <= 12; j++) {
    const u = j / 12;
    const bx = lerp(26, -30, u);
    const x = bx + sway(bx, -18);
    const y = -18 + Math.sin(u * Math.PI) * 1.8 + Math.sin(t * 1.5 + u * 9) * 0.5;
    skulls.push([x, y, 1.3, 1.2], [x, y + 1.1, 0.8, 0.6]);
    sockets.push([x - 0.5, y + 0.05, 0.38], [x + 0.5, y + 0.05, 0.38]);
    if (j < 12) blooms.push([x - 2.33, y + 0.3, 0.55]);
  }
  lines(ctx, boneShade, 0.5, bones);
  dots(ctx, bone, [...knobs, ...skulls]);
  dots(ctx, ink, sockets);
  dots(ctx, rose, petalsA);
  dots(ctx, turquoise, petalsB);
  dots(ctx, goldPale, hearts);
  dots(ctx, marigold, blooms);
  // A stepped fret above the hem, in marigold and turquoise.
  for (const [color, dy] of [[marigold, 0], [turquoise, 2.2]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    let last = null;
    for (let j = 0; j <= 30; j++) {
      const u = j / 30;
      const x = lerp(31, -35, u);
      const y = -10 + dy + Math.sin(u * Math.PI) * 2 + Math.sin(t * 1.5 + u * 9) * 0.9 + (j % 2 ? -0.9 : 0.9);
      if (last === null) ctx.moveTo(x, y);
      else ctx.lineTo(x, last);
      ctx.lineTo(x, y);
      last = y;
    }
    ctx.stroke();
  }
  // Below the knees she thins into mist.
  ctx.fillStyle = vgrad(ctx, -24, 1, [[0, rgba(lilac, 0)], [0.55, rgba(lilac, 0.35)], [1, rgba("#ddd4ff", 0.85)]]);
  ctx.fillRect(-40, -24, 78, 26);
  ctx.restore();
}

// The faja: marigold red, woven with gold and turquoise, knotted at her
// near hip with its fringed ends swinging.
function sash(ctx, t) {
  for (const [k, length, phase] of [[0, 21, 0], [1, 17, 1.3]]) {
    const spine = [];
    for (let i = 0; i <= 5; i++) {
      const s = i / 5;
      spine.push([-12.6 + k * 2.2 - s * 2 + Math.sin(t * 1.6 - s * 3 + phase) * 1.4 * s, -64 + s * length]);
    }
    band(ctx, k ? ember : marigoldDeep, spine, spine.map((_, i) => 2.6 - i * 0.12));
    const end = spine[5];
    for (let j = -1; j <= 1; j++) {
      strand(ctx, gold, 0.35, [[end[0] + j * 0.7, end[1]], [end[0] + j * 0.8 + Math.sin(t * 2 + j) * 0.4, end[1] + 2.4]]);
    }
  }
  const sashBand = new Path2D();
  sashBand.moveTo(-12.4, -69.6);
  sashBand.quadraticCurveTo(-1, -68.2, 10.9, -69.8);
  sashBand.lineTo(11.1, -62.6);
  sashBand.quadraticCurveTo(-1, -61, -12.6, -62.3);
  sashBand.closePath();
  rimmed(ctx, sashBand, celFill(ctx, 0, -70, 0, -62, "#f07a36", marigoldDeep, ember));
  strand(ctx, gold, 0.45, [[-12.3, -67.8], [-1, -66.4], [10.9, -68]]);
  strand(ctx, turquoise, 0.45, [[-12.4, -64.2], [-1, -62.9], [11, -64.4]]);
  for (let j = 0; j < 8; j++) {
    const x = lerp(-10, 9.4, j / 7);
    rhombus(ctx, j % 2 ? rose : goldPale, x, -65.6 + Math.sin((j / 7) * Math.PI) * 1.3, 0.7, 0.9);
  }
  disc(ctx, ember, -12, -65.4, 2.3, 1.9);
  disc(ctx, marigoldDeep, -12.2, -65.8, 1.6, 1.3);
}

// Her neck: a few vertebrae against the dark.
function neck(ctx, rise) {
  ctx.fillStyle = robeDeep;
  ctx.fillRect(-0.6, -113 + rise, 5.2, 14);
  for (let j = 0; j < 4; j++) {
    const x = 1.4 + j * 0.55, y = -100.6 - j * 2.9 + rise;
    disc(ctx, boneShade, x, y + 0.4, 2.4, 1.2);
    disc(ctx, bone, x + 0.3, y, 2, 1);
  }
}

// The huipil: dark cotton with an embroidered yoke and a centre panel of
// diamonds, chest rising as she breathes.
function huipil(ctx, rise) {
  const r = rise;
  const torso = smoothPath([
    [-11, -64.5], [-13.2, -77], [-14.6, -87 + r * 0.6], [-16, -93.4 + r], [-9.8, -98.4 + r], [-3.6, -99.8 + r],
    [5.6, -100.2 + r], [11.8, -95.2 + r], [12.8, -86 + r * 0.6], [11, -76], [9.8, -64.5],
  ]);
  rimmed(ctx, torso, celFill(ctx, 13, -99, -13, -68, robeHi, robeLit, robe));
  ctx.save();
  ctx.clip(torso);
  ctx.globalAlpha = 0.45;
  disc(ctx, robeDeep, -14, -80, 4.4, 16);
  ctx.globalAlpha = 1;
  const yoke = new Path2D();
  yoke.moveTo(-10.4, -99.4 + r);
  yoke.lineTo(10, -100 + r);
  yoke.lineTo(9.2, -91 + r);
  yoke.quadraticCurveTo(-0.5, -90 + r, -9.8, -90.4 + r);
  yoke.closePath();
  paint(ctx, panel, yoke);
  for (let j = 0; j < 13; j++) {
    ctx.fillStyle = [marigold, turquoise, rose][j % 3];
    ctx.fillRect(lerp(-9.2, 8.6, j / 12) - 0.4, -97.9 + r + (j % 2) * 0.6, 0.8, 0.8);
  }
  ctx.strokeStyle = goldPale;
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  for (let j = 0; j <= 12; j++) {
    const x = lerp(-9, 8.4, j / 12), y = -94.8 + r + (j % 2 ? -0.6 : 0.6);
    if (j) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.stroke();
  for (let j = 0; j < 12; j++) disc(ctx, lilac, lerp(-8.6, 8, j / 11), -92.3 + r, 0.3);
  ctx.beginPath();
  ctx.moveTo(-1.2, -90.4 + r);
  ctx.lineTo(3.4, -90.6 + r);
  ctx.lineTo(3.6, -64.5);
  ctx.lineTo(-1.4, -64.5);
  ctx.closePath();
  ctx.fillStyle = panel;
  ctx.fill();
  for (let j = 0; j < 6; j++) {
    const y = -87.6 + j * 4.3 + r * (1 - j / 6);
    rhombus(ctx, j % 2 ? turquoise : marigold, 1.1, y, 1.5, 1.6);
    disc(ctx, ink, 1.1, y, 0.35);
  }
  strand(ctx, rose, 0.35, [[-1.1, -90], [-1.3, -65]], 0.8);
  strand(ctx, rose, 0.35, [[3.3, -90.2], [3.5, -65]], 0.8);
  strand(ctx, robeDeep, 0.7, [[9.6, -92 + r], [8.2, -80], [7.4, -66]], 0.7);
  strand(ctx, robeHi, 0.45, [[-9, -90 + r], [-8.4, -78], [-8.8, -66]], 0.6);
  ctx.restore();
}

// Three strands of jade, and an obsidian mirror ringed in gold.
function necklace(ctx, t, rise) {
  const strands = [[jade, 4.4, 0.85], [turquoise, 6.8, 0.8], [jadePale, 9.4, 0.75]];
  const shadows = [], golds = [], shine = [], beads = strands.map(() => []);
  for (const [j, [, sag, r]] of strands.entries()) {
    for (let b = 0; b <= 12; b++) {
      const u = b / 12;
      const x = lerp(-6.6 - j * 1.3, 7.8 + j * 1.2, u);
      const y = -99.4 + rise + Math.sin(u * Math.PI) * sag;
      shadows.push([x + 0.2, y + 0.3, r]);
      (b % 4 === 2 ? golds : beads[j]).push([x, y, r]);
      shine.push([x - 0.25, y - 0.3, r * 0.3]);
    }
  }
  dots(ctx, robeDeep, shadows);
  for (const [j, [color]] of strands.entries()) dots(ctx, color, beads[j]);
  dots(ctx, gold, golds);
  dots(ctx, rgba("#ffffff", 0.6), shine);
  const x = 0.6, y = -86.4 + rise;
  for (const d of [-1.6, 0, 1.6]) {
    strand(ctx, gold, 0.3, [[x + d, y + 2.6], [x + d * 1.2, y + 5]]);
    disc(ctx, gold, x + d * 1.2, y + 5.2, 0.6);
  }
  disc(ctx, gold, x, y, 3.3);
  disc(ctx, "#0d0916", x, y, 2.5);
  ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 0.7);
  leaf(ctx, lilac, x - 1.7, y - 0.4, 2.6, 0.55, -0.5);
  ctx.globalAlpha = 1;
}

// Long bone fingers: curled up around the light, or open to him.
function boneHand(ctx, t, wrist, dir, open, far) {
  const a0 = Math.atan2(dir[1], dir[0]);
  const curl = -clamp(dir[0] * 2, -1, 1);
  const spread = lerp(0.16, 0.34, open);
  const fold = lerp(0.75, 0.18, open) + Math.sin(t * 1.6 + (far ? 1 : 0)) * 0.06;
  const [shade, lit] = far ? [boneShade, bone] : [bone, boneLit];
  disc(ctx, shade, wrist[0] + dir[0], wrist[1] + dir[1], 1.6, 1.2, a0);
  const base = offset(wrist, dir, 1.6);
  const bones = [], joints = [];
  for (let f = 0; f < 4; f++) {
    let a = a0 + (f - 1.5) * spread;
    let p = base;
    const scale = f === 3 ? 0.8 : 1;
    for (const [length, turn] of [[3.2, 0], [2.4, fold], [1.8, fold * 0.8]]) {
      a += curl * turn;
      const q = [p[0] + Math.cos(a) * length * scale, p[1] + Math.sin(a) * length * scale];
      bones.push([p, q]);
      joints.push([q[0], q[1], 0.42]);
      p = q;
    }
  }
  let a = a0 + curl * 0.9;
  let p = offset(wrist, dir, 0.8);
  for (const length of [2.2, 1.8]) {
    a -= curl * 0.35;
    const q = [p[0] + Math.cos(a) * length, p[1] + Math.sin(a) * length];
    bones.push([p, q]);
    joints.push([q[0], q[1], 0.45]);
    p = q;
  }
  lines(ctx, shade, 0.62, bones);
  dots(ctx, lit, joints);
}

// An arm in its wide bell sleeve, the bell hanging open below the forearm,
// embroidered at the cuff, bones coming out of the dark inside.
function arm(ctx, t, { shoulder, elbow, wrist }, far, open) {
  const [light, base, shade] = SLEEVE[far ? "far" : "near"];
  const u1 = unit(shoulder, elbow), u2 = unit(elbow, wrist);
  const n1 = upward(u1), n2 = upward(u2);
  const upper = smoothPath([offset(shoulder, n1, 3.8), offset(elbow, n1, 3.2), offset(elbow, n1, -3.2), offset(shoulder, n1, -3.6)]);
  rimmed(ctx, upper, celFill(ctx, elbow[0], elbow[1] - 7, elbow[0] + 2, elbow[1] + 8, light, base, shade), 0.35);
  const stripe = along(shoulder, elbow, 0.5);
  strand(ctx, marigold, 0.6, [offset(stripe, n1, 3.5), offset(stripe, n1, -3.4)]);
  strand(ctx, turquoise, 0.45, [offset(stripe, n1, 3.4, 1), offset(stripe, n1, -3.3, 1)]);
  const cuff = along(elbow, wrist, 0.6);
  // The opening becomes symmetrical as the forearm turns upright.
  const spread = Math.min(1, Math.abs(u2[0]) * 2);
  const droop = 4 * spread + 4 * Math.abs(u2[0]);
  const flutter = Math.sin(t * 1.5 + (far ? 1.4 : 0)) * 0.9 * spread;
  const top = offset(cuff, n2, 4.4);
  const bottom = offset(cuff, n2, -4.4 - 1.4 * spread, droop);
  bottom[0] += flutter;
  const bell = smoothPath([offset(elbow, n2, 3.2), top, bottom, offset(along(elbow, cuff, 0.4), n2, -3.8, droop * 0.6)]);
  rimmed(ctx, bell, celFill(ctx, cuff[0], cuff[1] - 6, cuff[0], cuff[1] + droop + 5, light, base, shade), 0.35);
  disc(ctx, base, elbow[0], elbow[1], 3.2);
  // The rose lining showing round the dark inside of the sleeve, then its
  // embroidered edge.
  const mouth = along(top, bottom, 0.5);
  const [ox, oy] = unit(top, bottom);
  const across = Math.hypot(bottom[0] - top[0], bottom[1] - top[1]) / 2;
  disc(ctx, far ? "#6a2440" : "#9a3458", mouth[0], mouth[1], across - 0.2, 1.5, Math.atan2(oy, ox));
  disc(ctx, ink, mouth[0] + u2[0] * 0.5, mouth[1] + u2[1] * 0.5, across - 1.2, 1, Math.atan2(oy, ox));
  const bulge = offset(mouth, u2, 0.8);
  strand(ctx, marigold, 0.8, [top, bulge, bottom]);
  strand(ctx, turquoise, 0.6, [offset(top, u2, -1.2), offset(bulge, u2, -1.2), offset(bottom, u2, -1.2)]);
  for (let j = 1; j < 6; j++) {
    const p = offset(along(top, bottom, j / 6), u2, -2.2);
    disc(ctx, paper, p[0], p[1], 0.3);
  }
  // Radius and ulna, the wrist, the hand.
  const from = offset(mouth, u2, 0.4);
  strand(ctx, boneShade, 0.7, [offset(from, n2, 0.6), offset(wrist, n2, 0.3)]);
  strand(ctx, far ? boneShade : bone, 0.8, [offset(from, n2, -0.5), offset(wrist, n2, -0.25)]);
  disc(ctx, far ? bone : boneLit, wrist[0], wrist[1], 1.1, 0.9);
  boneHand(ctx, t, wrist, u2, open, far);
}

// The same gesture without the sleeves. Paired bones below the elbow,
// broad mosaic cuffs and a gold disc at the shoulder.
function bareArm(ctx, t, { shoulder, elbow, wrist }, far, open) {
  const dir = unit(elbow, wrist);
  const normal = upward(dir);
  const lit = far ? bone : boneLit;
  strand(ctx, boneShade, 3.2, [shoulder, elbow]);
  strand(ctx, lit, 1.8, [shoulder, elbow]);
  for (const side of [-1, 1]) {
    const mid = offset(along(elbow, wrist, 0.45), normal, side * 1.25);
    strand(ctx, lit, 1.3, [elbow, mid, wrist]);
  }
  disc(ctx, boneShade, ...elbow, 2.2);
  disc(ctx, lit, ...elbow, 1.65);
  for (const [a, b, u] of [[shoulder, elbow, 0.38], [elbow, wrist, 0.76]]) {
    const p = along(a, b, u);
    ctx.save();
    ctx.translate(...p);
    ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
    ctx.fillStyle = ink;
    ctx.fillRect(-3.3, -3.8, 6.6, 7.6);
    ctx.fillStyle = gold;
    ctx.fillRect(-2.8, -3.4, 5.6, 6.8);
    ctx.fillStyle = jadeDeep;
    ctx.fillRect(-1.9, -3.6, 3.8, 7.2);
    for (const y of [-2.2, 0, 2.2]) disc(ctx, turquoise, 0, y, 1.5, 0.86);
    ctx.restore();
  }
  disc(ctx, ink, ...shoulder, 4.9);
  disc(ctx, gold, ...shoulder, 4.4);
  disc(ctx, jadeDeep, ...shoulder, 3.3);
  disc(ctx, turquoise, ...shoulder, 2.25);
  disc(ctx, jadePale, shoulder[0] - 0.6, shoulder[1] - 0.6, 0.8);
  boneHand(ctx, t, wrist, dir, open, far);
}

// The near end of the rebozo over her far shoulder, hanging down her side.
function drapeFar(ctx, t, rise) {
  const spine = [];
  for (let i = 0; i <= 6; i++) {
    const s = i / 6;
    spine.push([8 + s * 7 + Math.sin(t * 1.3 - s * 3) * 1.6 * s, -100 + rise * (1 - s) + s * 42]);
  }
  const widths = spine.map((_, i) => 6 - i * 0.35);
  band(ctx, vgrad(ctx, -100, -58, [[0, shawlLit], [0.3, shawl], [1, shawlShade]]), spine, widths);
  const [a, b] = ribbon(spine, widths);
  strand(ctx, lilac, 0.45, ribbon(spine, widths.map((w) => w * 0.5))[0], 0.55);
  strand(ctx, shawlShade, 0.5, b.slice(1), 0.8);
  for (let j = 0; j <= 4; j++) {
    const p = along(a[6], b[6], j / 4);
    strand(ctx, shawlLit, 0.4, [p, [p[0] + Math.sin(t * 2 + j) * 0.6, p[1] + 3.2]]);
  }
}

// The rebozo over her near shoulder, where it wraps round to the back.
function capNear(ctx, t, rise) {
  const cap = smoothPath([
    [-4.6, -100.6 + rise], [-11.6, -99.2 + rise], [-17.4, -94.6 + rise], [-18.8, -88.6 + rise * 0.5], [-16.2, -87.4],
    [-12.8, -91.2 + rise], [-7.6, -95.8 + rise],
  ]);
  rimmed(ctx, cap, celFill(ctx, -6, -101, -18, -86, shawlLit, shawl, shawlShade));
  strand(ctx, lilac, 0.5, [[-6, -98.6 + rise], [-12.4, -96.8 + rise], [-16.6, -90.8]], 0.6);
  for (let j = 0; j <= 3; j++) {
    const p = along([-18.8, -88.6 + rise * 0.5], [-16.2, -87.4], j / 3);
    strand(ctx, shawlLit, 0.4, [p, [p[0] - 0.4 + Math.sin(t * 2 + j) * 0.5, p[1] + 3]]);
  }
}

// The light of someone resting, the same as the souls in the meadow.
function soulPosition(t, open) {
  // Once released it floats independently of the arc of her wrists.
  const rest = [1.1, -74.7 - Math.sin(t * 0.6) * 1.1];
  return along(rest, [3, -80 + Math.sin(t * 1.7) * 1.5], open);
}

function soulLight(ctx, t, [x, y], open, light) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
  stamp(ctx, light.soul, x, y, 0.7 + pulse * 0.25 + open * 0.15, 1.3 + open * 0.35);
  const lean = Math.sin(t * 3.1) * 0.7;
  const flicker = new Path2D();
  flicker.moveTo(x - 2, y + 0.8);
  flicker.quadraticCurveTo(x - 1.7, y - 2.5, x + lean, y - 5.6 - Math.sin(t * 7.3) * 0.7);
  flicker.quadraticCurveTo(x + 1.7, y - 2.5, x + 2, y + 0.8);
  flicker.quadraticCurveTo(x, y + 2.5, x - 2, y + 0.8);
  paint(ctx, rgba("#c8fff0", 0.9), flicker);
  disc(ctx, "#ffffff", x, y - 0.3, 1.1, 1.4);
  for (let i = 0; i < 4; i++) {
    const u = frac(t * 0.5 + i / 4);
    disc(ctx, rgba(jadePale, (1 - u) * 0.8), x + Math.sin(u * 7 + i * 2) * 2, y - 2 - u * 12, 0.35);
  }
}

// The calavera, turned toward him: a high dome, cheekbones and upper jaw
// in one piece, painted with marigold petals round the eyes, turquoise on
// the brow and pink on the cheeks, the upper teeth, and a crown of
// cempasúchil on a band of jade. None of it changes shape, so in the scene
// it is painted once (FACE is its box, head-centred) and stamped.
const FACE = { x: -14, y: -22, w: 28, h: 33 };
const templeShadow = new Path2D("M-11 -8 Q-8 -7 -6.5 -7.5 Q-8.2 -4.5 -6.8 -2 Q-6.5 0.4 -4.4 1.5 Q-5.6 3.4 -4 5 Q-2.2 6.2 -0.2 5.8 L0.6 9.8 L-10 10Z");
const foreheadLight = new Path2D("M-6 -8 Q-1 -13 5 -11.2 Q9 -10 9.4 -6.4 Q7 -8.2 4.5 -8.3 Q0.2 -8.9 -3 -7.4Z");

function face(ctx, mexica = false) {
  const skull = new Path2D();
  skull.ellipse(0.4, -2.4, 9.9, 9.7, 0, 0, tau);
  curveThrough(skull, [[-7.2, -1], [-1, -0.5], [8.6, -2.4], [10, 1.6], [9.2, 5.4], [7.6, 8.4], [3.6, 9.4], [-1.6, 8.8], [-5.4, 6.8], [-7.8, 3]], { closed: true });
  rimmed(ctx, skull, bone);
  ctx.save();
  ctx.clip(skull);
  paint(ctx, boneShade, templeShadow);
  paint(ctx, boneLit, foreheadLight);
  strands(ctx, boneShade, 0.55, [[[-6.6, 3.4], [-3.6, 4.8], [-0.4, 3.8]], [[9.4, 3.8], [8, 5.8], [5.8, 5.6]]]);
  if (mexica) {
    paint(ctx, "#262136", new Path2D("M-10 -1 L-5 -3 L0 -4 L4 -2 L9 -4 L11 -1 L10 3 L7 4 L4 2 L0 4 L-9 2Z"));
    for (const [ex, ey, squash, rot] of EYES) {
      disc(ctx, "#d63b30", ex, ey - 0.35, 4.2 * squash, 4.2, rot);
      disc(ctx, ink, ex, ey, 3.75 * squash, 3.7, rot);
    }
    strand(ctx, "#b33428", 1.4, [[-4.4, 5.7], [-1.4, 7.4], [6, 7.8], [9, 6.8]]);
  } else facePaint(ctx);
  const nose = new Path2D();
  nose.moveTo(4.6, 3.1);
  nose.quadraticCurveTo(3.3, 4.6, 3.8, 5.9);
  nose.lineTo(4.6, 5.4);
  nose.lineTo(5.4, 5.9);
  nose.quadraticCurveTo(5.8, 4.6, 4.6, 3.1);
  paint(ctx, ink, nose);
  ctx.restore();
  ctx.fillStyle = mexica ? "#902330" : boneShade;
  ctx.fillRect(-1.8, 7.5, 10.4, 1.8);
  ctx.fillStyle = boneLit;
  for (let j = 0; j < 7; j++) {
    const w = lerp(1.25, 0.95, j / 6);
    ctx.fillRect(lerp(-1.2, 8, j / 6) - w / 2 + 0.12, 7.6, w - 0.24, 1.55);
  }
  strand(ctx, ink, 0.25, [[-1.6, 9.25], [8.4, 9.15]], 0.7);
  if (mexica) diadem(ctx);
  else flowerCrown(ctx);
}

function facePaint(ctx) {
  dots(ctx, rgba(rose, 0.22), [[-3.2, 5.2, 2, 1.4], [8.6, 4.8, 1.3, 1.2]]);
  // A spiral on the temple, the gem and dots on the brow.
  const spiral = [];
  for (let s = 0; s <= 1.001; s += 0.1) spiral.push([-5.4 + Math.cos(s * 3 * Math.PI) * (0.3 + s * 2), -5.4 + Math.sin(s * 3 * Math.PI) * (0.3 + s * 2)]);
  strand(ctx, rose, 0.45, spiral);
  rhombus(ctx, turquoise, 3.4, -7.2, 1.4, 1.9);
  rhombus(ctx, jadePale, 3.1, -7.8, 0.45, 0.6);
  dots(ctx, rose, [[1.3, -7.4, 0.4], [5.5, -7.4, 0.4], [3.4, -10, 0.4]]);
  // The eyes: a ring of petals, a deep socket, a lit brow.
  for (const [ex, ey, squash, rot] of EYES) {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(rot);
    for (const odd of [0, 1]) {
      const ring = [];
      for (let p = odd; p < 10; p += 2) ring.push([(p / 10) * tau + 0.2, 3.45, 2.4, 0.95]);
      petalRing(ctx, odd ? marigold : marigoldDeep, 0, 0, squash, ring);
    }
    ctx.scale(squash, 1);
    disc(ctx, ink, 0, 0, 3.2, 3.35);
    strand(ctx, boneLit, 0.55, [[-2.8, -2.1], [0, -3.7], [2.8, -2.1]]);
    ctx.restore();
  }
  // A painted smile curling up from the corners of the teeth.
  strands(ctx, rose, 0.42, [[[-1.8, 8.4], [-3.6, 7.8], [-4.4, 6.2]], [[8.8, 8.2], [9.6, 7.2], [9.8, 5.8]]]);
}

function flowerCrown(ctx) {
  ctx.strokeStyle = jade;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(0.4, -2.4, 9.3, 9.1, 0, -2.85, -0.3);
  ctx.stroke();
  for (let j = 0; j < 9; j++) {
    const a = lerp(-2.8, -0.42, j / 8);
    leaf(ctx, j % 2 ? "#2f6a3a" : "#3f8a48", 0.4 + Math.cos(a) * 10, -2.4 + Math.sin(a) * 9.9, 3.2, 1, a + (j % 2 ? 0.5 : -0.5));
  }
  for (let j = 0; j < 9; j++) {
    const a = lerp(-2.8, -0.42, j / 8);
    marigoldBloom(ctx, 0.4 + Math.cos(a) * 10.2, -2.4 + Math.sin(a) * 10.1, j % 2 ? 2.2 : 2.6, j % 2 ? marigoldDeep : marigold);
  }
}
// Eye sockets: centre, how turned (squashed), tilt.
const EYES = [[-0.8, 0.5, 0.95, 0.12], [6.9, 0.2, 0.68, -0.12]];

// The head as it moves: the mouth opening as the lower jaw drops when she
// speaks, the glow deep in the sockets, two small lights for eyes that
// close for a moment now and then, and jade ear spools with a gold bell.
function head(ctx, t, [hx, hy], { tilt, talk, blink, warmEyes, light, still, sprite, mexica }) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(tilt);
  disc(ctx, ink, 3.6, 9.4, 5, 0.3 + talk * 12);
  if (sprite) ctx.drawImage(sprite, FACE.x, FACE.y, FACE.w, FACE.h);
  else face(ctx, mexica);
  dots(ctx, rgba(mexica ? turquoise : warmEyes ? "#ffb347" : lilac, 0.22), EYES.map(([ex, ey, squash]) => [ex, ey + 0.5, 1.5 * squash, 1.5]));
  ctx.save();
  ctx.translate(-5.6, 5.8);
  ctx.rotate(talk);
  ctx.translate(5.6, -5.8);
  const jaw = smoothPath([[-6.6, 6], [-4.4, 8.8], [-1.4, 9.5], [3.8, 9.8], [8.2, 9.3], [8.8, 11.2], [6.4, 13.6], [2.4, 14.6], [-2.2, 13.6], [-5.6, 10.8]]);
  rimmed(ctx, jaw, mexica ? ink : celFill(ctx, 6, 9, -3, 15, boneLit, bone, boneShade), 0.5);
  ctx.fillStyle = mexica ? "#b33428" : boneShade;
  ctx.fillRect(-1.6, 9.3, 10, 1.3);
  ctx.fillStyle = bone;
  for (let j = 0; j < 7; j++) {
    const w = lerp(1.2, 0.9, j / 6);
    ctx.fillRect(lerp(-1, 7.8, j / 6) - w / 2 + 0.12, 9.4, w - 0.24, 1.1);
  }
  strand(ctx, boneShade, 0.5, [[-3.6, 12.6], [1.6, 14], [6.2, 12.8]], 0.8);
  if (!mexica) dots(ctx, marigold, Array.from({ length: 5 }, (_, p) => [2.4 + Math.cos((p / 5) * tau) * 0.95, 12.4 + Math.sin((p / 5) * tau) * 0.95, 0.42]));
  disc(ctx, turquoise, 2.4, 12.4, 0.6);
  ctx.restore();
  for (const [ex, ey, squash] of [[-0.6, 0.9, 1], [7.1, 0.6, 0.75]]) {
    if (!still) stamp(ctx, mexica ? light.eyeJade : warmEyes ? light.eyeWarm : light.eyeCool, ex, ey, 0.8 * (1 - blink), mexica ? 1.15 : 0.7);
    disc(ctx, mexica ? jadePale : warmEyes ? goldPale : "#e6dcff", ex, ey, (mexica ? 0.88 : 0.62) * squash, (mexica ? 1.1 : 0.62) * (1 - blink) + 0.04);
  }
  const swing = Math.sin(t * 1.5) * 0.4;
  if (mexica) {
    disc(ctx, gold, -8, 5, 3.8);
    disc(ctx, jadeDeep, -8, 5, 3.1);
    disc(ctx, turquoise, -8, 5, 2.1);
    disc(ctx, goldPale, -8, 5, 1);
    rhombus(ctx, gold, -8 + swing, 11.4, 1.8, 4.3);
    rhombus(ctx, jade, -8 + swing, 11.4, 1.1, 2.6);
    ctx.restore();
    return;
  }
  strand(ctx, gold, 0.4, [[-6.8, 6.9], [-7 + swing, 10.4]]);
  disc(ctx, gold, -7 + swing, 10.8, 0.65);
  disc(ctx, jade, -6.8, 4.8, 2.1);
  disc(ctx, turquoise, -6.8, 4.8, 1.6);
  disc(ctx, gold, -6.8, 4.8, 0.7);
  ctx.restore();
}

// Paints `draw` once into a sprite at the screen's resolution `res` (the
// box `w`×`h`, its origin `ox`, `oy` in), keeping it until `res` changes.
function baked(cache, key, res, [ox, oy, w, h], draw) {
  let sprite = cache.get(key);
  if (!sprite || sprite.res !== res) {
    sprite = surface(w, h, (c) => {
      c.lineCap = "round";
      c.lineJoin = "round";
      c.translate(-ox, -oy);
      draw(c);
    }, res);
    cache.set(key, sprite);
  }
  return sprite;
}
const ROSETTE = [-17, -25, 34, 50];
const FAN = [-41, -36, 82, 49];
const SKIRT = [-23, -67, 45, 70];
const CHEST = [-16, -102, 30, 39];

// `mood.still` (no glow, mist, butterflies or petals) is for her portrait.
export function createMictecacihuatl() {
  const state = { last: -1, open: 0 };
  const sprites = new Map();
  let light = null;
  return function drawMictecacihuatl(ctx, x, y, facing, time, greeting, mood = {}) {
    light ||= lights();
    const t = time || 0;
    const dt = clamp(t - state.last, 0, 0.1);
    const k = state.last < 0 || dt === 0 ? 1 : 1 - Math.exp(-2.4 * dt);
    state.last = t;
    state.open = lerp(state.open, greeting ? 1 : 0, k);
    const still = Boolean(mood.still);
    const change = formChange(still ? 0 : mood.timeHere ?? t);
    const open = lerp(ease(state.open), 1, change.reach);
    const bob = -3 + Math.sin(t * 0.8) * 1.8 - 3 * change.light;
    const rise = Math.sin(t * 1.1) * 0.7;
    const blinkAt = frac(t / 4.7 + 0.3);
    const blink = still || blinkAt > 0.04 ? 0 : Math.sin((blinkAt / 0.04) * Math.PI);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.translate(snap(ctx, x), snap(ctx, y));
    if (!still) {
      stamp(ctx, light.aura, 0, -86 + bob, 0.7 + Math.sin(t * 0.9) * 0.12);
      // Her mist pools on the road under her and creeps away along it.
      stamp(ctx, light.pool, 0, -1, 0.8 + Math.sin(t * 0.7) * 0.1);
      for (let i = 0; i < many(6); i++) {
        const u = frac(t * 0.04 + i / 6);
        stamp(ctx, light.wisp, (i % 2 ? 1 : -1) * (12 + u * 48), -1.5 - u * 3, Math.sin(u * Math.PI) * 0.6, 0.7 + u * 0.7);
      }
    }
    ctx.scale(facing, 1);
    ctx.translate(0, bob);
    const pose = {};
    for (const side of ["near", "far"]) {
      const [restElbow, restWrist] = ARMS.rest[side];
      const [openElbow, openWrist] = ARMS.open[side];
      const offer = Math.sin(t * 0.6) * 1.1 * (1 - open);
      const drift = Math.sin(t * 1.2 + (side === "near" ? 0 : 1.9)) * 1.6 * open;
      const lift = 12 * Math.sin(open * Math.PI) + 4 * change.reach;
      pose[side] = {
        shoulder: [SHOULDERS[side][0], SHOULDERS[side][1] + rise],
        elbow: [lerp(restElbow[0], openElbow[0], open), lerp(restElbow[1], openElbow[1], open) + rise * 0.6],
        wrist: [lerp(restWrist[0], openWrist[0], open), lerp(restWrist[1], openWrist[1], open) - offer + drift - lift],
      };
    }
    if (!still) {
      butterflies(ctx, t, false);
      petals(ctx, t, false);
      stamp(ctx, light.halo, -3, -118 + rise, 0.6 + Math.sin(t * 1.3) * 0.1);
    }
    const soul = soulPosition(t, open);
    const talk = greeting ? 0.03 + 0.05 * (0.5 + 0.5 * Math.sin(t * 3.1)) : 0.012;
    const tilt = Math.sin(t * 0.5) * 0.03 + open * 0.07 - change.light * 0.14;
    // Both forms use the same skeleton so the moving edge can pass over
    // her hands and mouth in the middle of a greeting.
    const res = still || !ctx.canvas.smooth ? 0 : ctx.canvas.res;
    function piece(key, box, draw) {
      if (res) ctx.drawImage(baked(sprites, key, res, box, draw), ...box);
      else draw(ctx);
    }
    function figure(mexica) {
      if (mexica) paperTrain(ctx, t, rise);
      else shawlBack(ctx, t, rise);
      hairFall(ctx, t, rise, light, still);
      if (mexica) {
        ctx.save();
        ctx.translate(0, -116 + rise);
        ctx.rotate(tilt * 0.6);
        piece("fan", FAN, featherFan);
        ctx.restore();
        ctx.save();
        ctx.translate(0, -64);
        ctx.rotate(Math.sin(t * 1.2) * 0.02);
        ctx.translate(0, 64);
        piece("skirt", SKIRT, moonSkirt);
        ctx.restore();
        neck(ctx, rise);
        ctx.save();
        ctx.translate(0, rise);
        piece("chest", CHEST, ribsAndCollar);
        ctx.restore();
        waist(ctx, t);
      } else {
        plumes(ctx, t, [0, -130 + rise], ease(Math.min(1, change.mexica * 2.3)));
        ctx.save();
        ctx.translate(-8.5, -116 + rise);
        piece("rosette", ROSETTE, rosette);
        ctx.restore();
        skirt(ctx, t);
        sash(ctx, t);
        neck(ctx, rise);
        huipil(ctx, rise);
        necklace(ctx, t, rise);
      }
      const drawArm = mexica ? bareArm : arm;
      drawArm(ctx, t, pose.far, true, open);
      if (!mexica) drapeFar(ctx, t, rise);
      if (!still) soulLight(ctx, t, soul, open, light);
      drawArm(ctx, t, pose.near, false, open);
      if (!mexica) capNear(ctx, t, rise);
      head(ctx, t, [3, -120 + rise * 0.8], {
        tilt, talk, blink, warmEyes: Boolean(greeting), light, still, mexica,
        sprite: res ? baked(sprites, mexica ? "mexica" : "face", res, [FACE.x, FACE.y, FACE.w, FACE.h], c => face(c, mexica)) : null,
      });
    }
    revealForms(ctx, change, soul, figure);
    if (!still) {
      for (let i = 0; i < 5; i++) {
        const wx = lerp(-24, 22, i / 4) + Math.sin(t * 0.6 + i * 1.7) * 4;
        stamp(ctx, light.wisp, wx, -1 + Math.sin(t * 0.9 + i) * 1.2, 0.45 + Math.sin(t * 0.7 + i * 2) * 0.12, 0.75);
      }
      butterflies(ctx, t, true);
      petals(ctx, t, true);
    }
    ctx.restore();
  };
}

export const drawMictecacihuatl = createMictecacihuatl();
