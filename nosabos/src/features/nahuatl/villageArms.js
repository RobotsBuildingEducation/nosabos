const tau = 2 * Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;

// Tapered limb through joints, round at every joint. Sticks, straps and
// tassels; arms use the softer painter below.
export function limb(ctx, color, points, widths) {
  ctx.fillStyle = color;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i],
      [x1, y1] = points[i + 1];
    const l = Math.hypot(x1 - x0, y1 - y0) || 1e-6;
    const nx = -(y1 - y0) / l,
      ny = (x1 - x0) / l;
    const w0 = widths[i] / 2,
      w1 = widths[i + 1] / 2;
    ctx.beginPath();
    ctx.moveTo(x0 + nx * w0, y0 + ny * w0);
    ctx.lineTo(x1 + nx * w1, y1 + ny * w1);
    ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
    ctx.lineTo(x0 - nx * w0, y0 - ny * w0);
    ctx.fill();
  }
  for (let i = 0; i < points.length; i++) {
    ctx.beginPath();
    ctx.arc(points[i][0], points[i][1], widths[i] / 2, 0, tau);
    ctx.fill();
  }
}

// Angles are measured forward from a hanging arm in the figure's local space.
export function armJoint([x, y], length, degrees) {
  const angle = degrees * Math.PI / 180;
  return [x + length * Math.sin(angle), y + length * Math.cos(angle)];
}

// Two-bone solve; bend > 0 puts the elbow behind the reach line.
export function elbowForWrist([ax, ay], [bx, by], upper, lower, bend) {
  const dx = bx - ax,
    dy = by - ay;
  const distance = Math.hypot(dx, dy) || 1e-6;
  const d = Math.min(distance, upper + lower - 0.02);
  const along = (upper * upper - lower * lower + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along)) * bend;
  const ux = dx / distance,
    uy = dy / distance;
  return [ax + ux * along - uy * out, ay + uy * along + ux * out];
}

// The figures face right in local space. The near arm waves out to the
// left, then reaches across the chest to the right to hold the page.
function xochitlTurn(pose) {
  return pose.turn ?? (7 - 172 * pose.wave + 108 * pose.reach
    + 117 * pose.heart + 158 * pose.cheek + 114 * pose.letter);
}

export function blendXochitlTurn(from, to, amount) {
  const start = xochitlTurn(from);
  const delta = (xochitlTurn(to) - start) * Math.PI / 180;
  return start + Math.atan2(Math.sin(delta), Math.cos(delta)) * 180 / Math.PI * amount;
}

// Start folding the forearm early as the hand rises from the hip. On
// the way down the wrist can trail the elbow for the full swing.
function waveLift(pose, trail) {
  return Math.max(0, pose.wave - trail.wave) * (1 - trail.heart - trail.letter - trail.cheek - trail.belly - trail.reach);
}

// Angles are projected onto the screen. Shorten the reach into depth when
// she brings the page forward or turns her palm in toward her chest.
export function xochitlArm(shoulder, pose, trail = pose, time = 0) {
  const { wave, reach, heart, cheek, letter, swing } = trail;
  const relaxed = 1 - wave - reach - heart - cheek - letter;
  const drift = Math.sin(time * 0.7 - 0.9);
  const upper = -14 - 48 * pose.wave + 64 * pose.reach + 8 * pose.heart
    + 60 * pose.cheek + 32 * pose.letter - 2.3 * pose.lean + 1.4 * drift * relaxed;
  const elbow = armJoint(shoulder, 6.4 - 2.8 * pose.cheek - 0.4 * pose.wave, upper);

  const lower = xochitlTurn(trail) - 120 * waveLift(pose, trail)
    + 15 * swing + (2 * drift - 3 * trail.lean) * relaxed;
  const length = 6.15 - 0.8 * heart - 0.35 * wave;
  const wrist = armJoint(elbow, length, lower);
  const flex = -8 * relaxed - 7 * swing + 7 * wave + 10 * reach
    - 13 * heart + 3 * cheek - 9 * letter;
  return {
    elbow,
    wrist,
    handAngle: (90 - lower + flex) * Math.PI / 180,
    handLength: 1 - 0.2 * heart - 0.18 * letter,
    open: 0.22 * relaxed + wave + 0.95 * reach + 0.78 * heart + 0.7 * cheek + 0.35 * letter,
    thumb: 2 * wave - 1,
  };
}

