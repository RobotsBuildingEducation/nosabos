import { RES, randomSeed, viewW } from "./pixelArt.js";

// The ground nearest the viewer: grass at the road's front edge that is
// drawn after the characters, sways, and parts around the dog as he walks
// through it; and fine grain for baked ground, at the canvas's full detail.

// Tufts along a strip of ground. `colors` are the blades from dark to lit;
// `flowers` (optional) are dotted on some tips. Returns draw(ctx, camera,
// t, playerX, tint), to be called in drawFront (screen space; it
// translates); `tint` maps a color to the time of day's.
export function createTufts(width, seed, { colors, flowers = null, y = 296, spread = 3, count = 170, low = 4, high = 10 }) {
  const rand = randomSeed(seed);
  const tufts = [];
  for (let i = 0; i < count; i++) {
    const x = rand(0, width);
    const blades = [];
    const n = Math.floor(rand(3, 7));
    for (let k = 0; k < n; k++) {
      blades.push({
        dx: (k - n / 2) * rand(0.4, 0.9),
        h: rand(low, high) * (k === Math.floor(n / 2) ? 1.15 : 1),
        lean: rand(-0.35, 0.35),
        color: colors[Math.min(colors.length - 1, Math.floor(rand(0, colors.length)))],
      });
    }
    tufts.push({
      x, y: y + rand(-spread, spread), blades, phase: rand(0, 6.28),
      flower: flowers && rand() < 0.18 ? flowers[Math.floor(rand(0, flowers.length))] : null,
    });
  }
  tufts.sort((a, b) => a.y - b.y);
  const lit = colors[colors.length - 1];
  return (ctx, camera, t, playerX, tint = (c) => c) => {
    const right = camera + viewW(ctx) + 12;
    ctx.save();
    ctx.translate(-camera, 0);
    ctx.lineWidth = 1 / RES + 0.25;
    ctx.lineCap = "round";
    for (const tuft of tufts) {
      if (tuft.x < camera - 12 || tuft.x > right) continue;
      // The dog pushes the blades aside as he passes.
      const near = tuft.x - playerX;
      const push = Math.abs(near) < 9 ? Math.sign(near || 1) * (1 - Math.abs(near) / 9) * 0.9 : 0;
      const wind = Math.sin(t * 1.3 + tuft.phase + tuft.x * 0.04) * 0.18;
      for (const blade of tuft.blades) {
        const bend = blade.lean + wind + push;
        const bx = tuft.x + blade.dx;
        const tipX = bx + Math.sin(bend) * blade.h;
        const tipY = tuft.y - Math.cos(bend) * blade.h;
        ctx.strokeStyle = tint(blade.color);
        ctx.beginPath();
        ctx.moveTo(bx, tuft.y);
        ctx.quadraticCurveTo(bx + Math.sin(bend) * blade.h * 0.3, tuft.y - blade.h * 0.6, tipX, tipY);
        ctx.stroke();
      }
      const top = tuft.blades[Math.floor(tuft.blades.length / 2)];
      const bend = top.lean + Math.sin(t * 1.3 + tuft.phase + tuft.x * 0.04) * 0.18;
      const tx = tuft.x + top.dx + Math.sin(bend) * top.h;
      const ty = tuft.y - Math.cos(bend) * top.h;
      ctx.fillStyle = tint(tuft.flower || lit);
      ctx.fillRect(tx - 0.5, ty - 0.5, tuft.flower ? 1.5 : 0.5, tuft.flower ? 1.5 : 0.5);
    }
    ctx.restore();
  };
}

// Fine grain over baked ground: specks of light and shadow half a game
// pixel wide, so the ground holds up close at the new resolution.
export function fineGrain(ctx, seed, { x0 = 0, x1, y0, y1, light, dark, count = 1400 }) {
  const rand = randomSeed(seed);
  const size = 1 / RES;
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = i % 3 ? dark : light;
    ctx.fillRect(rand(x0, x1), rand(y0, y1), size * (i % 5 === 0 ? 2 : 1), size);
  }
}
