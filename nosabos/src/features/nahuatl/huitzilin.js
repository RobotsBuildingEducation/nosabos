import { armJoint, drawArm } from "./villageArms.js";
import { blit, surface } from "./pixelArt.js";
import { glowSprite } from "./villageMagic.js";
import { celFill, disc, glow, hairMarigold, snap, vgrad } from "./smoothArt.js";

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
// up negative. A little stooped, a pinned silver braid, a mulberry huipil
// embroidered at the yoke, an indigo rebozo and a dark enagua with a red faja.
const skin = "#a8694a";
const skinShade = "#84503f";
const silver = "#e4e2db";
const silverShade = "#adb1b3";
const silverDeep = "#666775";
const cotton = "#aa496b";
const cottonShade = "#783650";
const navy = "#232a4a";
const navyShade = "#111428";
const navyLit = "#505c89";
const faja = "#b23a3a";
const rebozo = "#3a4f86";
const rebozoShade = "#1f2c50";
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

const faceOutline = new Path2D(
  "M-2.4 -7.2 C-2.92 -5.6 -2.42 -2.65 -1.48 -1.25 Q-.85 -.49 -.12 -.27 "
  + "C.55 -.06 1.11 .35 1.88 .19 Q3.47 .22 3.91 -.73 Q4.13 -1.09 3.98 -1.34 "
  + "Q4.54 -1.61 4.26 -1.92 Q4.56 -2.19 4.22 -2.53 Q4.04 -2.87 4.27 -3.04 "
  + "C4.96 -3.07 5.28 -3.47 5.06 -3.88 C4.88 -4.26 4.43 -4.44 4.39 -5.21 "
  + "Q4.6 -8.2 1.4 -9 Q-2.2 -8.9 -2.4 -7.2Z"
);
let facePainting;

