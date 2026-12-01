// Procedural, animated RPG NPCs drawn on the WORLD pixel grid: 16 texels per
// tile, same as the floor and props, so characters, furniture and terrain
// share one pixel size (classic top-down RPG look: ~2-tile-tall characters,
// dark outlines, 3–4 tone shading lit from the upper left).
//
// Same five character ids as before (hamster, frog, purple-girl, cat,
// yachiru) so names, voices and personalities hold. The hamster, frog and cat
// are real animals; the girl and Yachiru are people. Moods: idle (breathing,
// blinks, glances), talk (mouth), wave (greeting arm). Facings down/up/left/
// right (right mirrors left).
//
// Cell: 24×36 texels = 1.5×2.25 tiles; feet rest on y≈33.

export const RPG_NPC_TEXELS_PER_TILE = 16;
export const RPG_NPC_SPRITE = { width: 24, height: 36, footY: 33 };
export const RPG_NPC_IDS = ["hamster", "frog", "purple-girl", "cat", "yachiru"];

// Top of each character's head in cell texels (animals are shorter than
// people), so the talk indicator floats just above whoever it belongs to.
const HEAD_TOP_TEXELS = { hamster: 10, frog: 14, cat: 6, "purple-girl": 6, yachiru: 5 };
// People are chibi like their source art: full-size head on a short body.
// The head is drawn this many texels lower than its authored position.
const CHIBI_HEAD_DROP = 4;
export function rpgNpcIndicatorLift(npcId) {
  const top = HEAD_TOP_TEXELS[npcId] ?? 2;
  return (RPG_NPC_SPRITE.height - top) / RPG_NPC_TEXELS_PER_TILE + 0.3;
}

const OUTLINE = [0x24, 0x1a, 0x2a];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(hex, target, amt) {
  const [r, g, b] = hexToRgb(hex);
  const [tr, tg, tb] = target;
  const c = (v, t) => Math.round(v + (t - v) * amt).toString(16).padStart(2, "0");
  return `#${c(r, tr)}${c(g, tg)}${c(b, tb)}`;
}
// Hue-shifted shading: shadows lean cool/purple, highlights warm.
const lo = (hex, a = 0.24) => mix(hex, [40, 24, 70], a);
const hi = (hex, a = 0.22) => mix(hex, [255, 248, 225], a);

// Smooth rounded silhouette as row spans [x0, x1], centered on the cell's
// middle (between texels 11 and 12). `pTop`/`pBottom` are superellipse
// exponents: 2 = round, higher = fuller; `bias` widens the bottom (pear).
// Shapes built from this read round instead of boxy runs of equal rows.
function blob(rx, h, { pTop = 2, pBottom = 2, bias = 0 } = {}) {
  const rows = [];
  for (let i = 0; i < h; i++) {
    const v = ((i + 0.5) / h) * 2 - 1;
    const pw = v < 0 ? pTop : pBottom;
    const hw = rx * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), pw)), 1 / pw) * (1 + bias * v);
    const half = Math.max(1, Math.round(hw));
    rows.push([12 - half, 11 + half]);
  }
  return rows;
}

function tones(base) {
  return { hi: hi(base), base, lo: lo(base), lo2: lo(base, 0.45) };
}

const CHARACTERS = {
  hamster: {
    kind: "hamster",
    fur: tones("#f4ece0"),
    belly: tones("#fffaf2"),
    crown: tones("#b8a6cc"),
    earInner: "#f09ab0",
    cheek: "#f4a0b6",
    eye: "#2b2140",
    nose: "#e0708a",
    paw: tones("#f6b8c6"),
    mouth: "#8a3a4a",
  },
  frog: {
    kind: "frog",
    skin: tones("#78c257"),
    belly: tones("#d4ecaa"),
    leg: tones("#5ea544"),
    spot: "#5a9a3e",
    eye: "#1f2a1a",
    mouth: "#7a2f3a",
    cheek: "#f08c9a",
  },
  "purple-girl": {
    kind: "human",
    skin: tones("#b5734f"),
    hair: tones("#7144aa"),
    eye: "#2a1240",
    iris: "#c46ad8",
    top: tones("#3f3175"),
    trim: "#e0559a",
    bottom: tones("#2c2252"),
    legs: tones("#3b2e4c"),
    shoes: tones("#1f1b2c"),
    phones: tones("#e0559a"),
    mouth: "#5a2030",
    cheek: "#cf7a6a",
    hairStyle: "bob",
  },
  cat: {
    kind: "cat",
    fur: tones("#faf2e6"),
    patch: tones("#ee9c48"),
    dark: "#3f322c",
    earInner: "#f09ab0",
    cheek: "#f4a0b6",
    eye: "#2b2140",
    iris: "#58a8c8",
    nose: "#e8788c",
    mouth: "#8a3a4a",
    whisker: "#b8aa9c",
  },
  yachiru: {
    kind: "human",
    skin: tones("#ffdcc8"),
    hair: tones("#4a8ef0"),
    eye: "#23306e",
    iris: "#6aa8ff",
    top: tones("#f27bb0"),
    trim: "#ffffff",
    bottom: tones("#8a5cc8"),
    legs: tones("#ffffff"),
    shoes: tones("#5a3a6a"),
    mouth: "#9a3a4a",
    cheek: "#f59ab0",
    hairStyle: "buns",
  },
};

