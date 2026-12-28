import { P } from "../brush";
import { clump, flower } from "../cards";

// Things found in more than one place. Origin is the middle of the foot, y goes
// up as it gets smaller, a hundred to a unit.
export const PAINT = [P.coral, P.mustard, P.leafDeep, P.deep, P.plumMid, P.pink, P.cream, P.red, P.blue];
const quiet = { streaks: false };
export const rect = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
// Colour, then the line round it
export function cut(b, d, color, w = 5.4, o) { b.fill(d, color, quiet); b.ink(d.replace(/Z/g, ""), w, { tip: 0.45, ...o }); const [x, y] = d.match(/-?[\d.]+/g); const z = d.replace(/Z/g, "").trim().match(/-?[\d.]+/g).slice(-2); if (/[LC]/.test(d) && d.includes("Z") && !/[HV][^LC]*$/.test(d.replace("Z", ""))) b.ink(`M${z[0]} ${z[1]}L${x} ${y}`, w, { tip: 0.45 }); }
export function slab(b, x, y, w, h, color, line = 5.2) { b.fill(rect(x, y, w, h), color, quiet); if (line) b.ink(`M${x - 2} ${y}H${x + w}M${x + w} ${y - 1}V${y + h + 1}M${x + w + 1} ${y + h}H${x}M${x} ${y + h + 1}V${y - 1}`, line, { tip: 0.45 }); }
export const oval = (x, y, rx, ry = rx) => { const k = 0.552; return `M${x} ${y - ry}C${x + rx * k} ${y - ry} ${x + rx} ${y - ry * k} ${x + rx} ${y}C${x + rx} ${y + ry * k} ${x + rx * k} ${y + ry} ${x} ${y + ry}C${x - rx * k} ${y + ry} ${x - rx} ${y + ry * k} ${x - rx} ${y}C${x - rx} ${y - ry * k} ${x - rx * k} ${y - ry} ${x} ${y - ry}`; };
export function disc(b, x, y, rx, ry, color, w = 5) { b.dot(x, y, rx, ry, color); if (w) b.ink(oval(x, y, rx, ry), w, { tip: 0.4, from: 0.04, to: 0.06 }); }

// ── Floors ── `area` as [x0, x1, z0, z1] in world units
export function boards(b, [x0, x1, z0, z1], { wide = 0.62, dark = "#c78a66", light = "#d99f77", along = false } = {}) {
  const [a0, a1, c0, c1] = (along ? [z0, z1, x0, x1] : [x0, x1, z0, z1]).map((n) => n * 100), w = wide * 100, at = (u, v) => (along ? `${v} ${u}` : `${u} ${v}`);
  let ink = "";
  for (let c = c0, i = 0; c < c1; c += w, i++) {
    for (let a = a0 - ((i * 137) % 260), k = 0; a < a1; a += 260 + ((i * 31 + k * 53) % 90), k++) {
      if ((i * 3 + k * 5) % 4 === 0) b.fill(`M${at(Math.max(a0, a), c)}L${at(Math.min(a1, a + 250), c)}L${at(Math.min(a1, a + 250), c + w)}L${at(Math.max(a0, a), c + w)}Z`, (i + k) % 3 ? light : dark, quiet);
      if (a > a0) ink += `M${at(a, c + 4)}L${at(a + 1, c + w - 6)}`;
      if ((i + k) % 3 === 0) b.ink(`M${at(a + 60, c + w * 0.4)}L${at(a + 130, c + w * 0.46)}`, 3.4, { tip: 0.2, again: 0, color: dark });
    }
    ink += `M${at(a0, c)}L${at(a1, c + 3)}`;
  }
  b.ink(ink, 4.2, { tip: 0.5, again: 0.1, color: "#7d4d45" });
}
export function tiles(b, [x0, x1, z0, z1], { size = 1, color, diagonal = false, line = "#a98fa6", w = 3.6 } = {}) {
  const s = size * 100, [a0, a1, c0, c1] = [x0, x1, z0, z1].map((n) => n * 100);
  if (diagonal) {
    const h = s * 0.7071;
    for (let y = c0; y < c1 + h; y += h * 2) for (let x = a0; x < a1 + h; x += h * 2) b.fill(`M${x} ${y - h}L${x + h} ${y}L${x} ${y + h}L${x - h} ${y}Z`, color, quiet);
    let d = "";
    for (let k = a0 - (c1 - c0); k < a1; k += h * 2) d += `M${k + h} ${c0}L${k + h + c1 - c0} ${c1}M${k + h + c1 - c0} ${c0}L${k + h} ${c1}`;
    b.ink(d, w, { tip: 0.6, again: 0, color: line });
  } else {
    for (let j = 0, y = c0; y < c1; y += s, j++) for (let x = a0 + (j % 2 ? s : 0); x < a1; x += s * 2) b.fill(rect(x, y, s, s), color, quiet);
    let d = "";
    for (let x = a0 + s; x < a1; x += s) d += `M${x} ${c0}V${c1}`;
    for (let y = c0 + s; y < c1; y += s) d += `M${a0} ${y}H${a1}`;
    b.ink(d, w, { tip: 0.6, again: 0, color: line });
  }
}
export function rug(b, w, d, tone, trim = P.cream) {
  const [x, y] = [w * 50 - 12, d * 50 - 8];
  cut(b, `M${-x} ${-y}L${x} ${-y + 4}L${x - 3} ${y}L${-x + 4} ${y - 3}Z`, tone, 6);
  b.ink(`M${-x + 20} ${-y + 20}L${x - 22} ${-y + 23}L${x - 24} ${y - 21}L${-x + 23} ${y - 22}Z`, 7, { color: trim, tip: 0.8 });
  for (let i = -y + 10; i < y - 6; i += 15) b.ink(`M${-x} ${i}h-13M${x - 2} ${i}h13`, 4, { tip: 0.4, again: 0 });
}
export function roundRug(b, r, squash, tones) {
  tones.forEach((c, i) => { const k = 1 - i * 0.24; b.dot(0, 0, r * k, r * squash * k, c); b.ink(oval(0, 0, r * k, r * squash * k), i ? 4 : 6, { tip: 0.5 }); });
}

