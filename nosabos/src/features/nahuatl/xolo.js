import { paintCelPlanes, snap } from "./smoothArt.js";

// The xoloitzcuintle is drawn as a small skeleton, not a set of stamps.
// Coordinates are native game pixels in a body frame: x points toward the
// nose, the ground is y = 0 and up is negative.
// Itskwintsin's coat. Other dogs pass their own look to createXolo.
const ITSKWINTSIN = {
  skin: "#49434b", farSkin: "#342d3b", underSkin: "#302b38", sheen: "#6b626e", rim: "#a08884",
  ink: "#272832", shadow: "#463c433d", legLight: "#8c8089", neckLight: "#8f7a78", collar: "#b56850",
  tag: "#e6b65e", mouth: "#4a2732", tongue: "#d47784", jaw: "#6f5f65", cheek: "#5e5460",
  brow: "#a18a80", eye: "#272832", eyeGlint: "#f3dcb8", noseGlint: "#8d7b80", ear: "#5a4f59",
  earInner: "#8b6e70",
  // The finer details: hairless skin has a gloss, folds and an amber eye.
  gloss: "#b8a8ae", fold: "#2c2832", iris: "#9a6a34", lid: "#6e6068", nail: "#c4b4aa",
};

const tau = 2 * Math.PI;
const frac = (v) => v - Math.floor(v);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (u) => u * u * (3 - 2 * u);
const window01 = (t, start, end, ramp) =>
  ease(clamp((t - start) / ramp, 0, 1)) * ease(clamp((end - t) / ramp, 0, 1));

// A walk keeps each paw down 60% of the stride; a trot only 44%.
const dutyFor = (trot) => lerp(0.6, 0.44, trot);
const HIP = -9.6;
const SHOULDER = 8;
const ROOT_Y = -16.9;

// Walk: lateral sequence, a quarter beat apart (near hind, near fore, far
// hind, far fore). Trot: diagonal pairs land together. Blending the offsets
// lets the dog shift gait smoothly as it speeds up. Far legs sit slightly
// forward so all four read separately in a flat side view.
const LEGS = [
  { hind: true, far: true, walk: 0.5, trot: 0.5, root: HIP + 1.7, paw: -9 },
  { hind: false, far: true, walk: 0.75, trot: 1, root: SHOULDER + 1.5, paw: 10.4 },
  { hind: true, far: false, walk: 0, trot: 0, root: HIP, paw: -10.7 },
  { hind: false, far: false, walk: 0.25, trot: 0.5, root: SHOULDER, paw: 8.9 },
];
const offsetOf = (leg, trot) => lerp(leg.walk, leg.trot, trot);

// Angle of the lowest bone (pastern or hock-to-paw) over one leg cycle.
// Positive leans the paw ahead of its joint; the fold in early swing is the
// wrist flick that makes a dog's walk read as soft instead of mechanical.
const foreKeys = [
  [0, 0.3], [0.32, 0.2], [0.5, -0.12], [0.6, -0.7], [0.68, -1.75],
  [0.78, -1.55], [0.88, -0.35], [0.95, 0.42], [1, 0.3],
];
const hindKeys = [
  [0, 0.18], [0.3, 0.06], [0.48, -0.22], [0.6, -0.68], [0.7, -1.15],
  [0.8, -0.75], [0.9, 0.02], [0.96, 0.24], [1, 0.18],
];
const REST = { fore: 0.28, hind: 0.14 };

// Keys are authored for the walk's 60% stance; other duties are remapped so
// lift-off always lands on the same key.
function keyed(keys, cycle, duty) {
  const c = cycle < duty ? (cycle / duty) * 0.6 : 0.6 + ((cycle - duty) / (1 - duty)) * 0.4;
  for (let i = 1; i < keys.length; i++) {
    if (c <= keys[i][0]) {
      const [c0, a0] = keys[i - 1],
        [c1, a1] = keys[i];
      return lerp(a0, a1, ease((c - c0) / (c1 - c0)));
    }
  }
  return keys[0][1];
}

// Paw travel relative to the leg's resting spot. While planted the paw moves
// back exactly as fast as the body moves forward, so it never slides.
function pawTravel(leg, cycle, stride, duty, trot) {
  const reach = stride * duty * 0.5;
  if (cycle < duty) return { x: reach * (1 - (2 * cycle) / duty), y: 0, swing: 0 };
  const u = (cycle - duty) / (1 - duty);
  // Lift early and glide in low, the way a paw clears the ground then reaches.
  const lift = Math.sin(Math.PI * Math.pow(u, 0.72)) ** 1.15;
  const travel = u < 0.12 ? 0 : ease((u - 0.12) / 0.88);
  const height = leg.hind ? lerp(2.5, 3.6, trot) : lerp(3.3, 4.7, trot);
  return { x: reach * (2 * travel - 1), y: -height * lift, swing: ease(Math.min(1, u * 6)) };
}

export function footfalls(from, to, stride, gait, trot = 0) {
  const reach = stride * dutyFor(trot) * 0.5 * gait;
  const steps = [];
  if (to <= from) return steps;
  for (const leg of LEGS) {
    const offset = offsetOf(leg, trot);
    if (Math.floor(to - offset) > Math.floor(from - offset)) {
      steps.push({ x: leg.paw + reach, far: leg.far, hind: leg.hind });
    }
  }
  return steps;
}