function paintFace(c) {
  c.translate(3.5, 10);
  c.clip(faceOutline);
  // Continuous warmth across the face, with shade under the hair and jaw.
  c.fillStyle = vgrad(c, -8.6, 0.3, [
    [0, "#8e5541"], [0.28, skin], [0.53, "#b77654"], [0.8, "#ad6d4e"], [1, "#905541"],
  ]);
  c.fillRect(-3.5, -10, 10, 11);
  glow(c, -2.1, -4.2, 4.8, "#724033", 0.64, 6.3);
  glow(c, 3, -5.45, 1.9, "#774336", 0.5, 1.05);
  c.lineCap = "round";
  crease(c, "#89503e", 0.14, [1.92,-4.83], [2.5,-4.21], [3.52,-4.47]);
  crease(c, "#bd805c", 0.12, [2.21,-4.55], [2.89,-4.15], [3.54,-4.44]);
  crease(c, "#884c39", 0.13, [1.89,-4.99], [1.42,-4.95], [1.05,-5.17]);
  crease(c, "#955440", 0.13, [1.82,-4.83], [1.48,-4.58], [1.11,-4.56]);
  crease(c, "#85503f", 0.16, [3.8,-3.41], [4.17,-3.64], [4.44,-3.43]);
  crease(c, "#95543d", 0.16, [3.57,-3.25], [2.78,-3.05], [2.38,-2.12]);
  crease(c, "#bf805b", 0.12, [3.18,-3.01], [2.69,-2.69], [2.55,-2.25]);
  crease(c, "#aa765a", 0.13, [1.48,-7.32], [2.37,-7.62], [3.4,-7.44]);
  for (const [x, y, r] of [[0.32,-4.89,0.12], [0.61,-4.64,0.085], [0.54,-3.46,0.1], [1.42,-3.72,0.08]]) {
    disc(c, "#77433069", x, y, r, r * 0.75);
  }
}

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
const SKIRT_SIT = [[-6.8, -18.4], [2, -18.6], [9.8, -15.4], [11.1, -1.4], [3.6, -1.2], [3.4, -10.8], [-7.2, -12.1]];
const SKIRT_STAND = [[-5.8, -24], [4.8, -24], [6.3, -12], [8.2, -1.4], [-8.1, -1.2], [-7.4, -8], [-6.8, -16]];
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
  // In the courtyard photo she cups Itskwintsin's chin.
  photo: [[25, 118], [73, 134]],
  rest: [[28, 48], [16, 196]],
};
// Hands match their forearms so the skin reads as one tone.
const nearArm = { sleeve: cotton, hem: thread[1], skin, hand: skin };
const farArm = { sleeve: cottonShade, hem: cotton, skin: skinShade, hand: skinShade };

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
    const [nearTarget, farTarget] = ARMS[mood.photo ? "photo" : mood.rest ? "rest" : expression];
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
    ctx.translate(snap(ctx, x), snap(ctx, y));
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
    shape(ctx, celFill(ctx, ...skirt[2], ...skirt[5], navyLit, navy, navyShade), skirt);
    // Each pleat bends over her lap when seated and drops vertically as she rises.
    within(ctx, skirt, () => {
      const hem = (u) => mix(skirt[4], skirt[3], u);
      const pleat = (u) => [mix(skirt[0], skirt[1], u), mix(skirt[5], skirt[2], u), hem(u)];
      for (const u of [0.12, 0.46, 0.78]) {
        const [top, knee, bottom] = pleat(u);
        const [topEdge, kneeEdge, bottomEdge] = pleat(u + 0.16);
        shape(ctx, navyShade, [top, knee, bottom, bottomEdge, kneeEdge, topEdge]);
        crease(ctx, navyLit, 0.7, topEdge, kneeEdge, bottomEdge);
      }
      // Two woven rails frame small lozenges at the hem.
      const [hx, hy] = hem(0);
      const width = skirt[3][0] - hx;
      dot(ctx, "#884854", hx, hy - 4.3, width + 1, 3);
      dot(ctx, "#d69b66", hx, hy - 4.3, width + 1, 0.55);
      dot(ctx, "#e2b784", hx, hy - 1.6, width + 1, 0.55);
      for (let x = hx + 1.5; x < hx + width; x += 3.4) {
        shape(ctx, "#e8c18b", [[x - 1, hy - 2.7], [x, hy - 3.6], [x + 1, hy - 2.7], [x, hy - 1.9]]);
      }
    });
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
    shape(ctx, celFill(ctx, ...up(4, -10), ...up(-3, -3), "#bc627c", cotton, cottonShade), [up(-4.6, -1.2), up(4.4, -1.2), up(5.2, -5.6), up(4.6, -11), up(-3.2, -11.4), up(-5.2, -6)]);
    shape(ctx, cottonShade, [up(-4.6, -1.2), up(-2.6, -1.2), up(-3.4, -10.8), up(-5.2, -6)]);
    crease(ctx, cottonShade, 0.3, up(0.6, -6.6), up(1.6, -4.4), up(0.8, -1.6));
    crease(ctx, cottonShade, 0.3, up(-4, -2.8), up(0, -3.6), up(4, -2.6));
    crease(ctx, "#d88697", 0.45, up(4.8, -9.6), up(5.6, -6), up(4.6, -1.8));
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
    const drift = 0.5 * Math.sin(t * 1.5) + step * 0.6;
    const backPart = [up(-6.8 + drift, 5.4), up(-7, -7.8), up(-5.6, -11.2),
      up(-2.6, -13.6), up(1, -12.7), up(-2.2, -7), up(-3.1 + drift, 4.1)];
    shape(ctx, rebozoShade, backPart);
    within(ctx, backPart, () => {
      shape(ctx, rebozo, [backPart[0], backPart[2], backPart[3], up(-4.4 + drift, 5)]);
      ikat(ctx, "#8c9fc4", ...up(-8, -13.4), ...up(1, 6));
      for (const offset of [0.8, 2.1]) {
        crease(ctx, rebozoStripe, 0.55, up(-7.6, 3.8 - offset), up(-5.2, 4.1 - offset), up(-2.4, 2.7 - offset));
      }
    });
    for (let i = 0; i < 5; i++) {
      const [fx, fy] = mix(backPart[0], backPart[6], i / 4);
      crease(ctx, "#a8b8d6", 0.55, [fx, fy], [fx, fy + 1.2], [fx + drift, fy + 2.3 + (i % 2) * 0.6]);
    }
    const frontEnd = [up(0.6, -12.8), up(4.4, -11.8), up(5.8, -8.4), up(5.4, -2.6), up(2.2, -2.2), up(1.4, -8.8)];
    shape(ctx, celFill(ctx, ...up(5, -12), ...up(2, -6), "#667aa6", rebozo, rebozoShade), frontEnd);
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

    // A little skin above the embroidered collar separates jaw and shawl.
    const neckColor = vgrad(ctx, headAt[1] - 1.8, neck[1] + 2.2, [[0, "#754c40"], [0.55, "#945f49"], [1, skin]]);
    fill(ctx, neckColor, () => {
      ctx.moveTo(headAt[0] - 1.85, headAt[1] - 2.8);
      ctx.quadraticCurveTo(headAt[0], headAt[1] - 1.72, headAt[0] + 1.5, headAt[1] - 2.2);
      ctx.quadraticCurveTo(headAt[0] + 1.06, headAt[1] - 0.1, ...up(3.2, -11.3));
      ctx.quadraticCurveTo(...up(2.3, -9.8), ...up(0.1, -11.1));
      ctx.quadraticCurveTo(headAt[0] - 1.18, headAt[1] - 0.52, headAt[0] - 1.85, headAt[1] - 2.8);
    });

    // Head.
    ctx.save();
    ctx.translate(headAt[0], headAt[1]);
    ctx.scale(1.32, 1.28);
    const lookUp = expression === "waiting" ? Math.sin(t * 0.3) * 0.04 : -0.06 * (1 - r);
    ctx.rotate(lookUp + (expression === "joy" ? Math.sin(t * 2) * 0.03 : 0));
    // A braided bun rides high behind the crown, leaving the nape exposed.
    fill(ctx, silverDeep, () => ctx.ellipse(-5.1, -8.6, 2.8, 2.7, -0.3, 0, tau));
    for (let i = 0; i < 6; i++) {
      const angle = i * tau / 6;
      const bx = -5.1 + Math.cos(angle) * 1.55;
      const by = -8.6 + Math.sin(angle) * 1.45;
      fill(ctx, i < 3 ? silverShade : silver, () => ctx.ellipse(bx, by, 1.1, 0.7, angle + 0.8, 0, tau));
    }
    facePainting ||= surface(10, 11, paintFace, 22);
    ctx.drawImage(facePainting, -3.5, -10, 10, 11);
    ctx.lineCap = "round";
    // The part falls toward her temple and sweeps back over the visible ear.
    fill(ctx, vgrad(ctx, -10.4, -4.8, [[0, "#d8d6cb"], [0.52, "#afaead"], [1, "#858188"]]), () => {
      ctx.moveTo(-3.1, -4.1);
      ctx.quadraticCurveTo(-5.5, -6.8, -3.1, -9.2);
      ctx.quadraticCurveTo(0.2, -11.4, 3, -9.2);
      ctx.quadraticCurveTo(4.3, -8.4, 4.5, -7.2);
      ctx.quadraticCurveTo(2.1, -7.7, 1, -8.5);
      ctx.quadraticCurveTo(-0.2, -7, -1.7, -6.5);
      ctx.quadraticCurveTo(-2.16, -5.92, -2.12, -5.25);
      ctx.quadraticCurveTo(-2.55, -5.51, -2.57, -5.76);
      ctx.quadraticCurveTo(-2.84, -4.91, -2.67, -4.55);
      ctx.closePath();
    });
    crease(ctx, silver, 0.4, [0.8, -9.5], [-0.4, -8.2], [-3.3, -7.6]);
    crease(ctx, silverDeep, 0.24, [0.8, -8.8], [-1, -6.9], [-3.4, -6.8]);
    crease(ctx, silver, 0.34, [1.5, -9.6], [3.4, -8.9], [3.9, -8]);
    crease(ctx, "#c7c5bd", 0.16, [0.37,-9.88], [-1.18,-9.5], [-2.75,-8.2]);
    crease(ctx, "#928e8b", 0.16, [-0.33,-8.66], [-1.31,-7.44], [-2.6,-7.01]);
    crease(ctx, "#f0e7d8", 0.16, [1.71,-9.56], [2.81,-9.44], [3.83,-8.32]);
    fill(ctx, skin, () => ctx.ellipse(-1.4, -4.4, 1.05, 1.3, -0.2, 0, tau));
    crease(ctx, "#cc916c", 0.17, [-2.05,-4.46], [-2.22,-5.46], [-1.53,-5.46]);
    crease(ctx, skinShade, 0.22, [-1.8,-4.62], [-1.29,-5.18], [-1.16,-4.4]);
    disc(ctx, "#975e48", -1.38, -4.22, 0.22, 0.3, -0.1);
    hairMarigold(ctx, -3.8, -8.8, 1.44);
    // Gold earring.
    ctx.strokeStyle = gold;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.ellipse(-1.1, -2.2, 0.8, 1.15, 0.12 * Math.sin(t * 2), 0, tau);
    ctx.stroke();
    // The cheek warms as her expression opens.
    if (state.open > 0.1) glow(ctx, 1.7, -3.6, 2.15, "#b65343", state.open * 0.25, 1.25);
    const blink = t % 4.7 > 4.56;
    const wide = face.eyes === "wide";
    const closed = face.eyes === "closed" || (blink && !wide);
    const opening = wide ? 1.02 : 0.64;
    if (!closed) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(1.93, -5.16);
      ctx.quadraticCurveTo(2.81, -5.28 - opening, 4.05, -5.13);
      ctx.quadraticCurveTo(3.21, -5.15 + opening * 0.73, 1.93, -5.16);
      ctx.fillStyle = "#e6cdb0";
      ctx.fill();
      ctx.clip();
      disc(ctx, "#664633", 3.27, -5.21, 0.49, 0.56);
      disc(ctx, ink, 3.32, -5.23, 0.26, 0.36);
      disc(ctx, "#f6ddba", 3.48, -5.29, 0.09);
      ctx.restore();
    }
    const lid = closed ? (face.eyes === "closed" ? -5.76 : -4.93) : -5.28 - opening;
    crease(ctx, "#563b31", 0.22, [1.93,-5.16], [2.81,lid], [4.05,-5.13]);
    crease(ctx, "#99674f", 0.13, [1.93,-5.58], [2.75,-6.18 - face.brow * 0.17], [3.85,-5.65]);
    ctx.save();
    ctx.translate(0, -face.brow * 0.53);
    fill(ctx, "#857467", () => {
      ctx.moveTo(1.7, -6.3);
      ctx.quadraticCurveTo(2.64, -7.06, 4.12, -6.55);
      ctx.quadraticCurveTo(3.91, -6.31, 3.36, -6.47);
      ctx.quadraticCurveTo(2.61, -6.64, 1.7, -6.3);
    });
    crease(ctx, "#c4b9a6", 0.13, [2.03,-6.48], [2.74,-6.83], [3.54,-6.62]);
    ctx.restore();
    // Mouth.
    ctx.strokeStyle = "#6a2e2a";
    ctx.lineWidth = 0.35;
    if (face.mouth === "o") {
      fill(ctx, "#4a1e22", () => ctx.ellipse(3.6, -1.7, 0.6, 0.75, 0, 0, tau));
    } else {
      const lipY = face.mouth === "smile" ? -1.4 : -1.52;
      disc(ctx, "#b57564", 3.48, lipY, 0.69, 0.21, -0.09);
      ctx.strokeStyle = "#794b3c";
      ctx.lineWidth = 0.22;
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
      fill(ctx, glint < 0.5 ? "#e8fff8" : "#9fe9dc", () => ctx.ellipse(3.5, -3.6 + glint * 1.6, 0.28, 0.42, 0, 0, tau));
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
