// Player companions redrawn on the RPG WORLD pixel grid (16 texels per tile),
// matching the NPCs (npcSprites.js) and props (propSprites.js): dark outline,
// hue-shifted shading lit from the upper left, square pixels.
//
// Same six pets and identities as rpgCompanionSprites.js (which stays the
// high-res art for Stories avatars). Directional (down/up/left; right mirrors
// left). dog/alien animate from the walk cycle (frame 0..5, 0 = standing);
// ghost/robot/slime/axolotl self-animate from a steady ~130ms clock.
//
// Cell: 24×24 texels = 1.5×1.5 tiles; feet rest on y = 20.

export const GRID_PET_SPRITE = { width: 24, height: 24, footY: 20 };

const OUTLINE = [0x24, 0x1a, 0x2a];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(hex, target, amt) {
  const [r, g, b] = hexToRgb(hex);
  const c = (v, t) => Math.round(v + (t - v) * amt).toString(16).padStart(2, "0");
  return `#${c(r, target[0])}${c(g, target[1])}${c(b, target[2])}`;
}
const lo = (hex, a = 0.24) => mix(hex, [40, 24, 70], a);
const hi = (hex, a = 0.22) => mix(hex, [255, 248, 225], a);
const tones = (base) => ({ hi: hi(base), hi2: hi(base, 0.45), base, lo: lo(base), lo2: lo(base, 0.45) });

const DOG = { fur: tones("#dd8a34"), belly: tones("#fbe8c4"), ear: tones("#9a5424"), collar: tones("#2f6fd0"), nose: "#2a1a1a", tongue: "#f27a8a", eye: "#24182c" };
const ALIEN = { body: tones("#9a7fd6"), spot: "#b9a4ea", eye: "#2a1f45", leg: tones("#6e52b4"), cheek: "#e89ad0" };
const GHOST = { body: tones("#e6ecfa"), eye: "#3b3f6b", cheek: "#f3b8cf" };
const ROBOT = { metal: tones("#9fb4c9"), screen: "#222a38", eye: "#5fe0d8", bulb: "#ff9a3c", tread: tones("#3c4350"), panel: "#f2c14e" };
const SLIME = { body: tones("#5fc92e"), eye: "#1c2a14", glint: "#f2c14e", cheek: "#f59aa8", mouth: "#2a4a1a" };
const AXO = { body: tones("#f7a6cf"), belly: tones("#fdeef6"), gill: tones("#fb7185"), tip: "#e8365a", eye: "#2a1830", cheek: "#f4789c" };

// Smooth rounded silhouette rows centered in the 24-wide cell (between
// texels 11 and 12); superellipse exponents shape the top/bottom.
function blob(rx, h, { pTop = 2, pBottom = 2 } = {}) {
  const rows = [];
  for (let i = 0; i < h; i++) {
    const v = ((i + 0.5) / h) * 2 - 1;
    const pw = v < 0 ? pTop : pBottom;
    const hw = rx * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), pw)), 1 / pw);
    const half = Math.max(1, Math.round(hw));
    rows.push([12 - half, 11 + half]);
  }
  return rows;
}

function painter(ctx) {
  const R = (c, x, y, w = 1, h = 1) => {
    if (!c || w <= 0 || h <= 0) return;
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  // Rounded mass from row spans, shaded: lit top/left, shadow right/bottom.
  const mass = (t, y0, spans, { shade = true } = {}) => {
    spans.forEach(([a, b], i) => R(t.base, a, y0 + i, b - a + 1, 1));
    if (!shade) return;
    spans.forEach(([a, b], i) => {
      R(t.lo, b, y0 + i, 1, 1);
      if (i < 2) R(t.hi, a + 1, y0 + i, Math.max(1, Math.floor((b - a) / 2)), 1);
      else if (i < spans.length - 2) R(t.hi, a, y0 + i, 1, 1);
    });
    const [la, lb] = spans[spans.length - 1];
    R(t.lo, la, y0 + spans.length - 1, lb - la + 1, 1);
  };
  return { R, mass };
}

function outline(cell) {
  const ctx = cell.getContext("2d");
  const { width: w, height: h } = cell;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 100;
  const marks = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 0) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) marks.push((y * w + x) * 4);
    }
  }
  marks.forEach((i) => {
    d[i] = OUTLINE[0];
    d[i + 1] = OUTLINE[1];
    d[i + 2] = OUTLINE[2];
    d[i + 3] = 255;
  });
  ctx.putImageData(img, 0, 0);
}

