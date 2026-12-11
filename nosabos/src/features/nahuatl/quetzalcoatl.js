import { celFill } from "./smoothArt.js";
import { glowSprite } from "./villageMagic.js";
import { blit, line, oval, rect, viewW } from "./pixelArt.js";

// Quetzalcoatl, the feathered serpent, crossing the sky over Abuelo's valley.
// He swims through the air the way a snake swims through water: waves run
// from his neck to the end of his tail, and once each crossing he coils into
// a loop. His body is clothed in quetzal plumes that ripple as he moves, two
// fans of long feathers open and close like wings, and now and then he sheds
// a feather that drifts down glinting. He turns where nobody can see, and
// comes back. Nobody on the farm looks up.
const PARALLAX = 0.25;
const SPEED = 30;
const FROM = -170;
const TO = 1080;
const LOOP_R = 20;
const LOOP_T = (2 * Math.PI * LOOP_R) / SPEED;
const LEG = (TO - FROM) / SPEED;
const PASS = LEG + LOOP_T;
// Where he loops: going east, then coming back west.
const LOOP_AT = [430, 650];
const SEGMENTS = 40;
const STEP = 2.2 / SPEED;
const WING = [8, 10];
const RUFF = ["#d8343e", "#f2c14e", "#1f9a6b", "#33c6b8", "#7ff5e0"];
const PLUME = ["#1f8f62", "#2fd08a", "#7ff5e0"];
const PLUME_RED = ["#a8263a", "#d8343e", "#ffd75a"];
const WING_NEAR = ["#1f8f62", "#2fd08a", "#5fe0c8", "#ffd75a"];
const WING_FAR = ["#0f4f39", "#17704f", "#24907e", "#b8a04a"];
const tau = 2 * Math.PI;
const mod = (a, n) => ((a % n) + n) % n;

// Where the head is at time t, in sky pixels, and which way he's heading.
// Each crossing runs straight, loops once (forward motion paused while the
// head goes round), and runs on.
function headAt(t) {
  const lap = mod(t, PASS * 2);
  const outbound = lap < PASS;
  const u = outbound ? lap : lap - PASS;
  const dir = outbound ? 1 : -1;
  const start = outbound ? FROM : TO;
  const loopAt = LOOP_AT[outbound ? 0 : 1];
  const toLoop = Math.abs(loopAt - start) / SPEED;
  let x;
  let lift = 0;
  if (u < toLoop) {
    x = start + dir * u * SPEED;
  } else if (u < toLoop + LOOP_T) {
    const th = ((u - toLoop) / LOOP_T) * tau;
    x = loopAt + dir * LOOP_R * Math.sin(th);
    lift = LOOP_R * (1 - Math.cos(th));
  } else {
    x = loopAt + dir * (u - toLoop - LOOP_T) * SPEED;
  }
  return [x, 92 + Math.sin(t * 0.21) * 13 + Math.sin(t * 0.083 + 1) * 9 - lift, dir];
}

// A feather as a curved quill: a quadratic from its root to its tip, each
// stretch in the next color.
function quill(ctx, x, y, cx, cy, ex, ey, colors, weight = 1) {
  let px = x,
    py = y;
  for (let k = 1; k <= colors.length; k++) {
    const s = k / colors.length;
    const qx = (1 - s) * (1 - s) * x + 2 * (1 - s) * s * cx + s * s * ex;
    const qy = (1 - s) * (1 - s) * y + 2 * (1 - s) * s * cy + s * s * ey;
    line(ctx, colors[k - 1], px, py, qx, qy, weight);
    px = qx;
    py = qy;
  }
}