// Two-bone solve. bend > 0 puts the middle joint behind the line (elbow),
// bend < 0 puts it in front (stifle).
function joint(ax, ay, bx, by, upper, lower, bend) {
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

// A tapered limb: quads between joints, round caps at each joint.
function limb(ctx, color, points, widths) {
  ctx.fillStyle = color;
  for (let i = 0; i < points.length - 1; i++) {
    ctx.beginPath();
    const [x0, y0] = points[i],
      [x1, y1] = points[i + 1];
    const l = Math.hypot(x1 - x0, y1 - y0) || 1e-6;
    const nx = -(y1 - y0) / l,
      ny = (x1 - x0) / l;
    const w0 = widths[i] / 2,
      w1 = widths[i + 1] / 2;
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

// Smooth closed outline through control points (midpoint quadratics).
function blobPath(points) {
  const n = points.length;
  const path = new Path2D();
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(points[n - 1], points[0]);
  path.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(points[i], points[(i + 1) % n]);
    path.quadraticCurveTo(points[i][0], points[i][1], m[0], m[1]);
  }
  return path;
}

function blob(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.fill(blobPath(points));
}

// A thin curved stroke.
function crease(ctx, color, width, x0, y0, cx, cy, x1, y1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

const trunk = [
  [-11.4, -21.2], [-6, -20.6], [-1, -20.5], [4.4, -21.8], [7.6, -21.8], [10.4, -19.2],
  [10.6, -15.2], [7.8, -10.6], [2, -10.9], [-3.6, -14.4], [-8, -14], [-12.6, -14.4],
  [-14.2, -17.8],
];

const head = new Path2D(
  "M-1.6 -0.6 Q-1.7 -3.9 1.6 -4.7 Q4.4 -5.1 6.1 -3.6 L7.4 -2.8 L12.4 -1.6 Q13.6 -1.3 13.5 -0.4 Q13.3 0.3 12.4 0.3 L7.5 0.6 Q4.5 0.9 3 1.4 Q0.5 1.9 -0.8 1.2 Q-1.6 0.6 -1.6 -0.6Z",
);
const lowerJaw = new Path2D("M3.2 0.8 L12.1 0.1 Q12.4 0.8 11.5 1.3 L7.6 1.9 Q4.6 2.6 2.4 2.4 Q1.4 2 2 1.1Z");
const mouth = new Path2D("M3.4 0.9 L12 0.2 L11.4 1.4 L4 2Z");
const tongue = new Path2D("M6.4 1.2 Q8.6 1.1 9.4 1.8 Q9.6 3.3 8.4 3.5 Q7.4 3.4 7.3 2.4Z");
const ear = new Path2D("M-1.9 0.6 Q-2.3 -4.2 -1 -7.9 Q-0.5 -9 0.1 -8 Q1.9 -4.4 2.1 0.4Z");
const earInner = new Path2D("M-1 -0.5 Q-1.2 -4.2 -0.7 -6.8 Q0.6 -4 1 -0.5Z");

// The guardian's muzzle narrows past the cheek arch. Its fang overlaps the jaw as it opens.
const skull = new Path2D("M-1.8 -1 Q-2.3 -5.3 1 -5.8 Q4.7 -6.5 6.6 -4.4 L7.8 -3.1 L12.7 -2.1 L13.7 -1.2 L13.1 0 L11.5 0.1 L10.8 1.7 L10.1 0.2 L7.8 0.3 Q6.6 0.4 5.5 1.2 L3.2 2 Q1.6 2.6 -0.2 1.4Z");

const muzzlePlanes = {
  outline: head,
  shadow: new Path2D("M-2 -3 Q-0.4 -2 1.8 -1.8 Q2.6 -0.9 4.3 -0.7 Q5.6 -0.6 6.5 -1.2 Q9 -0.4 13.8 -0.45 L14 2.8 L-2 3Z"),
  light: new Path2D("M-1.6 -4.5 Q2.2 -6.1 6.8 -3.8 L7.5 -2.8 Q5.6 -3.1 4.8 -3.7 Q3.7 -4.1 2.8 -3.8 Q0.8 -3.05 -0.8 -3.35Z"),
};
const skullPlanes = {
  outline: skull,
  shadow: new Path2D("M-2 -2.8 Q-0.6 -1.6 1 -1.8 Q2.1 -0.3 3.7 -0.55 Q5.1 -0.5 6.4 -1.15 Q9 -0.3 13.8 -0.65 L14 3 L-3 3Z"),
  light: new Path2D("M-2 -4.8 Q1.4 -7 5 -5.7 L7 -3.8 Q4.8 -4.65 3.5 -4.45 Q0.4 -3.55 -1.6 -3.7Z"),
};

// A dog carries a bone crosswise in its jaws: a shaft along the mouth line
// with a knuckle showing past the nose and another at the cheek.
function carriedBone(ctx) {
  ctx.fillStyle = "#8f7d6a";
  ctx.beginPath();
  ctx.moveTo(4.2, 0.9);
  ctx.lineTo(13.6, 0.2);
  ctx.lineTo(13.7, 1.3);
  ctx.lineTo(4.3, 2);
  ctx.fill();
  ctx.fillStyle = "#efe4cc";
  ctx.fillRect(4.4, 0.8, 9.2, 0.9);
  for (const [bx, by] of [[3.9, 0.6], [3.9, 2.1], [14.1, 0], [14.1, 1.5]]) {
    ctx.beginPath();
    ctx.arc(bx, by, 0.95, 0, tau);
    ctx.fill();
  }
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(5, 0.8, 7, 0.35);
}

// An ear of corn carried the same way: kernels toward the nose, the husk
// folded back past the cheek.
// A folded page of amate, held by its corner.
function carriedNote(ctx) {
  ctx.fillStyle = "#a67647";
  ctx.fillRect(8.6, 0.4, 5.6, 4.4);
  ctx.fillStyle = "#cda16b";
  ctx.fillRect(8.4, -0.2, 5.6, 4.4);
  ctx.fillStyle = "#e2bb85";
  ctx.fillRect(8.4, 1.8, 5.6, 0.5);
  ctx.fillStyle = "#2a1d17";
  ctx.fillRect(9.2, 0.6, 2.4, 0.4);
  ctx.fillRect(9.2, 2.8, 3.4, 0.4);
  ctx.fillStyle = "#2f8a6a";
  ctx.fillRect(12, 3.4, 1.2, 0.5);
}

function carriedCorn(ctx) {
  ctx.fillStyle = "#c98a2a";
  ctx.beginPath();
  ctx.ellipse(10.4, 1, 4.2, 1.4, -0.08, 0, tau);
  ctx.fill();
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath();
  ctx.ellipse(10.6, 0.7, 3.8, 1, -0.08, 0, tau);
  ctx.fill();
  ctx.fillStyle = "#ffe08a";
  for (let k = 0; k < 4; k++) ctx.fillRect(8 + k * 1.6, 0.3 - k * 0.1, 0.7, 0.5);
  ctx.fillStyle = "#b8b27a";
  ctx.beginPath();
  ctx.moveTo(6.8, 0.6);
  ctx.lineTo(2.6, -0.6);
  ctx.lineTo(3, 2.4);
  ctx.lineTo(6.8, 1.6);
  ctx.fill();
  ctx.fillStyle = "#8f9a5a";
  ctx.beginPath();
  ctx.moveTo(6.6, 1.4);
  ctx.lineTo(3.4, 3.2);
  ctx.lineTo(5.8, 2.2);
  ctx.fill();
}

export function createXolo(look = {}) {
  const c = { ...ITSKWINTSIN, ...look };
  return (ctx, x, y, facing, pose) => {
    const { phase = 0, stride = 30, gait = 0, time = 0, attention = 0, idle = 0, carry = false } = pose;
    const g = clamp(gait, 0, 1);
    const trot = clamp(pose.trot || 0, 0, 1) * g;
    const duty = dutyFor(trot);
    const still = 1 - g;

    // Idle routine: settle, look up at the sky fish, sniff the marigolds.
    const loop = idle % 17;
    const calm = still * (1 - attention);
    const look = calm * window01(loop, 3, 7, 0.9);
    const sniff = calm * window01(loop, 9.5, 13, 0.7);
    const nose = sniff * Math.max(0, Math.sin(time * 19)) * 0.06;
    const breath = Math.sin(time * 2.1) * still;

    // Walking, the shoulders and hips each ride highest over their planted
    // paw, half a beat apart, so the spine rocks. Trotting, the whole body
    // dips onto each diagonal pair and springs off it, leaning forward.
    const bounce = -0.95 * Math.cos(2 * tau * (phase - duty / 2));
    const walkFront = 0.55 * Math.cos(2 * tau * (phase - 0.25 - duty / 2));
    const walkRear = 0.5 * Math.cos(2 * tau * (phase - duty / 2));
    const front = g * lerp(walkFront, bounce, trot) - (0.35 + 0.45 * trot) * g - 1.1 * sniff;
    const rear = g * lerp(walkRear, bounce * 0.85, trot) - (0.35 + 0.15 * trot) * g;
    const lift = (bx) => {
      const t = clamp((bx - HIP) / (SHOULDER - HIP), -0.25, 1.25);
      return -lerp(rear, front, t) + breath * 0.12;
    };
    const at = (bx, by) => [bx, by + lift(bx)];

    ctx.save();
    ctx.translate(snap(ctx, x), snap(ctx, y));
    ctx.scale(facing, 1);
    ctx.fillStyle = c.shadow;
    ctx.beginPath();
    ctx.ellipse(-0.5, 0, 14.5 - g * 0.8, 1.6, 0, 0, tau);
    ctx.fill();

    const drawLeg = (leg) => {
      const cycle = frac(phase - offsetOf(leg, trot));
      const travel = pawTravel(leg, cycle, stride, duty, trot);
      const px = leg.paw + travel.x * g;
      const py = travel.y * g - (leg.far ? 0.9 : 0);
      const keys = leg.hind ? hindKeys : foreKeys;
      const rest = leg.hind ? REST.hind : REST.fore;
      const a = lerp(rest, keyed(keys, cycle, duty) * (1 + 0.15 * trot), g);
      const [rx, ry] = at(leg.root + travel.x * g * 0.1, ROOT_Y);
      const lowLen = leg.hind ? 4.6 : 2.8;
      const qx = px,
        qy = py - 0.8;
      const jx = qx - lowLen * Math.sin(a),
        jy = qy - lowLen * Math.cos(a);
      const [kx, ky] = leg.hind
        ? joint(rx, ry, jx, jy, 7.3, 7, -1)
        : joint(rx, ry, jx, jy, 6.6, 8.6, 1);
      const toe = (rest - a) * travel.swing * g * 0.62;
      const tx = qx + Math.cos(toe) * 2.5,
        ty = qy + Math.sin(toe) * 2.5;
      const hx = qx - Math.cos(toe) * 0.4,
        hy = qy - Math.sin(toe) * 0.4;
      const scale = leg.far ? 0.9 : 1;
      if (c.bones) {
        // Bare leg bones, a knuckle at each joint and a little bony foot.
        const color = leg.far ? c.farBone : c.bone;
        const widths = (leg.hind ? [2.6, 1.3, 1.1, 1, 1.4] : [2.2, 1.2, 1.1, 1, 1.4]).map((w) => w * scale);
        limb(ctx, color, [[rx, ry], [kx, ky], [jx, jy], [hx, hy], [tx, ty]], widths);
        ctx.fillStyle = color;
        for (const [nx, ny] of [[kx, ky], [jx, jy]]) {
          ctx.beginPath();
          ctx.arc(nx, ny, 0.9 * scale, 0, tau);
          ctx.fill();
        }
        if (!leg.far) {
          // The paired lower bones separate between the two joints.
          crease(ctx, c.boneShade, 0.72, kx, ky + 0.6, (kx + jx) / 2 - 2.2, (ky + jy) / 2, jx, jy - 0.5);
          crease(ctx, c.rim, 0.65, hx, hy, tx - 0.8, ty - 1.4, tx + 1.1, ty);
        }
        return;
      }
      const widths = (leg.hind ? [6, 2.9, 1.9, 1.7, 1.6] : [4.8, 2.7, 1.9, 1.7, 1.6]).map((w) => w * scale);
      const legTone = leg.far ? c.farSkin : c.skin;
      limb(ctx, legTone, [[rx, ry], [kx, ky], [jx, jy], [hx, hy], [tx, ty]], widths);
      if (!leg.far) {
        // Nails at the front of the paw.
        ctx.fillStyle = c.nail;
        ctx.fillRect(tx + 0.5, ty + 0.2, 0.35, 0.3);
        ctx.fillRect(tx + 0.1, ty + 0.45, 0.35, 0.3);
        // Light along the front of the forearm or stifle.
        ctx.strokeStyle = c.legLight;
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        if (leg.hind) {
          ctx.moveTo(rx + 1.6, ry + 1.2);
          ctx.quadraticCurveTo(kx + 1.6, ky - 1, kx + 0.9, ky + 0.4);
        } else {
          ctx.moveTo(kx + 0.7, ky + 0.6);
          ctx.lineTo(jx + 0.6, jy - 0.4);
        }
        ctx.stroke();
      }
    };

    drawLeg(LEGS[0]);
    drawLeg(LEGS[1]);

    // Tail: a chain that droops, then hooks up, with a travelling wave.
    const tailBase = at(-12.6, -19.2);
    let tx = tailBase[0],
      ty = tailBase[1];
    let angle = Math.PI - 1.3 + 0.32 * g + 0.38 * trot + 0.6 * attention - 0.15 * sniff;
    const tailPoints = [[tx, ty]];
    for (let i = 0; i < 8; i++) {
      const reach = 0.4 + i / 8;
      const sway =
        0.075 * g * Math.sin(2 * tau * phase - i * 0.6) +
        0.05 * still * Math.sin(time * 1.6 - i * 0.5) +
        0.24 * attention * Math.sin(time * 15 - i * 0.7);
      angle += 0.2 - 0.07 * trot + sway * reach;
      tx += Math.cos(angle) * 1.65;
      ty += Math.sin(angle) * 1.65;
      tailPoints.push([tx, ty]);
    }
    if (c.bones) {
      // One vertebra per link, shrinking to the tip.
      ctx.fillStyle = c.bone;
      tailPoints.forEach(([vx, vy], i) => {
        ctx.beginPath();
        ctx.arc(vx, vy, lerp(0.95, 0.45, i / 8), 0, tau);
        ctx.fill();
      });
    } else limb(ctx, c.skin, tailPoints, tailPoints.map((_, i) => lerp(2.2, 0.55, i / 8)));
    if (c.tuft && !c.bones) {
      const [ex, ey] = tailPoints.at(-1),
        [px, py] = tailPoints.at(-3);
      ctx.strokeStyle = c.tuft;
      ctx.lineWidth = 0.7;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(ex + k * 0.8, ey + k * 0.6, ex + (ex - px) * 0.5 + k * 1.2, ey + (ey - py) * 0.5 - 0.6);
        ctx.stroke();
      }
    }

    const body = trunk.map(([bx, by]) => {
      const belly = by > -16 ? breath * 0.22 : 0;
      return [bx, by + lift(bx) + belly];
    });

    // The coat: volume from a darker underline, a sheen across the ribs and a
    // warm topline.
    const drawCoat = () => {
      const outline = blobPath(body);
      ctx.fillStyle = c.skin;
      ctx.fill(outline);
      ctx.save();
      ctx.clip(outline);
      // The light breaks over the withers; the lower edge follows the hanging ribs.
      blob(ctx, c.underSkin, [at(-15, -16.4), at(-10, -15.2), at(-4, -15.6), at(2, -13.5),
        at(6.5, -14.2), at(11, -16.7), at(12, -8), at(-15, -9)]);
      blob(ctx, c.sheen, [at(-15, -21.8), at(-6, -21.3), at(6, -23.1), at(10.3, -20.7),
        at(7, -18.6), at(5.3, -18.8), at(2, -19.5), at(-5, -19.3), at(-12.2, -19.4)]);
      crease(ctx, c.fold, 0.35, ...at(4.4, -20.4), ...at(3.6, -17.2), ...at(5.6, -14.6));
      crease(ctx, c.fold, 0.3, ...at(-6.2, -19.4), ...at(-7.4, -16.8), ...at(-6.4, -14.8));
      ctx.globalAlpha = 0.55;
      crease(ctx, c.gloss, 0.7, ...at(-11.2, -20.3), ...at(-3, -20.9), ...at(5.6, -21.3));
      ctx.globalAlpha = 0.8;
      crease(ctx, "#efe2e2", 0.3, ...at(-6, -20.5), ...at(-1.6, -20.8), ...at(3, -21.1));
      ctx.globalAlpha = 1;
      ctx.restore();
      if (c.spots) {
        ctx.fillStyle = c.spots;
        for (const [sx, sy, r] of [[-8.6, -17.6, 1.1], [-4.4, -16.2, 0.8], [-0.6, -17.8, 1], [3.6, -15.4, 0.7]]) {
          const [px, py] = at(sx, sy);
          ctx.beginPath();
          ctx.arc(px, py, r, 0, tau);
          ctx.fill();
        }
      }
      ctx.strokeStyle = c.rim;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      const [r0x, r0y] = at(-12, -20.2),
        [r1x, r1y] = at(-4, -21),
        [r2x, r2y] = at(4.2, -21.4);
      ctx.moveTo(r0x, r0y);
      ctx.quadraticCurveTo(r1x, r1y, r2x, r2y);
      ctx.stroke();
    };

    // The bone dog: a faint spirit where the body was, the pelvis, a spine
    // with its knobs, a shoulder blade and a cage of ribs.
    const drawSkeleton = () => {
      if (c.spirit) blob(ctx, c.spirit, body);
      // Keep the river visible through the chest. The far ribs curve forward
      // in cool shadow, the near ones back toward the breastbone.
      for (const sx of [-3, 0.3, 3.5]) {
        crease(ctx, c.farBone, 0.95, ...at(sx, -20), ...at(sx - 0.4, -14), ...at(sx + 2.8, -12.1));
      }
      limb(ctx, c.boneShade, [at(-2.9, -14), at(1.4, -11.9), at(5.8, -11.4), at(8.4, -14.6)], [0.65, 1.1, 1.4, 1]);
      for (const [sx, floor] of [[-4.9, -15], [-2.1, -13.5], [0.7, -12.2], [3.5, -11.8], [6, -12.2]]) {
        crease(ctx, c.bone, 1.2, ...at(sx, -20.4), ...at(sx + 2.2, -16.7), ...at(sx - 0.9, floor));
        crease(ctx, c.rim, 0.5, ...at(sx, -20.2), ...at(sx + 1.2, -18.4), ...at(sx + 0.8, -16.8));
      }
      blob(ctx, c.bone, [at(-14.8, -20.3), at(-10.6, -21.7), at(-7.8, -19.4), at(-9.7, -16), at(-13.3, -16.4)]);
      const [hx, hy] = at(-11.3, -18.6);
      ctx.fillStyle = c.socket;
      ctx.beginPath();
      ctx.ellipse(hx, hy, 1.25, 0.8, -0.45, 0, tau);
      ctx.fill();
      limb(ctx, c.boneShade, [at(-13, -20.1), at(-4, -20.6), at(6.6, -20.9)], [1.4, 1.5, 1.5]);
      for (let bx = -10; bx <= 5; bx += 2.5) {
        blob(ctx, c.bone, [at(bx - 1.2, -20.5), at(bx - 1, -22.5), at(bx - 0.3, -22.7), at(bx + 1.2, -20.3), at(bx, -19.6)]);
      }
      blob(ctx, c.bone, [at(3.8, -21.9), at(8.5, -21.1), at(9.4, -17.2), at(7.6, -15.9), at(6.5, -18)]);
      crease(ctx, c.boneShade, 0.75, ...at(5, -21.1), ...at(7.4, -19.8), ...at(8.3, -17.3));
    };

    if (c.bones) drawSkeleton();
    else drawCoat();

    // Neck and head. The neck swings from the withers; the head nods after
    // each fore paw lands and half-stabilises against it.
    const nod = g * lerp(0.055, 0.035, trot) * Math.cos(2 * tau * (phase - 0.31));
    const neckAngle = -1.16 + 0.15 * g + 0.26 * trot + nod - 0.14 * attention - 0.1 * look + 1.62 * sniff;
    const headAngle = 0.08 + 0.06 * g + 0.05 * trot - nod * 0.45 - 0.28 * attention - 0.42 * look + 0.72 * sniff + nose;
    const [nbx, nby] = at(7.2, -21.2);
    const ax = nbx + Math.cos(neckAngle) * 7.2,
      ay = nby + Math.sin(neckAngle) * 7.2;
    const cos = Math.cos(headAngle),
      sin = Math.sin(headAngle);
    const onHead = (hx, hy) => [ax + hx * cos - hy * sin, ay + hx * sin + hy * cos];
    const crest = onHead(-1, -2.2),
      throat = onHead(1, 1.7);
    const withers = at(5, -21.6),
      chest = at(10.2, -17.8);
    const neck = new Path2D();
    neck.moveTo(withers[0], withers[1]);
    neck.quadraticCurveTo(
      lerp(withers[0], crest[0], 0.45) - 0.4, lerp(withers[1], crest[1], 0.45) - 0.8,
      crest[0], crest[1],
    );
    neck.lineTo(ax, ay);
    neck.lineTo(throat[0], throat[1]);
    neck.quadraticCurveTo(
      lerp(throat[0], chest[0], 0.5) + 0.5, lerp(throat[1], chest[1], 0.5),
      chest[0], chest[1],
    );
    neck.lineTo(withers[0], withers[1] + 4);
    neck.closePath();
    if (c.bones) {
      // A chain of neck bones from the shoulders up to the skull.
      if (c.spirit) {
        ctx.fillStyle = c.spirit;
        ctx.fill(neck);
      }
      const base = at(6.4, -20.6);
      const vertebrae = [0, 0.25, 0.5, 0.75, 1].map((u) => [
        lerp(base[0], ax, u) - Math.sin(u * Math.PI) * 0.5,
        lerp(base[1], ay, u) - Math.sin(u * Math.PI) * 0.7,
      ]);
      limb(ctx, c.bone, vertebrae, [1.4, 1.2, 1.2, 1.1, 1.1]);
      ctx.fillStyle = c.bone;
      for (const [vx, vy] of vertebrae.slice(1, -1)) {
        ctx.beginPath();
        ctx.arc(vx, vy, 0.95, 0, tau);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = c.skin;
      ctx.fill(neck);
      ctx.save();
      ctx.clip(neck);
      ctx.fillStyle = c.underSkin;
      ctx.beginPath();
      ctx.moveTo(...crest);
      ctx.quadraticCurveTo(ax + 1, ay + 1.7, ...at(9, -18.2));
      ctx.lineTo(...at(8.3, -15));
      ctx.lineTo(chest[0] + 4, chest[1] + 1);
      ctx.lineTo(throat[0] + 3, throat[1] + 1);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = c.neckLight;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(withers[0] + 0.4, withers[1] - 0.2);
      ctx.quadraticCurveTo(
        lerp(withers[0], crest[0], 0.45) - 0.25, lerp(withers[1], crest[1], 0.45) - 0.6,
        crest[0], crest[1] - 0.2,
      );
      ctx.stroke();
      // Soft folds of skin at the base of the neck.
      ctx.save();
      ctx.clip(neck);
      for (let k = 0; k < 3; k++) {
        const u = 0.18 + k * 0.12;
        const fx = lerp(withers[0], crest[0], u) + 0.6;
        const fy = lerp(withers[1], crest[1], u) + 0.4;
        crease(ctx, c.fold, 0.32, fx, fy, fx + 1.6, fy + 1.6 - k * 0.2, fx + 2.4, fy + 3.6);
      }
      ctx.restore();
    }

    drawLeg(LEGS[2]);
    drawLeg(LEGS[3]);

    // Collar sits a third of the way up the neck.
    const c0 = [lerp(withers[0], crest[0], 0.36) + 0.2, lerp(withers[1], crest[1], 0.36) - 0.8];
    const c1 = [lerp(chest[0], throat[0], 0.4), lerp(chest[1], throat[1], 0.4)];
    const along = Math.atan2(crest[1] - withers[1], crest[0] - withers[0]);
    const bx = Math.cos(along) * 1.5,
      by = Math.sin(along) * 1.5;
    if (c.garland) {
      for (let k = 0; k <= 2; k++) {
        const u = k / 2;
        const gx = lerp(c0[0], c1[0], u) + bx * 0.5,
          gy = lerp(c0[1], c1[1], u) + by * 0.5 + Math.sin(u * Math.PI) * 0.6;
        ctx.fillStyle = "#93452c";
        ctx.beginPath();
        ctx.arc(gx, gy + 0.4, 1.9, 0, tau);
        ctx.fill();
        for (let petal = 0; petal < 5; petal++) {
          const angle = petal * tau / 5;
          ctx.fillStyle = c.garland[petal < 3 ? 0 : 1];
          ctx.beginPath();
          ctx.arc(gx + Math.cos(angle), gy + Math.sin(angle), 0.95, 0, tau);
          ctx.fill();
        }
        ctx.fillStyle = "#ffda83";
        ctx.fillRect(gx - 0.6, gy - 0.6, 1, 0.9);
      }
      const [gx, gy] = c1;
      blob(ctx, "#287b77", [[gx, gy], [gx + 2.1, gy + 2.3], [gx + 0.4, gy + 5], [gx - 1.6, gy + 2.3]]);
      crease(ctx, c.eye, 0.6, gx, gy + 1.2, gx + 0.1, gy + 2.3, gx + 0.3, gy + 3.7);
    } else {
      ctx.fillStyle = c.collar;
      ctx.beginPath();
      ctx.moveTo(c0[0], c0[1]);
      ctx.lineTo(c1[0], c1[1]);
      ctx.lineTo(c1[0] + bx, c1[1] + by);
      ctx.lineTo(c0[0] + bx, c0[1] + by);
      ctx.fill();
      ctx.fillStyle = c.tag;
      ctx.beginPath();
      ctx.arc(c1[0] + bx * 0.4 + 0.3, c1[1] + by * 0.4 + 0.9, 0.85, 0, tau);
      ctx.fill();
    }

    // Ears answer the stride a beat late and flick now and then.
    const flick = Math.exp(-((((time % 5.3) - 0.2) / 0.07) ** 2)) * 0.45 * still;
    const sway = g * (0.07 + 0.07 * trot) * Math.sin(2 * tau * (phase - 0.4));
    const nearEar = -0.32 - 0.18 * g - 0.2 * trot + 0.16 * attention - 0.4 * sniff + sway - flick;
    const farEar = 0.22 - 0.12 * g - 0.16 * trot + 0.12 * attention - 0.45 * sniff + sway * 0.8;
    // Panting: happy when greeted or resting, working hard at a trot.
    const open = carry ? 0.05 :
      0.22 * attention +
      0.11 * still * Math.max(0, 1 - look - sniff) * (0.75 + 0.25 * Math.sin(time * 7)) +
      0.14 * trot * (0.8 + 0.2 * Math.sin(time * 11));

    // A skull for the bone dog: dark sockets with a turquoise light deep in
    // them, a nasal hollow, a row of teeth, and calavera paint. Its ears are
    // spirit, the only part of it that isn't bone.
    const drawSkull = () => {
      if (c.spiritEar) {
        ctx.save();
        ctx.translate(2.9, -4.4);
        ctx.rotate(farEar);
        ctx.scale(0.92, 0.94);
        ctx.fillStyle = c.spiritEar;
        ctx.fill(ear);
        ctx.restore();
      }
      if (open > 0.04) {
        ctx.fillStyle = c.socket;
        ctx.fill(mouth);
      }
      ctx.save();
      ctx.translate(3, 1.1);
      ctx.rotate(open);
      ctx.translate(-3, -1.1);
      ctx.fillStyle = c.boneShade;
      ctx.fill(lowerJaw);
      ctx.restore();
      paintCelPlanes(ctx, skullPlanes, c.bone, c.boneShade, c.rim);
      ctx.save();
      ctx.clip(skull);
      crease(ctx, c.rim, 0.8, 0.6, -4.7, 3.5, -6.4, 6, -4.3);
      ctx.restore();
      ctx.strokeStyle = c.boneShade;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(3.2, -0.6);
      ctx.quadraticCurveTo(6, -0.1, 8.6, -1.1);
      ctx.stroke();
      ctx.fillStyle = c.socket;
      ctx.fillRect(6.6, 0, 5.4, 0.45);
      ctx.fillStyle = c.bone;
      for (let tx = 7.2; tx < 12; tx += 1.2) ctx.fillRect(tx, 0, 0.6, 0.45);
      ctx.fillStyle = c.socket;
      ctx.beginPath();
      ctx.ellipse(5.2, -2.45, 1.85, 1.55, -0.18, 0, tau);
      ctx.fill();
      ctx.fillRect(11.7, -1.6, 1.4, 0.95);
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(time * 3.1);
      ctx.fillStyle = c.eye;
      ctx.fillRect(5, -3, 1.25, 1.2);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.rim;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(-0.8, -3.6);
      ctx.quadraticCurveTo(2.6, -5.3, 6.4, -3.3);
      ctx.stroke();
      if (c.paint) {
        ctx.strokeStyle = c.paint;
        ctx.lineWidth = 0.45;
        ctx.beginPath();
        ctx.arc(5.2, -2.45, 2.3, Math.PI * 0.9, Math.PI * 2.15);
        ctx.stroke();
        ctx.fillStyle = c.paint;
        for (const [dx, dy] of [[1.6, -3.4], [2.7, -4], [8.6, -1.3], [9.8, -1.1]]) ctx.fillRect(dx, dy, 0.6, 0.6);
      }
      if (c.spiritEar) {
        ctx.save();
        ctx.translate(0.4, -3.9);
        ctx.rotate(nearEar);
        ctx.fillStyle = c.spiritEar;
        ctx.fill(ear);
        ctx.strokeStyle = c.eye;
        ctx.lineWidth = 0.5;
        ctx.stroke(ear);
        ctx.fillStyle = c.spiritEar;
        ctx.fill(earInner);
        ctx.restore();
      }
    };

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(headAngle);
    if (c.bones) drawSkull();
    else {
      ctx.save();
      ctx.translate(2.9, -4.4);
      ctx.rotate(farEar);
      ctx.scale(0.92, 0.94);
      ctx.fillStyle = c.farSkin;
      ctx.fill(ear);
      ctx.restore();
      if (open > 0.04) {
        ctx.fillStyle = c.mouth;
        ctx.fill(mouth);
      }
      ctx.save();
      ctx.translate(3, 1.1);
      ctx.rotate(open);
      ctx.translate(-3, -1.1);
      if (open > 0.07) {
        ctx.fillStyle = c.tongue;
        ctx.fill(tongue);
      }
      ctx.fillStyle = c.jaw;
      ctx.fill(lowerJaw);
      ctx.restore();
      paintCelPlanes(ctx, muzzlePlanes, c.skin, c.farSkin, c.sheen);
      // Lit cheek and the long plane of the muzzle.
      ctx.fillStyle = c.cheek;
      ctx.beginPath();
      ctx.moveTo(6.2, -1.6);
      ctx.lineTo(12, -0.9);
      ctx.lineTo(11.6, -0.2);
      ctx.lineTo(6, 0.2);
      ctx.fill();
      ctx.strokeStyle = c.rim;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(-0.8, -3.6);
      ctx.quadraticCurveTo(2.6, -5.3, 6.4, -3.3);
      ctx.stroke();
      // Gloss over the skull and down the bridge of the nose; shade under
      // the jaw line.
      ctx.save();
      ctx.clip(head);
      ctx.globalAlpha = 0.5;
      crease(ctx, c.gloss, 0.55, 0.4, -4.2, 3.4, -5, 6.4, -3.6);
      crease(ctx, c.gloss, 0.35, 7.6, -2.6, 9.8, -2.1, 12, -1.5);
      ctx.globalAlpha = 1;
      ctx.restore();
      // Brow wrinkles, worried and kind.
      crease(ctx, c.fold, 0.28, 3.6, -3.6, 4.6, -4.2, 6, -3.8);
      crease(ctx, c.fold, 0.24, 3.2, -4.3, 4.3, -4.8, 5.4, -4.5);
      crease(ctx, c.brow, 0.32, 4.4, -3.25, 5.4, -3.65, 6.6, -3.1);
      // The eye: a dark almond, an amber iris, a pupil and a catch-light.
      const blink = frac(time / 3.7 + 0.3) < 0.035;
      if (blink) {
        crease(ctx, c.eye, 0.45, 4.6, -2.3, 5.5, -2.05, 6.5, -2.3);
      } else {
        ctx.fillStyle = c.eye;
        ctx.beginPath();
        ctx.ellipse(5.55, -2.35, 1.05, 0.68, -0.08, 0, tau);
        ctx.fill();
        ctx.fillStyle = c.iris;
        ctx.beginPath();
        ctx.arc(5.85, -2.35, 0.55, 0, tau);
        ctx.fill();
        ctx.fillStyle = "#140c10";
        ctx.beginPath();
        ctx.arc(5.95, -2.35, 0.3, 0, tau);
        ctx.fill();
        ctx.fillStyle = c.eyeGlint;
        ctx.fillRect(6, -2.75, 0.3, 0.28);
        crease(ctx, c.lid, 0.22, 4.7, -1.75, 5.6, -1.55, 6.5, -1.85);
      }
      // A rounded nose with a nostril and a wet glint, and the lip line.
      ctx.fillStyle = c.ink;
      ctx.beginPath();
      ctx.moveTo(12, -1.55);
      ctx.quadraticCurveTo(13.5, -1.75, 13.75, -0.85);
      ctx.quadraticCurveTo(13.7, -0.2, 12.6, -0.25);
      ctx.quadraticCurveTo(11.9, -0.4, 12, -1.55);
      ctx.fill();
      ctx.fillStyle = "#0e0c12";
      ctx.beginPath();
      ctx.arc(13.15, -0.7, 0.22, 0, tau);
      ctx.fill();
      ctx.fillStyle = c.noseGlint;
      ctx.fillRect(12.6, -1.5, 0.55, 0.28);
      crease(ctx, c.fold, 0.26, 6.6, 0.45, 9.4, 0.15, 12.1, -0.05);
      if (c.paint) {
        ctx.strokeStyle = c.paint;
        ctx.lineWidth = 0.45;
        ctx.beginPath();
        ctx.arc(5.5, -2.4, 1.75, Math.PI * 0.85, Math.PI * 2.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(7.6, -2.4);
        ctx.lineTo(11.6, -1.5);
        ctx.stroke();
        ctx.fillStyle = c.paint;
        for (const [dx, dy] of [[2.2, -3.5], [3.3, -4.1], [8.6, -0.5], [10, -0.4]]) ctx.fillRect(dx, dy, 0.6, 0.6);
      }
      if (carry === "corn") carriedCorn(ctx);
      else if (carry === "note") carriedNote(ctx);
      else if (carry) carriedBone(ctx);
      ctx.save();
      ctx.translate(0.4, -3.9);
      ctx.rotate(nearEar);
      ctx.fillStyle = c.ear;
      ctx.fill(ear);
      ctx.fillStyle = c.earInner;
      ctx.fill(earInner);
      // The thin edge of the ear lets the light through.
      crease(ctx, c.legLight, 0.3, 1.9, 0.2, 1.4, -4.4, 0.1, -7.8);
      ctx.globalAlpha = 0.5;
      crease(ctx, "#c89a9a", 0.3, 0.6, -1, 0.4, -3.6, -0.3, -6);
      ctx.globalAlpha = 1;
      ctx.restore();
      if (c.tuft) {
        ctx.strokeStyle = c.tuft;
        ctx.lineWidth = 0.6;
        for (const [rx, lean, h] of [[0.6, -0.5, 2.6], [1.7, -0.2, 3.2], [2.8, 0.3, 2.7], [3.8, 0.7, 2]]) {
          ctx.beginPath();
          ctx.moveTo(rx, -4.3);
          ctx.quadraticCurveTo(rx + lean, -4.3 - h * 0.6, rx + lean * 2.2, -4.3 - h);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    ctx.restore();
  };
}