function shadow(ctx, width = 10, alpha = 0.26) {
  const x0 = 12 - Math.floor(width / 2);
  ctx.fillStyle = `rgba(20, 12, 24, ${alpha})`;
  ctx.fillRect(x0, 21, width, 1);
  ctx.fillStyle = `rgba(20, 12, 24, ${alpha * 0.55})`;
  ctx.fillRect(x0 + 1, 22, width - 2, 1);
}

function eyes(p, color, xs, y, { glint = "#ffffff", h = 2, closed = false } = {}) {
  xs.forEach((x) => {
    if (closed) {
      p.R(color, x, y + h - 1, 2, 1);
      return;
    }
    p.R(color, x, y, 2, h);
    p.R(glint, x + 1, y, 1, 1);
  });
}

// ─── Walkers ────────────────────────────────────────────────────────────────
function walkPose(frame) {
  const ph = ((frame % 6) + 6) % 6;
  return {
    liftA: ph === 1 || ph === 2 ? 1 : 0, // first leg pair raised
    liftB: ph === 4 || ph === 5 ? 1 : 0,
    bob: ph === 2 || ph === 5 ? 1 : 0,
    wag: ph % 2 ? 1 : -1,
    standing: ph === 0,
  };
}

function drawDog(p, dir, frame) {
  const P = DOG;
  const w = walkPose(frame);
  const b = w.bob;
  if (dir === "left") {
    // tail
    p.R(P.fur.base, 18, 9 + b + (w.wag > 0 ? 0 : 1), 2, 3);
    p.R(P.fur.hi2, 19, 9 + b + (w.wag > 0 ? 0 : 1), 1, 1);
    // legs (back pair behind)
    p.R(P.fur.lo, 15, 16 - w.liftB, 2, 4);
    p.R(P.fur.lo, 8, 16 - w.liftA, 2, 4);
    // body
    p.mass(P.fur, 11 + b, [[8, 17], [7, 18], [7, 18], [7, 18], [8, 17]]);
    p.R(P.belly.base, 9, 14 + b, 8, 2);
    // near legs
    p.R(P.fur.base, 10, 16 - w.liftB, 2, 4);
    p.R(P.fur.base, 16, 16 - w.liftA, 2, 4);
    p.R(P.ear.base, 10, 19 - w.liftB, 2, 1);
    p.R(P.ear.base, 16, 19 - w.liftA, 2, 1);
    // head + snout
    p.mass(P.fur, 4 + b, [[6, 11], [5, 12], [4, 12], [4, 12], [4, 12], [5, 12], [6, 11]]);
    p.mass(P.belly, 8 + b, [[1, 6], [1, 6], [2, 6]]);
    p.R(P.nose, 1, 8 + b, 2, 1);
    p.R(P.ear.base, 9, 5 + b, 3, 5);
    p.R(P.ear.lo, 11, 6 + b, 1, 4);
    eyes(p, P.eye, [5], 6 + b);
    if (w.standing) p.R(P.tongue, 3, 11 + b, 2, 1);
    p.R(P.collar.base, 8, 10 + b, 2, 3);
    return;
  }
  // legs
  const legY = 16;
  p.R(P.fur.lo, 8, legY - w.liftA, 3, 4);
  p.R(P.fur.lo, 13, legY - w.liftB, 3, 4);
  p.R(P.ear.base, 8, legY + 3 - w.liftA, 3, 1);
  p.R(P.ear.base, 13, legY + 3 - w.liftB, 3, 1);
  // tail (behind when facing down, up front when facing up)
  if (dir === "down") p.R(P.fur.base, 16 + (w.wag > 0 ? 1 : 0), 10 + b, 2, 3);
  p.mass(P.fur, 11 + b, [[7, 16], [6, 17], [6, 17], [6, 17], [7, 16]]);
  if (dir === "down") p.mass(P.belly, 12 + b, [[9, 14], [9, 14], [10, 13]], { shade: false });
  if (dir === "up") {
    p.R(P.fur.hi, 11, 6 + b + (w.wag > 0 ? 0 : 1), 2, 4);
    p.R(P.fur.base, 11, 9 + b, 2, 3);
  }
  // head
  p.mass(P.fur, 3 + b, [[8, 15], [7, 16], [6, 17], [6, 17], [6, 17], [6, 17], [7, 16], [8, 15]]);
  // floppy ears
  p.R(P.ear.base, 4, 4 + b, 3, 6);
  p.R(P.ear.base, 17, 4 + b, 3, 6);
  p.R(P.ear.hi, 4, 4 + b, 2, 1);
  p.R(P.ear.lo, 19, 5 + b, 1, 5);
  // collar
  p.R(P.collar.base, 7, 11 + b, 10, 1);
  p.R(P.collar.hi, 8, 11 + b, 4, 1);
  if (dir === "up") return;
  p.R("#f2c14e", 11, 12 + b, 2, 1);
  // muzzle + face
  p.mass(P.belly, 7 + b, [[9, 14], [9, 14], [10, 13]]);
  p.R(P.nose, 11, 7 + b, 2, 1);
  if (w.standing) p.R(P.tongue, 11, 9 + b, 2, 2);
  else p.R(P.ear.lo, 11, 9 + b, 2, 1);
  eyes(p, P.eye, [8, 14], 5 + b);
}

