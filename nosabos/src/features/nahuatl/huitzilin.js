import { armJoint, drawArm } from "./villageArms.js";
import { blit } from "./pixelArt.js";
import { glowSprite } from "./villageMagic.js";

// Huitzilin, Itskwintsin's grandmother, at Apanohuayan, the river crossing.
// She sits on a river stone looking out over the water, waiting for her dog.
// When he comes she stands, and her face goes from disbelief to joy.
export const huitzilin = {
  id: "huitzilin",
  name: "Huitzilin",
  x: 452,
  lift: -4,
  width: 30,
  height: 50,
};

// Drawn like Weyitatah and Xochitl: smooth shapes on a small rig, three-
// quarter view turned toward `facing`. Native game pixels, feet at y = 0,
// up negative. A little stooped, silver braids with ribbons, a white huipil
// embroidered at the yoke, an indigo rebozo and a dark enagua with a red faja.
const skin = "#a8694a";
const skinLit = "#c38260";
const skinShade = "#82503a";
const silver = "#ece8e2";
const silverShade = "#bdb6ad";
const silverDeep = "#948c84";
const cotton = "#f4eee0";
const cottonShade = "#d6cab2";
const navy = "#232a4a";
const navyShade = "#171c34";
const navyLit = "#36406a";
const faja = "#b23a3a";
const rebozo = "#3a4f86";
const rebozoShade = "#283a66";
const rebozoStripe = "#c9d6f0";
const thread = ["#d24f7a", "#f0913a", "#3ba39a", "#f4c542"];
const ink = "#2a1c24";
const gold = "#f2c14e";
const tau = 2 * Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const ease = (u) => u * u * (3 - 2 * u);
const STOOP = 1.2;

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

function shape(ctx, color, points) {
  fill(ctx, color, () => points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))));
}

// Draws `inner` clipped to the polygon `points`.
function within(ctx, points, inner) {
  ctx.save();
  ctx.beginPath();
  points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.clip();
  inner();
  ctx.restore();
}

// A thin curved line: a crease, a fold, a strand.
function crease(ctx, color, width, [x0, y0], [cx, cy], [x1, y1]) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

// The speckled ikat of a rebozo: short light dashes in loose rows.
function ikat(ctx, color, x0, y0, x1, y1) {
  ctx.fillStyle = color;
  for (let y = y0; y < y1; y += 0.9) {
    for (let x = x0 + ((y * 7) % 1.6); x < x1; x += 1.6) {
      if (Math.sin(x * 3.1 + y * 5.7) > 0.1) ctx.fillRect(x, y, 0.6, 0.35);
    }
  }
}

// The skirt as seven points, sitting and standing; the pose blends between.
// Sitting: back of the waist, front of the waist, over the knee, down the
// shin, the hem behind her heel, the back of the knee, the edge of the seat.
const SKIRT_SIT = [[-6.6, -18.4], [2, -18.6], [9, -15.4], [9.2, -0.8], [4.8, -0.8], [4.4, -11.8], [-6.6, -12.4]];
const SKIRT_STAND = [[-5, -24], [4.4, -24], [5.8, -12], [6.8, -0.8], [-6.2, -0.8], [-6.4, -8], [-6, -16]];
const WAIST_SIT = [-2.6, -18.4];
const WAIST_STAND = [0, -24];
const FOOT_SIT = [7.4, -0.8];
const FOOT_STAND = [1.6, -0.8];
// Upper-arm and forearm angles for each gesture, near arm first. Blending
// the angles keeps the shoulder, elbow and wrist connected as she rises.
const ARMS = {
  waiting: [[12, 58], [10, 26]],
  content: [[2, 116], [12, 194]],
  shock: [[41, 152], [18, 134]],
  tender: [[26, 62], [18, 83]],
  worry: [[6, 128], [24, 189]],
  joy: [[35, 99], [48, 117]],
  rest: [[28, 48], [16, 196]],
};
const nearArm = { sleeve: cotton, hem: thread[1], skin, hand: skinLit };
const farArm = { sleeve: cottonShade, hem: cotton, skin: skinShade, hand: skin };

