import { clamp, curveThrough, disc, frac, glow, leaf, lerp, rgba, tau } from "./smoothArt.js";
import { many } from "./villageDetail.js";

const JADE = ["#43ffe1", "#70bfff", "#dcfff8"];
const MARIGOLD = ["#ffb335", "#ff5878", "#fff2bd"];
const glint = new Path2D("M0 -5 Q.3 -.4 3.4 0 Q.3 .4 0 5 Q-.3 .4 -3.4 0 Q-.3 -.4 0 -5Z");

// Nine lights for the nine levels, spinning up out of the soul and
// leaving a pair of fine, curling threads behind each one.
function sparks(ctx, phase, power, colors) {
  const [bright, deep, pale] = colors;
  const threads = many(2);
  for (let i = 0; i < 9; i++) {
    const a = i * tau / 9;
    const travel = clamp((phase - (i % 3) * 0.04) / 0.9, 0, 1);
    const point = (u, fringe) => {
      const angle = a + u * 4.2 + Math.sin(6 * u + a) * 0.22;
      const r = 3 + (50 + i % 3 * 5) * Math.sin(u * Math.PI * 0.68) + fringe;
      return [Math.cos(angle) * r * 0.88, Math.sin(angle) * r * 1.22 - u * 10];
    };
    for (let line = 0; line < threads; line++) {
      const trail = [];
      for (let j = 0; j <= 12; j++) {
        const age = (12 - j) / 12;
        trail.push(point(Math.max(0, travel - age * 0.22), line * Math.sin(age * 4) * 2.6));
      }
      const g = ctx.createLinearGradient(...trail[0], ...trail[12]);
      g.addColorStop(0, rgba(deep, 0));
      g.addColorStop(0.7, rgba(line ? deep : bright, power * 0.65));
      g.addColorStop(1, rgba(pale, power));
      ctx.strokeStyle = g;
      ctx.lineWidth = line ? 0.55 : 1.05;
      ctx.beginPath();
      curveThrough(ctx, trail);
      ctx.stroke();
    }
    const [x, y] = point(travel, 0);
    const pulse = 0.88 + 0.22 * Math.sin(travel * 30 + a);
    glow(ctx, x, y, 10 * pulse, bright, power * 0.82);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = rgba(pale, power);
    ctx.fill(glint);
    ctx.restore();
  }
}

// The reveal follows an uneven wavefront. A stroke of light covers the
// shared edge of the two clips even at fractional display resolutions.
function wavefront(x, y, phase, radius) {
  const points = [];
  for (let i = 0; i < 64; i++) {
    const a = i * tau / 64;
    const r = radius * (1 + 0.055 * Math.cos(5 * a - phase * 14) + 0.03 * Math.sin(9 * a + phase * 8));
    points.push([x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r]);
  }
  const path = new Path2D();
  curveThrough(path, points, { closed: true });
  return { path, points };
}

export function revealForms(ctx, change, [x, y], draw) {
  const { toMexica, phase, wave, light, mexica } = change;
  if (!light) {
    draw(Boolean(mexica));
    return;
  }
  const colors = toMexica ? JADE : MARIGOLD;
  const [bright, deep, pale] = colors;
  glow(ctx, x, y, 76, "#101031", light * 0.95, 105);
  glow(ctx, x, y, 62, deep, light * 0.55, 94);
  // At full radius the wave has cleared even the ends of her shawl.
  const edge = wave > 0 && wave < 1 ? wavefront(x, y, phase, wave * 110) : null;
  if (edge) {
    const outside = new Path2D(edge.path);
    outside.rect(-100, -180, 200, 210);
    ctx.save();
    ctx.clip(outside, "evenodd");
    draw(!toMexica);
    ctx.restore();
    ctx.save();
    ctx.clip(edge.path);
    draw(toMexica);
    ctx.restore();
  } else draw(Boolean(mexica));

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  if (edge) {
    const strength = light * Math.min(1, (1 - wave) * 3, wave * 12);
    for (const [width, color, opacity] of [[16, deep, 0.09], [8, bright, 0.15], [3, bright, 0.38], [1, pale, 0.95]]) {
      ctx.strokeStyle = rgba(color, opacity * strength);
      ctx.lineWidth = width;
      ctx.stroke(edge.path);
    }
    // Little beads of light breaking free along the moving edge.
    const count = many(32);
    for (let i = 0; i < count; i++) {
      const [px, py] = edge.points[i * 23 % edge.points.length];
      const u = frac(phase * 4 + i * 0.618);
      ctx.globalAlpha = Math.sin(u * Math.PI) * strength;
      disc(ctx, pale, px + 8 * u * Math.cos(i * 2), py - 12 * u, 0.4 + i % 3 * 0.22);
    }
    ctx.globalAlpha = 1;
  }
  ctx.translate(x, y);
  sparks(ctx, phase, light, colors);
  // A flare at her palms, then a shower of petals drawn up in its wake.
  const flare = light * (1 - wave);
  glow(ctx, 0, 0, 32, bright, flare, 42);
  glow(ctx, 0, 0, 21, pale, flare, 3.5);
  glow(ctx, 0, 0, 3, pale, flare, 25);
  for (let i = 0; i < many(36); i++) {
    const u = frac(phase * 1.18 + i * 0.618);
    const angle = i * 2.3 + u * 6;
    const px = Math.cos(angle) * lerp(23, 56, u);
    const py = 81 - u * 168 + Math.sin(angle) * 6;
    ctx.globalAlpha = light * Math.sin(u * Math.PI);
    leaf(ctx, i % 3 ? bright : pale, px, py, 2 + i % 4, 0.6 + Math.abs(Math.sin(angle)), angle);
  }
  ctx.restore();
}