function drawAlien(p, dir, frame) {
  const P = ALIEN;
  const w = walkPose(frame);
  const b = w.bob;
  // four little legs
  const legs = dir === "left" ? [[7, w.liftA], [10, w.liftB], [13, w.liftA], [16, w.liftB]] : [[6, w.liftA], [9, w.liftB], [13, w.liftA], [16, w.liftB]];
  legs.forEach(([x, lift]) => {
    p.R(P.leg.base, x, 17 - lift, 2, 4);
    p.R(P.leg.lo, x + 1, 17 - lift, 1, 4);
  });
  const dome = [[9, 14], [7, 16], [6, 17], [5, 18], [5, 18], [5, 18], [5, 18], [5, 18], [5, 18], [5, 18], [6, 17], [7, 16]];
  p.mass(P.body, 6 + b, dome);
  p.R(P.spot, 8, 8 + b, 2, 1);
  p.R(P.spot, 15, 10 + b, 1, 1);
  p.R(P.body.lo2, 7, 16 + b, 10, 1);
  if (dir === "up") {
    p.R(P.body.lo, 8, 9 + b, 8, 1);
    return;
  }
  const ex = dir === "left" ? [6, 10] : [8, 14];
  eyes(p, P.eye, ex, 10 + b, { h: 3 });
  if (dir === "left") {
    p.R(P.eye, 7, 14 + b, 2, 1);
  } else {
    p.R(P.cheek, 6, 13 + b, 2, 1);
    p.R(P.cheek, 16, 13 + b, 2, 1);
    p.R(P.eye, 11, 14 + b, 2, 1);
  }
}

// ─── Ambient pets ───────────────────────────────────────────────────────────
const FLOAT = [0, 0, 1, 1, 2, 2, 2, 2, 1, 1, 0, 0];

// Rounded dome flowing into straight sides (one continuous oval body). The
// hem is a continuous row with three shallow, rounded scallops below it —
// soft bumps rather than separate legs — and the notches between them drift
// sideways and back so the hem ripples as the ghost floats.
const GHOST_BODY = [...blob(7, 12).slice(0, 6), ...Array(7).fill([5, 18])];
const GHOST_SCALLOPS = [
  [[6, 8], [10, 13], [15, 17]],
  [[6, 9], [11, 12], [14, 17]],
];

