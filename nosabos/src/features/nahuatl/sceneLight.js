import { band, surface } from "./pixelArt.js";

// Light that falls across a place, baked once and laid over it at an alpha
// that follows the time of day: soft glows and pools of light, rims on
// edges, and cast shadows. (No hard-edged beams: on a narrow screen their
// straight edges read as triangles.)

// A flattened pool of light on the ground.
export function poolSprite(rx, ry, rgb, strength = 0.5) {
  return surface(rx * 2, ry * 2, (ctx) => {
    ctx.save();
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(rx, rx, 0, rx, rx, rx);
    g.addColorStop(0, `rgba(${rgb},${strength})`);
    g.addColorStop(0.45, `rgba(${rgb},${strength * 0.45})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, rx * 2, rx * 2);
    ctx.restore();
  });
}

export function lay(ctx, sprite, x, y, alpha, width = sprite.w ?? sprite.width, height = sprite.h ?? sprite.height) {
  if (alpha <= 0.01) return;
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * Math.min(1, alpha);
  // Shadow bands carry their world-space row, just like layers in blit().
  ctx.drawImage(sprite, Math.round(x), Math.round(y + (sprite.top || 0)), Math.round(width), Math.round(height));
  ctx.globalAlpha = before;
}

// A rim of light on everything a layer has standing against the sky: each
// opaque pixel whose neighbor toward the light (dx, dy) is empty is pushed
// toward `color`, `depth` fine pixels deep. Only game rows `from`–`to` are
// read, and only they are kept (as a band). Works on the layer's real
// (fine) pixels.
export function edgeLight(source, { dx = -1, dy = 0, color = "#ffffff", depth = 1, strength = 0.65, from = 0, to = null } = {}) {
  const res = source.res || 1;
  const w = source.width;
  const h = source.height;
  const data = source.getContext("2d").getImageData(0, 0, w, h).data;
  const n = parseInt(color.slice(1, 7), 16);
  const light = [n >> 16, (n >> 8) & 255, n & 255];
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 120;
  // Rows of the source (fine pixels) that are read and kept; `from`/`to`
  // are map rows, and the source may itself be a band starting lower.
  const top0 = source.top || 0;
  const first = Math.max(0, Math.round((from - top0) * res));
  const last = Math.min(h, Math.round(((to ?? top0 + (source.h ?? h / res)) - top0) * res));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = Math.max(1, last - first);
  canvas.w = source.w ?? w;
  canvas.h = canvas.height / res;
  canvas.res = res;
  canvas.top = top0 + first / res;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(w, canvas.height);
  const out = image.data;
  for (let y = first; y < last; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue;
      let k = 1;
      while (k <= depth && solid(x + dx * k, y + dy * k)) k++;
      if (k > depth) continue;
      const i = (y * w + x) * 4;
      const o = ((y - first) * w + x) * 4;
      const fade = strength * (1 - (k - 1) / (depth + 1));
      out[o] = data[i] + (light[0] - data[i]) * fade;
      out[o + 1] = data[i + 1] + (light[1] - data[i + 1]) * fade;
      out[o + 2] = data[i + 2] + (light[2] - data[i + 2]) * fade;
      out[o + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

// Shadows thrown across the ground by things standing on it, for a sun low
// on one side: each caster is [x, baseY, height, width]; `reach` is how far
// a shadow runs per pixel of height (sideways `lean`, toward the viewer
// `drop`).
export function shadowLayer(width, height, casters, { lean = 0.9, drop = 0.16, color = "rgba(40,24,40,0.34)" } = {}) {
  // Soft shapes on the ground: a strip of the map, at plain resolution.
  const top = Math.min(...casters.map(([, base]) => base)) - 4;
  const bottom = Math.min(height, Math.max(...casters.map(([, base, tall]) => base + tall * drop + 8)));
  return band(width, top, bottom, (ctx) => {
    ctx.fillStyle = color;
    for (const [x, base, tall, wide] of casters) {
      const sx = tall * lean;
      const sy = tall * drop;
      ctx.beginPath();
      ctx.moveTo(x - wide / 2, base);
      ctx.lineTo(x + wide / 2, base);
      ctx.lineTo(x + wide / 2 + sx, base + sy);
      ctx.quadraticCurveTo(x + sx, base + sy + wide * 0.25, x - wide / 2 + sx, base + sy);
      ctx.closePath();
      ctx.fill();
    }
  }, 1);
}
