import { snap } from "./smoothArt.js";
import { blit } from "./pixelArt.js";
// The jaguars of Teyollocualoyan, "where the hearts are eaten": drawn
// like the dog, smooth shapes on a small rig at native game pixels, facing
// +x, feet at y = 0, up negative. Three poses blend: lying with the head up
// (watching), crouched with the haunches raised (about to spring), and the
// leap itself, stretched out. `dangle` drapes it along a branch, legs and
// tail hanging.
const coat = "#c98d2e";
const coatLit = "#e2ab4a";
const coatShade = "#8f5c1c";
const coatDeep = "#5e3a12";
const belly = "#efdcb4";
const spot = "#1e1408";
const rosette = "#a66a1e";
const tau = 2 * Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;
const mixPoint = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// Each pose: where the parts are. Points are [x, y]; body is [cx, cy, rx,
// ry, angle]; haunch [cx, cy, rx, ry].
const LYING = {
  tail: [-16, -8], tip: [-31, -2], haunch: [-10, -7, 8, 6], body: [-1, -8, 15, 5.6, 0], chest: [9, -9, 6.4, 6.2],
  head: [17, -14], tilt: -0.05, fore: [23, -1.4], farFore: [19, -1.3], hind: [-2, -1.3], farHind: [-6, -1.3],
};
const CROUCH = {
  tail: [-16, -12], tip: [-30, -15], haunch: [-10, -11, 8, 7], body: [-1, -9, 15, 5.4, 0.17], chest: [9, -7, 6.2, 6],
  head: [18, -9], tilt: 0.12, fore: [13, -1.4], farFore: [10, -1.3], hind: [-6, -1.3], farHind: [-10, -1.3],
};
const LEAP = {
  tail: [-17, -9], tip: [-36, -7], haunch: [-11, -9, 7, 5.4], body: [0, -9, 19, 4.6, 0], chest: [11, -9.5, 6, 5.4],
  head: [21, -12], tilt: 0.05, fore: [30, -7], farFore: [27, -4], hind: [-29, -6], farHind: [-26, -3],
};
// Rosettes over the flank and shoulder, in body coordinates (rx, ry units).
const ROSETTES = [
  [-0.7, -0.35], [-0.35, -0.55], [0, -0.3], [0.35, -0.5], [0.6, -0.2], [-0.5, 0.15], [-0.1, 0.25], [0.3, 0.1],
  [-0.85, 0.05], [0.75, 0.3],
];

function blendPose(a, b, t) {
  const out = {};
  for (const key of Object.keys(a)) {
    const va = a[key],
      vb = b[key];
    out[key] = Array.isArray(va) ? va.map((v, i) => lerp(v, vb[i], t)) : lerp(va, vb, t);
  }
  return out;
}

function ellipse(ctx, color, x, y, rx, ry, angle = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), angle, 0, tau);
  ctx.fill();
}

function leg(ctx, color, from, to, width, knee = 0) {
  const mid = [lerp(from[0], to[0], 0.5) + knee, lerp(from[1], to[1], 0.5)];
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.quadraticCurveTo(...mid, ...to);
  ctx.stroke();
}