function motionFor(frame, mood) {
  const t = frame % 12;
  const talking = mood === "talk";
  // "walk": quick alternating steps while an NPC wanders between tiles.
  const walking = mood === "walk";
  return {
    t,
    walking,
    step: t % 2 ? 1 : -1,
    bob: walking ? t % 2 : talking ? (t % 4 < 2 ? 0 : 1) : t % 6 < 3 ? 0 : 1,
    blink: !talking && !walking && (frame % 26 === 0 || frame % 61 === 30),
    look: mood === "idle" ? (frame % 52 >= 20 && frame % 52 < 27 ? -1 : frame % 52 >= 34 && frame % 52 < 41 ? 1 : 0) : 0,
    mouthOpen: talking && t % 4 < 2,
    smile: mood === "wave",
    waving: mood === "wave",
    waveUp: t % 4 < 2,
    twitch: t === 7,
    sway: [0, 0, 1, 1, 1, 0, 0, 0, -1, -1, -1, 0][t],
  };
}

function painter(ctx) {
  const R = (c, x, y, w = 1, h = 1) => {
    if (!c || w <= 0 || h <= 0) return;
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  // Shaded block lit from the upper left: highlight top row + left column,
  // shadow on the right column and bottom row.
  const block = (t, x, y, w, h, { top = true, left = true, right = true, bottom = true } = {}) => {
    R(t.base, x, y, w, h);
    if (top && h > 1) R(t.hi, x, y, w, 1);
    if (left && w > 2) R(t.hi, x, y + (top ? 1 : 0), 1, h - (top ? 1 : 0));
    if (right && w > 1) R(t.lo, x + w - 1, y, 1, h);
    if (bottom && h > 2) R(t.lo, x, y + h - 1, w, 1);
  };
  // Rounded blob from per-row [x0, x1] spans (relative to oy).
  const rows = (c, oy, spans) => spans.forEach(([a, b], i) => R(c, a, oy + i, b - a + 1, 1));
  return { R, block, rows, ctx };
}

function outlineAndShadow(src, dst) {
  const sctx = src.getContext("2d");
  const { width: w, height: h } = src;
  const img = sctx.getImageData(0, 0, w, h);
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
  sctx.putImageData(img, 0, 0);
  // contact shadow under the feet
  dst.fillStyle = "rgba(20, 12, 24, 0.26)";
  dst.fillRect(7, 33, 10, 2);
  dst.fillRect(6, 34, 12, 1);
  dst.fillStyle = "rgba(20, 12, 24, 0.14)";
  dst.fillRect(5, 33, 1, 1);
  dst.fillRect(18, 33, 1, 1);
}

// ─── Body (shared by every character) ───────────────────────────────────────
function drawLegs(p, C, dir, m) {
  const shoes = C.shoes;
  const legs = C.legs || C.pants || C.overalls;
  if (dir === "left") {
    // walking: the far leg swings forward/back past the near one
    const s = m.walking ? (m.step > 0 ? 1 : -2) : m.sway > 0 ? 1 : 0;
    p.block(legs, 10, 28, 2, 3, { top: false });
    p.block(legs, 12 + s, 28, 2, 3, { top: false });
    p.rows(shoes.base, 31, [[9, 11], [8, 11]]);
    p.rows(shoes.base, 31, [[12 + s, 14 + s], [12 + s, 15 + s]]);
    p.R(shoes.hi, 9, 31, 2, 1);
    return;
  }
  // walking: one foot lifts a texel each beat, alternating
  const liftL = m.walking && m.step > 0 ? 1 : 0;
  const liftR = m.walking && m.step < 0 ? 1 : 0;
  p.block(legs, 9, 28, 2, 3 - liftL, { top: false });
  p.block(legs, 13, 28, 2, 3 - liftR, { top: false });
  p.rows(shoes.base, 31 - liftL, [[8, 10], [8, 11]]);
  p.rows(shoes.base, 31 - liftR, [[13, 15], [12, 15]]);
  p.R(shoes.hi, 8, 31 - liftL, 2, 1);
  p.R(shoes.hi, 13, 31 - liftR, 2, 1);
}

function drawTorso(p, C, dir, m) {
  const y = 21 + m.bob;
  const top = C.top || C.shirt || C.jacket;
  const w = dir === "left" ? 8 : 10;
  const x = dir === "left" ? 8 : 7;
  // Shoulders slope gently out from the neck, then taper to the waist.
  const shift = dir === "left" ? 1 : 0;
  mass(p, top, y, [[9, 14], [8, 15], [7, 16], [8, 15], [8, 15]].map(([a, b]) => [a + shift, b - shift]));
  // A-line skirt / hips flaring out with rounded hem corners
  const b = C.bottom || C.pants || C.overalls || C.legs;
  const skirt = dir === "left" ? [[8, 15], [7, 16], [7, 16]] : [[8, 15], [7, 16], [6, 17]];
  mass(p, b, y + 4, skirt);
  p.R(b.lo2, skirt[2][0] + 1, y + 6, skirt[2][1] - skirt[2][0] - 1, 1);
  return { x, y, w };
}

function drawArm(p, sleeve, skin, x, y, len = 6, inward = 0) {
  // Upper arm hangs from the shoulder, forearm angles toward the hip
  // (A-pose) so arms read as limbs instead of widening the torso box.
  const upper = Math.ceil((len - 1) / 2);
  p.block(sleeve, x, y, 2, upper, { left: false });
  p.block(sleeve, x + inward, y + upper, 2, len - 1 - upper, { left: false, top: false });
  p.R(skin.base, x + inward, y + len - 1, 2, 2);
  p.R(skin.lo, x + inward + 1, y + len, 1, 1);
}

function drawArms(p, C, dir, m, torso) {
  const sleeve = C.top || C.shirt || C.jacket;
  const skin = C.skin || C.fur;
  const y = torso.y + 1;
  if (dir === "left") {
    if (m.waving) return;
    drawArm(p, sleeve, skin, 11, y + 1, 4);
    return;
  }
  drawArm(p, sleeve, skin, torso.x - 1, y, 5, 1);
  if (!(m.waving && dir === "down")) drawArm(p, sleeve, skin, torso.x + torso.w - 1, y, 5, -1);
}

// Greeting arm, drawn last so it reads beside the head.
function drawWaveArm(p, C, dir, m) {
  if (!m.waving || (dir !== "down" && dir !== "left")) return;
  const sleeve = C.top || C.shirt || C.jacket;
  const skin = C.skin || C.fur;
  const y = 21 + m.bob;
  if (dir === "left") {
    p.block(sleeve, 6, y - 2, 2, 5, { left: false });
    p.R(skin.base, m.waveUp ? 5 : 6, y - 5, 2, 3);
    p.R(skin.lo, m.waveUp ? 6 : 7, y - 3, 1, 1);
    return;
  }
  p.block(sleeve, 17, y - 1, 2, 4, { left: false });
  p.block(sleeve, 18, y - 4, 2, 4, { left: false });
  p.R(skin.base, m.waveUp ? 19 : 18, y - 7, 2, 3);
  p.R(skin.lo, m.waveUp ? 20 : 19, y - 5, 1, 1);
}

// ─── Faces ───────────────────────────────────────────────────────────────────
function drawEyes(p, C, dir, m, y, xs) {
  const yy = y + m.bob;
  xs.forEach((x0) => {
    const x = x0 + m.look;
    if (m.blink) {
      p.R(C.eye, x, yy + 1, 2, 1);
      return;
    }
    if (m.smile) {
      p.R(C.eye, x, yy, 2, 1);
      p.R(C.eye, x - 1, yy + 1, 1, 1);
      p.R(C.eye, x + 2, yy + 1, 1, 1);
      return;
    }
    p.R(C.eye, x, yy - 1, 2, 3);
    p.R(C.iris || C.eye, x, yy, 1, 2);
    p.R("#ffffff", x + 1, yy, 1, 1);
  });
}

function drawMouth(p, C, m, x, y) {
  const yy = y + m.bob;
  if (m.mouthOpen) {
    p.R(C.mouth, x, yy, 2, 2);
    p.R("#e8768d", x, yy + 1, 2, 1);
  } else if (m.smile) {
    p.R(C.mouth, x - 1, yy, 1, 1);
    p.R(C.mouth, x, yy + 1, 2, 1);
    p.R(C.mouth, x + 2, yy, 1, 1);
  } else {
    p.R(C.mouth, x, yy, 2, 1);
  }
}

// Rounded head silhouette rows, 12 wide at most (x 6..17), y0 = top.
// Round chibi head: big for the body, but no wider than the shoulders.
const HEAD_ROWS = blob(6, 11, { pTop: 2, pBottom: 2.2 });

function shadeHead(p, t, y0, rows = HEAD_ROWS) {
  p.rows(t.base, y0, rows);
  // lit upper-left, shadow along right + jaw
  rows.forEach(([a, b], i) => {
    p.R(t.lo, b, y0 + i, 1, 1);
    if (i < 3) p.R(t.hi, a + 1, y0 + i, Math.max(1, Math.floor((b - a) / 2)), 1);
  });
  const last = rows[rows.length - 1];
  p.R(t.lo, last[0], y0 + rows.length - 1, last[1] - last[0] + 1, 1);
}

function drawHumanHead(p, C, dir, m) {
  const y0 = 5 + m.bob;
  const H = C.hair;
  const S = C.skin;
  // hair mass behind the face
  if (C.hairStyle === "buns") {
    const bunY = y0 - 4 + (m.t % 6 === 3 ? 1 : 0);
    const buns = dir === "left" ? [[6, bunY + 1], [12, bunY]] : [[4, bunY + 1], [15, bunY + 1]];
    buns.forEach(([x, y]) => {
      p.rows(H.base, y, [[x + 1, x + 3], [x, x + 4], [x, x + 4], [x, x + 4], [x + 1, x + 3]]);
      p.R(H.hi, x + 1, y + 1, 2, 1);
      p.R(H.lo, x + 4, y + 2, 1, 2);
      p.R(H.lo, x + 2, y + 4, 2, 1);
    });
  }
  // hair volume behind the head, one texel proud of it all round
  p.rows(H.lo, y0 - 1, HEAD_ROWS.map(([a, b], i) =>
    i === HEAD_ROWS.length - 1 && C.hairStyle !== "bob" ? [a, b] : [a - 1, b + 1],
  ));
  if (dir === "up") {
    shadeHead(p, H, y0, HEAD_ROWS);
    p.R(H.hi, 8, y0 + 1, 5, 1);
    p.R(H.hi, 7, y0 + 2, 3, 1);
    p.R(H.lo2, 9, y0 + 9, 6, 1);
  } else {
    // face
    const fx = dir === "left" ? -1 : 0;
    shadeHead(p, S, y0, HEAD_ROWS.map(([a, b]) => [a + fx, b + fx]));
    // hair cap + bangs
    p.rows(H.base, y0 - 1, [[9, 14], [7, 16], [6, 17], [6, 17]]);
    p.R(H.hi, 8, y0, 5, 1);
    p.R(H.hi, 7, y0 + 1, 3, 1);
    const fringe = dir === "left" ? [5, 7, 9, 11] : [7, 9, 11, 13, 15];
    fringe.forEach((x, i) => p.R(H.base, x, y0 + 3, 2, i % 2 ? 2 : 1));
    fringe.forEach((x, i) => i % 2 && p.R(H.lo, x + 1, y0 + 2, 1, 2));
    p.R(H.hi, dir === "left" ? 8 : 11, y0 + 1, 2, 1);
    if (dir === "left") {
      p.rows(H.base, y0, [[12, 16], [12, 17], [12, 18], [13, 18], [13, 18], [14, 18], [14, 17], [15, 17]]);
      p.R(H.lo, 17, y0 + 3, 1, 4);
    } else {
      p.R(H.base, 5, y0 + 2, 2, C.hairStyle === "bob" ? 7 : 5);
      p.R(H.base, 17, y0 + 2, 2, C.hairStyle === "bob" ? 7 : 5);
      p.R(H.lo, 18, y0 + 2, 1, C.hairStyle === "bob" ? 7 : 5);
    }
    const ex = dir === "left" ? [7] : [8, 14];
    drawEyes(p, C, dir, m, 10, ex);
    if (dir === "left") p.R(C.cheek, 7, 13 + m.bob, 2, 1);
    else {
      p.R(C.cheek, 7, 13 + m.bob, 2, 1);
      p.R(C.cheek, 15, 13 + m.bob, 2, 1);
    }
    drawMouth(p, C, m, dir === "left" ? 7 : 11, 14);
  }
  if (C.phones) {
    const P = C.phones;
    p.R(P.base, 8, y0 - 2, 8, 1);
    p.R(P.hi, 9, y0 - 2, 3, 1);
    const cups = dir === "left" ? [14] : [4, 18];
    cups.forEach((x) => {
      p.block(P, x, y0 + 5, 2, 4);
    });
  }
}

// ─── Animals ─────────────────────────────────────────────────────────────────
// The hamster, frog and cat are drawn as the animals they are (no clothes,
// no human body): chibi, front-heavy, sitting on the same ground line.
function mass(p, t, y0, spans) {
  p.rows(t.base, y0, spans);
  spans.forEach(([a, b], i) => {
    p.R(t.lo, b, y0 + i, 1, 1);
    if (i < 2) p.R(t.hi, a + 1, y0 + i, Math.max(1, Math.floor((b - a) / 2)), 1);
    else if (i < spans.length - 2) p.R(t.hi, a, y0 + i, 1, 1);
  });
  const [la, lb] = spans[spans.length - 1];
  p.R(t.lo, la, y0 + spans.length - 1, lb - la + 1, 1);
}
const mirror = (spans) => spans.map(([a, b]) => [23 - b, 23 - a]);
// Breathing: drop one middle row so the top settles while feet stay planted.
const breathe = (spans, bob, at) => (bob ? spans.filter((_, i) => i !== at) : spans);

// Egg-shaped: round crown, fuller sitting bottom.
const HAMSTER_BODY = blob(8, 17, { pTop: 2, pBottom: 2.6, bias: 0.14 });

function drawHamster(p, C, dir, m) {
  const b = m.bob;
  const y0 = 15 + b;
  const tw = m.twitch ? 1 : 0;
  const side = dir === "left";
  // ears
  const earL = side ? [[10, 11], [9, 12], [9, 12], [9, 12]] : [[6, 7], [5, 8], [5, 8], [5, 8]];
  const earR = side ? [[14, 15], [13, 16], [13, 16], [13, 16]] : mirror([[6, 7], [5, 8], [5, 8], [5, 8]]);
  p.rows(C.crown.base, y0 - 3 - tw, earL);
  p.rows(side ? C.crown.lo : C.crown.base, y0 - 3, earR);
  if (dir !== "up") {
    p.R(C.earInner, earL[1][0] + 1, y0 - 2 - tw, 2, 2);
    if (!side) p.R(C.earInner, earR[1][0] + 1, y0 - 2, 2, 2);
  }
  // feet
  const feet = side ? [[4, 7], [12, 15]] : [[6, 9], [14, 17]];
  feet.forEach(([x0, x1], i) => {
    const lift = m.walking && (i === 0) === (m.step > 0) ? 1 : 0;
    p.block(C.paw, x0, 31 - lift, x1 - x0 + 1, 2, { left: false });
  });
  // body
  const body = breathe(HAMSTER_BODY, b, 8);
  mass(p, C.fur, y0, body);
  if (side) p.R(C.fur.base, 3, y0 + 7, 1, 3);
  if (dir === "up") {
    mass(p, C.crown, y0, body.slice(0, 12).map(([x0, x1]) => [x0 + 1, x1 - 1]));
    p.R(C.paw.base, 11, 29, 2, 1);
    return;
  }
  // lilac crown + back stripe
  const cx = side ? 3 : 0;
  p.rows(C.crown.base, y0, [[9 + cx, 14 + cx], [7 + cx, 16 + cx], [8 + cx, 15 + cx], [9 + cx, 14 + cx], [10 + cx, 13 + cx]]);
  p.R(C.crown.hi, 9 + cx, y0, 3, 1);
  if (side) p.rows(C.crown.base, y0 + 5, [[15, 19], [16, 19], [16, 19], [17, 19], [17, 19], [18, 19]]);
  // belly
  p.rows(C.belly.base, y0 + 11, side ? [[6, 11], [5, 12], [5, 12], [5, 12], [6, 11]] : [[9, 14], [8, 15], [8, 15], [8, 15], [8, 15], [9, 14]]);
  // face
  drawEyes(p, C, dir, m, 20, side ? [6] : [7, 15]);
  if (side) {
    p.R(C.cheek, 5, 22 + b, 3, 2);
    p.R(C.nose, 3, 21 + b, 2, 1);
    if (m.mouthOpen) p.R(C.mouth, 4, 23 + b, 2, 2);
    else p.R(C.mouth, 4, 23 + b, 2, 1);
    p.block(C.paw, 6, 26 + b, 2, 2, { left: false });
  } else {
    p.R(C.cheek, 4, 22 + b, 3, 2);
    p.R(C.cheek, 17, 22 + b, 3, 2);
    p.R(C.nose, 11, 22 + b, 2, 1);
    if (m.mouthOpen) {
      p.R(C.mouth, 11, 23 + b, 2, 2);
      p.R("#e8768d", 11, 24 + b, 2, 1);
    } else {
      // little "w" smile under the nose
      p.R(C.mouth, 10, 23 + b, 1, 1);
      p.R(C.mouth, 11, 24 + b, 2, 1);
      p.R(C.mouth, 13, 23 + b, 1, 1);
    }
    // tiny paws held at the chest (one waves beside the cheek)
    p.block(C.paw, 8, 25 + b, 2, 2, { left: false });
    if (m.waving) {
      p.R(C.fur.base, 18, 19 + b, 2, 5);
      p.block(C.paw, m.waveUp ? 19 : 18, 17 + b, 3, 2, { left: false });
    } else {
      p.block(C.paw, 14, 25 + b, 2, 2, { left: false });
    }
  }
}

// Squat dome with a flat, sitting base.
const FROG_BODY = blob(9, 13, { pTop: 2, pBottom: 4 });

function drawFrog(p, C, dir, m) {
  const hop = (m.waving && m.waveUp) || (m.walking && m.t % 2) ? 2 : 0;
  const b = m.bob;
  const y0 = 19 + b - hop;
  const side = dir === "left";
  // haunches (folded back legs) + front legs + webbed toes
  if (side) {
    mass(p, C.leg, 25 - hop, [[15, 19], [14, 20], [14, 21], [14, 21], [15, 21], [16, 20]]);
    p.block(C.leg, 6, 28 - hop, 2, 4, { top: false });
    p.R(C.leg.lo, 4, 31 - hop, 5, 1);
    p.R(C.leg.lo, 15, 31 - hop, 6, 1);
  } else {
    mass(p, C.leg, 26 - hop, [[3, 5], [2, 5], [2, 5], [2, 5], [3, 5]]);
    mass(p, C.leg, 26 - hop, mirror([[3, 5], [2, 5], [2, 5], [2, 5], [3, 5]]));
    p.R(C.leg.lo, 1, 31 - hop, 5, 1);
    p.R(C.leg.lo, 18, 31 - hop, 5, 1);
  }
  // body
  const body = breathe(side ? FROG_BODY.map(([x0, x1]) => [x0 - 1, x1 - 2]) : FROG_BODY, b, 5);
  // eye domes on top of the head
  const domes = side ? [[5, 10], [10, 15]] : [[4, 9], [14, 19]];
  domes.forEach(([x0, x1], i) => {
    const t = side && i === 1 ? { ...C.skin, base: C.skin.lo } : C.skin;
    mass(p, t, y0 - 4, [[x0 + 1, x1 - 1], [x0, x1], [x0, x1], [x0, x1], [x0, x1]]);
  });
  mass(p, C.skin, y0, body);
  if (dir === "up") {
    p.R(C.spot, 8, y0 + 4, 2, 2);
    p.R(C.spot, 13, y0 + 6, 2, 1);
    p.R(C.spot, 10, y0 + 9, 2, 1);
    return;
  }
  // front legs in front of the belly
  if (!side) {
    p.rows(C.belly.base, y0 + 6, [[8, 15], [7, 16], [7, 16], [7, 16], [8, 15], [9, 14]].slice(0, body.length - 6));
    p.block(C.leg, 6, 28 - hop, 2, 4, { top: false });
    p.block(C.leg, 16, 28 - hop, 2, 4, { top: false });
    p.R(C.leg.lo, 5, 31 - hop, 4, 1);
    p.R(C.leg.lo, 15, 31 - hop, 4, 1);
    // throat puff while idling
    if (!m.mouthOpen && !m.waving && m.t >= 4 && m.t <= 6) p.rows(C.belly.hi, y0 + 5, [[9, 14], [8, 15]]);
  } else {
    p.rows(C.belly.base, y0 + 7, [[3, 9], [3, 10], [4, 10], [5, 10]]);
  }
  // eyes in the domes
  const eyeXs = side ? [6] : [5, 15];
  eyeXs.forEach((x) => {
    const y = y0 - 3;
    if (m.blink) {
      p.R(C.skin.lo, x, y, 4, 2);
      p.R(C.eye, x, y + 2, 4, 1);
      return;
    }
    p.R("#ffffff", x, y, 4, 3);
    if (m.smile) {
      p.R(C.eye, x, y + 1, 4, 1);
      p.R("#ffffff", x + 1, y + 1, 2, 1);
      p.R(C.eye, x + 1, y, 2, 1);
    } else {
      p.R(C.eye, x + 1 + m.look, y + 1, 2, 2);
      p.R("#ffffff", x + 1 + m.look, y + 1, 1, 1);
    }
  });
  // face: nostrils, cheeks, wide mouth
  const my = y0 + 4;
  if (side) {
    p.R(C.skin.lo2, 3, y0 + 2, 1, 1);
    p.R(C.cheek, 6, y0 + 3, 2, 1);
    if (m.mouthOpen) {
      p.R(C.mouth, 2, my, 7, 2);
      p.R("#f06f88", 3, my + 1, 3, 1);
    } else p.R(C.mouth, 2, my, 8, 1);
    return;
  }
  p.R(C.skin.lo2, 10, y0 + 2, 1, 1);
  p.R(C.skin.lo2, 13, y0 + 2, 1, 1);
  p.R(C.cheek, 4, y0 + 3, 2, 1);
  p.R(C.cheek, 18, y0 + 3, 2, 1);
  if (m.mouthOpen) {
    p.R(C.mouth, 7, my, 10, 3);
    p.R("#f06f88", 9, my + 1, 6, 2);
  } else {
    p.R(C.mouth, 5, my - 1, 1, 1);
    p.R(C.mouth, 6, my, 12, 1);
    p.R(C.mouth, 18, my - 1, 1, 1);
  }
}

// Round, slightly wide cat head; pear-shaped sitting body.
const CAT_HEAD = blob(8, 12, { pTop: 2.2, pBottom: 2 });
const CAT_BODY = blob(6, 11, { pTop: 2, pBottom: 3.5, bias: 0.16 });

function drawCat(p, C, dir, m) {
  const b = m.bob;
  const side = dir === "left";
  const s = m.sway;
  const tw = m.twitch ? 1 : 0;
  // tail curling around the side (behind the body)
  if (dir === "up") {
    p.R(C.fur.base, 11, 26, 2, 6);
    p.R(C.fur.base, 11 + s, 22, 2, 4);
    p.R(C.patch.base, 11 + s, 20, 2, 2);
  } else if (side) {
    p.R(C.fur.base, 19, 30, 3, 2);
    p.R(C.fur.base, 21, 26 + Math.max(0, s), 2, 4);
    p.R(C.patch.base, 21 + s, 24, 2, 2);
  } else {
    p.R(C.fur.base, 17, 30, 4, 2);
    p.R(C.fur.base, 20, 26, 2, 4);
    p.R(C.patch.base, 20 + s, 24, 2, 2);
    p.R(C.patch.lo, 21 + s, 25, 1, 1);
  }
  // sitting body
  const body = side ? CAT_BODY.map(([x0, x1]) => [x0 + 2, x1 + 2]) : CAT_BODY;
  mass(p, C.fur, 22, body);
  if (dir !== "up") {
    p.rows(C.fur.hi, 23, side ? [[8, 11], [8, 11], [8, 10]] : [[10, 13], [9, 14], [9, 14], [10, 13]]);
    // orange flank patch
    p.rows(C.patch.base, 25, side ? [[13, 17], [12, 18], [12, 18], [13, 17]] : [[15, 16], [15, 17], [15, 17], [16, 17]]);
  } else {
    p.rows(C.patch.base, 24, [[8, 12], [7, 13], [8, 12]]);
  }
  // front legs + paws
  if (dir !== "up") {
    const legs = side ? [[7, 8]] : m.waving ? [[9, 10]] : [[9, 10], [13, 14]];
    legs.forEach(([x0], i) => {
      const lift = m.walking && (i === 0) === (m.step > 0) ? 1 : 0;
      p.R(C.fur.base, x0, 27, 2, 5 - lift);
      p.R(C.fur.lo, x0 + 1, 27, 1, 5 - lift);
      p.R(C.fur.hi, x0 - 1, 31 - lift, 3, 1);
    });
  }
  // head
  const hy = 10 + b;
  const hx = side ? -2 : 0;
  // ears
  const earL = side ? [[7, 7], [7, 8], [7, 9], [7, 10]] : [[5, 5], [5, 6], [5, 7], [5, 8]];
  const earR = side ? [[13, 13], [12, 13], [11, 13], [10, 13]] : mirror([[5, 5], [5, 6], [5, 7], [5, 8]]);
  p.rows(C.patch.base, hy - 3 + tw, earL);
  p.rows(C.fur.base, hy - 3, earR);
  if (dir !== "up") {
    p.R(C.earInner, earL[0][0] + (side ? 0 : 1), hy - 1 + tw, 1, 2);
    if (!side) p.R(C.earInner, earR[3][1] - 2, hy - 1, 1, 2);
  }
  mass(p, C.fur, hy, CAT_HEAD.map(([x0, x1]) => [x0 + hx, x1 + hx]));
  // calico patch over one side of the head
  p.rows(C.patch.base, hy, side ? [[9, 13], [9, 15], [10, 16], [11, 17]] : [[8, 11], [6, 11], [5, 10], [4, 9], [4, 7]]);
  p.R(C.patch.hi, side ? 10 : 8, hy, 2, 1);
  if (dir === "up") {
    p.rows(C.patch.base, hy + 4, [[12, 16], [12, 17], [13, 16]]);
    return;
  }
  // face
  drawEyes(p, C, dir, m, 15, side ? [3] : [7, 15]);
  if (side) {
    p.R(C.nose, 2, hy + 7, 1, 1);
    if (m.mouthOpen) p.R(C.mouth, 2, hy + 8, 2, 2);
    else p.R(C.dark, 3, hy + 9, 2, 1);
    p.R(C.cheek, 4, hy + 8, 2, 1);
    p.R(C.whisker, 0, hy + 7, 2, 1);
    p.R(C.whisker, 0, hy + 9, 2, 1);
  } else {
    p.R(C.nose, 11, hy + 7, 2, 1);
    if (m.mouthOpen) {
      p.R(C.mouth, 11, hy + 8, 2, 2);
      p.R("#e8768d", 11, hy + 9, 2, 1);
    } else {
      p.R(C.dark, 10, hy + 8, 1, 1);
      p.R(C.dark, 11, hy + 9, 1, 1);
      p.R(C.dark, 12, hy + 9, 1, 1);
      p.R(C.dark, 13, hy + 8, 1, 1);
    }
    p.R(C.cheek, 5, hy + 8, 2, 1);
    p.R(C.cheek, 17, hy + 8, 2, 1);
    p.R(C.whisker, 1, hy + 7, 3, 1);
    p.R(C.whisker, 1, hy + 9, 3, 1);
    p.R(C.whisker, 20, hy + 7, 3, 1);
    p.R(C.whisker, 20, hy + 9, 3, 1);
    // beckoning paw (maneki-neko wave)
    if (m.waving) {
      p.R(C.fur.base, 14, 22 + b, 2, 4);
      p.R(C.fur.lo, 15, 22 + b, 1, 4);
      p.block(C.fur, 14, (m.waveUp ? 19 : 20) + b, 3, 3, { left: false });
      p.R(C.earInner, 15, (m.waveUp ? 20 : 21) + b, 1, 1);
    }
  }
}

// ─── Characters ──────────────────────────────────────────────────────────────
function drawCharacter(p, id, dir, m) {
  const C = CHARACTERS[id] || CHARACTERS.hamster;
  if (C.kind === "hamster") return drawHamster(p, C, dir, m);
  if (C.kind === "frog") return drawFrog(p, C, dir, m);
  if (C.kind === "cat") return drawCat(p, C, dir, m);
  drawLegs(p, C, dir, m);
  const torso = drawTorso(p, C, dir, m);
  if (dir !== "up") {
    if (id === "purple-girl") {
      p.R(C.trim, torso.x + 3, torso.y + 1, 1, 2);
      p.R(C.trim, torso.x + torso.w - 4, torso.y + 1, 1, 2);
      p.R(C.top.lo2, torso.x + 2, torso.y + 3, torso.w - 4, 1);
    } else {
      p.R(C.trim, torso.x + 3, torso.y, torso.w - 6, 1);
      p.R(C.top.hi, torso.x + 4, torso.y + 1, 2, 1);
      p.R("#ffd166", torso.x + Math.floor(torso.w / 2) - 1, torso.y + 2, 2, 2);
    }
  } else if (C.hairStyle === "bob") {
    p.R(C.top.lo, torso.x + 2, torso.y, torso.w - 4, 2);
  }
  drawArms(p, C, dir, m, torso);
  // neck + chibi head (authored higher; dropped onto the short body)
  p.R(C.skin.lo, 11, 19 + m.bob, 2, 2);
  p.ctx.save();
  p.ctx.translate(0, CHIBI_HEAD_DROP);
  drawHumanHead(p, C, dir, m);
  p.ctx.restore();
  drawWaveArm(p, C, dir, m);
  return undefined;
}

let scratch = null;
function scratchCanvas() {
  if (!scratch) {
    scratch = document.createElement("canvas");
    scratch.width = RPG_NPC_SPRITE.width;
    scratch.height = RPG_NPC_SPRITE.height;
  }
  const ctx = scratch.getContext("2d", { willReadFrequently: true });
  ctx.clearRect(0, 0, scratch.width, scratch.height);
  return scratch;
}

/**
 * Draw one NPC frame into a 24×36 cell (world texels). dir: down|up|left|
 * right. mood: idle | talk | wave. frame: steady clock (~150ms per tick).
 */
export function drawRpgNpcFrame(ctx, npcId, { dir = "down", frame = 0, mood = "idle" } = {}) {
  const m = motionFor(frame, mood);
  const facing = dir === "right" ? "left" : dir;
  const cell = scratchCanvas();
  const p = painter(cell.getContext("2d"));
  drawCharacter(p, npcId, facing, m);
  outlineAndShadow(cell, ctx);
  if (dir === "right") {
    ctx.save();
    ctx.translate(RPG_NPC_SPRITE.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(cell, 0, 0);
    ctx.restore();
  } else {
    ctx.drawImage(cell, 0, 0);
  }
}