// Her near hand falls over the sash. On the other side the elbow peeks
// out past the blouse, with the hand settling just behind the skirt.
export function xochitlArms(up, sway, pose, trail = pose, time = 0) {
  const near = up(-3.95, -36.3);
  const far = up(4.35, -36.6);
  const elbow = armJoint(far, 6.4, 17 - 4 * sway);
  return {
    near: { shoulder: near, ...xochitlArm(near, pose, trail, time) },
    far: {
      shoulder: far, elbow,
      wrist: armJoint(elbow, 6.2, 1 - 3 * sway + Math.sin(time * 0.7 - 1.3) * 1.6),
      handAngle: 1.72, open: 0.2, thumb: 0.5,
    },
  };
}

// His free arm hangs just clear of the bag. Let the elbow drift a little
// with his breathing and take the weight of the hand as he leans forward.
function abueloArm(shoulder, pose, trail, sway) {
  const { wave, heart, belly, letter } = pose;
  const rest = 1 - wave - heart - belly - letter;
  const upper = -24 - 31 * wave + 12 * heart + 4 * belly + 19 * letter
    + (4 * sway - 3 * pose.lean) * rest;
  const lower = 5 - 166 * trail.wave - 120 * waveLift(pose, trail) + 11 * trail.swing + 114 * trail.heart
    + 64 * trail.belly + 109 * trail.letter - (6 * sway + 2 * trail.lean) * rest;
  const elbow = armJoint(shoulder, 7.5, upper);
  const wrist = armJoint(elbow, 6.6, lower);
  const flex = -0.13 + 0.23 * trail.wave - 0.12 * trail.swing + 0.21 * trail.heart;
  const handAngle = (90 - lower) * Math.PI / 180 + flex;
  const open = 0.3 + 0.7 * trail.wave + 0.47 * trail.heart + 0.34 * trail.belly - 0.1 * trail.letter;
  return { shoulder, elbow, wrist, handAngle, open };
}

// Pivot the coa about its planted foot to clear his chin and the letter.
// Solve back from the grip so leaning never pulls his hand off the shaft.
function abueloGrip(shoulder, sway, { lean, belly, heart, letter }) {
  const foot = [14.5, -3.6];
  const offset = 0.9 + 0.45 * sway + 0.85 * lean + 1.7 * letter;
  const top = [foot[0] + offset, foot[1] - Math.sqrt(39.8 ** 2 - offset ** 2)];
  const height = 0.21 - 0.04 * belly - 0.035 * heart + 0.03 * letter;
  const grip = top.map((v, i) => v + (foot[i] - v) * height);
  const wrist = [grip[0] - 1.45, grip[1] + 0.35];
  const elbow = elbowForWrist(shoulder, wrist, 7.5, 6.6, 1);
  const handAngle = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]) * 0.4;
  return { shoulder, top, foot, grip, wrist, elbow, handAngle };
}

// In local space he faces right. Anchor the two sleeves on opposite sides
// of the collar, then mirror the whole figure together when he turns.
export function abueloArms(up, sway, pose, trail = pose) {
  return {
    holding: abueloGrip(up(4.15, -38.8), sway, pose),
    free: abueloArm(up(-4.15, -38.9), pose, trail, sway),
  };
}

// A folded amate page, held by its lower corner. Paint it behind the fingers.
export function drawHeldNote(ctx, x, y, amount) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.28);
  ctx.globalAlpha *= amount;
  ctx.fillStyle = "#a67647";
  ctx.fillRect(-1.3, -6.5, 7.7, 7.5);
  ctx.fillStyle = "#f6db9e";
  ctx.fillRect(-1, -6.2, 7.1, 6.7);
  ctx.fillStyle = "#e2bb85";
  ctx.fillRect(-1, -3, 7.1, 0.55);
  ctx.fillStyle = "#67462e";
  for (const [dy, w] of [[-5, 4.5], [-4, 3.6], [-1.8, 3]]) ctx.fillRect(0.2, dy, w, 0.4);
  ctx.fillStyle = "#2f8a6a";
  ctx.fillRect(4, -1.8, 1.1, 1.1);
  ctx.restore();
}