// pose: { crouch, leap, snarl, dangle } each 0–1; look: −1 to 1, where the
// eyes are turned; glow: a sprite for the eyeshine; seed: to vary the blink.
export function drawJaguar(ctx, x, y, facing, t, pose = {}, glow = null) {
  const crouch = clamp(pose.crouch || 0, 0, 1);
  const leapAmount = clamp(pose.leap || 0, 0, 1);
  const snarl = clamp(pose.snarl || 0, 0, 1);
  const dangle = clamp(pose.dangle || 0, 0, 1);
  const seed = pose.seed || 0;
  let p = blendPose(blendPose(LYING, CROUCH, crouch), LEAP, leapAmount);
  if (dangle > 0) {
    // Along a branch: the near legs and the tail hang down.
    p = { ...p, fore: mixPoint(p.fore, [9, 7], dangle), hind: mixPoint(p.hind, [-9, 8], dangle),
      farFore: mixPoint(p.farFore, [6, -3], dangle), farHind: mixPoint(p.farHind, [-8, -3], dangle),
      tip: mixPoint(p.tip, [-20, 18], dangle) };
  }
  const breath = Math.sin(t * 1.6 + seed) * 0.35 * (1 - leapAmount);
  // Tense, the tail lashes; at rest it only flicks at the tip.
  const lash = Math.sin(t * (2 + crouch * 7) + seed * 3) * (0.8 + crouch * 3.4) * (1 - leapAmount);

  ctx.save();
  ctx.translate(snap(ctx, x), snap(ctx, y));
  ctx.scale(facing, 1);
  if (dangle < 0.5 && leapAmount < 0.5) {
    ctx.fillStyle = "#03080566";
    ctx.beginPath();
    ctx.ellipse(0, 0.5, 20, 1.8, 0, 0, tau);
    ctx.fill();
  }

  // Far legs, in shadow.
  leg(ctx, coatDeep, [p.chest[0] - 2, p.chest[1] + 2], p.farFore, 3.2, -1);
  ellipse(ctx, coatDeep, p.farFore[0] + 0.6, p.farFore[1], 2.4, 1.4);
  leg(ctx, coatDeep, [p.haunch[0] + 1, p.haunch[1] + 2], p.farHind, 3.4, 2);
  ellipse(ctx, coatDeep, p.farHind[0] + 0.6, p.farHind[1], 2.4, 1.4);

  // The tail: long, ringed toward the end, black at the tip.
  {
    const [sx, sy] = p.tail;
    const [ex, ey] = [p.tip[0], p.tip[1] + lash];
    const cx = lerp(sx, ex, 0.5) - 2,
      cy = Math.max(sy, ey) + 4 - dangle * 2;
    const at = (u) => [
      (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * ex,
      (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ey,
    ];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const [tx, ty] = at(u);
      const ring = u > 0.55 && i % 2 === 0;
      ellipse(ctx, u > 0.9 ? spot : ring ? spot : i % 2 ? coat : coatLit, tx, ty, 1.7 - u * 0.5, 1.5 - u * 0.4);
    }
  }

  // Haunch, body and shoulder.
  const [bx, by, brx, bry, bangle] = p.body;
  const bodyY = by - breath;
  ellipse(ctx, coatShade, p.haunch[0], p.haunch[1], p.haunch[2], p.haunch[3]);
  ellipse(ctx, coat, bx, bodyY, brx, bry, bangle);
  ellipse(ctx, coatLit, bx + 1, bodyY - bry * 0.35, brx * 0.82, bry * 0.42, bangle);
  ellipse(ctx, belly, bx + 1, bodyY + bry * 0.55, brx * 0.72, bry * 0.38, bangle);
  ellipse(ctx, coat, p.haunch[0] + 0.5, p.haunch[1] - 0.5, p.haunch[2] * 0.86, p.haunch[3] * 0.86);
  ellipse(ctx, coat, p.chest[0], p.chest[1] - breath * 0.5, p.chest[2], p.chest[3]);
  ellipse(ctx, belly, p.chest[0] + 2.4, p.chest[1] + 1.6, p.chest[2] * 0.5, p.chest[3] * 0.62);
  // Rosettes: dark broken rings with a darker gold inside.
  ctx.save();
  ctx.translate(bx, bodyY);
  ctx.rotate(bangle);
  for (const [i, [u, v]] of ROSETTES.entries()) {
    const rx = u * brx * 0.92,
      ry = v * bry * 1.4;
    ellipse(ctx, rosette, rx, ry, 1.3, 1.1);
    ctx.strokeStyle = spot;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(rx, ry, 1.5, (i % 3) * 0.6, (i % 3) * 0.6 + tau * 0.78);
    ctx.stroke();
  }
  ctx.restore();
  for (const [dx, dy] of [[-2, -2], [1.6, -3], [-1, 1.5], [2.2, 0.4]]) {
    ellipse(ctx, spot, p.haunch[0] + dx, p.haunch[1] + dy, 0.8, 0.7);
    ellipse(ctx, spot, p.chest[0] + dx * 0.8, p.chest[1] + dy * 0.8 - 0.5, 0.7, 0.6);
  }

  // Near legs, heavy and spotted, with big round paws.
  leg(ctx, coat, [p.haunch[0] + 2, p.haunch[1] + 2], p.hind, 4, 2.4);
  ellipse(ctx, coatLit, p.hind[0] + 0.8, p.hind[1], 2.8, 1.6);
  leg(ctx, coat, [p.chest[0] + 1, p.chest[1] + 2.6], p.fore, 3.8, -1.4);
  ellipse(ctx, coatLit, p.fore[0] + 0.8, p.fore[1], 2.8, 1.6);
  for (const u of [0.35, 0.65]) {
    const [lx, ly] = mixPoint([p.chest[0] + 1, p.chest[1] + 2.6], p.fore, u);
    ellipse(ctx, spot, lx, ly, 0.7, 0.6);
    const [hx, hy] = mixPoint([p.haunch[0] + 2, p.haunch[1] + 2], p.hind, u);
    ellipse(ctx, spot, hx + 0.5, hy, 0.7, 0.6);
  }

  // Head: broad and heavy, the ears small and round.
  const [hx, hy] = [p.head[0], p.head[1] - breath * 0.6];
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(p.tilt);
  ellipse(ctx, coatShade, -2.6, -4.2, 2, 2);
  ellipse(ctx, "#3a2410", -2.6, -4.2, 1.1, 1.1);
  ellipse(ctx, coat, 0, 0, 6.2, 5.2);
  ellipse(ctx, coatLit, 0.4, -1.6, 4.6, 2.8);
  ellipse(ctx, coatShade, 1.6, -4.6, 2, 2);
  ellipse(ctx, "#3a2410", 1.6, -4.6, 1.1, 1.1);
  ellipse(ctx, belly, 5.4, 1.4, 2.8, 2);
  ellipse(ctx, belly, 2.6, 3.4, 2.4, 1.2);
  for (const [dx, dy] of [[-2.6, -1.4], [-1.2, -3], [0.6, -2.4], [-3.4, 0.8], [-0.8, 1]]) ellipse(ctx, spot, dx, dy, 0.55, 0.5);
  // Nose and mouth; snarling, the mouth opens on the fangs.
  ellipse(ctx, "#4a2a22", 8.2, 0.2, 1.4, 0.9);
  if (snarl > 0.05) {
    ctx.fillStyle = "#5a1414";
    ctx.beginPath();
    ctx.moveTo(4.4, 2);
    ctx.lineTo(8.4, 1.6 + snarl * 0.4);
    ctx.lineTo(7.2, 2.4 + snarl * 2.4);
    ctx.lineTo(4.6, 2.8 + snarl * 1.2);
    ctx.fill();
    ctx.fillStyle = "#fff6e0";
    ctx.fillRect(6.8, 1.8, 0.7, 1.1 + snarl * 0.6);
    ctx.fillRect(5.2, 2.6 + snarl * 1.4, 0.7, -0.9 - snarl * 0.5);
  } else {
    ctx.strokeStyle = "#3a2410";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(8, 1);
    ctx.quadraticCurveTo(6.6, 2.6, 4.8, 2.1);
    ctx.stroke();
  }
  // Eyes, which shine in the dark of the jungle.
  const blink = (t * 0.37 + seed * 0.71) % 6 > 5.86 && snarl < 0.5;
  const ex = 4.2,
    ey = -1.6;
  if (glow) {
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * Math.min(1, 0.35 + crouch * 0.5 + snarl * 0.3);
    blit(ctx, glow, ex - glow.w / 2, ey - glow.h / 2);
    ctx.globalAlpha = alpha;
  }
  if (blink) {
    ctx.fillStyle = "#3a2410";
    ctx.fillRect(ex - 1.2, ey, 2.6, 0.5);
  } else {
    ellipse(ctx, crouch > 0.5 || snarl > 0.3 ? "#f4ff7a" : "#d8e86a", ex, ey, 1.3, 1);
    const look = clamp(pose.look || 0, -1, 1);
    ctx.fillStyle = spot;
    ctx.fillRect(ex - 0.25 + look * 0.5, ey - 0.9, 0.55, 1.8);
  }
  ctx.restore();
  ctx.restore();
}
