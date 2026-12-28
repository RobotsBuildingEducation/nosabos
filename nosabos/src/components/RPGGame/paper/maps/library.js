import { P } from "../brush";
import * as F from "./props";
import { stage } from "./stage";

// An old reading room with its bookcases in a half circle, a fire, and chairs
// pulled up for an argument.
const WOOD = "#8a4f49", LIGHT = "#b06f5c", H = 5.9, GOLD = P.mustard;

function shelves(seed, gap) {
  return (b, w) => {
    b.fill(F.rect(0, -H * 100, w, H * 100), WOOD); b.fill(F.rect(18, -H * 100 + 40, w - 36, H * 100 - 110), "#5b3443", F.quiet);
    const rows = [-84, -172, -260, -372, -456, -536], n = Math.max(1, Math.round(w / 230)), k = (w - 36) / n;
    rows.forEach((y, j) => { for (let i = 0; i < n; i++) { const x = 18 + i * k; if ((i + j * 2) % 7 === gap) { F.jars(b, x + 12, x + k * 0.5, y, 52, j + seed, 3); F.books(b, x + k * 0.52, x + k - 10, y, 74, seed + j * 5 + i); } else F.books(b, x + 9, x + k - 9 - ((i * 31 + j * 17) % 40), y, j === 5 ? 58 : 76, seed + j * 7 + i * 13); } b.fill(F.rect(14, y, w - 28, 12), LIGHT, F.quiet); b.ink(`M16 ${y}H${w - 16}M16 ${y + 13}H${w - 16}`, 4.4, { tip: 0.6 }); });
    for (let i = 0; i <= n; i++) { const x = 18 + i * k; b.fill(F.rect(x - 9, -H * 100 + 20, 18, H * 100 - 90), LIGHT, F.quiet); b.ink(`M${x - 9} ${-H * 100 + 24}V-70M${x + 10} ${-H * 100 + 24}V-70`, 4.6, { tip: 0.6 }); }
    // The gallery halfway up, and cupboards at the foot
    b.fill(F.rect(0, -356, w, 26), GOLD, F.quiet); b.ink(`M0 -357H${w}M0 -330H${w}`, 5.4, { tip: 0.6 });
    b.fill(F.rect(0, -72, w, 72), WOOD, F.quiet); b.ink(`M0 -72H${w}`, 5); for (let i = 0; i < n; i++) { F.slab(b, 30 + i * k, -58, k - 26, 44, LIGHT, 4.4); b.dot(18 + (i + 0.5) * k, -36, 5, 5, GOLD); } F.trim(b, w, H * 100, LIGHT, 30);
  };
}
function hearth(b) {
  F.slab(b, -170, -250, 340, 250, "#c98572", 6.4); for (const [x, y] of [[-154, -190], [-152, -110], [-146, -40], [120, -170], [116, -90], [124, -30], [-150, -150], [118, -130]]) b.ink(`M${x} ${y}h32v14h-32Z`, 3.6, { tip: 0.4, again: 0 });
  F.cut(b, "M-106 0V-120C-100 -178 100 -178 106 -120V0Z", P.night, 6); F.slab(b, -194, -276, 388, 28, WOOD, 6);
  // On the mantel: a clock, a ship and two candles
  F.cut(b, "M-34 -276V-326C-30 -352 30 -352 34 -326V-276Z", LIGHT, 5); F.dial(b, 0, -312, 21, GOLD, [4, 1.6]);
  for (const x of [-160, 158]) { F.slab(b, x - 6, -318, 12, 40, P.cream, 4); b.dot(x, -326, 5, 8, GOLD); }
  F.cut(b, "M66 -290H132L120 -278H78Z", P.plum, 4.4); b.ink("M98 -290V-336", 4); F.cut(b, "M94 -334V-296H70Z", P.cream, 4); F.cut(b, "M102 -330L126 -296H102Z", P.coral, 4); F.cup(b, -92, -278, P.blue, 0.9);
}
const flame = (k) => (b) => { F.cut(b, `M-60 0C-76 -34 -46 -50 -${44 - k * 8} -84C-24 -70 -20 -60 -14 -50C-8 -84 ${k * 12 - 4} -100 0 -122C28 -96 26 -72 28 -54C36 -66 ${44 + k * 6} -74 44 -92C70 -64 72 -28 56 0Z`, P.coral, 5); b.fill("M-34 0C-42 -22 -18 -34 -8 -58C10 -36 40 -30 32 0Z", GOLD, F.quiet); };
function easel(b) {
  b.ink("M-60 -2L-20 -250M60 -2L20 -250M0 -250V-30", 9, { tip: 0.8, again: 0 }); F.slab(b, -100, -226, 200, 134, WOOD, 6.4); b.fill("M-88 -214H88V-104H-88Z", "#36454a", F.quiet);
  // Tonight's question: which one, the sun or the moon?
  const chalk = (d, c = P.cream) => b.ink(d, 5, { color: c, tip: 0.5, again: 0 }); b.dot(-50, -160, 14, 14, GOLD); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; chalk(`M${-50 + Math.cos(a) * 21} ${-160 + Math.sin(a) * 21}L${-50 + Math.cos(a) * 30} ${-160 + Math.sin(a) * 30}`, GOLD); }
  b.dot(52, -160, 21, 21, P.cream); b.dot(61, -166, 17, 17, "#36454a"); chalk("M-10 -174C-8 -188 14 -188 12 -172C10 -162 0 -162 1 -152M1 -141V-139", P.coral); chalk("M-74 -118H-30M30 -118H74"); F.slab(b, -104, -92, 208, 10, LIGHT, 4.4);
}
function globe(b) {
  b.ink("M0 -58V-10M-36 -4L0 -22L36 -4", 9, { tip: 0.8 }); F.disc(b, 0, -118, 56, 56, P.blue, 6); b.within(F.oval(0, -118, 54), () => { b.fill("M-60 -150C-30 -172 -4 -150 -16 -128C-26 -108 -44 -112 -60 -100Z", P.leaf, F.quiet); b.fill("M4 -110C26 -126 50 -114 60 -96C50 -70 26 -72 18 -90Z", P.leaf, F.quiet); b.fill("M-34 -80C-20 -88 -6 -76 -14 -62Z", P.leaf, F.quiet); }); b.ink("M-46 -176C-90 -130 -70 -60 -2 -56C30 -54 54 -66 64 -84", 7, { color: GOLD, tip: 1 }); b.ink("M-50 -180C-96 -130 -74 -56 -2 -51C32 -49 58 -62 69 -82", 4, { tip: 0.6 });
}
function ladder(b) { b.ink("M-40 -4L-24 -400M40 -4L24 -400", 15, { tip: 0.95 }); let d = ""; for (let i = 0; i < 10; i++) { const y = -34 - i * 38, k = 38 - i * 1.6; d += `M${-k} ${y}H${k}`; } b.ink(d, 12, { tip: 1, again: 0 }); b.ink(d, 5, { tip: 1, again: 0, color: GOLD }); b.ink("M-40 -6L-24 -398M40 -6L24 -398", 7, { tip: 1, color: GOLD }); }
function grandfather(b) {
  F.slab(b, -46, -330, 92, 330, WOOD, 6.4); F.cut(b, "M-58 -330C-50 -374 50 -374 58 -330Z", LIGHT, 6); F.dial(b, 0, -286, 34, GOLD, [1.2, 5]); F.slab(b, -28, -232, 56, 142, P.night, 5); b.ink("M0 -232V-140", 4.4, { color: GOLD, tip: 1 }); F.disc(b, 0, -130, 15, 15, GOLD, 4.6); F.slab(b, -56, -34, 112, 34, LIGHT, 5.4);
}