export function createQuetzalcoatl() {
  const aura = glowSprite(14, "120,240,190", 0.45);
  const halo = glowSprite(7, "120,240,190", 0.5);
  const spark = glowSprite(4, "255,215,120", 0.7);

  function stamp(ctx, sprite, x, y, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = Math.min(1, alpha);
    blit(ctx, sprite, Math.round(x - sprite.w / 2), Math.round(y - sprite.h / 2));
    ctx.globalAlpha = 1;
  }

  // A fan of long feathers opening from one point on his back.
  function wing(ctx, base, open, colors, scale) {
    const { x, y, tx, ty, nx, ny, r } = base;
    const rootX = x + nx * r,
      rootY = y + ny * r;
    for (let k = 0; k < 7; k++) {
      const a = 0.3 + (k / 6) * (0.75 + 0.6 * open);
      const ux = -tx * Math.cos(a) + nx * Math.sin(a),
        uy = -ty * Math.cos(a) + ny * Math.sin(a);
      const reach = (9 + 6 * Math.sin((k / 6) * Math.PI)) * scale * (0.85 + 0.15 * open);
      const ex = rootX + ux * reach,
        ey = rootY + uy * reach;
      const cx = rootX + ux * reach * 0.55 - tx * 2.5,
        cy = rootY + uy * reach * 0.55 - ty * 2.5;
      quill(ctx, rootX, rootY, cx, cy, ex, ey, colors, k % 2 ? 1 : 2);
      if (k % 2 === 0) {
        rect(ctx, "#5fe0c8", ex - 1, ey - 1, 2, 2);
        rect(ctx, "#1b5fa8", ex, ey, 1, 1);
      }
    }
  }

  // `glow` is how strongly he shines: most at night, least at noon.
  return (ctx, camera, t, glow = 1) => {
    const shift = camera * PARALLAX;
    const path = [];
    for (let i = 0; i <= SEGMENTS + 1; i++) {
      const [x, y] = headAt(t - i * STEP);
      path.push([x - shift, y]);
    }
    const width = viewW(ctx);
    if (path.every(([x]) => x < -70 || x > width + 70)) return;
    const facing = headAt(t)[2];

    // The body swims: a slow wave runs from the neck to the tail, swinging
    // wider toward the tail, with a quicker ripple over it.
    const body = path.map(([x, y], i) => {
      const [ax, ay] = path[Math.max(i - 1, 0)],
        [bx, by] = path[Math.min(i + 1, path.length - 1)];
      const length = Math.hypot(ax - bx, ay - by) || 1;
      const tx = (ax - bx) / length,
        ty = (ay - by) / length;
      // The side his back is on: up when he flies level.
      const nx = facing > 0 ? ty : -ty,
        ny = facing > 0 ? -tx : tx;
      const f = i / SEGMENTS;
      const wave = Math.sin(t * 2.1 - i * 0.3) * (1 + 5.5 * f ** 1.2) + Math.sin(t * 4.3 - i * 0.7) * 0.6 * f;
      const r = i < 3 ? 2.6 + i * 0.3 : 0.9 + 2.8 * (1 - f) ** 0.8;
      return { x: x - nx * wave, y: y - ny * wave, tx, ty, nx, ny, r };
    });
    const head = body[0];

    // A soft emerald light all along him.
    for (let i = 2; i < SEGMENTS; i += 5) stamp(ctx, halo, body[i].x, body[i].y, 0.12 + glow * 0.22);

    // Feathers he has shed drift down, turning, and glint as they fade.
    for (let k = 0; k < 4; k++) {
      const n = Math.floor(t / 2.7) - k;
      const born = n * 2.7;
      const age = t - born;
      if (age > 9) continue;
      const [ox, oy] = headAt(born - (8 + mod(n, 5) * 6) * STEP);
      const fx = ox - shift + Math.sin(age * 1.2 + n) * 6 + age * 2,
        fy = oy + age * 7.5;
      const turn = Math.sin(age * 1.5 + n) * 0.9 + 1.2;
      const fade = Math.min(1, age * 2) * (1 - age / 9);
      ctx.globalAlpha = fade;
      const ex = fx + Math.cos(turn) * 5,
        ey = fy + Math.sin(turn) * 5;
      line(ctx, "#2fd08a", fx, fy, ex, ey);
      line(ctx, "#1f8f62", fx + Math.cos(turn + 0.6) * 2, fy + Math.sin(turn + 0.6) * 2, ex, ey);
      rect(ctx, n % 2 ? "#ffd75a" : "#7ff5e0", ex, ey, 1, 1);
      ctx.globalAlpha = 1;
      if (Math.sin(age * 5 + n) > 0.8) stamp(ctx, spark, ex, ey, fade * 0.8);
    }

    // The far wing, in shadow behind him.
    wing(ctx, body[WING[1]], 0.5 + 0.5 * Math.sin(t * 1.8 + 0.7), WING_FAR, 0.85);

    // Gold dust falls behind him.
    for (let k = 0; k < 14; k++) {
      const [x, y] = headAt(t - (SEGMENTS + 3 + k * 2) * STEP);
      ctx.globalAlpha = (1 - k / 14) * 0.8;
      rect(ctx, k % 3 ? "#ffd77a" : "#8ff7e6", x - shift + Math.sin(k * 1.7 + t) * 2,
        y + 3 + k * 0.8 + Math.sin(k * 2.3 + t * 2) * 2, 1, 1);
    }
    ctx.globalAlpha = 1;

    // Five long tail streamers, each ending in a turquoise eye.
    const tail = body[SEGMENTS];
    for (let s = -2; s <= 2; s++) {
      let px = tail.x,
        py = tail.y;
      const reach = 13 - Math.abs(s) * 1.5;
      for (let j = 1; j <= reach; j++) {
        const sway = Math.sin(t * 2.1 - (SEGMENTS + j) * 0.3) * j * 0.35 + s * j * 0.32;
        const nx = tail.x - tail.tx * j * 2 + tail.nx * sway,
          ny = tail.y - tail.ty * j * 2 + tail.ny * sway;
        line(ctx, j % 3 === 0 ? "#2fbf7f" : "#1f8f62", px, py, nx, ny);
        px = nx;
        py = ny;
      }
      oval(ctx, "#5fe0c8", px, py, 1.6, 1.3);
      rect(ctx, "#1b5fa8", px, py, 1, 1);
      rect(ctx, "#ffd75a", px - 1, py - 1, 1, 1);
    }

    // Fringe feathers under his belly, trailing back.
    for (let i = 5; i < SEGMENTS - 3; i += 3) {
      const { x, y, tx, ty, nx, ny, r } = body[i];
      const sway = Math.sin(t * 3 + i) * 0.8;
      quill(ctx, x - nx * r, y - ny * r, x - nx * (r + 2) - tx * 3, y - ny * (r + 2) - ty * 3,
        x - nx * (r + 3 + sway) - tx * 5, y - ny * (r + 3 + sway) - ty * 5, ["#1f8f62", "#33c6b8"]);
    }

    // The body, tail first, thickening toward the neck. A sheen of light
    // rolls down his scales.
    for (let i = SEGMENTS; i >= 1; i--) {
      const { x, y, nx, ny, r } = body[i];
      const sheen = Math.sin(t * 3 - i * 0.45);
      oval(ctx, "#10523f", x, y, r, r);
      oval(ctx, i % 4 === 0 ? "#33c6b8" : "#1f9a6b", x + nx * r * 0.19, y + ny * r * 0.19, r * 0.82, r * 0.82);
      rect(ctx, sheen > 0.8 ? "#b8ffe0" : "#6fe3a6", x + nx * r * 0.6 - 0.5, y + ny * r * 0.6, Math.max(1, r * 0.8), 1);
      if (i % 2 === 0) rect(ctx, "#f2c14e", x - nx * r * 0.6, y - ny * r * 0.6, 1, 1);
      if (i % 3 === 1 && r > 1.5) rect(ctx, "#167a55", x, y, 1, 1);
    }

    // Quetzal plumes rise off his back from neck to tail, swept back and
    // rippling as he moves.
    for (let i = 3; i < SEGMENTS - 3; i += 2) {
      const { x, y, tx, ty, nx, ny, r } = body[i];
      const f = i / SEGMENTS;
      const reach = 4 + 6 * (1 - f) + Math.sin(t * 4 + i * 0.7) * 1.4;
      const rootX = x + nx * r,
        rootY = y + ny * r;
      const ex = rootX + nx * reach * 0.8 - tx * reach,
        ey = rootY + ny * reach * 0.8 - ty * reach;
      const colors = i % 10 === 5 ? PLUME_RED : PLUME;
      quill(ctx, rootX, rootY, rootX + nx * reach * 0.9, rootY + ny * reach * 0.9, ex, ey, colors);
      if (Math.sin(t * 2.5 + i * 1.3) > 0.85) rect(ctx, "#e9fff6", ex, ey, 1, 1);
    }

    // The near wing, over his body.
    wing(ctx, body[WING[0]], 0.5 + 0.5 * Math.sin(t * 1.8), WING_NEAR, 1);

    // The ruff at his neck: feathers fanned out behind the head.
    const neck = body[2];
    const back = Math.atan2(-neck.ty, -neck.tx);
    for (let k = 0; k < 15; k++) {
      const a = back + (k - 7) * 0.3;
      const reach = 6 + (k % 3) * 1.6 + Math.sin(t * 5 + k) * 0.7;
      const ex = neck.x + Math.cos(a) * reach,
        ey = neck.y + Math.sin(a) * reach;
      quill(ctx, neck.x + Math.cos(a) * 1.5, neck.y + Math.sin(a) * 1.5,
        neck.x + Math.cos(a + 0.15) * reach * 0.6, neck.y + Math.sin(a + 0.15) * reach * 0.6, ex, ey,
        [RUFF[k % 5], RUFF[(k + 2) % 5]], k % 2 ? 1 : 2);
      rect(ctx, k % 2 ? "#ffe9a0" : "#e9fff6", ex, ey, 1, 1);
    }

    // The head: a serpent's, open-jawed, with a long feathered crest and a
    // light in its eye.
    stamp(ctx, aura, head.x, head.y, glow * (0.55 + Math.sin(t * 1.4) * 0.12));
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.scale(facing * 1.4, 1.4);
    ctx.rotate(Math.atan2(head.ty, head.tx * facing));
    const flutter = Math.sin(t * 4) * 0.8;
    for (const [cx, cy, tip, w] of [
      [-10, -7 + flutter, "#5fe0c8", 1.3],
      [-11, -4 + flutter * 0.6, "#f2c14e", 1.1],
      [-8, -10 + flutter, "#7ff5e0", 1.2],
      [-12, -1.5 + flutter * 0.4, "#d8343e", 1],
      [-6, -11.5 + flutter, "#ffd75a", 1],
    ]) {
      ctx.strokeStyle = "#2fbf7f";
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(-0.6, -2.4);
      ctx.quadraticCurveTo(cx * 0.35, cy * 0.95, cx, cy);
      ctx.stroke();
      ctx.fillStyle = tip;
      ctx.fillRect(cx - 0.6, cy - 0.6, 1.4, 1.4);
    }
    // Beard feathers under the jaw.
    ctx.strokeStyle = "#33c6b8";
    ctx.lineWidth = 0.8;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(1 + k * 1.4, 2.6);
      ctx.quadraticCurveTo(0 + k, 4.5, -1.5 + k * 0.8, 5.5 + flutter * 0.3);
      ctx.stroke();
    }
    ctx.fillStyle = "#17704f";
    ctx.beginPath();
    ctx.moveTo(-0.6, 1);
    ctx.lineTo(6.4, 2.4 + Math.sin(t * 3) * 0.5);
    ctx.lineTo(5.3, 3.5);
    ctx.lineTo(-0.8, 2.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#a0202e";
    ctx.beginPath();
    ctx.moveTo(1, 0.9);
    ctx.lineTo(6.3, 1.2);
    ctx.lineTo(5.7, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = celFill(ctx, 2, -3, 1, 2, "#61da9b", "#23946c", "#155f50");
    ctx.beginPath();
    ctx.ellipse(1.6, -0.6, 4.9, 2.9, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4fd393";
    ctx.beginPath();
    ctx.ellipse(2.2, -1.9, 3.1, 0.9, -0.08, 0, Math.PI * 2);
    ctx.fill();
    // Scales over the brow, a fang, a glowing eye.
    ctx.fillStyle = "#33c6b8";
    for (let k = 0; k < 3; k++) ctx.fillRect(-1.6 + k * 1.3, -2.9, 0.8, 0.6);
    ctx.fillStyle = "#fff6e0";
    ctx.fillRect(5, 1, 0.8, 1.1);
    ctx.fillStyle = "#ffd75a";
    ctx.fillRect(2.6, -1.6, 1.7, 1.1);
    ctx.fillStyle = "#2a1c24";
    ctx.fillRect(3.3, -1.7, 0.5, 1.3);
    ctx.fillStyle = "#2fbf7f";
    ctx.fillRect(5.7, -2.6, 1.4, 1);
    if (Math.sin(t * 5) > 0.35) {
      ctx.strokeStyle = "#ff5a6a";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(6.1, 1.8);
      ctx.lineTo(8.8, 1.6);
      ctx.lineTo(9.8, 1);
      ctx.moveTo(8.8, 1.6);
      ctx.lineTo(9.8, 2.3);
      ctx.stroke();
    }
    ctx.restore();
    // The eye's light, and sparks circling the head.
    stamp(ctx, spark, head.x + facing * 4.5 * 1.4, head.y - 1.5, glow * (0.5 + Math.sin(t * 3) * 0.2));
    for (let k = 0; k < 4; k++) {
      const a = t * 2 + k * 1.6;
      stamp(ctx, spark, head.x + Math.cos(a) * 8, head.y + Math.sin(a) * 5, glow * 0.55);
    }
  };
}
