// Ink once, in the layer's own coordinates, before daylight grading. No
// screen readback during play, and no outlines on passing lights or actors.
// Far silhouettes recede into colored ink. Near plants get a heavier keyline.
const styles = {
  far:   { width: 0.8, ink: [27, 20, 53], strength: 0.7, saturation: 1.42 },
  lane:  { width: 1.35, ink: [26, 12, 32], strength: 0.92, saturation: 1.48 },
  front: { width: 1.55, ink: [9, 8, 25], strength: 1, saturation: 1.55 },
};

export function inkScenery(layer, depth) {
  const { width: w, height: h, res } = layer;
  const { width, ink, strength, saturation } = styles[depth];
  const ctx = layer.getContext("2d");
  const image = ctx.getImageData(0, 0, w, h);
  const data = image.data;
  // Keep the original coverage and brightness so the ink can't propagate
  // into the next pixel. Faint glows don't contribute to the silhouette.
  const light = new Uint8Array(w * h);
  const mask = new Uint8Array(w * h);
  // Several parallax layers are mostly air. Mark occupied 32 px tiles
  // with a one-tile margin to skip empty space in the more expensive pass.
  const stride = Math.ceil(w / 32);
  const occupied = new Uint8Array(stride * Math.ceil(h / 32));
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      const k = i * 4;
      if (data[k + 3] < 80) continue;
      occupied[(y >> 5) * stride + (x >> 5)] = 1;
      mask[i] = Math.min(255, (data[k + 3] - 80) * 1.6);
      light[i] = (data[k] * 3 + data[k + 1] * 6 + data[k + 2]) / 10;
    }
  }
  const active = new Uint8Array(occupied.length);
  for (let i = 0; i < occupied.length; i++) {
    if (!occupied[i]) continue;
    for (let offset = -stride; offset <= stride; offset += stride) {
      const at = i + offset;
      if (at >= 0 && at < occupied.length) active.fill(1, Math.max(0, at - 1), at + 2);
    }
  }
  const radius = Math.max(1, Math.round(res * width));
  const diagonal = Math.round(radius * 0.7);
  const fine = Math.max(1, Math.round(res * 0.6));
  for (let y = 0, i = 0; y < h; y++) {
    const up = y >= radius ? radius * w : 0;
    const down = y + radius < h ? radius * w : 0;
    for (let x = 0; x < w; x++, i++) {
      if (!(x & 31) && !active[(y >> 5) * stride + (x >> 5)]) {
        const skip = Math.min(w - x, 32) - 1;
        x += skip;
        i += skip;
        continue;
      }
      const k = i * 4;
      if (data[k + 3] < 255) {
        // Sample the perimeter and the immediate neighbors. Keeping the
        // fractional coverage rounds off both fine stems and large curves.
        if (x < radius || x >= w - radius || !up || !down) continue;
        const a = i - diagonal * w, b = i + diagonal * w;
        let edge = Math.max(
          mask[i - up], mask[i + down], mask[i - radius], mask[i + radius],
          mask[a - diagonal], mask[a + diagonal], mask[b - diagonal], mask[b + diagonal],
          mask[i - 1], mask[i + 1], mask[i - w], mask[i + w],
        );
        // A fine stem can sit between the inner and outer samples at high DPI.
        for (let d = 2; d < radius && edge < 255; d++) {
          edge = Math.max(edge, mask[i - d], mask[i + d], mask[i - d * w], mask[i + d * w]);
        }
        if (!edge) continue;
        const alpha = data[k + 3];
        const behind = edge * strength * (1 - alpha / 255);
        for (let c = 0; c < 3; c++) {
          data[k + c] = (data[k + c] * alpha + ink[c] * behind) / (alpha + behind);
        }
        data[k + 3] = alpha + behind;
        continue;
      }
      // Put interior lines on the darker side of a change of plane. Small
      // differences (such as grain and fine leaf veins) keep their color.
      const l = light[i];
      const bright = Math.max(
        x >= fine ? light[i - fine] : l, x + fine < w ? light[i + fine] : l,
        y >= fine ? light[i - w * fine] : l, y + fine < h ? light[i + w * fine] : l,
      );
      const line = Math.min(1, Math.max(0, (bright - l - 38) / 56)) * strength;
      const value = l < 64 ? l * 0.85 : l < 180 ? 54 + (l - 64) * 1.25 : 199 + (l - 180) * 0.75;
      for (let c = 0; c < 3; c++) {
        const color = value + (data[k + c] - l) * saturation;
        data[k + c] = color + (ink[c] - color) * line;
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  return layer;
}