// ── Walls ── drawn from their bottom left corner
export function wainscot(b, len, h, tone, { rail = P.cream, gap = 46 } = {}) {
  b.fill(rect(0, -h, len, h), tone);
  let d = "";
  for (let x = gap * 0.6; x < len; x += gap + ((x * 7) % 9)) d += `M${x} ${-h + 16}L${x + 1} -22`;
  b.ink(d, 3.6, { tip: 0.4, again: 0 });
  b.fill(rect(0, -h - 8, len, 18), rail, quiet); b.fill(rect(0, -18, len, 18), rail, quiet);
  b.ink(`M0 ${-h - 9}H${len}M0 ${-h + 11}H${len}M0 -19H${len}`, 4.8, { tip: 0.6 });
}
export const trim = (b, len, h, tone = P.stone, deep = 22) => { b.fill(rect(0, -h, len, deep), tone, quiet); b.ink(`M0 ${-h + deep + 1}H${len}`, 5, { tip: 0.6 }); };
// The frame round a hole cut with [from, to, low, high]
export function frame(b, [u0, u1, y0, y1], { color = P.cream, bars = [1, 1], arch = 0, sill = true, glint = true } = {}) {
  const [l, r, lo, hi] = [u0, u1, y0, y1].map((n) => n * 100), w = r - l, h = hi - lo, k = arch ? w * 0.5 * arch : 0;
  const edge = k ? `M${l} ${-lo}V${-hi + k}C${l} ${-hi + k * 0.42} ${l + w * 0.22} ${-hi} ${l + w / 2} ${-hi}C${r - w * 0.22} ${-hi} ${r} ${-hi + k * 0.42} ${r} ${-hi + k}V${-lo}` : `M${l} ${-lo}V${-hi}H${r}V${-lo}`;
  const even = { tip: 1, from: 0, to: 0, again: 0 };
  b.ink(edge, 24, { ...even, rough: 0.2 }); b.ink(edge, 15, { ...even, rough: 0.2, color });
  let d = "";
  for (let i = 1; i <= bars[0]; i++) d += `M${l + (w * i) / (bars[0] + 1)} ${-lo}V${-hi + (k ? k * 0.12 : 0)}`;
  for (let i = 1; i <= bars[1]; i++) d += `M${l} ${-lo - (h * i) / (bars[1] + 1)}H${r}`;
  if (d) { b.ink(d, 13, even); b.ink(d, 6, { ...even, color }); }
  if (glint) b.ink(`M${l + w * 0.14} ${-lo - h * 0.62}L${l + w * 0.3} ${-lo - h * 0.86}M${l + w * 0.17} ${-lo - h * 0.46}L${l + w * 0.38} ${-lo - h * 0.78}`, 7, { color: P.cream, tip: 0.3, again: 0 });
  if (sill) { b.fill(rect(l - 18, -lo - 4, w + 36, 18), color, quiet); b.ink(`M${l - 20} ${-lo - 5}H${r + 19}V${-lo + 14}H${l - 18}V${-lo - 5}`, 5, { tip: 0.5 }); }
}
export function picture(b, x, y, w, h, tone, scene) {
  slab(b, x, y, w, h, tone); b.fill(rect(x + 9, y + 9, w - 18, h - 18), P.cream, quiet);
  scene?.(b, x + 9, y + 9, w - 18, h - 18);
  b.ink(rect(x + 9, y + 9, w - 18, h - 18), 3.4, { tip: 0.5 });
}
export const SCENES = [
  (b, x, y, w, h) => { b.fill(rect(x, y, w, h), P.pale, quiet); b.fill(`M${x} ${y + h * 0.7}L${x + w * 0.35} ${y + h * 0.3}L${x + w * 0.6} ${y + h * 0.6}L${x + w * 0.8} ${y + h * 0.42}L${x + w} ${y + h * 0.7}V${y + h}H${x}Z`, P.leafDeep, quiet); b.dot(x + w * 0.76, y + h * 0.22, h * 0.1, h * 0.1, P.mustard); },
  (b, x, y, w, h) => { b.fill(rect(x, y, w, h), "#f6d79d", quiet); b.dot(x + w * 0.5, y + h * 0.62, h * 0.24, h * 0.22, P.red); b.ink(`M${x + w * 0.5} ${y + h * 0.4}l${h * 0.07} ${-h * 0.12}`, 4); },
  (b, x, y, w, h) => { b.fill(rect(x, y, w, h), P.plumMid, quiet); b.dot(x + w * 0.5, y + h * 0.5, h * 0.28, h * 0.28, P.cream); b.dot(x + w * 0.62, y + h * 0.42, h * 0.24, h * 0.24, P.plumMid); },
  (b, x, y, w, h) => { b.fill(rect(x, y + h * 0.55, w, h * 0.45), P.water, quiet); b.fill(`M${x + w * 0.25} ${y + h * 0.6}H${x + w * 0.75}L${x + w * 0.64} ${y + h * 0.78}H${x + w * 0.34}Z`, P.red, quiet); b.fill(`M${x + w * 0.5} ${y + h * 0.16}L${x + w * 0.74} ${y + h * 0.54}H${x + w * 0.5}Z`, P.pink, quiet); },
];
export function books(b, x0, x1, y, tall, seed = 1) {
  let x = x0, d = "", i = seed;
  for (; x < x1 - 8; i++) {
    const w = 9 + ((i * 7) % 10), h = tall * (0.62 + ((i * 37) % 34) / 100), gone = i % 11 === 5;
    if (gone) { x += w * 1.6; continue; }
    const e = Math.min(x1, x + w);
    b.fill(rect(x, y - h, e - x, h), PAINT[(i * 4 + (i >> 2)) % PAINT.length], quiet);
    d += `M${x} ${y}V${y - h}H${e}V${y}`;
    if (i % 3 === 0) b.ink(`M${x + 2} ${y - h * 0.72}H${e - 2}`, 3, { color: P.cream, tip: 1, again: 0 });
    x = e + 0.5;
  }
  b.ink(d, 3.6, { tip: 0.6, again: 0 });
}
// Jars, cups, bottles: whatever stands on a shelf in a row
export function jars(b, x0, x1, y, tall, seed = 1, kinds = 3) {
  for (let x = x0 + 14, i = seed; x < x1 - 8; i++) {
    const w = 11 + ((i * 5) % 8), h = tall * (0.5 + ((i * 29) % 40) / 100), c = PAINT[(i * 5) % PAINT.length], k = i % kinds;
    if (k === 0) { cut(b, `M${x - w} ${y}V${y - h * 0.7}L${x - w * 0.6} ${y - h * 0.8}H${x + w * 0.6}L${x + w} ${y - h * 0.7}V${y}Z`, c, 3.8); slab(b, x - w * 0.66, y - h, w * 1.3, h * 0.2, P.woodDeep, 3.4); }
    else if (k === 1) cut(b, `M${x - w * 0.7} ${y}V${y - h * 0.62}L${x - w * 0.26} ${y - h * 0.8}V${y - h * 1.1}H${x + w * 0.26}V${y - h * 0.8}L${x + w * 0.7} ${y - h * 0.62}V${y}Z`, c, 3.8);
    else { cut(b, `M${x - w} ${y - h * 0.62}H${x + w}L${x + w * 0.7} ${y}H${x - w * 0.7}Z`, c, 3.8); b.ink(`M${x + w} ${y - h * 0.5}c10 0 10 ${h * 0.3} -3 ${h * 0.32}`, 3.6, { again: 0 }); }
    x += w * 2 + 9;
  }
}
export function dial(b, x, y, r, tone = P.plum, [h, m] = [2.1, 0.4]) {
  disc(b, x, y, r, r * 0.98, tone, 5); b.dot(x, y, r * 0.8, r * 0.78, P.cream);
  b.ink(`M${x} ${y}L${x + Math.sin(h) * r * 0.42} ${y - Math.cos(h) * r * 0.42}M${x} ${y}L${x + Math.sin(m) * r * 0.62} ${y - Math.cos(m) * r * 0.62}`, r * 0.13, { tip: 0.6, again: 0 });
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; b.ink(`M${x + Math.cos(a) * r * 0.66} ${y + Math.sin(a) * r * 0.66}L${x + Math.cos(a) * r * 0.74} ${y + Math.sin(a) * r * 0.74}`, r * 0.09, { tip: 1, again: 0 }); }
}