// ---- Painting ----

// Light comes from the side a figure faces and from above, so each soft
// shape keeps a rim of shade along its back and underside.
const LIGHT = [0.42, -0.24];

function mix(a, b, t) {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const ca = rgb(a),
    cb = rgb(b);
  return `#${ca.map((v, i) => Math.round(lerp(v, cb[i], t)).toString(16).padStart(2, "0")).join("")}`;
}

// A local drawing frame along the limb. Offsets on the two sides of a
// joint use the same origin even when the arm is folded back on itself.
function frame([x, y], angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (along, across) => [x + along * c - across * s, y + along * s + across * c];
}

// Two flat tones: fill in shade, then the lit color shifted toward the light
// and clipped to the shape, leaving shade on the far edges.
function shadeFill(ctx, path, base, shade) {
  ctx.fillStyle = shade;
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  ctx.translate(...LIGHT);
  ctx.fillStyle = base;
  ctx.fill(path);
  ctx.restore();
}

// Half-widths in game pixels, from shoulder to wrist.
export const ARM_SIZES = {
  slim: { upper: 1.14, elbow: 1, fore: 1.07, wrist: 0.67, top: 2, sleeve: 2.36, hem: 2.08, hand: 1.06 },
  broad: { upper: 1.39, elbow: 1.24, fore: 1.29, wrist: 0.81, top: 2.12, sleeve: 2.48, hem: 2.03, hand: 1.18 },
};

// The torso and both sleeves share a neckline and one cloth silhouette.
// The outer shoulder is a continuous curve from the neck to the moving
// cuff. Only the underarm fold and the trim separate sleeve from chest.
export function paintShirt(ctx, neck, torso, near, far, fabric, shade) {
  const light = ctx.createLinearGradient(neck[0] - 8, neck[1] + 6, neck[0] + 4, neck[1] + 2);
  light.addColorStop(0, mix(fabric, shade, 0.43));
  light.addColorStop(0.57, fabric);
  light.addColorStop(1, mix(fabric, "#fffaf0", 0.52));
  const frontCuff = new Path2D();
  // The chest hides the inner edge of the far cuff. The near sleeve
  // shares the chest's fill and carries its trim across the front.
  for (const [arm, side] of [[far, 1], [near, -1]]) {
    const shirt = arm === near ? new Path2D(torso) : new Path2D();
    const { shoulder, elbow, colors, cuff, size } = arm;
    const { hem } = size;
    const dx = elbow[0] - shoulder[0], dy = elbow[1] - shoulder[1];
    const length = Math.hypot(dx, dy) * cuff;
    const angle = Math.atan2(dy, dx);
    const S = frame(shoulder, angle);
    const P = (x, y) => S(x, -side * y);
    const lip = [
      P(length - 0.32, hem),
      P(length - 0.06, hem), P(length, hem - 0.04), P(length + 0.12, hem - 0.24),
      P(length + 0.82, hem * 0.42), P(length + 0.82, -hem * 0.42), P(length + 0.12, -hem + 0.24),
    ];
    const path = [
      neck,
      [shoulder[0], neck[1]], P(-0.65, hem * 0.98), ...lip,
      P(length, -hem), P(length * 0.55, -hem * 0.95), P(0, -hem * 0.9),
      P(-0.4, -hem), [neck[0], neck[1] + 3], neck,
    ];
    // Match the winding of the torso where the cloth overlaps.
    if (side < 0) {
      path.reverse();
      // Keep the embroidered cuff in front of anything draped over
      // the chest, even as the elbow swings across the body.
      traceEdge(frontCuff, lip);
      frontCuff.bezierCurveTo(...P(length * 0.5, -hem), ...P(0, -hem * 0.4), ...P(0, 0));
      frontCuff.lineTo(...lip[0]);
      frontCuff.closePath();
    }
    traceEdge(shirt, path);
    shirt.closePath();
    ctx.fillStyle = arm === near ? light : mix(fabric, shade, 0.78);
    ctx.fill(shirt);
    ctx.save();
    ctx.clip(shirt);
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(...P(length * 0.19, -hem * 0.65));
    ctx.quadraticCurveTo(...P(length * 0.76, -hem * 0.9), ...P(length, -hem));
    ctx.quadraticCurveTo(...P(length + 0.86, -hem * 0.45), ...P(length + 0.64, hem * 0.45));
    ctx.bezierCurveTo(...P(length + 1.1, -hem), ...P(length + 0.7, -hem * 1.25), ...P(length * 0.19, -hem * 0.65));
    ctx.fill();
    paintTrim(ctx, S, length, hem, colors, angle);
    ctx.restore();
  }
  return frontCuff;
}