function drawGhost(p, dir, frame) {
  const P = GHOST;
  const t = ((frame % 12) + 12) % 12;
  const lift = FLOAT[t];
  const y0 = 3 - lift;
  // body + one full-width hem row so the scallops hang from a smooth edge
  p.mass(P.body, y0, [...GHOST_BODY, [5, 18]]);
  const hemY = y0 + GHOST_BODY.length + 1;
  const scallops = GHOST_SCALLOPS[Math.floor(t / 3) % 2];
  scallops.forEach(([x0, x1]) => {
    p.R(P.body.lo, x0, hemY, x1 - x0 + 1, 1);
    p.R(P.body.lo2, x1, hemY, 1, 1);
  });
  if (dir === "up") return;
  const lean = dir === "left" ? -3 : 0;
  eyes(p, P.eye, dir === "left" ? [7, 12] : [8 + lean, 14 + lean], y0 + 5, { h: 3, closed: frame % 29 === 28 });
  if (dir !== "left") {
    p.R(P.cheek, 6, y0 + 9, 2, 1);
    p.R(P.cheek, 16, y0 + 9, 2, 1);
  }
}

function drawRobot(p, dir, frame) {
  const P = ROBOT;
  const t = ((frame % 12) + 12) % 12;
  const bob = t % 6 < 3 ? 0 : 1;
  const headLag = (t + 11) % 6 < 3 ? 0 : 1;
  // treads with scrolling notches
  p.R(P.tread.base, 5, 16, 14, 5);
  p.R(P.tread.hi, 5, 16, 14, 1);
  p.R(P.tread.lo2, 5, 20, 14, 1);
  for (let x = 5 + (t % 3); x < 19; x += 3) p.R(P.tread.lo2, x, 17, 1, 3);
  p.R("#8a93a3", 6, 18, 2, 1);
  p.R("#8a93a3", 16, 18, 2, 1);
  // torso
  p.mass(P.metal, 11 + bob, [[7, 16], [6, 17], [6, 17], [6, 17], [7, 16]]);
  if (dir !== "up") {
    p.R(P.screen, 10, 12 + bob, 4, 2);
    p.R(t % 4 < 2 ? P.panel : "#8a6a20", 11, 12 + bob, 1, 1);
    p.R("#67e8a6", 12, 13 + bob, 1, 1);
  } else {
    p.R(P.metal.lo, 8, 12 + bob, 8, 1);
    p.R(P.metal.lo, 8, 14 + bob, 8, 1);
  }
  // side arms
  if (dir !== "left") {
    p.R(P.metal.lo, 4, 12 + bob, 2, 3);
    p.R(P.metal.lo, 18, 12 + bob, 2, 3);
  } else {
    p.R(P.metal.lo, 11, 12 + bob, 2, 3);
  }
  // neck + head (lags a beat behind the torso)
  const hy = 3 + headLag;
  p.R(P.tread.base, 10, hy + 7, 4, 1);
  p.mass(P.metal, hy, [[7, 16], [6, 17], [6, 17], [6, 17], [6, 17], [6, 17], [7, 16]]);
  // antenna + bulb
  const ax = dir === "left" ? 13 : 12;
  p.R(P.tread.base, ax, hy - 2, 1, 2);
  p.R(t % 6 < 3 ? P.bulb : "#8a4a1c", ax - 1, hy - 4, 2, 2);
  if (dir === "up") {
    p.R(P.metal.lo, 8, hy + 2, 8, 1);
    p.R(P.metal.lo, 8, hy + 4, 8, 1);
    return;
  }
  const sx = dir === "left" ? 6 : 8;
  p.R(P.screen, sx, hy + 1, dir === "left" ? 7 : 8, 5);
  // scanline
  p.R("#2f3a4c", sx, hy + 1 + (t % 5), dir === "left" ? 7 : 8, 1);
  const ex = dir === "left" ? [7, 10] : [9, 13];
  ex.forEach((x) => {
    if (frame % 31 === 30) p.R(P.eye, x, hy + 3, 2, 1);
    else p.R(P.eye, x, hy + 2, 2, 2);
  });
}

// Round jelly bubble with a slightly flattened sitting base; squashes wide on
// landing and stretches tall mid-hop.
const SLIME_ROUND = blob(7, 12, { pTop: 2, pBottom: 2.8 });
const SLIME_SQUAT = blob(8, 10, { pTop: 2, pBottom: 3 });
const SLIME_STRETCH = blob(6, 13, { pTop: 2, pBottom: 2.6 });