function drawPosedArm(ctx, shoulder, [upper, lower], colors) {
  const elbow = armJoint(shoulder, 7.1, upper);
  const wrist = armJoint(elbow, 6.4, lower);
  drawArm(ctx, shoulder, elbow, wrist, colors);
}
// Eyes: open, wide or closed in a smile; mouth: line, smile, o or worried.
const FACES = {
  waiting: { eyes: "open", mouth: "line", brow: 0 },
  content: { eyes: "open", mouth: "smile", brow: 0 },
  shock: { eyes: "wide", mouth: "o", brow: 1 },
  tender: { eyes: "wide", mouth: "smile", brow: 0.6 },
  worry: { eyes: "wide", mouth: "worry", brow: 1 },
  joy: { eyes: "closed", mouth: "smile", brow: 0.3 },
};

// The dark river stone she sits on, by the water.
function seat(ctx) {
  shape(ctx, "#1a1820", [[-14, 0.6], [-14.4, -7], [-11.4, -12.6], [3, -13.2], [6.2, -9], [6.6, 0.6]]);
  shape(ctx, "#2e2a36", [[-13.4, 0], [-13.6, -6.8], [-10.8, -11.8], [2.6, -12.4], [5.6, -8.8], [5.8, 0]]);
  shape(ctx, "#4a4454", [[-13.2, -7], [-10.6, -11.6], [2.4, -12.2], [5.2, -9], [3.8, -7.4], [-9.6, -6.8]]);
  dot(ctx, "#6e6680", -10, -12, 11.6, 0.9);
  dot(ctx, "#211e28", -11.4, -3.6, 3.4, 0.7);
  dot(ctx, "#211e28", -3, -2.2, 4.4, 0.7);
  dot(ctx, "#211e28", 1.6, -5.4, 2.6, 0.7);
  // Moss, and a marigold someone left.
  dot(ctx, "#3f6b5a", 1.6, -12.6, 2.6, 0.9);
  dot(ctx, "#5f8f6a", 2.2, -12.9, 1.2, 0.5);
  fill(ctx, "#e0662a", () => ctx.arc(-11.6, -11.8, 1.5, 0, tau));
  dot(ctx, "#ffcc4d", -12, -12.4, 0.8, 0.8);
}

// Her stone, left behind when she walks to the water, as it stands once
// she has risen from it facing `facing`.
export function drawStone(ctx, x, y, facing) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing, 1);
  ctx.translate(-4, 0);
  seat(ctx);
  ctx.restore();
}