function traceEdge(path, points, start = true) {
  if (start) path.moveTo(...points[0]);
  for (let i = 1; i < points.length; i += 3) {
    path.bezierCurveTo(...points[i], ...points[i + 1], ...points[i + 2]);
  }
}

function paintTrim(ctx, S, length, hem, colors, angle) {
  ctx.strokeStyle = colors.hem;
  ctx.lineWidth = 0.42;
  ctx.beginPath();
  ctx.moveTo(...S(length - 0.48, -hem));
  ctx.quadraticCurveTo(...S(length + 0.78, 0), ...S(length - 0.48, hem));
  ctx.stroke();
  // The embroidery turns with the sleeve.
  const dots = colors.hemDots || [];
  dots.forEach((color, i) => {
    const t = dots.length > 1 ? lerp(-0.58, 0.58, i / (dots.length - 1)) : 0;
    const [x, y] = S(length - 0.59 - 0.63 * t * t, hem * t);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.fillRect(-0.4, -0.4, 0.8, 0.8);
    ctx.restore();
  });
}

// Trace one edge all the way from the cuff through the wrist to the
// fingertips, then return along the other. Shade the whole silhouette once.
export function paintArm(ctx, {
  shoulder, elbow, wrist, colors, size = ARM_SIZES.slim, cuff = 0.6,
  handAngle, handLength = 1, open = 0.4, thumb = -1, letter = 0,
}) {
  const ax = elbow[0] - shoulder[0], ay = elbow[1] - shoulder[1];
  const bx = wrist[0] - elbow[0], by = wrist[1] - elbow[1];
  const upper = Math.atan2(ay, ax), lower = Math.atan2(by, bx);
  const bend = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
  const U = frame(elbow, upper);
  const E = frame(elbow, upper + bend / 2);
  const F = frame(elbow, lower);
  const palm = frame(wrist, handAngle ?? lower);
  const H = (x, y) => palm(x * size.hand * handLength, y * size.hand);
  const length = Math.hypot(ax, ay);
  const span = length * (1 - cuff) - 0.36;
  const fore = Math.hypot(bx, by);
  const swell = fore * 0.32;
  const shade = colors.skinShade || mix(colors.skin, "#2b1720", 0.3);
  const reach = 2.02 + 0.98 * open;
  const width = size.wrist / size.hand;

  function edge(side) {
    const arm = side * size.upper, joint = side * size.elbow;
    const inside = side * bend > 0;
    const muscle = side * size.fore * (1 + 0.07 * side * Math.sin(bend));
    const points = [U(-span, arm)];
    let peak = swell;
    if (inside) {
      // Round the inside crease. Limit the inset so a tightly folded arm
      // can overlap itself without pulling the contour past the cuff.
      const turn = Math.abs(bend);
      const inset = Math.min(span, size.fore * Math.tan(turn / 2));
      const overlap = Math.min(1, Math.max(0, (turn - 2.2) / 0.21));
      const trim = (inset + 0.26) * (1 - overlap);
      peak = Math.min(fore * 0.54, Math.max(swell, trim + 0.55));
      points.push(U(-Math.min(span, trim), arm), F(Math.min(peak, trim), muscle), F(peak, muscle));
    } else {
      // Carry the outer edge around the point of the elbow, tangent to
      // both halves of the bend.
      const round = size.elbow * 0.83;
      points.push(U(-span * 0.32, arm), E(-round, joint), E(0, joint),
        E(round, joint), F(swell * 0.4, muscle), F(swell, muscle));
    }
    points.push(F(lerp(peak, fore, 0.37), muscle), H(-0.8, side * width), H(0, side * width));

    // The relaxed fingers curl in slightly. The thumb opens from the
    // same outline as the palm, tucking away as the hand turns.
    const show = Math.max(0, side * thumb) * open;
    const fan = side * (0.77 + 0.13 * open);
    const curl = -thumb * (1 - open) * 0.29;
    const tip = 1.36 + 0.28 * show;
    const out = fan + side * show * 0.62;
    points.push(H(0.38, side * width), H(0.54, fan), H(0.92, fan),
      H(1.14, fan), H(tip - 0.24, out), H(tip, out),
      H(tip + 0.25 * show, out), H(tip + 0.22 * show, fan), H(tip - 0.21 * show, fan),
      H(reach - 0.54, fan), H(reach, side * 0.47 + curl), H(reach, curl));
    return points;
  }

  if (letter) drawHeldNote(ctx, ...wrist, letter);
  const skin = new Path2D();
  traceEdge(skin, edge(1));
  traceEdge(skin, edge(-1).reverse(), false);
  skin.quadraticCurveTo(...U(-span + 0.38, 0), ...U(-span, size.upper));
  skin.closePath();
  shadeFill(ctx, skin, colors.skin, shade);

  ctx.save();
  ctx.clip(skin);
  ctx.strokeStyle = shade;
  ctx.lineWidth = 0.15 * size.hand;
  ctx.lineCap = "round";
  ctx.globalAlpha *= 0.52 + 0.28 * open;
  for (const y of [-0.24, 0.2]) {
    const curve = -thumb * (1 - open) * 0.21;
    ctx.beginPath();
    ctx.moveTo(...H(reach - 0.42 - 0.55 * open, y));
    ctx.quadraticCurveTo(...H(reach - 0.26, y + 0.4 * curve), ...H(reach - 0.06, y * 1.15 + curve));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(...H(0.83, thumb * 0.49));
  ctx.quadraticCurveTo(...H(1.23, thumb * 0.4), ...H(1.48, thumb * (0.57 + 0.32 * open)));
  ctx.stroke();
  ctx.restore();
}

// Huitzilin's sleeve emerges from under her rebozo.
function paintSleeve(ctx, shoulder, angle, length, size, colors) {
  const S = frame(shoulder, angle);
  const { top, sleeve, hem } = size;
  const shade = colors.sleeveShade || mix(colors.sleeve, "#3a2a30", 0.2);
  const cloth = new Path2D();
  cloth.moveTo(...S(0, top));
  cloth.bezierCurveTo(...S(-top * 1.17, top), ...S(-top * 1.17, -top), ...S(0, -top));
  cloth.bezierCurveTo(...S(length * 0.4, -sleeve), ...S(length * 0.7, -sleeve), ...S(length, -hem));
  cloth.quadraticCurveTo(...S(length + 1.26, 0), ...S(length, hem));
  cloth.bezierCurveTo(...S(length * 0.7, sleeve), ...S(length * 0.4, sleeve), ...S(0, top));
  shadeFill(ctx, cloth, colors.sleeve, shade);

  ctx.save();
  ctx.clip(cloth);
  paintTrim(ctx, S, length, hem, colors, angle);
  ctx.restore();
}

export function drawArm(ctx, shoulder, elbow, wrist, colors, handAngle, letter = 0, hand = {}) {
  const dx = elbow[0] - shoulder[0], dy = elbow[1] - shoulder[1];
  paintSleeve(ctx, shoulder, Math.atan2(dy, dx), Math.hypot(dx, dy) * 0.72, ARM_SIZES.broad, colors);
  paintArm(ctx, {
    shoulder, elbow, wrist, handAngle, letter, cuff: 0.72, size: ARM_SIZES.broad,
    colors, open: hand.open ?? 0.45, thumb: hand.thumb ?? -1,
  });
}