function drawSlime(p, dir, frame) {
  const P = SLIME;
  const t = ((frame % 12) + 12) % 12;
  // hop: squat → stretch up → airborne → splat
  const hop = [0, 0, 0, 1, 2, 3, 3, 2, 1, 0, 0, 0][t];
  const squat = t === 2 || t === 9 || t === 10;
  const rows = squat ? SLIME_SQUAT : hop >= 2 ? SLIME_STRETCH : SLIME_ROUND;
  const y0 = 21 - rows.length - hop;
  shadow(p.ctx, hop ? 8 : 12, hop ? 0.16 : 0.26);
  p.mass(P.body, y0, rows);
  // bubble shine: soft highlight band + a bright glint, upper left
  p.R(P.body.hi2, rows[2][0] + 1, y0 + 2, 3, 1);
  p.R(P.body.hi2, rows[3][0] + 1, y0 + 3, 1, 2);
  p.R("#ffffff", rows[2][0] + 2, y0 + 2, 1, 1);
  // Thin antenna, drawn AFTER the outline pass so the stalk stays 1px wide
  // (outlining it made it read three pixels thick); the ball lags the hop.
  const lag = [0, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, 0][t];
  const antenna = (ctx) => {
    const R = (c, x, y, w = 1, h = 1) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };
    const top = y0 - 4 + lag;
    R(P.body.lo2, 12, top + 2, 1, y0 - top - 1);
    R("#24182a", 11, top - 1, 2, 1);
    R("#24182a", 10, top, 1, 2);
    R("#24182a", 13, top, 1, 2);
    R("#24182a", 11, top + 2, 1, 1);
    R(P.body.base, 11, top, 2, 2);
    R(P.body.hi2, 11, top, 1, 1);
  };
  if (dir === "up") return antenna;
  const ey = y0 + Math.floor(rows.length / 2) - 1;
  const ex = dir === "left" ? [7, 11] : [8, 14];
  eyes(p, P.eye, ex, ey, { h: 3, glint: P.glint, closed: frame % 37 === 36 });
  const my = ey + 3;
  if (dir === "left") {
    p.R(P.cheek, 6, my, 2, 1);
    p.R(P.mouth, 8, my + 1, 2, 1);
  } else {
    p.R(P.cheek, 6, my, 2, 1);
    p.R(P.cheek, 16, my, 2, 1);
    p.R(P.mouth, 11, my + 1, 2, 1);
    p.R(P.mouth, 10, my, 1, 1);
    p.R(P.mouth, 13, my, 1, 1);
  }
  return antenna;
}