// ── Furniture ──
export function roundTable(b, tone = P.cream, r = 62) {
  b.ink("M0 -92V-6", 13); b.ink("M0 -92V-6", 5, { color: P.woodDeep, tip: 1 });
  cut(b, "M-32 0C-26 -14 26 -14 32 0Z", P.plum);
  b.dot(0, -90, r, 17, P.woodDeep); b.dot(0, -97, r, 17, tone);
  b.ink(`M${-r} -96C${-r + 6} -119 ${r - 6} -119 ${r} -96C${r - 4} -74 ${-r + 4} -74 ${-r} -96M${-r} -92C${-r + 6} -66 ${r - 6} -66 ${r} -92`, 5, { tip: 0.45 });
}
export function cup(b, x, y, tone = P.coral, k = 1) {
  b.dot(x, y, 17 * k, 5 * k, P.cream); b.ink(oval(x, y, 17 * k, 5 * k), 3, { again: 0 });
  cut(b, `M${x - 11 * k} ${y - 17 * k}H${x + 11 * k}L${x + 7 * k} ${y}H${x - 7 * k}Z`, tone, 3.6); b.ink(`M${x + 11 * k} ${y - 14 * k}c9 0 8 9 -3 10`, 3.4, { again: 0 });
}
export function steam(b, x, y) { b.ink(`M${x} ${y}c-8 -10 8 -16 0 -28M${x + 11} ${y + 3}c-7 -9 7 -14 1 -24`, 3.6, { color: P.stoneDeep, tip: 0.2, again: 0 }); }
// Seen from the side, facing right; flip it with a negative scale
export function chair(b, tone = P.coral) {
  b.ink("M-26 -58L-33 -2M24 -56L30 -2M-14 -56L-12 -8M14 -56L16 -8", 8, { tip: 0.7, again: 0 });
  cut(b, "M-26 -62L-40 -142L-28 -146L-13 -64Z", P.wood);
  b.ink("M-32 -112L-22 -112M-34 -128L-25 -128", 4);
  cut(b, "M-32 -66C-10 -76 18 -74 33 -64L30 -54H-28Z", tone);
}
export function stool(b, tone = P.mustard) {
  b.ink("M-18 -70L-26 -2M18 -70L26 -2M-22 -32H22", 7, { tip: 0.7, again: 0 });
  cut(b, "M-30 -76C-24 -88 24 -88 30 -76C24 -64 -24 -64 -30 -76Z", tone);
}
export function armchair(b, tone, dark) {
  b.ink("M-62 -14L-66 0M62 -14L66 0", 9);
  cut(b, "M-56 -30C-70 -120 -58 -166 0 -168C58 -166 70 -120 56 -30Z", tone, 6);
  b.ink("M-24 -134l3 3M22 -136l3 3M-1 -116l3 3M-24 -98l3 3M22 -99l3 3", 6, { tip: 1, again: 0 });
  cut(b, "M-50 -70C-30 -84 30 -84 50 -70L46 -38H-46Z", tone, 5);
  cut(b, "M-52 -44H52L50 -10H-50Z", dark, 5);
  for (const s of [-1, 1]) cut(b, `M${s * 84} -12L${s * 88} -80C${s * 88} -106 ${s * 50} -106 ${s * 50} -80L${s * 52} -12Z`, s > 0 ? dark : tone, 5.6);
}
export function sofa(b, tone, dark) {
  b.ink("M-140 -14L-146 0M140 -14L146 0", 9);
  cut(b, "M-140 -30C-146 -120 -138 -146 -112 -148L112 -150C138 -146 146 -120 140 -30Z", tone, 6);
  b.ink("M-2 -146L0 -84", 5);
  for (const s of [-1, 1]) cut(b, `M${s * 4} -84C${s * 40} -92 ${s * 90} -90 ${s * 122} -82L${s * 122} -44H${s * 3}Z`, tone, 5);
  cut(b, "M-128 -46H128L126 -10H-126Z", dark, 5);
  for (const s of [-1, 1]) cut(b, `M${s * 162} -12L${s * 166} -78C${s * 166} -106 ${s * 122} -106 ${s * 122} -78L${s * 124} -12Z`, s > 0 ? dark : tone, 5.6);
}
export function cushion(b, x, y, r, tone, k = 34) { b.at(x, y, r, () => { cut(b, `M${-k} ${-k * 0.8}C${-k * 0.3} ${-k * 0.62} ${k * 0.3} ${-k * 0.62} ${k} ${-k * 0.86}C${k * 0.84} ${-k * 0.2} ${k * 0.84} ${k * 0.3} ${k} ${k * 0.8}C${k * 0.3} ${k * 0.66} ${-k * 0.3} ${k * 0.66} ${-k * 0.96} ${k * 0.8}C${-k * 0.84} ${k * 0.2} ${-k * 0.84} ${-k * 0.2} ${-k} ${-k * 0.8}Z`, tone, 5); }); }
// A shade over a bulb. Hangs from its top, at y -58
export function pendant(b, tone, dark) {
  b.dot(0, 0, 13, 13, P.mustard); b.ink("M-13 2C-10 17 10 17 13 2", 4.4, { again: 0 });
  b.fill("M-46 0C-42 -34 -20 -50 0 -50C20 -50 42 -34 46 0Z", tone, quiet); b.fill("M14 -47C32 -40 43 -26 46 0H22C24 -20 20 -36 14 -47Z", dark, quiet);
  b.ink("M-47 1C-42 -35 -20 -51 0 -51C20 -51 42 -35 47 1M-49 1H49M-7 -50V-60H7V-50", 5.4, { tip: 0.45 });
}
export function standLamp(b, tone = P.mustard) {
  b.ink("M0 -200V-8M-24 -2H24", 9, { tip: 0.8 }); b.ink("M0 -196V-10", 3.4, { color: P.stoneDeep, tip: 1, again: 0 });
  cut(b, "M-24 -262H24L44 -196H-44Z", tone, 5.6); b.fill("M10 -260H24L43 -198H16Z", "#dfa64a", quiet); b.ink("M26 -194V-160", 3, { again: 0 });
}
const frond = (b, r, l, tone, y) => b.at(0, y, r, () => {
  const d = `M0 0C-16 ${-l * 0.4} -10 ${-l * 0.8} 26 ${-l}C38 ${-l * 0.72} 26 ${-l * 0.3} 0 0Z`;
  b.fill(d, tone, quiet); b.ink(d.replace("Z", ""), 5, { tip: 0.35 });
  for (let i = 1; i < 5; i++) b.ink(`M${3 + i * 2} ${-l * i * 0.19}l-13 ${-l * 0.09}M${4 + i * 2.6} ${-l * i * 0.19}l18 ${-l * 0.06}`, 3.4, { tip: 0.3, again: 0 });
});
export function palm(b, tone = P.coral) {
  for (const [r, l, c, y] of [[-1.25, 118, P.leafDark, -74], [1.05, 122, P.leafDark, -74], [-0.75, 160, P.leafDeep, -70], [0.55, 164, P.leafDeep, -70], [-0.25, 186, P.leaf, -68], [0.12, 178, P.leafDeep, -68]]) frond(b, r, l, c, y);
  cut(b, "M-36 -78H36L27 0H-27Z", tone, 6); b.fill("M12 -76H34L26 -2H8Z", "#0000001a", quiet); b.ink("M-40 -78H40M-34 -62H34", 6);
}
export function planter(b, w, tone, blooms = [P.pink, P.cream, P.mustard]) {
  for (let x = -w / 2 + 22, i = 0; x < w / 2 - 10; x += 34, i++) { clump(b, x, -58 - (i % 2) * 8, 25, i % 2 ? [P.leaf, P.leafDeep] : [P.leafDeep, P.leafDark], i); if (i % 3 !== 1) flower(b, x + 4, -74 - (i % 2) * 8, blooms[i % blooms.length], 10); }
  cut(b, `M${-w / 2} -44H${w / 2}L${w / 2 - 6} 0H${-w / 2 + 6}Z`, tone, 5.6);
}
export function parcel(b, w, h, tone = "#d9a877", mark) {
  slab(b, -w / 2, -h, w, h, tone, 5.6); b.fill(rect(-9, -h, 18, h * 0.42), P.cream, quiet); b.ink(`M-9 ${-h}V${-h * 0.58}H9V${-h}`, 3.6, { tip: 0.5, again: 0 });
  mark?.(b);
}
export function cases(b) {
  slab(b, -56, -48, 112, 46, P.coral); b.ink("M-34 -48V-3M34 -48V-3M-12 -48C-12 -58 12 -58 12 -48", 5);
  slab(b, -40, -88, 86, 38, P.deep); b.fill(rect(-40, -74, 86, 10), P.blue, quiet); b.ink("M-10 -88C-10 -97 14 -97 14 -88M-40 -74H46M-40 -64H46", 4.6);
  cut(b, "M-30 -92C-32 -124 -20 -130 2 -130C26 -130 34 -122 32 -92Z", P.mustard, 5.2); b.ink("M-26 -112H28M0 -112V-94", 4);
}
export function bench(b, w = 200, tone = P.leafDeep) {
  const a = w / 2;
  b.ink(`M${-a + 20} -56L${-a + 14} -2M${a - 20} -56L${a - 14} -2M${-a + 26} -122L${-a + 22} -56M${a - 26} -122L${a - 22} -56`, 9, { tip: 0.7, again: 0 });
  for (const y of [-128, -104, -80]) slab(b, -a, y, w, 17, tone, 5);
  cut(b, `M${-a - 4} -60H${a + 4}L${a} -44H${-a}Z`, tone, 5.4);
}
export function papers(b, x, y, n = 3) { for (let i = 0; i < n; i++) b.at(x + (i % 2) * 6 - 3, y - i * 5, ((i * 37) % 9) / 30 - 0.12, () => { slab(b, -22, -6, 44, 7, P.cream, 3.2); }); }
export function star(b, x, y, r, tone = P.mustard, w = 4) { const d = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r * 0.46 : r; return `${i ? "L" : "M"}${(x + Math.cos(a) * k).toFixed(1)} ${(y + Math.sin(a) * k).toFixed(1)}`; }).join("") + "Z"; b.fill(d, tone, quiet); if (w) b.ink(d, w, { tip: 0.6, again: 0 }); }
// Numbers on a flap board, from [x, y] at their top left
const FIGURES = ["M1 1H11V19H1Z", "M7 1V19", "M1 1H11V10H1V19H11", "M1 1H11V19H1M3 10H11", "M1 1V10H11M11 1V19", "M11 1H1V10H11V19H1", "M11 1H1V19H11V10H1", "M1 1H11L5 19", "M1 1H11V19H1ZM1 10H11", "M11 10H1V1H11V19"];
export const figure = (b, n, x, y, w = 3.2, color = P.cream) => b.at(x, y, 0, () => b.ink(FIGURES[n], w, { color, tip: 0.85, again: 0 }));
// A lamp, a star or a window that keeps its colour in the dark
export const bulb = (r, tone = P.mustard) => (b) => { b.dot(0, 0, r, r, tone); b.ink(oval(0, 0, r), Math.max(3, r * 0.3), { again: 0 }); };
export { quiet };
