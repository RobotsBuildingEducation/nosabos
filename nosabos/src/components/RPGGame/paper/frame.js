import { P, brush } from "./brush";

// Puts a cut-paper panel with a brushed edge behind any element. `trim` draws
// whatever else is on that paper, given its width and height, and `over`
// whatever is stuck on top of it. `cut` gives it another outline than a sheet
// with round corners: the whole shape, and then each stroke along its edge.
export function paperFrame(el, { fill = P.cream, line = 5, seed = 3, shadow = true, trim = null, over = null, cut = null } = {}) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:-10px;z-index:-1;pointer-events:none";
  canvas.setAttribute("aria-hidden", "true");
  el.style.isolation = "isolate";
  if (getComputedStyle(el).position === "static") el.style.position = "relative";
  el.prepend(canvas);
  let color = fill, was = "";
  const draw = () => {
    const w = el.offsetWidth, h = el.offsetHeight, key = `${w} ${h} ${color}`;
    if (!w || key === was) return;
    was = key;
    const d = Math.min(devicePixelRatio, 2);
    canvas.width = (w + 20) * d; canvas.height = (h + 20) * d;
    canvas.style.width = `${w + 20}px`; canvas.style.height = `${h + 20}px`;
    const ctx = canvas.getContext("2d");
    ctx.scale(d, d); ctx.translate(10, 10);
    const b = brush(ctx, seed, { loose: 0.7, dabs: false });
    const r = Math.min(16, h / 3);
    const [other, ...edges] = cut?.(w, h) ?? [];
    const shape = other ?? `M${r} 1C${w * 0.4} -2 ${w * 0.7} 2 ${w - r} 0C${w - 3} 0 ${w} 4 ${w} ${r}C${w + 2} ${h * 0.4} ${w - 1} ${h * 0.7} ${w} ${h - r}C${w} ${h - 3} ${w - 4} ${h} ${w - r} ${h}C${w * 0.6} ${h + 2} ${w * 0.3} ${h - 1} ${r} ${h}C4 ${h} 0 ${h - 4} 0 ${h - r}C-2 ${h * 0.6} 1 ${h * 0.3} 0 ${r}C0 4 4 1 ${r} 1Z`;
    if (shadow) b.at(4, 6, 0, () => b.fill(shape, "#4b325533"));
    b.fill(shape, color);
    if (trim) b.within(shape, () => trim(b, w, h));
    if (other) { for (const d of edges) b.ink(d, line, { from: 0.01, to: 0.01 }); over?.(b, w, h); return; }
    // Two strokes that nearly meet, the way a hand closes a box
    b.ink(`M${r * 1.6} 1C${w * 0.4} -2 ${w * 0.7} 2 ${w - r} 0C${w - 3} 0 ${w} 4 ${w} ${r}C${w + 2} ${h * 0.4} ${w - 1} ${h * 0.7} ${w} ${h - r}C${w} ${h - 3} ${w - 4} ${h} ${w - r * 1.4} ${h}`, line, { from: 0.03, to: 0.03 });
    b.ink(`M${w - r * 2} ${h}C${w * 0.6} ${h + 2} ${w * 0.3} ${h - 1} ${r} ${h}C4 ${h} 0 ${h - 4} 0 ${h - r}C-2 ${h * 0.6} 1 ${h * 0.3} 0 ${r}C0 4 4 1 ${r * 1.2} 1`, line, { from: 0.03, to: 0.03 });
    over?.(b, w, h);
  };
  const watch = new ResizeObserver(draw);
  watch.observe(el);
  draw();
  return { tint: (c) => { color = c; draw(); }, stop: () => { watch.disconnect(); canvas.remove(); } };
}