function drawAxolotl(p, dir, frame) {
  const P = AXO;
  const t = ((frame % 12) + 12) % 12;
  const bob = t % 6 < 3 ? 0 : 1;
  const sway = [0, 1, 1, 0, -1, -1][t % 6];
  const flutter = (i) => ((t + i * 2) % 6 < 3 ? 0 : 1);
  const gill = (x, y, dirX, i) => {
    const f = flutter(i);
    p.R(P.gill.base, x, y + f, 3, 2);
    p.R(P.tip, dirX < 0 ? x - 1 : x + 3, y + f, 1, 1);
    p.R(P.gill.hi, x + 1, y + f, 1, 1);
  };
  if (dir === "left") {
    // tail sweeping behind
    p.R(P.body.base, 17, 12 + sway, 3, 2);
    p.R(P.body.lo, 19, 11 + sway, 2, 2);
    p.R(P.body.lo, 10, 16, 2, 4);
    p.R(P.body.lo, 15, 16, 2, 4);
    p.mass(P.body, 9 + bob, [[7, 15], [6, 17], [6, 18], [6, 18], [6, 18], [7, 17]]);
    p.R(P.belly.base, 8, 13 + bob, 8, 1);
    p.R(P.body.base, 9, 16, 2, 4);
    p.R(P.body.base, 14, 16, 2, 4);
    gill(13, 2 + bob, 1, 0);
    gill(14, 5 + bob, 1, 1);
    gill(13, 8 + bob, 1, 2);
    p.mass(P.body, 3 + bob, [[5, 11], [4, 12], [3, 13], [3, 13], [3, 13], [3, 13], [4, 12], [5, 11]]);
    eyes(p, P.eye, [5], 6 + bob, { closed: t === 11 });
    p.R(P.cheek, 4, 8 + bob, 2, 1);
    p.R(P.eye, 3, 9 + bob, 2, 1);
    return;
  }
  // legs + tail
  p.R(P.body.lo, 8, 17, 2, 3);
  p.R(P.body.lo, 14, 17, 2, 3);
  if (dir === "up") {
    p.R(P.body.base, 11 + sway, 18, 2, 3);
    p.R(P.body.lo, 11 + sway, 20, 2, 1);
  }
  p.mass(P.body, 12 + bob, [[8, 15], [7, 16], [7, 16], [7, 16], [8, 15]]);
  if (dir === "down") p.mass(P.belly, 13 + bob, [[9, 14], [9, 14], [10, 13]], { shade: false });
  p.R(P.body.base, 5, 13 + bob, 2, 2);
  p.R(P.body.base, 17, 13 + bob, 2, 2);
  // three gill fronds per side, rooted into the head
  gill(2, 3 + bob, -1, 0);
  gill(1, 6 + bob, -1, 1);
  gill(2, 9 + bob, -1, 2);
  gill(19, 3 + bob, 1, 1);
  gill(20, 6 + bob, 1, 2);
  gill(19, 9 + bob, 1, 0);
  p.mass(P.body, 3 + bob, [[7, 16], [6, 17], [5, 18], [5, 18], [5, 18], [5, 18], [5, 18], [6, 17], [7, 16]]);
  p.R(P.body.hi2, 7, 4 + bob, 3, 1);
  if (dir === "up") return;
  eyes(p, P.eye, [7, 15], 6 + bob, { closed: t === 11 });
  p.R(P.cheek, 6, 9 + bob, 2, 1);
  p.R(P.cheek, 16, 9 + bob, 2, 1);
  p.R(P.eye, 10, 9 + bob, 1, 1);
  p.R(P.eye, 11, 10 + bob, 2, 1);
  p.R(P.eye, 13, 9 + bob, 1, 1);
}

const DRAWERS = {
  dog: drawDog,
  alien: drawAlien,
  ghost: drawGhost,
  robot: drawRobot,
  slime: drawSlime,
  axolotl: drawAxolotl,
};

let scratch = null;
function scratchCanvas() {
  if (!scratch) {
    scratch = document.createElement("canvas");
    scratch.width = GRID_PET_SPRITE.width;
    scratch.height = GRID_PET_SPRITE.height;
  }
  const ctx = scratch.getContext("2d", { willReadFrequently: true });
  ctx.clearRect(0, 0, scratch.width, scratch.height);
  return scratch;
}

/**
 * Draw one companion frame into a 24×24 world-grid cell (feet on y=20).
 * dir: down|up|left|right (idle reads as down). frame: walk-cycle index for
 * dog/alien, steady clock tick for the ambient pets.
 */
export function drawGridPetFrame(ctx, petType, dir = "down", frame = 0) {
  const draw = DRAWERS[petType] || DRAWERS.dog;
  const facing = dir === "right" ? "left" : dir === "idle" ? "down" : dir;
  const cell = scratchCanvas();
  const cellCtx = cell.getContext("2d");
  const p = { ...painter(cellCtx), ctx };
  if (petType !== "slime") {
    const floating = petType === "ghost";
    const lift = floating ? FLOAT[((frame % 12) + 12) % 12] : 0;
    shadow(ctx, floating ? 10 - lift * 2 : 12, floating ? 0.2 - lift * 0.03 : 0.26);
  }
  const afterOutline = draw(p, facing, frame);
  outline(cell);
  if (typeof afterOutline === "function") afterOutline(cellCtx);
  if (dir === "right") {
    ctx.save();
    ctx.translate(GRID_PET_SPRITE.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(cell, 0, 0);
    ctx.restore();
  } else {
    ctx.drawImage(cell, 0, 0);
  }
}
