import { P, brush } from "./brush";
import { drawItem, itemSize } from "./items";
import { stamp } from "./marks";

// What the question card, the pages and everything round the picture are made
// with: plain elements, a few drawings on them, and one look.
export const make = (tag, className = "", text) => { const e = document.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; if (tag === "button") e.type = "button"; return e; };
// Writing in another language than the rest, running its own way
// Written from the side its language is, whatever word it happens to begin with
export const dirOf = (lang) => (/^(ar|fa|he|ur)\b/.test(lang ?? "") ? "rtl" : "ltr");
export const native = (e, lang) => { e.lang = lang; e.dir = dirOf(lang); return e; };
export const sign = (drawing, size = 96, className = "") => { const c = make("canvas", className); c.setAttribute("aria-hidden", "true"); stamp(c, drawing, size); return c; };
// One of the things that can be picked up, drawn on its own
export function paintPicture(c, item) {
  const { w, h } = itemSize(item), k = 1.9;
  c.width = Math.ceil(w * 100 * k); c.height = Math.ceil(h * 100 * k);
  const ctx = c.getContext("2d");
  ctx.scale(k, k); ctx.translate(w * 50, (h - 0.08) * 100);
  drawItem(brush(ctx, 5, { loose: 0.7, dabs: false }), item);
  return c;
}
export const picture = (item, className = "pic") => paintPicture(make("canvas", className), item);
// Lines nobody can read yet, about as long as what they stand for
export function scrawl(c, length) {
  const w = c.clientWidth || 300, d = Math.min(devicePixelRatio, 2), ctx = c.getContext("2d");
  c.width = w * d; c.height = 34 * d; ctx.scale(d, d);
  const b = brush(ctx, length, { loose: 0.7, dabs: false });
  let x = 4;
  for (let left = length; left > 0 && x < w - 20;) {
    const n = Math.min(left, 3 + Math.floor(b.roll() * 6)), l = Math.min(n * 8, w - 8 - x);
    let p = `M${x} 19`;
    for (let k = 0; k < l; k += 8) p += `Q${x + k + 4} ${k % 16 ? 26 : 9} ${x + k + 8} 18`;
    b.ink(p, 4, { color: P.plumMid, tip: 0.6, again: 0 });
    x += l + 12; left -= n + 1;
  }
}
export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const sideways = () => matchMedia("(max-height: 480px) and (min-width: 560px)").matches;

export const style = (host, css) => { const s = make("style"); s.textContent = css; host.append(s); return s; };
