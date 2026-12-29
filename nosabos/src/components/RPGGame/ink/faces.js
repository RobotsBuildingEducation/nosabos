import { INK } from "./pen.js";

const WHITE = "#ffffff";

// One big anime eye, drawn for the right side of a face; `side` mirrors the
// lashes but never the glints. lid: 0 wide open, 1 half asleep.
export function eye(k, x, y, side, look, { iris, blink = 0, happy = false, wide = 1, tall = 1, lid = 0, glance = 0 }) {
  const { ctx, at, dot, fill, flick, clip, ellipse } = k;
  at(x, y, 0, () => {
    if (happy) {
      flick([-2.05, 0.95, 0, -2.75, 2.15, 0.7], 1.05, INK, 0.5);
      flick([1.7, 0.1, 2.5, 0, 2.95, -0.75], 0.55, INK, 0.1);
      return;
    }
    if (blink > 0.55) {
      flick([-1.95, 0.15, 0, 1.75, 2.1, 0], 0.95, INK, 0.55);
      flick([1.5, 0.6, 2.2, 0.9, 2.75, 0.75], 0.45, INK, 0.1);
      return;
    }
    const open = tall * (1 - blink * 0.7);
    const white = new Path2D("M-1.85 -.7 C-1.6 -2.5 -.4 -2.75 .55 -2.6 C1.9 -2.35 2.15 -.9 2 .5 C1.8 2 .8 2.45 -.1 2.4 C-1.3 2.3 -2.05 1 -1.85 -.7Z");
    ctx.save();
    ctx.scale(1, open);
    fill(white, "#fffafa");
    clip(white, () => {
      fill("M-3 -3H3V-1.25Q0 -1.9 -3 -.9Z", "#c9b9dc");
      const px = 0.12 + glance * 0.6 * side;
      dot(px, 0.05, 1.55, 2.4, iris[0]);
      clip(ellipse(px, 0.05, 1.55, 2.4), () => {
        dot(px, 1.75, 1.75, 1.75, iris[1]);
        dot(px, 2.25, 1.15, 1.05, iris[2]);
        dot(px, -0.05, 0.72, 1.15, iris[0]);
      });
      if (lid) fill(`M-3 -4H3V${-2.1 + lid * 1.7}Q0 ${-2.6 + lid * 1.9} -3 ${-1.7 + lid * 1.7}Z`, look.lid);
    });
    ctx.restore();
    const top = -2.75 * open + lid * 1.45;
    flick([-2.25, top * 0.3, -0.9, top * 1.42, 2.5, top * 0.42], 1.35, INK, 0.6);
    flick([1.5, top * 0.62, 2.55, top * 0.36, 3.05, top * 0.66], 0.62, INK, 0.15);
    flick([1.95, 0.7 * open, 1.75, 1.95 * open, 0.55, 2.3 * open], 0.34, INK, 0.3);
    if (!lid) flick([-1.3, top * 1.32, 0.2, top * 1.62, 1.9, top * 1.12], 0.28, look.line, 0.5);
  }, side * wide, 1);
  if (happy || blink > 0.55) return;
  const s = k.sun;
  const gx = x + glance * 0.6 * wide;
  dot(gx - 0.5 * s * wide, y - 0.85 * tall + lid * 0.95, 0.62 * wide, 0.78 * (1 - lid * 0.35), WHITE);
  dot(gx + 0.62 * s * wide, y + 0.85 * tall, 0.3 * wide, 0.34, WHITE);
}

export function brow(k, x, y, side, tilt, color = INK) {
  k.at(x, y, 0, () => k.flick([-1.5, 0.35 + tilt * 0.5, 0.2, -0.75, 1.6, 0.1 - tilt * 0.4], 0.5, color, 0.45), side, 1);
}

// Blush with the two pen marks from the stickers.
export function blush(k, x, y, color, marks = true, wide = 1) {
  k.dot(x, y, 1.75 * wide, 0.95, color);
  if (!marks) return;
  for (const dx of [-0.42, 0.42]) k.flick([x + dx * wide + 0.2, y - 0.6, x + dx * wide, y, x + dx * wide - 0.22, y + 0.55], 0.32, INK, 0.5);
}

// open 0 is a small smile. fang adds the one sharp tooth.
export function mouth(k, x, y, open, { wide = 1, fang = false, tongue = "#ff8d86" } = {}) {
  const { flick, fill, clip, outline, dot, at } = k;
  at(x, y, 0, () => {
    if (open < 0.14) {
      flick([-1.35, -0.25, 0, 1.15, 1.35, -0.3], 0.5, INK, 0.5);
      if (fang) fill("M.55 .12 L1.05 1 L1.3 -.12Z", WHITE);
      return;
    }
    const h = 0.7 + open * 2.35;
    const w = 1.15 + open * 0.75;
    const lips = new Path2D(`M${-w} -.5 Q0 -.05 ${w} -.6 Q${w * 1.05} ${h * 0.62} .1 ${h} Q${-w * 1.05} ${h * 0.7} ${-w} -.5Z`);
    outline(lips, 0.34);
    fill(lips, "#8d2140");
    clip(lips, () => {
      dot(0.15, h * 1.02, w * 0.85, h * 0.5, tongue);
      fill(`M${-w} -.9H${w}V.05Q0 .45 ${-w} .05Z`, WHITE);
      if (fang) fill(`M${w * 0.3} 0 L${w * 0.6} 1.2 L${w * 0.92} -.1Z`, WHITE);
    });
  }, wide, 1);
}

// Sticker marks beside a head: little pen strokes that pop out and settle.
export function cheer(k, x, y, side, amount, beat) {
  if (amount < 0.05) return;
  const pop = amount * (0.9 + 0.12 * Math.sin(beat * 1.3));
  k.at(x, y, 0, () => {
    k.flick([0, 0, 1.5, -0.6, 3.1, -1.8], 0.72, INK, 0.35);
    k.flick([-0.3, -1.9, 0.6, -2.9, 1.3, -4.5], 0.66, INK, 0.35);
    k.flick([0.3, 1.7, 1.7, 1.7, 3.3, 1.2], 0.6, INK, 0.35);
  }, side * pop, pop);
}

export function sparkle(k, x, y, r, color = "#ffd34f") {
  if (r < 0.05) return;
  k.cel(`M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r * 0.72} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r * 0.72} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z`, ["#fff6c4", color, color], { w: 0.34 });
}