// One instance per figure on screen: it eases between poses on its own.
// mood: { met, expression } — `met` once they've found each other;
// `expression` ("shock", "tender", "worry" or "joy") while they talk.
// `standing` and `still` (no light or petals) are for her portrait. For the
// end: `seat: false` leaves the stone out, `rest` puts her hand on the dog,
// and `walk` (in steps, as it grows) walks her.
export function createHuitzilin() {
  const state = { rise: 0, near: ARMS.waiting[0], far: ARMS.waiting[1], open: 0, last: -1 };
  let aura = null;

  return function drawHuitzilin(ctx, x, y, facing, time, greeting, mood = {}) {
    aura ||= glowSprite(26, "127,245,224", 0.22);
    const t = time || 0;
    const dt = clamp(t - state.last, 0, 0.1);
    const k = state.last < 0 || (dt === 0 && t === 0) ? 1 : 1 - Math.exp(-6 * dt);
    state.last = t;
    const standing = Boolean(greeting || mood.met || mood.standing);
    const expression = greeting ? mood.expression || "tender" : mood.met || mood.standing ? "content" : "waiting";
    const [nearTarget, farTarget] = ARMS[mood.rest ? "rest" : expression];
    const walking = Number.isFinite(mood.walk);
    const step = walking ? Math.sin(mood.walk * tau) : 0;
    state.rise = lerp(state.rise, standing ? 1 : 0, k * 0.8);
    state.near = mix(state.near, nearTarget, k);
    state.far = mix(state.far, farTarget, k);
    state.open = lerp(state.open, expression === "joy" || expression === "content" ? 1 : 0, k);
    const face = FACES[expression];
    const r = ease(clamp(state.rise, 0, 1));
    const breath = Math.sin(t * 1.5) * 0.3;
    const sway = Math.sin(t * 0.45) * 0.25;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    // A faint light around her: she belongs to this side of the water.
    if (!mood.still) {
      ctx.globalAlpha = 0.75 + Math.sin(t * 1.1) * 0.15;
      blit(ctx, aura, -26, -48);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "#0a061444";
    ctx.beginPath();
    ctx.ellipse(-2, 0, 13, 1.8, 0, 0, tau);
    ctx.fill();
    ctx.scale(facing, 1);
    // Standing, she steps forward off the stone, which stays behind her.
    if (mood.seat !== false) {
      ctx.save();
      ctx.translate(-r * 4, 0);
      seat(ctx);
      ctx.restore();
    }
    // Walking, she rises a little with each step.
    if (walking) ctx.translate(0, -Math.round(Math.abs(step) * 0.6 * 2) / 2);

    const W = mix(WAIST_SIT, WAIST_STAND, r);
    // Above the waist rides on her breath.
    const up = (px, py) => {
      const above = clamp(-py / 12, 0, 1);
      return [W[0] + px + (sway + STOOP) * above, W[1] + py - breath * above];
    };
    const shoulderNear = up(-2.8, -10.4),
      shoulderFar = up(3.4, -10.6);
    const neck = up(1.8, -11.8);
    const headAt = [neck[0] + 0.3, neck[1] - 1.2];

    // The far braid, down her back.
    {
      const from = [headAt[0] - 1.8, headAt[1] - 2.4];
      const to = up(-4.4, -3.2);
      for (let i = 0; i <= 6; i++) {
        const [bx, by] = mix(from, to, i / 6);
        fill(ctx, i % 2 ? silverShade : silverDeep, () => ctx.ellipse(bx, by, 1.3, 1.1, 0, 0, tau));
      }
      dot(ctx, thread[2], to[0] - 1, to[1] + 0.6, 2, 1.2);
    }

    drawPosedArm(ctx, shoulderFar, state.far, farArm);

    // Walking, her far foot shows behind the hem, then the near one.
    if (walking) {
      const [fx, fy] = [FOOT_STAND[0] - step * 2.4 - 0.8, FOOT_STAND[1]];
      fill(ctx, "#5e3a2a", () => ctx.ellipse(fx + 1, fy + 0.1, 2, 0.8, 0, 0, tau));
    }
    // Enagua: the dark wrap skirt, with an embroidered hem.
    const skirt = SKIRT_SIT.map((p, i) => mix(p, SKIRT_STAND[i], r));
    if (walking) {
      skirt[3] = [skirt[3][0] + step * 0.8, skirt[3][1]];
      skirt[4] = [skirt[4][0] + step * 0.8, skirt[4][1]];
    }
    shape(ctx, navy, skirt);
    shape(ctx, navyShade, [skirt[0], mix(skirt[0], skirt[1], 0.35), mix(skirt[6], skirt[5], 0.4), skirt[6]]);
    ctx.strokeStyle = navyLit;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(...mix(skirt[1], skirt[2], 0.4));
    ctx.quadraticCurveTo(...mix(skirt[2], skirt[3], 0.3), ...mix(skirt[3], skirt[4], 0.25));
    ctx.stroke();
    // Pleats falling from the sash, light on one edge and shadow on the
    // other, and a woven band above the hem.
    within(ctx, skirt, () => {
      for (const u of [0.25, 0.45, 0.65, 0.85]) {
        const top = mix(skirt[0], skirt[1], u);
        const bottom = mix(skirt[5], skirt[4], u);
        const middle = mix(top, bottom, 0.5);
        crease(ctx, navyShade, 0.4, top, [middle[0] - 0.6, middle[1]], bottom);
        crease(ctx, navyLit, 0.28, [top[0] + 0.5, top[1]], [middle[0], middle[1]], [bottom[0] + 0.5, bottom[1]]);
      }
      const [lx, ly] = mix(skirt[5], skirt[4], 0);
      const [rx] = mix(skirt[5], skirt[4], 1);
      ctx.fillStyle = "#4a2f5a";
      ctx.fillRect(Math.min(lx, rx) - 2, ly - 2.4, Math.abs(rx - lx) + 4, 0.6);
    });
    for (let i = 0; i < 6; i++) {
      const [hx, hy] = mix(skirt[4], skirt[3], (i + 0.5) / 6);
      dot(ctx, thread[i % 4], hx - 0.4, hy - 1.2, 0.9, 0.9);
    }
    // Bare feet in huaraches.
    const stand = mix(FOOT_SIT, FOOT_STAND, r);
    const foot = walking ? [stand[0] + step * 2.4, stand[1] - Math.max(0, step) * 0.4] : stand;
    fill(ctx, skinShade, () => ctx.ellipse(foot[0] + 1, foot[1] + 0.1, 2.2, 0.9, 0, 0, tau));
    dot(ctx, "#4a2e1e", foot[0] - 1, foot[1] + 0.4, 4.6, 0.6);
    dot(ctx, "#6a4430", foot[0] + 0.2, foot[1] - 0.6, 0.6, 1);

    // Faja: the red sash at her waist.
    shape(ctx, faja, [up(-4.9, 0.9), up(4.4, 0.9), up(4.6, -1.6), up(-4.8, -1.8)]);
    for (let i = 0; i < 5; i++) {
      const [fx, fy] = up(-3.8 + i * 2, -0.6);
      dot(ctx, i % 2 ? gold : "#e7d7b4", fx, fy, 0.9, 0.7);
    }

    // Huipil, with its embroidered yoke.
    shape(ctx, cotton, [up(-4.6, -1.2), up(4.4, -1.2), up(5.2, -5.6), up(4.6, -11), up(-3.2, -11.4), up(-5.2, -6)]);
    shape(ctx, cottonShade, [up(-4.6, -1.2), up(-2.6, -1.2), up(-3.4, -10.8), up(-5.2, -6)]);
    crease(ctx, cottonShade, 0.3, up(0.6, -6.6), up(1.6, -4.4), up(0.8, -1.6));
    crease(ctx, cottonShade, 0.3, up(-4, -2.8), up(0, -3.6), up(4, -2.6));
    crease(ctx, "#fffaf0", 0.3, up(4.8, -9.6), up(5.6, -6), up(4.6, -1.8));
    {
      const [yx, yy] = up(-0.4, -10.6);
      dot(ctx, "#8a2f4a", yx, yy, 5.4, 3.8);
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          dot(ctx, thread[(row + col) % 4], yx + 0.4 + col * 1.3, yy + 0.4 + row * 1.15, 0.8, 0.8);
        }
      }
      // Her name, stitched small at the center of the yoke.
      dot(ctx, "#2f8a6a", yx + 1.6, yy + 1.4, 1.8, 0.9);
      dot(ctx, "#e0304a", yx + 3.2, yy + 1.8, 0.7, 0.6);
    }

    // The rebozo: around her shoulders, down her back, and one striped end
    // hanging in front, fringed.
    shape(ctx, rebozoShade, [up(-6, -1.6), up(-5.8, -10.6), up(-2.6, -12.9), up(0.6, -12.7), up(-1.4, -8.2),
      up(-3.2, -1.4)]);
    const backPart = [up(-6, -1.6), up(-5.8, -10.6), up(-2.6, -12.9), up(0.6, -12.7), up(-1.4, -8.2), up(-3.2, -1.4)];
    ctx.globalAlpha = 0.45;
    within(ctx, backPart, () => ikat(ctx, rebozoStripe, ...up(-7, -13.4), ...up(1, -1)));
    ctx.globalAlpha = 1;
    for (let i = 0; i < 4; i++) {
      const [fx, fy] = mix(up(-6, -1.6), up(-3.2, -1.4), i / 3);
      dot(ctx, rebozoStripe, fx, fy, 0.5, 1.3 + (i % 2) * 0.5);
    }
    const frontEnd = [up(0.6, -12.8), up(4.4, -11.8), up(5.8, -8.4), up(5.4, -2.6), up(2.2, -2.2), up(1.4, -8.8)];
    shape(ctx, rebozo, frontEnd);
    ctx.globalAlpha = 0.5;
    within(ctx, frontEnd, () => ikat(ctx, rebozoStripe, ...up(0, -13.4), ...up(6.4, -2)));
    ctx.globalAlpha = 1;
    // The cloth folds where it drapes over her shoulder.
    crease(ctx, rebozoShade, 0.4, up(1.2, -12), up(3.2, -9), up(3, -3));
    ctx.strokeStyle = rebozoStripe;
    ctx.lineWidth = 0.45;
    for (const along of [0.28, 0.62]) {
      ctx.beginPath();
      ctx.moveTo(...mix(frontEnd[0], frontEnd[1], along));
      ctx.lineTo(...mix(frontEnd[4], frontEnd[3], along));
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const [fx, fy] = mix(frontEnd[4], frontEnd[3], i / 4);
      dot(ctx, rebozoStripe, fx - 0.2, fy, 0.5, 1.2 + (i % 2) * 0.5);
    }

    // The near braid, over her shoulder, tied with a magenta ribbon.
    {
      const from = [headAt[0] - 0.6, headAt[1] - 2];
      const to = up(3.6, -4.2);
      for (let i = 0; i <= 7; i++) {
        const [bx, by] = mix(from, to, i / 7);
        const bend = Math.sin((i / 7) * Math.PI) * 0.8;
        fill(ctx, silverDeep, () => ctx.ellipse(bx + bend, by + 0.3, 1.35, 1.1, 0.3, 0, tau));
        fill(ctx, i % 2 ? silver : silverShade, () => ctx.ellipse(bx + bend, by, 1.15, 0.9, 0.3, 0, tau));
      }
      fill(ctx, thread[0], () => ctx.ellipse(to[0] + 0.4, to[1] + 1.2, 1.4, 0.8, 0, 0, tau));
      dot(ctx, thread[0], to[0] - 0.2, to[1] + 1.8, 0.7, 1.6);
      dot(ctx, thread[0], to[0] + 0.8, to[1] + 1.8, 0.7, 1.3);
    }

    // Head.
    ctx.save();
    ctx.translate(headAt[0], headAt[1]);
    ctx.scale(1.06, 1.06);
    const lookUp = expression === "waiting" ? Math.sin(t * 0.3) * 0.04 : -0.06 * (1 - r);
    ctx.rotate(lookUp + (expression === "joy" ? Math.sin(t * 2) * 0.03 : 0));
    fill(ctx, silverShade, () => ctx.ellipse(-1.2, -4.6, 3.9, 4.1, 0, 0, tau));
    fill(ctx, skin, () => {
      ctx.moveTo(-2.4, -7.2);
      ctx.quadraticCurveTo(-3, -2.4, -0.8, -0.4);
      ctx.quadraticCurveTo(1.6, 0.6, 3.2, -0.6);
      ctx.quadraticCurveTo(4.2, -1.6, 4.3, -2.9);
      ctx.lineTo(5.1, -4);
      ctx.lineTo(4.4, -5.3);
      ctx.quadraticCurveTo(4.6, -8.2, 1.4, -9);
      ctx.quadraticCurveTo(-2.2, -8.9, -2.4, -7.2);
    });
    fill(ctx, skinLit, () => ctx.ellipse(2.2, -4.3, 2.2, 2.4, 0, 0, tau));
    fill(ctx, skinShade, () => ctx.ellipse(-0.8, -4.2, 0.9, 1.3, 0, 0, tau));
    // Silver hair, parted and pulled back, a marigold behind the ear.
    fill(ctx, silver, () => {
      ctx.moveTo(-3.7, -4.4);
      ctx.quadraticCurveTo(-3.8, -9.8, 1.2, -9.7);
      ctx.quadraticCurveTo(4.3, -9.5, 4.6, -7.2);
      ctx.quadraticCurveTo(2.2, -8.1, 0.2, -7.5);
      ctx.quadraticCurveTo(-1.6, -6.8, -2, -4);
      ctx.closePath();
    });
    ctx.strokeStyle = silverDeep;
    ctx.lineWidth = 0.4;
    for (const [x0, y0, x1, y1] of [[-2.8, -8.4, 1.6, -9.2], [-3, -6.6, 0.6, -8.3], [-3.4, -7.6, 3.4, -8.8], [-2.2, -9.2, 2.8, -9.4]]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) / 2, y1 - 0.4, x1, y1);
      ctx.stroke();
    }
    fill(ctx, "#e0662a", () => ctx.arc(-2.4, -8.4, 1.5, 0, tau));
    fill(ctx, "#f49b2a", () => ctx.arc(-2.6, -8.7, 0.9, 0, tau));
    dot(ctx, "#ffcc4d", -2.8, -9, 0.7, 0.7);
    // Gold earring.
    dot(ctx, gold, -0.9, -3, 0.8, 1.4 + Math.abs(Math.sin(t * 2)) * 0.3);
    // Cheeks warm with joy.
    if (state.open > 0.1) {
      ctx.globalAlpha = state.open * 0.55;
      fill(ctx, "#d4705c", () => ctx.ellipse(2.4, -2.6, 1.2, 0.7, 0, 0, tau));
      ctx.globalAlpha = 1;
    }
    // Eyes and brow.
    const blink = t % 4.7 > 4.56;
    if (face.eyes === "closed" || (blink && face.eyes !== "wide")) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(2.3, -4.9);
      ctx.quadraticCurveTo(3.1, -5.8, 3.9, -4.9);
      ctx.stroke();
    } else {
      const wide = face.eyes === "wide";
      fill(ctx, wide ? "#fff8ea" : skinShade, () => ctx.ellipse(3.1, -5.1, wide ? 0.9 : 0.7, wide ? 1 : 0.5, 0, 0, tau));
      fill(ctx, ink, () => ctx.ellipse(3.3, -5.1, 0.5, wide ? 0.75 : 0.55, 0, 0, tau));
      dot(ctx, "#fff8ea", 3.4, -5.6, 0.4, 0.4);
    }
    ctx.strokeStyle = silverShade;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(2.1, -6.6 - face.brow * 0.6);
    ctx.lineTo(4.1, -6.5 - face.brow * 0.9);
    ctx.stroke();
    // Laugh lines, and the fold of the cheek.
    ctx.strokeStyle = skinShade;
    ctx.lineWidth = 0.4;
    for (const [x0, y0, cx, cy, x1, y1] of [
      [4.2, -4.6, 4.6, -4, 4.1, -3.4],
      [1.4, -3.8, 1.2, -2.8, 1.8, -1.8],
      [1.4, -7.6, 2.6, -8, 3.8, -7.7],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
    }
    // Mouth.
    ctx.strokeStyle = "#6a2e2a";
    ctx.lineWidth = 0.55;
    if (face.mouth === "o") {
      fill(ctx, "#4a1e22", () => ctx.ellipse(3.6, -1.7, 0.6, 0.75, 0, 0, tau));
    } else {
      ctx.beginPath();
      if (face.mouth === "smile") {
        ctx.moveTo(2.7, -1.9);
        ctx.quadraticCurveTo(3.6, -1, 4.4, -1.8);
      } else if (face.mouth === "worry") {
        ctx.moveTo(2.9, -1.4);
        ctx.quadraticCurveTo(3.6, -1.9, 4.3, -1.4);
      } else {
        ctx.moveTo(2.9, -1.6);
        ctx.lineTo(4.1, -1.6);
      }
      ctx.stroke();
    }
    // A tear of joy catches the light now and then.
    if (expression === "joy" || expression === "tender") {
      const glint = (t * 0.7) % 1;
      dot(ctx, glint < 0.5 ? "#e8fff8" : "#9fe9dc", 3.2, -4 + glint * 1.6, 0.6, 0.9);
    }
    ctx.restore();

    drawPosedArm(ctx, shoulderNear, state.near, nearArm);
    ctx.restore();

    if (mood.still) return;
    // Marigold petals rise around her when she's happy.
    if (state.open > 0.05) {
      for (let i = 0; i < 6; i++) {
        const p = (t * 0.22 + i / 6) % 1;
        const px = x + Math.sin(t * 0.8 + i * 2.2) * 12 + (i - 2.5) * 2.2;
        const py = y - 8 - p * 46;
        ctx.globalAlpha = Math.sin(p * Math.PI) * state.open * 0.9;
        dot(ctx, i % 2 ? "#f49b2a" : "#ffcc4d", Math.round(px), Math.round(py), i % 3 ? 2 : 1, i % 3 ? 1 : 2);
      }
      ctx.globalAlpha = 1;
    }
    // A few turquoise motes leave her hem.
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.3 + i * 0.33) % 1;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.7;
      dot(ctx, i % 2 ? "#7ff5e0" : "#d4fff6", Math.round(x + (i - 1) * 5 * facing), Math.round(y - 2 - p * 16), 1, 1);
    }
    ctx.globalAlpha = 1;
  };
}

export const drawHuitzilin = createHuitzilin();
