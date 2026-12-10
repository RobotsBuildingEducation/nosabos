import { blit, line, oval, polygon, randomSeed, rect, surface, viewW } from "./pixelArt.js";
import { many } from "./villageDetail.js";

// Ordinary marvels. Nothing here is announced: the river simply runs uphill,
// the lanterns simply rise, and the axolotls come to see who is walking by.

const tau = 2 * Math.PI;
const frac = (v) => v - Math.floor(v);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export function glowSprite(radius, rgb, strength = 0.85) {
  return surface(radius * 2, radius * 2, (ctx) => {
    const g = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
    g.addColorStop(0, `rgba(${rgb},${strength})`);
    g.addColorStop(0.32, `rgba(${rgb},${strength * 0.38})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, radius * 2, radius * 2);
  });
}

function stamp(ctx, sprite, x, y, alpha) {
  if (alpha <= 0.01) return;
  ctx.globalAlpha = Math.min(1, alpha);
  blit(ctx, sprite, Math.round(x - sprite.w / 2), Math.round(y - sprite.h / 2));
  ctx.globalAlpha = 1;
}

// A small lit diamond over anything the dog can interact with.
let hotspotGlow = null;
export function drawHotspot(ctx, x, y, t, alpha) {
  hotspotGlow ||= glowSprite(10, "255,226,150", 0.8);
  if (ctx.canvas.smooth) {
    smoothHotspot(ctx, x, y + Math.sin(t * 3) * 1.5 - (1 - alpha) * 4, alpha);
    return;
  }
  const cx = Math.round(x),
    cy = Math.round(y + Math.sin(t * 3) * 1.5 - (1 - alpha) * 4);
  stamp(ctx, hotspotGlow, cx + 0.5, cy + 0.5, alpha * 0.8);
  ctx.globalAlpha = alpha;
  for (let r = -4; r <= 4; r++) rect(ctx, "#3b2a3a", cx - (4 - Math.abs(r)), cy + r, 2 * (4 - Math.abs(r)) + 1, 1);
  for (let r = -3; r <= 3; r++) rect(ctx, "#ffe2a0", cx - (3 - Math.abs(r)), cy + r, 2 * (3 - Math.abs(r)) + 1, 1);
  rect(ctx, "#fff8e2", cx - 1, cy - 2, 1, 2);
  rect(ctx, "#e9a85a", cx + 1, cy + 1, 1, 1);
  ctx.globalAlpha = 1;
}

// The same diamond for the smooth places: a rounded gem of light.
function smoothHotspot(ctx, x, y, alpha) {
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = alpha * 0.8;
  ctx.drawImage(hotspotGlow, x - 10, y - 10, 20, 20);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = alpha;
  const gem = (r) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * 0.12, y - r * 0.12, x + r, y);
    ctx.quadraticCurveTo(x + r * 0.12, y + r * 0.12, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.12, y + r * 0.12, x - r, y);
    ctx.quadraticCurveTo(x - r * 0.12, y - r * 0.12, x, y - r);
    ctx.closePath();
  };
  gem(4.6);
  ctx.fillStyle = "rgba(59,42,58,0.85)";
  ctx.fill();
  gem(3.7);
  const fill = ctx.createLinearGradient(x - 3, y - 3.5, x + 3, y + 3.5);
  fill.addColorStop(0, "#fff6d8");
  fill.addColorStop(0.5, "#ffe2a0");
  fill.addColorStop(1, "#e9a85a");
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,248,0.85)";
  ctx.beginPath();
  ctx.ellipse(x - 1, y - 1.3, 0.6, 1.2, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------ sky -- */

// A river leaves the highest summit and runs up into a cloud.
export const skyRiver = { x: 225, base: 86, top: 15 };
export function riverX(s) {
  return skyRiver.x - 15 * s + Math.sin(s * 5.4) * 6 * Math.min(1, s * 3);
}

export function paintSkyRiver(ctx) {
  const { base, top } = skyRiver;
  const span = base - top;
  const width = (s) => 5.4 - s * 2.6 + Math.max(0, s - 0.78) * 14;
  for (let y = base; y >= top; y--) {
    const s = (base - y) / span;
    const w = width(s) + 5;
    ctx.globalAlpha = 0.16 * (1 - s * 0.5);
    rect(ctx, "#d4efe9", riverX(s) - w / 2, y, w, 1);
  }
  for (let y = base; y >= top; y--) {
    const s = (base - y) / span;
    const w = width(s);
    const x = riverX(s);
    ctx.globalAlpha = s > 0.78 ? 1 - ((s - 0.78) / 0.22) * 0.75 : 1;
    rect(ctx, "#6f93b6", x - w / 2 - 0.6, y, w + 1.2, 1);
    if (w > 3) rect(ctx, "#8fbcd0", x - w / 2 + 0.4, y, 1, 1);
    rect(ctx, "#a7d2d9", x - w / 2 + 0.4, y, Math.max(1, w - 0.8), 1);
    if (y % 3 === 0) rect(ctx, "#e8fbf1", x - 0.5 + Math.sin(y * 1.3) * 0.8, y);
  }
  ctx.globalAlpha = 1;
  // Where it leaves the summit the water throws up a little spray.
  oval(ctx, "#a7d2d9", skyRiver.x, base + 1, 5, 1.4);
  rect(ctx, "#e8fbf1", skyRiver.x - 3, base, 6, 1);
  for (const [dx, dy] of [[-5, -2], [-6, 0], [5, -1], [6, 1], [-3, -4], [4, -4]]) {
    rect(ctx, "#dff6ef", skyRiver.x + dx, base + dy);
  }
}

export function drawSkyRiver(ctx, offset, t) {
  const { base, top } = skyRiver;
  const span = base - top;
  for (let i = 0; i < 16; i++) {
    const s = frac(t * 0.07 + i / 16);
    ctx.globalAlpha = Math.sin(Math.PI * s) * 0.9;
    rect(ctx, "#f6fff9", offset + riverX(s) - 0.5 + (i % 2) - 0.5, base - s * span, 1, 2);
  }
  // Small golden fish swim the whole way up.
  for (let i = 0; i < 3; i++) {
    const s = frac(t * 0.022 + i / 3);
    const x = offset + riverX(s),
      y = base - s * span;
    const wiggle = Math.round(Math.sin(t * 9 + i * 2));
    ctx.globalAlpha = Math.min(1, Math.sin(Math.PI * s) * 2.5);
    rect(ctx, "#f2c58e", x - 0.5 + wiggle * 0.5, y, 1, 3);
    rect(ctx, "#fff0c6", x - 0.5 + wiggle * 0.5, y);
    rect(ctx, "#d79d6c", x - 1 - wiggle * 0.5, y + 3, 2, 1);
  }
  ctx.globalAlpha = 1;
}

// A second, younger moon that nobody in the village remarks on.
export function paintYoungMoon(ctx) {
  const x = 96,
    y = 37;
  const halo = ctx.createRadialGradient(x, y, 3, x, y, 19);
  halo.addColorStop(0, "#d6efe466");
  halo.addColorStop(1, "#d6efe400");
  ctx.fillStyle = halo;
  ctx.fillRect(x - 19, y - 19, 38, 38);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 6.5, 0, tau);
  ctx.clip();
  const crescent = new Path2D();
  crescent.arc(x, y, 6.5, 0, tau);
  crescent.arc(x + 3.2, y - 1.8, 5.8, 0, tau);
  ctx.fillStyle = "#e6f5e8";
  ctx.fill(crescent, "evenodd");
  ctx.restore();
  rect(ctx, "#ffffff", x - 5, y, 1, 2);
}

// Cuauhtli, the eagle of the founding story, still circles the valley with
// the turquoise serpent in its talons. Drawn as a real golden eagle: dark
// brown plumage, a golden nape, a proportionate hooked bill with a yellow
// cere, feathered legs, long fingered primaries and a banded tail.
// Built at twice the size it flies at, like the sky fish.
const plumageEdge = "rgba(22,13,7,0.55)";

function taper(ctx, points, widths, colors) {
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i],
      [x1, y1] = points[i + 1];
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = -(y1 - y0) / l,
      ny = (x1 - x0) / l;
    const w0 = widths[i] / 2,
      w1 = widths[i + 1] / 2;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(x0 + nx * w0, y0 + ny * w0);
    ctx.lineTo(x1 + nx * w1, y1 + ny * w1);
    ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
    ctx.lineTo(x0 - nx * w0, y0 - ny * w0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x1, y1, w1, 0, tau);
    ctx.fill();
  }
}

// A filled shape with a fine dark edge.
function carved(ctx, fill, draw) {
  ctx.beginPath();
  draw();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 0.6;
  ctx.strokeStyle = plumageEdge;
  ctx.stroke();
}

function shaded(ctx, path, gradient) {
  ctx.fillStyle = gradient;
  ctx.fill(path);
  ctx.lineWidth = 0.6;
  ctx.strokeStyle = plumageEdge;
  ctx.stroke(path);
}

// One long flight feather from its base to a rounded tip.
function flightFeather(ctx, bx, by, tx, ty, w, color) {
  const dx = tx - bx, dy = ty - by, l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l, ny = dx / l, ux = dx / l, uy = dy / l;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(bx + nx * w * 0.5, by + ny * w * 0.5);
  ctx.quadraticCurveTo(bx + dx * 0.6 + nx * w * 0.62, by + dy * 0.6 + ny * w * 0.62, tx + nx * w * 0.3, ty + ny * w * 0.3);
  ctx.quadraticCurveTo(tx + ux * w * 0.55, ty + uy * w * 0.55, tx - nx * w * 0.3, ty - ny * w * 0.3);
  ctx.quadraticCurveTo(bx + dx * 0.6 - nx * w * 0.45, by + dy * 0.6 - ny * w * 0.45, bx - nx * w * 0.5, by - ny * w * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = plumageEdge;
  ctx.lineWidth = 0.4;
  ctx.stroke();
  ctx.strokeStyle = "rgba(150,120,90,0.4)";
  ctx.lineWidth = 0.25;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(tx - ux * 0.8, ty - uy * 0.8);
  ctx.stroke();
}

function eagleBody() {
  return surface(84, 38, (ctx) => {
    // The tail: a fan of broad feathers, dark brown with faint grey bars and
    // a darker band at the end.
    const tail = new Path2D();
    tail.moveTo(26, 15.4);
    tail.lineTo(8.5, 11.4);
    tail.quadraticCurveTo(4.8, 17, 8, 23);
    tail.lineTo(26, 20.2);
    tail.closePath();
    const tailFill = ctx.createLinearGradient(6, 0, 26, 0);
    tailFill.addColorStop(0, "#2a1a10");
    tailFill.addColorStop(0.25, "#4a3222");
    tailFill.addColorStop(1, "#3c2718");
    shaded(ctx, tail, tailFill);
    ctx.save();
    ctx.clip(tail);
    ctx.lineWidth = 0.8;
    for (let k = 0; k < 4; k++) {
      ctx.strokeStyle = "rgba(168,150,128,0.22)";
      ctx.beginPath();
      ctx.moveTo(11 + k * 3.4, 11.4 + k * 0.8);
      ctx.quadraticCurveTo(8.6 + k * 3.4, 17.2, 11.4 + k * 3.4, 22.8 - k * 0.6);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(14,8,4,0.45)";
    ctx.lineWidth = 0.3;
    for (const [ex, ey] of [[7.4, 13.2], [6.2, 15.6], [5.9, 18], [6.4, 20.4]]) {
      ctx.beginPath();
      ctx.moveTo(25, 17.6);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
    // Feathered legs and yellow feet, closed on the serpent.
    const legs = new Path2D();
    legs.ellipse(37.6, 24, 5.4, 3.9, 0.35, 0, tau);
    const legFill = ctx.createLinearGradient(34, 20, 40, 28);
    legFill.addColorStop(0, "#8a6040");
    legFill.addColorStop(1, "#5a3b22");
    shaded(ctx, legs, legFill);
    ctx.strokeStyle = "rgba(40,24,12,0.5)";
    ctx.lineWidth = 0.3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(34 + i * 1.2, 22 + i * 0.4);
      ctx.lineTo(35 + i * 1.2, 25.5 + i * 0.4);
      ctx.stroke();
    }
    carved(ctx, "#e6b13a", () => {
      ctx.moveTo(38.6, 26.6);
      ctx.quadraticCurveTo(41.6, 27.4, 43.4, 29.2);
      ctx.quadraticCurveTo(43.6, 31, 41.8, 31.2);
      ctx.lineTo(38.8, 30.2);
      ctx.closePath();
    });
    ctx.strokeStyle = "#1d1612";
    ctx.lineWidth = 0.55;
    ctx.lineCap = "round";
    for (const x of [39.6, 41.4, 43.2]) {
      ctx.beginPath();
      ctx.moveTo(x, 30.4);
      ctx.quadraticCurveTo(x + 0.7, 31.6, x + 0.1, 32.5);
      ctx.stroke();
    }
    // The body: a long tapered torso, dark on the back, warmer underneath,
    // its feathers overlapping in rows.
    const body = new Path2D();
    body.moveTo(24, 15.3);
    body.bezierCurveTo(32, 10.6, 45, 9.4, 55.5, 10.6);
    body.lineTo(57.6, 16.4);
    body.bezierCurveTo(50, 23.4, 36, 24.6, 24, 20.4);
    body.closePath();
    const bodyFill = ctx.createLinearGradient(0, 9, 0, 25);
    bodyFill.addColorStop(0, "#35200f");
    bodyFill.addColorStop(0.5, "#4c301c");
    bodyFill.addColorStop(1, "#6b4527");
    shaded(ctx, body, bodyFill);
    ctx.save();
    ctx.clip(body);
    ctx.lineWidth = 0.35;
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 9; i++) {
        const x = 28 + i * 3.2 + (row % 2) * 1.6, y = 12.4 + row * 2.6;
        ctx.strokeStyle = row < 2 ? "rgba(196,146,84,0.26)" : "rgba(30,18,10,0.35)";
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.restore();
    // The head: a golden crown and nape over a darker face and throat,
    // a heavy brow over the eye.
    const head = new Path2D();
    head.moveTo(54, 11.4);
    head.bezierCurveTo(56, 8.8, 60.5, 8.1, 64, 8.7);
    head.bezierCurveTo(66.2, 9.2, 67.2, 10.5, 67.1, 12.1);
    head.lineTo(66.8, 14.3);
    head.bezierCurveTo(64.4, 16.1, 60.5, 16.6, 57.6, 16.3);
    head.bezierCurveTo(55.6, 15.8, 54, 14, 54, 11.2);
    const headFill = ctx.createLinearGradient(56, 7, 64, 17);
    headFill.addColorStop(0, "#d9a24c");
    headFill.addColorStop(0.45, "#a8722f");
    headFill.addColorStop(1, "#4e321d");
    shaded(ctx, head, headFill);
    ctx.save();
    ctx.clip(head);
    ctx.lineWidth = 0.3;
    for (let i = 0; i < 9; i++) {
      const x = 55 + i * 1.1;
      ctx.strokeStyle = i % 2 ? "rgba(246,208,130,0.4)" : "rgba(110,66,26,0.45)";
      ctx.beginPath();
      ctx.moveTo(x + 1.6, 8.4 + Math.abs(i - 4) * 0.2);
      ctx.quadraticCurveTo(x, 11, x - 1.2, 14.2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "#24160c";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(61.2, 10.3);
    ctx.quadraticCurveTo(63.6, 9.6, 66.2, 10.4);
    ctx.stroke();
    ctx.fillStyle = "#c08328";
    ctx.beginPath();
    ctx.arc(63.5, 11.3, 0.95, 0, tau);
    ctx.fill();
    ctx.fillStyle = "#120c08";
    ctx.beginPath();
    ctx.arc(63.7, 11.3, 0.5, 0, tau);
    ctx.fill();
    ctx.fillStyle = "#fff8e8";
    ctx.beginPath();
    ctx.arc(63.3, 11, 0.22, 0, tau);
    ctx.fill();
    ctx.strokeStyle = "rgba(36,22,12,0.7)";
    ctx.lineWidth = 0.35;
    ctx.beginPath();
    ctx.moveTo(64.6, 12.8);
    ctx.lineTo(68.6, 13.2);
    ctx.stroke();
    // The bill: a yellow cere at its base, dark horn hooking down at the tip.
    carved(ctx, "#e7b53c", () => {
      ctx.moveTo(66.6, 9.9);
      ctx.lineTo(68.7, 10.1);
      ctx.lineTo(68.9, 12.9);
      ctx.lineTo(66.8, 13.1);
      ctx.closePath();
    });
    ctx.fillStyle = "#4a3418";
    ctx.beginPath();
    ctx.ellipse(67.9, 11.2, 0.45, 0.28, 0, 0, tau);
    ctx.fill();
    const bill = new Path2D();
    bill.moveTo(68.5, 10.05);
    bill.bezierCurveTo(70.7, 9.85, 72.4, 10.8, 72.9, 12.7);
    bill.quadraticCurveTo(73.1, 14.4, 72.1, 15.3);
    bill.quadraticCurveTo(72.2, 13.9, 71, 13.4);
    bill.lineTo(68.6, 13.1);
    bill.closePath();
    const billFill = ctx.createLinearGradient(68.5, 0, 73, 0);
    billFill.addColorStop(0, "#7a777c");
    billFill.addColorStop(1, "#2c282c");
    shaded(ctx, bill, billFill);
    carved(ctx, "#47434a", () => {
      ctx.moveTo(68.6, 13.1);
      ctx.lineTo(71.1, 13.45);
      ctx.lineTo(70.5, 14.25);
      ctx.lineTo(68.7, 13.95);
      ctx.closePath();
    });
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 0.3;
    ctx.beginPath();
    ctx.moveTo(68.9, 10.4);
    ctx.quadraticCurveTo(71.2, 10.4, 72.4, 12);
    ctx.stroke();
  });
}

function eagleWing(far) {
  const c = far
    ? { cov: "#3e2919", covLit: "#5c3f26", sec: "#24170e", prim: "#1a1009", bar: "rgba(150,130,110,0.12)" }
    : { cov: "#6e4a2c", covLit: "#a87a48", sec: "#36231a", prim: "#22160d", bar: "rgba(176,156,130,0.2)" };
  return surface(66, 48, (ctx) => {
    // Six long primaries splayed from the wrist like fingers, with sky
    // showing between them.
    const tips = [[34, 1], [27, 2.2], [20.5, 4.8], [15, 8.6], [10.8, 12.8], [9, 16.8]];
    for (const [k, [tx, ty]] of tips.entries()) {
      flightFeather(ctx, 43 - k * 1.4, 14.6 + k * 0.9, tx, ty, 3.6 - k * 0.1, k % 2 ? c.prim : c.sec);
    }
    // The secondaries: a broad trailing panel, its edge scalloped one
    // feather at a time, with faint bars across it.
    const secondaries = new Path2D();
    secondaries.moveTo(57, 47);
    secondaries.quadraticCurveTo(55, 27, 44, 13.5);
    secondaries.lineTo(36, 11.5);
    secondaries.lineTo(14, 18);
    secondaries.quadraticCurveTo(14.5, 23, 19, 23.2);
    secondaries.quadraticCurveTo(21, 28.8, 25.6, 29);
    secondaries.quadraticCurveTo(28.4, 34.6, 33.2, 34);
    secondaries.quadraticCurveTo(37.2, 39.6, 42, 39);
    secondaries.quadraticCurveTo(46.8, 44.6, 51, 44);
    secondaries.closePath();
    ctx.fillStyle = c.sec;
    ctx.fill(secondaries);
    ctx.save();
    ctx.clip(secondaries);
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = c.bar;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(16 + k * 2, 20 - k * 1.4);
      ctx.quadraticCurveTo(32 + k * 1.5, 30 - k * 2, 51 - k * 1.2, 41 - k * 2.4);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(10,6,3,0.45)";
    ctx.lineWidth = 0.35;
    for (let i = 0; i < 6; i++) {
      const x = 41 - i * 5;
      ctx.beginPath();
      ctx.moveTo(x, 16 + i * 0.6);
      ctx.lineTo(x - 3, 28 + i * 2 - Math.max(0, i - 3) * 3);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = plumageEdge;
    ctx.lineWidth = 0.5;
    ctx.stroke(secondaries);
    // Coverts along the leading edge, paler and tawny, in overlapping rows.
    const coverts = new Path2D();
    coverts.moveTo(56, 46);
    coverts.quadraticCurveTo(54, 28, 44, 14.5);
    coverts.lineTo(33, 11.8);
    coverts.quadraticCurveTo(40, 27, 47.5, 44.5);
    coverts.closePath();
    const covFill = ctx.createLinearGradient(54, 30, 42, 26);
    covFill.addColorStop(0, c.covLit);
    covFill.addColorStop(1, c.cov);
    ctx.fillStyle = covFill;
    ctx.fill(coverts);
    ctx.save();
    ctx.clip(coverts);
    ctx.lineWidth = 0.3;
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 8; i++) {
        const u = i / 7;
        const x = 36 + u * 14 + row * 2.4, y = 14 + u * 28 - row * 0.6;
        ctx.strokeStyle = row === 0 ? "rgba(236,196,140,0.35)" : "rgba(40,24,12,0.35)";
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0.4 * Math.PI, 1.2 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.strokeStyle = far ? "rgba(255,220,170,0.15)" : "rgba(255,224,170,0.4)";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(55.6, 45);
    ctx.quadraticCurveTo(53.8, 28, 44, 15);
    ctx.stroke();
  });
}

// The xiuhcoatl, a turquoise serpent of light, streams back from the talons.
function serpent(ctx, x, y, t) {
  const points = [],
    widths = [];
  for (let i = 0; i <= 22; i++) {
    const wave = Math.sin(t * 4.2 - i * 0.48) * (0.6 + i * 0.22);
    points.push([x - i * 2.5, y + i * 0.55 + wave]);
    widths.push(lerp(3.4, 0.8, i / 22));
  }
  ctx.globalAlpha = 0.35;
  taper(ctx, points, widths.map((w) => w + 4), ["#8ff7e6"]);
  ctx.globalAlpha = 1;
  taper(ctx, points, widths, ["#37c7b6", "#4fd9c6"]);
  for (let i = 2; i < 22; i += 3) rect(ctx, "#ffe27a", points[i][0], points[i][1] - 0.5, 1, 1);
  const [tx, ty] = points[22];
  polygon(ctx, "#ffb347", [tx, ty, tx - 5, ty - 3 + Math.sin(t * 9) * 1.5, tx - 3, ty, tx - 5, ty + 3]);
  // Head forward of the talons, tongue flicking.
  carved(ctx, "#37c7b6", () => ctx.ellipse(x + 3.5, y + 0.5, 3.2, 2.2, 0.15, 0, tau));
  rect(ctx, "#ffe27a", x + 4.5, y - 0.6, 1, 1);
  if (Math.sin(t * 6) > 0.3) line(ctx, "#e8574e", x + 6.5, y + 1, x + 9, y + 1.8);
}

export function createEagle() {
  const body = eagleBody();
  const wing = eagleWing(false);
  const farWing = eagleWing(true);
  const aura = glowSprite(34, "255,210,130", 0.3);
  const spread = (ctx, sprite, x, y, open) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, open);
    ctx.rotate(0.34);
    ctx.scale(1.3, 1.3);
    blit(ctx, sprite, -57, -47);
    ctx.restore();
  };
  return (ctx, x, y, t, dir, bank) => {
    // Long glides on a shallow V, then a few slow, heavy beats.
    const beat = frac(t / 9);
    const flapping = window01(beat, 0.05, 0.32, 0.05);
    const glide = 0.5 + Math.sin(t * 1.3) * 0.06;
    const stroke = lerp(-0.55, 1, (Math.sin(t * tau * 1.15) + 1) / 2);
    const open = lerp(glide, stroke, flapping);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    stamp(ctx, aura, 0, -6, 0.5 + Math.sin(t * 1.7) * 0.1);
    ctx.scale(dir * 0.6, 0.6);
    ctx.rotate(bank);
    // Shoulders sit on the back, at (46, 13) and (50, 12) of the body sprite.
    const lift = -open * 1.5;
    spread(ctx, farWing, 8, -6 + lift, open * 0.9);
    serpent(ctx, 0, 12 + lift, t);
    blit(ctx, body, -42, -19 + lift);
    spread(ctx, wing, 4, -5 + lift, open);
    ctx.restore();
  };
}

// A feather the eagle lets go: gold while it falls, then a glowing marigold
// petal by the time it reaches the hills.
let featherGlow = null;
export function drawFallingFeather(ctx, x, y, age) {
  featherGlow ||= glowSprite(6, "255,200,110", 0.8);
  const fade = Math.min(1, (13 - age) / 3);
  const turn = Math.sin(age * 1.4);
  stamp(ctx, featherGlow, x + 1, y, 0.6 * fade);
  ctx.globalAlpha = fade;
  if (age < 6) {
    const tilt = Math.round(turn * 1.5);
    rect(ctx, "#8a5631", x - 1, y + tilt, 1, 1);
    rect(ctx, "#e0a54e", x, y, 2, 1);
    rect(ctx, "#ffd77a", x + 2, y - tilt, 1, 1);
  } else {
    const wide = Math.abs(turn) > 0.5;
    rect(ctx, "#f39a3a", x, y, wide ? 3 : 1, wide ? 1 : 2);
    rect(ctx, "#ffd25a", x + (wide ? 1 : 0), y, 1, 1);
  }
  ctx.globalAlpha = 1;
}

function window01(t, start, end, ramp) {
  const rise = clamp((t - start) / ramp, 0, 1),
    fall = clamp((end - t) / ramp, 0, 1);
  return ease(rise) * ease(fall);
}

export function eagleAt(t) {
  return {
    x: 470 + 330 * Math.sin(t * 0.055 - 0.37) + 34 * Math.sin(t * 0.17),
    y: 62 + 16 * Math.sin(t * 0.19) + 5 * Math.sin(t * 0.73),
  };
}

// Small islands drift loose above the valley, roots and all.
function islet(width, kind) {
  const rand = randomSeed(kind === "tree" ? 7121 : 3307);
  const w = width,
    h = Math.round(w * 0.72) + 18;
  return surface(w + 8, h, (ctx) => {
    const cx = (w + 8) / 2,
      top = 15;
    const points = [cx - w / 2, top];
    for (let i = 1; i < 8; i++) {
      const f = i / 8;
      points.push(cx - w / 2 + f * w * 0.5 + rand(-1.5, 1.5), top + f * (h - top - 3) + rand(-1, 1));
    }
    points.push(cx + rand(-2, 2), h - 2);
    for (let i = 7; i > 0; i--) {
      const f = i / 8;
      points.push(cx + w / 2 - f * w * 0.5 + rand(-1.5, 1.5), top + f * (h - top - 3) + rand(-1, 1));
    }
    points.push(cx + w / 2, top);
    polygon(ctx, "#4d4158", points);
    for (let i = 0; i < 26; i++) {
      const y = top + rand(1, (h - top) * 0.6),
        span = w / 2 - (y - top) * 0.62;
      const x = cx - span + rand(0, span * 1.4);
      polygon(ctx, i % 3 ? "#6d5c73" : "#8d7487", [x, y, x + rand(3, 7), y + rand(-1, 1), x + rand(1, 3), y + rand(3, 6)]);
    }
    for (let i = 0; i < 9; i++) {
      const x = cx + rand(-w * 0.3, w * 0.3),
        y = top + rand(4, (h - top) * 0.5);
      line(ctx, "#7c6352", x, y, x + rand(-3, 3), y + rand(8, 16));
    }
    oval(ctx, "#3e6a59", cx, top + 1, w / 2 + 1, 3);
    oval(ctx, "#5d8a6c", cx, top, w / 2, 2.4);
    for (let i = 0; i < w * 1.4; i++) {
      const x = cx + rand(-w / 2, w / 2);
      line(ctx, i % 3 ? "#86a877" : "#a6bd82", x, top + rand(-1, 1.5), x + rand(-1, 1), top - rand(1, 3));
    }
    if (kind === "tree") {
      line(ctx, "#5a4253", cx - 3, top, cx - 4, top - 9, 2);
      for (const [dx, dy, r] of [[-7, -11, 5], [-2, -14, 6], [3, -11, 5], [-4, -9, 4]]) {
        oval(ctx, "#865987", cx + dx, top + dy + 1, r, r * 0.65);
        oval(ctx, "#c780a4", cx + dx - 0.5, top + dy, r - 1, r * 0.55);
        rect(ctx, "#efabbb", cx + dx - 2, top + dy - 2, 2);
      }
      rect(ctx, "#ffd37a", cx + 6, top - 2, 1, 1);
    } else {
      rect(ctx, "#d8b996", cx - 5, top - 7, 10, 7);
      rect(ctx, "#b99678", cx - 5, top - 2, 10, 2);
      polygon(ctx, "#a48356", [cx - 7, top - 6, cx, top - 12, cx + 7, top - 6]);
      line(ctx, "#cfae73", cx - 6, top - 6, cx, top - 11);
      rect(ctx, "#ffc574", cx + 1, top - 5, 2, 2);
      rect(ctx, "#6a4a40", cx - 3, top - 4, 2, 4);
    }
  });
}

export function createIslets() {
  const glow = glowSprite(4, "255,214,140", 0.7);
  const isles = [
    { sprite: islet(34, "tree"), x: 352, y: 116, phase: 0 },
    { sprite: islet(22, "house"), x: 612, y: 94, phase: 2.1 },
  ];
  return (ctx, camera, t) => {
    for (const isle of isles) {
      const x = Math.round(isle.x - camera * 0.4),
        y = Math.round(isle.y + Math.sin(t * 0.55 + isle.phase) * 2.2);
      if (x < -60 || x > viewW(ctx) + 60) continue;
      const left = x - isle.sprite.w / 2;
      blit(ctx, isle.sprite, left, y - 15);
      // A thread of water spills off the edge and never lands.
      for (let k = 0; k < 10; k++) {
        const s = frac(t * 0.45 + k / 10);
        ctx.globalAlpha = (1 - s) * 0.85;
        rect(ctx, k % 3 ? "#a7d2d9" : "#e8fbf1", left + isle.sprite.w - 6 + s * 2, y + 1 + s * 26, 1, 2);
      }
      ctx.globalAlpha = 1;
      if (isle.phase) stamp(ctx, glow, x + 2, y - 4, 0.5 + Math.sin(t * 1.3) * 0.15);
    }
  };
}

/* ------------------------------------------------------------- village -- */

// The lone door at the west end of the village, past the kitchen. It opens
// onto Abuelo's farm; the ripple pool to Mictlan is at the other end.
export const door = { x: 44, base: 256 };

// Baked into the lane surface. Uses its own seed so the village's own
// scatter stays where it was.
export function paintVillageMarvels(ctx) {
  const rand = randomSeed(52021);
  // Yellow flowers have been falling on the kitchen all night.
  for (let i = 0; i < 520; i++) {
    const x = rand(14, 340),
      y = rand(257, 304);
    rect(ctx, i % 4 ? "#f1c541" : "#fff09a", x, y, rand() < 0.3 ? 2 : 1, 1);
  }
  for (let i = 0; i < 60; i++) {
    const x = rand(20, 330),
      y = rand(262, 296);
    if (ctx.canvas.smooth) {
      // Four soft petals rather than a cross of pixels.
      ctx.fillStyle = "#f6cd3f";
      for (let k = 0; k < 4; k++) {
        const a = i + (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.ellipse(x + 0.5 + Math.cos(a) * 0.9, y + 0.5 + Math.sin(a) * 0.55, 0.75, 0.45, a, 0, tau);
        ctx.fill();
      }
      ctx.fillStyle = "#fff4b0";
      ctx.beginPath();
      ctx.arc(x + 0.5, y + 0.5, 0.4, 0, tau);
      ctx.fill();
      continue;
    }
    rect(ctx, "#f6cd3f", x - 1, y, 3, 1);
    rect(ctx, "#f6cd3f", x, y - 1, 1, 3);
    rect(ctx, "#fff4b0", x, y);
  }
  // A pole holds up the end of the flag line.
  polygon(ctx, "#6f5a50", [701, 203, 704, 203, 705, 257, 701, 257]);
  line(ctx, "#a48a74", 702, 203, 702, 255);
  // A door stands by itself at the end of the milpa, open onto somewhere lit.
  // Through it: another valley at dawn, and a path going away.
  const { x: dx, base } = door;
  const top = base - 32;
  const dawn = ctx.createLinearGradient(0, top, 0, base);
  dawn.addColorStop(0, "#8fcac8");
  dawn.addColorStop(0.5, "#ffe7b4");
  dawn.addColorStop(1, "#ffb96c");
  ctx.fillStyle = dawn;
  ctx.fillRect(dx - 7, top, 14, 32);
  oval(ctx, "#fff7dc", dx + 1, top + 13, 3, 3);
  for (const [x, y] of [[dx - 5, top + 3], [dx + 4, top + 6], [dx - 2, top + 8]]) rect(ctx, "#f4fff9", x, y);
  polygon(ctx, "#79aea4", [dx - 7, top + 19, dx - 3, top + 15, dx + 1, top + 18, dx + 5, top + 14, dx + 7, top + 17, dx + 7, top + 21, dx - 7, top + 21]);
  polygon(ctx, "#5e958d", [dx - 7, top + 21, dx + 7, top + 20, dx + 7, base, dx - 7, base]);
  polygon(ctx, "#f2c58a", [dx - 4, base, dx + 4, base, dx + 1, top + 21, dx, top + 21]);
  for (let i = 0; i < 4; i++) rect(ctx, "#d79f6c", dx - 3 + i * 0.4, base - 2 - i * 3, 6 - i * 1.4, 1);
  // The frame, painted, with a fringe of paper flags on the lintel.
  rect(ctx, "#4e3238", dx - 9, top - 1, 3, 33);
  rect(ctx, "#4e3238", dx + 7, top - 1, 3, 33);
  rect(ctx, "#7d5552", dx - 8, top - 1, 1, 33);
  rect(ctx, "#4e3238", dx - 11, top - 5, 23, 4);
  rect(ctx, "#a7735f", dx - 11, top - 5, 23, 1);
  for (let i = 0; i < 10; i++) {
    rect(ctx, ["#e4a05f", "#d37d88", "#62a7a1", "#b097b6"][i % 4], dx - 10 + i * 2.2, top - 1, 2, 3);
  }
  // The painted door has swung out toward the lane.
  polygon(ctx, "#24555d", [dx + 10, top, dx + 19, top - 4, dx + 19, base + 3, dx + 10, base]);
  polygon(ctx, "#2f7077", [dx + 12, top + 2, dx + 17, top, dx + 17, top + 13, dx + 12, top + 14]);
  polygon(ctx, "#2f7077", [dx + 12, top + 17, dx + 17, top + 16, dx + 17, base, dx + 12, base - 1]);
  line(ctx, "#62aaa3", dx + 19, top - 4, dx + 19, base + 2);
  rect(ctx, "#e7bc62", dx + 16, top + 15, 2, 2);
  for (let i = 0; i < 40; i++) {
    const x = dx + rand(-18, 24),
      y = base + rand(-1, 5);
    rect(ctx, i % 2 ? "#ffd98a" : "#f7b35c", x, y, rand(1, 3), 1);
  }
}

export function createVillageMarvels() {
  const warm = glowSprite(9, "255,200,120", 0.8);
  const small = glowSprite(5, "255,226,150", 0.75);
  const cool = glowSprite(5, "170,240,226", 0.7);
  const ember = glowSprite(4, "255,170,80", 0.9);
  const doorGlow = glowSprite(28, "255,206,130", 0.55);
  const prints = [];
  const followers = [0, 1, 2].map((i) => ({ x: 0, y: 0, ready: false, seed: i * 2.4 }));
  let last = 0;

  function footstep(x, far, now) {
    prints.push({ x, y: far ? -1 : 0, born: now });
    if (prints.length > 36) prints.shift();
  }

  // Drawn on the lane, behind the dog.
  function behind(ctx, t, playerX, ground, now) {
    // Petals of cempasúchil glow where the paws touched, then go out.
    for (const print of prints) {
      const age = now - print.born;
      if (age > 4.5) continue;
      const fade = 1 - age / 4.5;
      const y = ground + print.y;
      stamp(ctx, ember, print.x, y, fade * 0.7);
      ctx.globalAlpha = fade;
      rect(ctx, "#f7a23c", print.x - 1, y - 1, 1, 1);
      rect(ctx, "#ffd25a", print.x, y - 1, 1, 1);
      rect(ctx, "#f08a2e", print.x + 1, y, 1, 1);
      ctx.globalAlpha = 1;
    }

    // Tiny yellow flowers falling over the kitchen.
    for (let i = 0; i < many(130); i++) {
      const x0 = 14 + frac(i * 0.618034) * 330;
      const land = 252 + ((i * 37) % 44);
      const speed = 6 + (i % 5) * 1.5;
      const p = frac((t * speed) / (land + 24) + i * 0.371);
      const y = -24 + p * (land + 24);
      const x = x0 + Math.sin(t * 1.4 + i * 1.9) * 3 + p * 7;
      ctx.globalAlpha = p > 0.95 ? (1 - p) / 0.05 : Math.min(1, p * 12);
      if (ctx.canvas.smooth) {
        // A four-petalled flower, tumbling.
        const turn = t * 2 + i, flat = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.3 + i));
        ctx.fillStyle = "#f6cd3f";
        for (let k = 0; k < 4; k++) {
          const a = turn + (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 0.9, y + Math.sin(a) * 0.9 * flat, 0.75, 0.55 * flat, a, 0, tau);
          ctx.fill();
        }
        ctx.fillStyle = "#fff4b0";
        ctx.beginPath();
        ctx.arc(x, y, 0.45, 0, tau);
        ctx.fill();
        continue;
      }
      if (Math.sin(t * 4 + i) > 0) {
        rect(ctx, "#f6cd3f", x - 1, y, 3, 1);
        rect(ctx, "#f6cd3f", x, y - 1, 1, 3);
      } else {
        rect(ctx, "#f6cd3f", x - 1, y - 1, 1, 1);
        rect(ctx, "#f6cd3f", x + 1, y - 1, 1, 1);
        rect(ctx, "#f6cd3f", x - 1, y + 1, 1, 1);
        rect(ctx, "#f6cd3f", x + 1, y + 1, 1, 1);
      }
      rect(ctx, "#fff4b0", x, y);
    }
    ctx.globalAlpha = 1;

    // Lanterns rise out of the maize and are not called back.
    for (let i = 0; i < 9; i++) {
      const p = frac(t / 44 + i * 0.137);
      const x = 826 + i * 26 + (i % 3) * 5 + Math.sin(t * 0.4 + i) * 5 + p * 22;
      const y = 238 - p * 300;
      const alpha = Math.min(1, p * 14) * clamp((0.85 - p) / 0.25, 0, 1);
      const flicker = 0.85 + Math.sin(t * 7 + i * 3) * 0.15;
      stamp(ctx, warm, x + 1, y + 2, alpha * 0.55 * flicker);
      ctx.globalAlpha = alpha;
      if (ctx.canvas.smooth) {
        // A small paper lantern, shrinking with distance.
        const s = 1 - p * 0.6;
        const g = ctx.createRadialGradient(x + 1.5, y + 2, 0.2, x + 1.5, y + 2, 2.4 * s);
        g.addColorStop(0, "#fff3c4");
        g.addColorStop(0.6, "#ffcf7a");
        g.addColorStop(1, "#e8884a");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x + 1.5, y + 2, 1.7 * s, 2.1 * s, 0, 0, tau);
        ctx.fill();
        ctx.globalAlpha = 1;
        continue;
      }
      if (p < 0.5) {
        rect(ctx, "#e8884a", x, y, 3, 1);
        rect(ctx, "#ffcf7a", x, y + 1, 3, 3);
        rect(ctx, "#fff3c4", x + 1, y + 3, 1, 1);
      } else {
        rect(ctx, "#ffcf7a", x, y, 2, 2);
        rect(ctx, "#fff3c4", x, y + 1, 1, 1);
      }
      ctx.globalAlpha = 1;
    }

    // The lone door breathes light; motes wander out of it.
    const breathe = 0.6 + Math.sin(t * 1.6) * 0.12;
    stamp(ctx, doorGlow, door.x, door.base - 14, breathe);
    ctx.globalAlpha = 0.16 * breathe;
    polygon(ctx, "#ffd28c", [door.x - 7, door.base, door.x + 7, door.base, door.x + 26, door.base + 40, door.x - 20, door.base + 40]);
    ctx.globalAlpha = 1;
    for (let k = 0; k < 9; k++) {
      const s = frac(t * 0.11 + k / 9);
      const side = k % 2 ? 1 : -0.7;
      const x = door.x + s * 46 * side + Math.sin(s * 9 + k) * 4;
      const y = door.base - 12 - s * 34 + Math.sin(s * 5 + k) * 3;
      stamp(ctx, small, x, y, Math.sin(Math.PI * s) * 0.8);
      ctx.globalAlpha = Math.sin(Math.PI * s);
      rect(ctx, "#fff6d0", x, y);
      ctx.globalAlpha = 1;
    }

    // Will-o'-the-wisps keep to the gardens and the canal edge.
    for (let i = 0; i < many(34); i++) {
      const bx = 12 + frac(i * 0.7548) * 1056,
        by = 214 + frac(i * 0.5698) * 82;
      const x = bx + Math.sin(t * 0.31 + i) * 12;
      const y = by + Math.sin(t * 0.52 + i * 1.7) * 6;
      const pulse = Math.max(0, Math.sin(t * 1.15 + i * 2.3));
      stamp(ctx, i % 3 ? small : cool, x, y, pulse * 0.75);
      ctx.globalAlpha = 0.3 + pulse * 0.7;
      rect(ctx, i % 3 ? "#fff1b8" : "#d8fff4", x, y);
      ctx.globalAlpha = 1;
    }
  }

  // Yellow butterflies that have decided to follow the dog.
  function front(ctx, t, playerX, facing, ground) {
    const dt = clamp(t - last, 0, 0.05);
    last = t;
    for (const [i, fly] of followers.entries()) {
      const orbit = t * (0.9 + i * 0.23) + fly.seed;
      const tx = playerX + facing * (4 + i * 5) + Math.cos(orbit) * (9 + i * 3);
      const ty = ground - 34 - i * 4 + Math.sin(orbit * 1.6) * 6;
      if (!fly.ready) {
        fly.x = tx;
        fly.y = ty;
        fly.ready = true;
      }
      const k = dt ? 1 - Math.exp(-(1.6 + i * 0.4) * dt) : 1;
      fly.x += (tx - fly.x) * k;
      fly.y += (ty - fly.y) * k;
      const beat = Math.cos(t * 13 + i * 2) > 0.1 ? 3 : 1;
      const x = fly.x,
        y = fly.y;
      if (ctx.canvas.smooth) {
        const open = 0.25 + 0.75 * Math.abs(Math.cos(t * 13 + i * 2));
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(side * open, 1);
          ctx.fillStyle = "#f2b134";
          ctx.beginPath();
          ctx.ellipse(1.7, -1.3, 1.9, 1.5, -0.4, 0, tau);
          ctx.fill();
          ctx.fillStyle = "#ffd84a";
          ctx.beginPath();
          ctx.ellipse(1.5, -1.4, 1.5, 1.15, -0.4, 0, tau);
          ctx.fill();
          ctx.fillStyle = "#fff29a";
          ctx.beginPath();
          ctx.ellipse(1.1, 0.6, 1.1, 0.8, 0.3, 0, tau);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = "#8d5a2c";
        ctx.beginPath();
        ctx.ellipse(x, y, 0.35, 1.3, 0, 0, tau);
        ctx.fill();
        continue;
      }
      rect(ctx, "#8d5a2c", x - 1, y, 2, 2);
      rect(ctx, "#ffd84a", x - beat, y - 2, beat, 3);
      rect(ctx, "#fff29a", x + 1, y - 3, beat, 3);
      rect(ctx, "#f2b134", x + 1, y, 1, 2);
    }
  }

  return { footstep, behind, front };
}

function ease(u) {
  return u * u * (3 - 2 * u);
}

/* --------------------------------------------------------------- canal -- */

function axolotl(ctx, x, y, dir, t, seed) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(dir, 1);
  for (let k = 8; k >= 0; k--) {
    const px = -k * 1.25,
      py = Math.sin(t * 5 + seed - k * 0.9) * 0.7 * (k / 8);
    const r = k === 8 ? 1.3 : 2.1 - k * 0.15;
    ctx.fillStyle = k > 6 ? "#efa9bc" : "#f5c3cf";
    ctx.beginPath();
    ctx.ellipse(px, py, r * (k > 6 ? 0.8 : 1), r * (k > 6 ? 1.6 : 1), 0, 0, tau);
    ctx.fill();
  }
  const kick = Math.sin(t * 5 + seed) * 0.7;
  rect(ctx, "#eeb0c2", -2 - kick, 1.6, 1, 2);
  rect(ctx, "#eeb0c2", -7 + kick, 1.4, 1, 2);
  ctx.fillStyle = "#f8d3dc";
  ctx.beginPath();
  ctx.ellipse(1.8, -0.2, 2.8, 2.2, 0, 0, tau);
  ctx.fill();
  const frill = Math.sin(t * 4 + seed) * 0.5;
  for (const [bx, by, ex, ey] of [[0, -1.2, -1.6, -3.9], [0.6, -1.6, 0.2, -4.4], [1.2, -1.4, 2, -4]]) {
    line(ctx, "#e5578a", bx, by, ex + frill, ey);
    rect(ctx, "#ff9cbd", ex + frill, ey);
  }
  rect(ctx, "#3a2a36", 3, -1, 1, 1);
  rect(ctx, "#d98a9c", 3, 1, 1.4, 0.6);
  ctx.restore();
}

export function createCanalMarvels() {
  const pinkGlow = glowSprite(12, "255,170,205", 0.75);
  const swimmers = [
    { base: 380, depth: 326, speed: 0.05, phase: 0 },
    { base: 600, depth: 340, speed: 0.04, phase: 2 },
    { base: 880, depth: 331, speed: 0.06, phase: 4 },
    { base: 170, depth: 345, speed: 0.045, phase: 1 },
  ].map((s) => ({ ...s, x: s.base, dir: 1 }));
  let last = 0;

  return (ctx, t, playerX, idle) => {
    const dt = clamp(t - last, 0, 0.05);
    last = t;
    // Axolotls drift on their own, and come close when the dog stands still.
    for (const [i, s] of swimmers.entries()) {
      const roam = s.base + 70 * Math.sin(t * s.speed + s.phase);
      const curious = idle > 2 && Math.abs(playerX - roam) < 170;
      const target = curious ? playerX + (i % 2 ? 12 : -12) + i * 3 : roam;
      const before = s.x;
      s.x += (target - s.x) * (1 - Math.exp(-(curious ? 0.7 : 1.5) * dt));
      if (Math.abs(s.x - before) > 0.004) s.dir = Math.sign(s.x - before);
      const y = s.depth + Math.sin(t * 0.8 + s.phase) * 2;
      stamp(ctx, pinkGlow, s.x, y, 0.5 + Math.sin(t * 1.4 + i) * 0.12);
      ctx.globalAlpha = 0.88;
      axolotl(ctx, s.x, y, s.dir, t, s.phase);
      ctx.globalAlpha = 1;
      const bubble = frac(t * 0.3 + i * 0.29);
      if (bubble < 0.5) {
        ctx.globalAlpha = 0.6 * (1 - bubble * 2);
        rect(ctx, "#cfe9ee", s.x + s.dir * 4, y - 3 - bubble * 22, 1, 1);
        ctx.globalAlpha = 1;
      }
    }
  };
}