export default function library(options) {
  const s = stage({ ...options, sun: [3, 12, 5] });
  const { put, box, wall, thing, block, floor, hang, lay } = s;
  floor([-13, 13, -6, 9], (b) => {
    b.fill("M-1400 -700H1400V1000H-1400Z", "#c98a6b");
    // Laid in a zigzag
    const [w, h] = [150, 44]; for (let j = 0, y = -640; y < 940; y += h, j++) for (let i = 0, x = -1340; x < 1340; x += w, i++) if ((i * 3 + j) % 4 < 2) b.fill(i % 2 ? `M${x} ${y}L${x + w} ${y + h * 1.4}V${y + h * 2.4}L${x} ${y + h}Z` : `M${x} ${y + h * 1.4}L${x + w} ${y}V${y + h}L${x} ${y + h * 2.4}Z`, (i + j) % 3 ? "#bd7d61" : "#d59a78", F.quiet);
    let d = ""; for (let i = 0, x = -1340; x < 1340; x += w, i++) { d += `M${x} -620V920`; for (let y = -640; y < 940; y += h * 2) d += i % 2 ? `M${x} ${y}L${x + w} ${y + h * 1.4}` : `M${x} ${y + h * 1.4}L${x + w} ${y}`; } b.ink(d, 3.6, { tip: 0.6, again: 0, color: "#7d4d45" });
  }, { base: "#c98a6b" });
  // Five bays round the room; the fire is in the middle one
  const ring = [[-10.6, 1.6], [-8.6, -2.6], [-3.4, -5.2], [3.4, -5.2], [8.6, -2.6], [10.6, 1.6]];
  const night = [[1.5, 3.2, 1.5, 4.6]];
  const bay = (b, w) => { b.fill(F.rect(0, -H * 100, w, H * 100), "#6f8f7a"); F.wainscot(b, w, 120, WOOD, { rail: LIGHT, gap: 60 }); F.trim(b, w, H * 100, LIGHT, 30); };
  const windowed = { holes: night, arch: 0.8, over: (b) => F.frame(b, night[0], { arch: 0.8, bars: [1, 2], color: LIGHT }), cap: WOOD };
  wall(ring[0], ring[1], H, bay, windowed); wall(ring[4], ring[5], H, bay, windowed);
  wall(ring[1], ring[2], H, shelves(3, 2), { cap: WOOD }); wall(ring[3], ring[4], H, shelves(17, 4), { cap: WOOD });
  wall(ring[2], ring[3], H, (b, w) => {
    bay(b, w); b.at(95, 0, 0, () => shelves(29, 3)(b, 150)); b.at(w - 150, 0, 0, () => shelves(41, 1)(b, 150)); b.ink(`M93 -590V0M246 -590V0M${w - 152} -590V0M${w} -590V0`, 5);
    F.slab(b, w / 2 - 78, -540, 156, 190, GOLD, 6.4); b.fill(F.rect(w / 2 - 62, -524, 124, 158), "#59708a", F.quiet); F.cut(b, `M${w / 2 - 44} -366C${w / 2 - 44} -424 ${w / 2 + 44} -424 ${w / 2 + 44} -366Z`, P.plum, 5); b.dot(w / 2, -448, 30, 34, "#d9a877"); b.ink(F.oval(w / 2, -448, 30, 34), 5); b.ink(`M${w / 2 - 30} -462C${w / 2 - 20} -500 ${w / 2 + 24} -500 ${w / 2 + 31} -458`, 13); b.dot(w / 2 - 11, -448, 3, 4, "#0b090c"); b.dot(w / 2 + 11, -448, 3, 4, "#0b090c"); b.ink(`M${w / 2 - 14} -432C${w / 2 - 4} -424 ${w / 2 + 4} -438 ${w / 2 + 14} -430`, 6);
  }, { cap: WOOD });
  // It is dark out
  for (const [x, k] of [[-13, 1], [13, -1]]) { const m = s.far(8, 7, (b) => { b.fill("M-400 -700H400V0H-400Z", "#4a5590", F.quiet); for (let i = 0; i < 22; i++) F.star(b, -370 + ((i * 137) % 740), -660 + ((i * 89) % 560), 7 + (i % 3) * 4, "#ffe7a6", 0); b.fill("M-400 -120C-200 -190 100 -80 400 -170V0H-400Z", "#33504f", F.quiet); }, x, -0.4, -2, { turn: k * 1.15, lit: true }); void m; }

  const fire = [0, 1].map((k) => s.leafy(put(1.8, 1.4, flame(k), 0, 0.12, -4.62 + k * 0.01, { lit: true, below: 0.04 }))); s.loose.add(fire[0]); s.loose.add(fire[1]); s.move((t) => { const k = t ? Math.floor(t * 6) % 2 : 0; fire[0].visible = k === 0; fire[1].visible = k === 1; });
  thing("fire", [0, -4.8, 1.75, 0.25], 3.6, [put(4.1, 3.7, hearth, 0, 0, -4.75)], { high: 3.4 }); box(0, 0, -4.35, 3.4, 0.12, 0.7, { front: P.stoneDeep, side: P.stoneDeep, top: P.stone });
  lay(3.4, 1.3, (b) => b.dot(0, 0, 158, 54, "#eeb081"), 0, 0.004, -3.35, { bare: 0 });
  thing("books", [6, -3.4, 1.2, 0.3], 2.3, [], { high: 4 }); s.ledges.push([-6.6, -3.5, 1.4, 0.2]);
  const steps = put(1.3, 4.2, ladder, -5.7, 0, -3.5, { turn: 0.46, tilt: -0.04 }); thing("ladder", [-5.8, -3.4, 0.5, 0.3], 2.9, [steps], { high: 4 });
  thing("clock", [8.2, -1.7, 0.45, 0.3], 3.9, [put(1.4, 3.9, grandfather, 8.2, 0, -1.7)], { high: 3.6 });

  // The round table, and a chair for everybody who has an opinion
  lay(7.2, 3.6, (b) => { F.roundRug(b, 344, 0.49, [P.red, P.cream, P.plumMid, GOLD]); for (let i = 0; i < 18; i++) { const a = (i * Math.PI) / 9; F.star(b, Math.cos(a) * 304, Math.sin(a) * 149, 15, GOLD, 0); } }, 0, 0, 0.2);
  const desk = put(2.5, 1.6, (b) => { b.at(0, 0, 0, () => F.roundTable(b, "#d59a78", 108), 1); F.cut(b, "M-70 -102L-34 -110V-97L-68 -90ZM-34 -110L2 -102L0 -90L-34 -97Z", P.cream, 4); F.cup(b, 40, -100, P.blue, 1); F.cup(b, 74, -94, P.coral, 0.9); b.at(-8, -108, 0, () => F.books(b, 10, 34, 0, 0)); }, 0, 0, 0.1);
  thing("table", [0, 0.1, 0.95, 0.4], 1.8, [desk]);
  for (const [x, z, c, d, k] of [[-2.9, -1.2, P.leafDeep, P.leafDark, 0.5], [2.9, -1.2, P.coral, P.red, -0.5]]) { put(2, 1.9, (b) => F.armchair(b, c, d), x, 0, z, { turn: k }); block(x, z, 0.8, 0.35); }
  put(2, 1.9, (b) => F.armchair(b, GOLD, "#dfa64a"), -4.9, 0, 1.3, { turn: 0.9 }); block(-4.9, 1.3, 0.55, 0.45);
  thing("board", [4.6, 0.9, 0.95, 0.2], 2.7, [put(2.3, 2.7, easel, 4.6, 0, 0.9, { turn: -0.22 })]);
  thing("globe", [-7.8, 0, 0.5, 0.25], 2.2, [put(1.5, 2, globe, -7.8, 0, 0)]);
  put(1.2, 3, F.standLamp, -4.2, 0, -2.4); block(-4.2, -2.4, 0.2, 0.2);
  put(2, 0.9, (b) => { for (const [x, n] of [[-44, 5], [38, 3]]) for (let i = 0; i < n; i++) F.slab(b, x - 34 + ((i * 7) % 9) - 4, -14 - i * 14, 68, 14, F.PAINT[(i * 3 + n) % 9], 4.4); }, 7.4, 0, 1.9); block(7.4, 1.9, 0.75, 0.16);
  for (const x of [-2.6, 2.6]) hang(put(1.5, 1, (b) => { b.fill("M-60 -10C-54 -58 54 -58 60 -10C30 2 -30 2 -60 -10Z", "#ffdf96", F.quiet); b.ink("M-61 -10C-55 -59 55 -59 61 -10C30 3 -30 3 -61 -10M-22 -46L-26 -4M22 -46L26 -4", 5.4); b.ink("M0 -48V-62", 6); }, 0, 0, 0, { below: 0.1, lit: true }), x, 4.2, -0.6, { up: 3, top: 0.6, swing: 0.03 });
  s.screen(put(2.6, 2.1, (b) => F.armchair(b, P.plumMid, P.plum), -9, 0, 5.4, { scale: 1.25 }), -9, 5.4, 1.2, 0, 2.2);
  s.screen(s.leafy(put(3.2, 2.8, (b) => F.palm(b, GOLD), 9.4, 0, 5.5, { scale: 1.1 })), 9.4, 5.5, 1.4, 0, 3);
  s.areas.push([-9.4, 9.4, 0.4, 4.4], [-8.4, 8.4, -1.6, 0.5], [-6.8, 6.8, -2.9, -1.5], [-4, 4, -3.9, -2.8]);
  return s.finish({
    start: [0.6, 2.7], sky: "#4a5590", light: [1, 0.93, 0.86], view: { x: [-3.6, 3.6], z: [-2.2, 2.2], reach: 0.96, wide: 2.8 },
    places: {
      yoruichi: [[1.4, -2.6, 7], [3.2, 1.6, 6], [-1.4, 2, 5], [6.6, 0.6, 5]],
      neko: [[-1.4, -3, 8], [-6.4, 1.8, 6], [2.2, 3.2, 6], [0.8, -1.2, 5]],
      jiraiya: [[-2.6, 0.8, 7], [6.2, 2.8, 5], [-6.4, -1.6, 5], [-0.8, 3.8, 5]],
    },
  });
}
