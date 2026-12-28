import { P } from "../brush";
import { clump, washing } from "../cards";
import { v } from "../paper";
import * as F from "./props";
import { stage } from "./stage";

// A roof over the city at the end of the afternoon, getting ready for a party.
const Z = -5, BRICK = "#c5705f";

function skyline(seed, tones, lit) {
  return ({ fill, ink, dot }) => {
    for (let x = -3000, i = seed; x < 3000; i++) {
      const w = 150 + ((i * 53) % 130), h = 420 + ((i * 97) % 380), r = x + w, k = (i * 5) % 5, c = tones[(i * 3) % tones.length];
      fill(`M${x} 0V${-h}H${r}V0Z`, c, F.quiet); ink(`M${x} -8V${-h}H${r}V-8`, 8, { tip: 0.5 });
      if (k === 0) { fill(`M${x + w * 0.2} ${-h}V${-h - 60}H${x + w * 0.8}V${-h}Z`, c, F.quiet); ink(`M${x + w * 0.2} ${-h}V${-h - 60}H${x + w * 0.8}V${-h}M${x + w / 2} ${-h - 60}V${-h - 150}`, 7, { tip: 0.4 }); }
      if (k === 1) { fill(`M${x} ${-h}L${x + w / 2} ${-h - 100}L${r} ${-h}Z`, P.plumMid, F.quiet); ink(`M${x - 6} ${-h}L${x + w / 2} ${-h - 102}L${r + 6} ${-h}`, 7, { tip: 0.4 }); }
      if (k === 2) { dot(x + w / 2, -h - 8, w * 0.36, w * 0.34, P.coral); ink(`M${x + w * 0.14} ${-h}C${x + w * 0.14} ${-h - w * 0.5} ${r - w * 0.14} ${-h - w * 0.5} ${r - w * 0.14} ${-h}`, 7, { tip: 0.4 }); }
      for (let y = -h + 44, j = 0; y < -60; y += 62, j++) for (let u = x + 26, n = 0; u < r - 34; u += 46, n++) if ((i * 3 + j * 5 + n * 7) % 4) fill(F.rect(u, y, 22, 32), (i + j * 3 + n) % 5 < lit ? P.mustard : P.plum, F.quiet);
      x = r + ((i * 17) % 26);
    }
  };
}
function cake(b) {
  F.cut(b, "M-30 -6L-14 -20H14L30 -6Z", P.stone, 4.4); F.cut(b, "M-84 -20H84V-26C84 -30 -84 -30 -84 -26Z", P.cream, 4.6);
  const tier = (w, y, h, c, drip) => { F.cut(b, `M${-w} ${y}V${y - h}H${w}V${y}Z`, c, 5.2); let d = `M${-w} ${y - h}`; for (let x = -w, i = 0; x < w - 2; x += w / 3, i++) d += `V${y - h + 12 + ((i * 7) % 9)}C${x + 2} ${y - h + 26 + ((i * 7) % 9)} ${x + w / 3 - 3} ${y - h + 24} ${x + w / 3} ${y - h + 6}`; b.fill(`${d}V${y - h}Z`, drip, F.quiet); b.ink(d, 4, { tip: 0.6, again: 0 }); b.ink(`M${-w} ${y - h}H${w}`, 5); };
  tier(70, -28, 46, P.pink, P.cream); tier(50, -74, 40, P.cream, P.coral); tier(30, -114, 34, P.mustard, P.cream);
  for (const x of [-16, 0, 16]) { b.ink(`M${x} -148v-20`, 6, { color: [P.red, P.blue, P.leafDeep][(x + 16) / 16], tip: 1 }); b.dot(x, -176, 4.4, 7, P.mustard); b.ink(`M${x} -170c-8 -6 -2 -14 0 -18c4 6 6 12 0 18`, 3, { again: 0 }); }
}
function tablecloth(b) {
  b.fill("M-260 -108H260V0H-260Z", P.cream); for (let i = 0; i < 13; i++) if (i % 2) b.fill(F.rect(-260 + i * 40, -108, 40, 88), P.coral, F.quiet);
  let d = "M-260 -22"; for (let i = 0; i < 13; i++) { const x = -260 + i * 40; b.fill(`M${x} -24C${x + 4} 2 ${x + 36} 2 ${x + 40} -24Z`, i % 2 ? P.red : P.shade, F.quiet); d += `C${x + 4} 4 ${x + 36} 4 ${x + 40} -22`; } b.ink(d, 5, { tip: 0.6, again: 0 });
}
function tower(b) {
  // Every roof has one of these, on legs
  b.ink("M-88 -4L-70 -176M88 -4L70 -176M-30 -4L-26 -176M30 -4L26 -176M-84 -40L78 -150M84 -40L-78 -150", 10, { tip: 0.8, again: 0 });
  F.slab(b, -112, -188, 224, 14, P.plum);
  F.cut(b, "M-98 -188L-92 -380H92L98 -188Z", P.wood, 6.4); b.fill("M40 -380H92L98 -188H44Z", P.woodDeep, F.quiet);
  for (let x = -72; x < 90; x += 24) b.ink(`M${x} -374L${x * 1.05} -194`, 4, { tip: 0.4, again: 0 }); b.ink("M-96 -230H96M-94 -340H94", 7, { tip: 1 });
  F.cut(b, "M-112 -376L0 -466L112 -376Z", P.plumMid, 6.4); b.ink("M0 -464V-486M-40 -432L-56 -380M34 -436L52 -380", 5); b.ink("M104 -186V-4M118 -188V-4M104 -150h14M104 -116h14M104 -82h14M104 -48h14", 5, { tip: 0.8, again: 0 });
}
function decks(b) {
  for (const x of [-138, 138]) { F.slab(b, x - 44, -200, 88, 200, P.plum, 6); F.disc(b, x, -146, 28, 28, P.stone, 5); b.dot(x, -146, 11, 11, P.plumMid); F.disc(b, x, -60, 36, 36, P.stone, 5); b.dot(x, -60, 15, 15, P.plumMid); }
  F.slab(b, -88, -104, 176, 104, P.deep, 6); b.ink("M-88 -76H88", 5); b.ink("M-60 -56V-22M-36 -56V-22M-12 -56V-22M12 -56V-22", 4); for (const [x, y] of [[-60, -36], [-36, -46], [-12, -30], [12, -42]]) F.slab(b, x - 7, y, 14, 8, P.mustard, 3.4); b.dot(50, -40, 14, 14, P.coral); b.ink(F.oval(50, -40, 14), 4);
  for (const x of [-44, 44]) { b.dot(x, -112, 36, 11, "#0b090c"); b.dot(x, -112, 12, 4, x < 0 ? P.pink : P.mustard); b.ink(`M${x + 34} -122L${x + 14} -114`, 4); }
}
function gifts(b) {
  const gift = (x, y, w, h, c, band) => { F.slab(b, x, y - h, w, h, c); b.fill(F.rect(x + w / 2 - 7, y - h, 14, h), band, F.quiet); b.ink(`M${x + w / 2 - 7} ${y - h}v${h}M${x + w / 2 + 7} ${y - h}v${h}`, 3.4, { again: 0 }); F.cut(b, `M${x + w / 2} ${y - h}C${x + w / 2 - 34} ${y - h - 30} ${x + w / 2 - 34} ${y - h + 2} ${x + w / 2} ${y - h}C${x + w / 2 + 34} ${y - h - 30} ${x + w / 2 + 34} ${y - h + 2} ${x + w / 2} ${y - h}Z`, band, 4.2); };
  gift(-92, 0, 92, 70, P.blue, P.cream); gift(8, 0, 78, 52, P.pink, P.mustard); gift(-66, -70, 62, 46, P.mustard, P.red); gift(14, -52, 50, 60, P.leafDeep, P.cream);
}
function balloons(b) {
  const list = [[-56, -230, P.coral], [44, -250, P.blue], [-6, -300, P.mustard], [-70, -320, P.pink], [62, -334, P.leaf], [4, -376, P.red]];
  for (const [x, y] of list) b.ink(`M${x} ${y + 42}C${x * 0.7} ${y + 110} 6 -90 0 -28`, 3, { tip: 0.8, again: 0 });
  for (const [x, y, c] of list) { b.dot(x, y, 34, 40, c); b.ink(F.oval(x, y, 34, 40), 5.2, { tip: 0.45 }); F.cut(b, `M${x - 6} ${y + 48}L${x} ${y + 39}L${x + 6} ${y + 48}Z`, c, 3.6); b.ink(`M${x - 18} ${y - 12}C${x - 16} ${y - 24} ${x - 8} ${y - 28} ${x - 2} ${y - 28}`, 5, { color: P.cream, tip: 0.3, again: 0 }); }
  F.cut(b, "M-22 0L-14 -30H14L22 0Z", P.plumMid, 5);
}
function grill(b) {
  b.ink("M-34 -60L-50 -2M34 -60L50 -2M0 -60V-4", 8, { tip: 0.8, again: 0 }); F.cut(b, "M-58 -98H58C52 -60 24 -50 0 -50C-24 -50 -52 -60 -58 -98Z", P.red, 6); b.ink("M-64 -98H64", 8);
  for (const [x, c] of [[-34, P.leafDeep], [-6, P.coral], [24, P.mustard]]) { b.ink(`M${x - 16} -104H${x + 22}`, 3.4, { again: 0 }); F.cut(b, `M${x - 10} -112H${x + 10}V-98H${x - 10}Z`, c, 3.8); }
  F.steam(b, -14, -124); F.steam(b, 12, -128);
}
function hut(b) {
  b.fill("M-140 -310H140V0H-140Z", BRICK); for (const [x, y] of [[-120, -270], [-86, -250], [80, -280], [96, -180], [-128, -120], [90, -60], [-120, -40]]) b.ink(`M${x} ${y}h30v13h-30Z`, 3.6, { tip: 0.3, again: 0 });
  F.slab(b, -60, -236, 120, 236, P.leafDeep, 6); F.slab(b, -34, -212, 68, 66, P.mustard, 5); b.ink("M0 -212V-146M-34 -180H34", 4); b.dot(42, -110, 6, 6, P.mustard); b.ink("M-140 -286H140", 5);
}
function deckchair(b) { b.ink("M-62 -2L34 -132M62 -2L-24 -92M-48 -20H50", 9, { tip: 0.9, again: 0 }); F.cut(b, "M30 -134L46 -124L6 -52C-6 -32 -30 -28 -46 -40L-34 -54C-22 -48 -14 -52 -8 -62Z", P.coral, 5); b.ink("M22 -108L34 -100M4 -76L16 -68", 6, { color: P.cream, tip: 1 }); }

export default function rooftop(options) {
  const s = stage({ ...options, sun: [-8, 9, -5] });
  const { put, far, box, thing, block, floor, line } = s;
  floor([-11, 12, Z, 9], (b) => {
    b.fill("M-1100 -600H1300V1000H-1100Z", "#d9b5a8"); F.tiles(b, [-11, 12, Z, 9], { size: 1.25, color: "#d0a69b", line: "#a87b78" });
    for (const [x, y, w, h] of [[-700, 330, 240, 120], [700, -330, 200, 130], [300, 420, 260, 110]]) { b.fill(F.rect(x, y, w, h), "#c79c94", F.quiet); b.ink(F.rect(x, y, w, h), 4, { tip: 0.4, again: 0 }); }
  }, { base: "#d9b5a8" });
  s.ground("#a97a88", -5.4, -19.6);
  // City below, city behind, and a paper sun going down into it
  far(64, 12, skyline(5, ["#b98aa8", "#c99bb0", "#a97fa6"], 1), 0, -8.4, -30);
  far(64, 11, skyline(11, ["#e39a86", "#d9b0a4", "#b97a86", "#edc79c"], 3), 0, -8, -20);
  far(8, 8, (b) => { b.dot(0, -400, 330, 330, P.coral); b.dot(0, -400, 250, 250, P.mustard); }, -5, -1.9, -33, { lit: true });
  s.clouds([[8, 3.2, -26, 1.6], [-14, 3.7, -27, 1.4]], (b) => { const d = "M-170 -8C-190 -40 -150 -66 -118 -54C-108 -100 -40 -112 -18 -76C14 -104 70 -90 76 -52C116 -70 168 -44 158 -8Z"; b.fill(d, "#fbd9cf", F.quiet); b.ink("M-168 -10C-190 -40 -150 -66 -118 -54C-108 -100 -40 -112 -18 -76C14 -104 70 -90 76 -52C116 -70 166 -46 158 -12", 7, { tip: 0.35 }); });
  // The parapet all the way round
  const low = (x, z, w, d) => box(x, 0, z, w, 0.85, d, { front: (b) => { b.fill(F.rect(-w * 50, -90, w * 100, 90), BRICK); for (let y = -72, j = 0; y < -6; y += 24, j++) for (let u = -w * 50 + 20 + (j % 2) * 34; u < w * 50 - 30; u += 118) b.ink(`M${u} ${y}h34v13h-34Z`, 3.4, { tip: 0.3, again: 0 }); }, side: "#a95c50", top: P.stone, base: BRICK });
  low(0.5, Z - 0.2, 22, 0.45); low(-10.4, 0, 0.45, 10); low(11.4, 0, 0.45, 10);
  put(6, 2, washing, 14.6, 0.4, -7.6);

  thing("door", [-7.7, -3.6, 1.4, 1.1], 2.7, [box(-7.7, 0, -3.6, 2.8, 3.1, 2.2, { front: hut, side: "#a95c50", top: P.stone, base: BRICK, bright: true })], { high: 3.2 });
  thing("tower", [8.8, -3.6, 1.1, 0.4], 3, [put(2.7, 5.1, tower, 8.8, 0, -3.6)], { high: 4.6 });
  thing("music", [-3.4, -3.9, 1.85, 0.35], 2.5, [put(3.9, 2.3, decks, -3.4, 0, -3.9)]);
  // The long table
  box(2.6, 0, -2.3, 5.2, 1.05, 1.1, { front: tablecloth, side: P.shade, top: P.cream, base: P.cream, bright: true }); block(2.6, -2.3, 2.6, 0.55);
  const big = put(2, 2.1, cake, 2.6, 1.05, -2.35);
  thing("cake", [2.6, -2.3, 1, 0.55], 3.2, [big], { solid: false });
  put(1.5, 1, (b) => { F.cut(b, "M-52 -34H52C46 -8 20 0 0 0C-20 0 -46 -8 -52 -34Z", P.blue, 5); for (const [x, y, c] of [[-30, -42, P.mustard], [-8, -48, P.red], [16, -46, P.leaf], [34, -40, P.coral]]) { b.dot(x, y, 14, 13, c); b.ink(F.oval(x, y, 14, 13), 4); } }, 0.9, 1.05, -2.1);
  put(1.5, 1.2, (b) => { F.cut(b, "M-22 0L-26 -70H18L16 0Z", "#f0a48f", 5); b.ink("M18 -58c22 0 20 34 -2 36M-24 -44H17", 5); F.cup(b, 48, 0, P.mustard, 1.1); F.cup(b, -56, 0, P.pink, 1.1); }, 4.3, 1.05, -2.1);
  thing("gifts", [6.5, -0.6, 1, 0.3], 2, [put(2.2, 1.7, gifts, 6.5, 0, -0.6)]);
  thing("balloons", [-5.6, 0.5, 0.35, 0.25], 1.6, [s.leafy(put(2.4, 4.4, balloons, -5.6, 0, 0.5))], { high: 4 });
  thing("grill", [9.4, 1.5, 0.6, 0.3], 1.9, [put(1.6, 1.8, grill, 9.4, 0, 1.5)]);
  // A dance floor, somebody's front-room rug
  s.lay(5.4, 2.9, (b) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) b.fill(F.rect(-262 + i * 75, -138 + j * 69, 75, 69), [P.pink, P.cream, P.mustard, P.coral, P.cream, P.blue][(i * 2 + j * 3) % 6], F.quiet); let d = ""; for (let i = 0; i < 8; i++) d += `M${-262 + i * 75} -138V138`; for (let j = 0; j < 5; j++) d += `M-262 ${-138 + j * 69}H263`; b.ink(d, 5, { tip: 0.6, again: 0 }); }, -2.4, 0, 0.9, { turn: 0.04 });
  // Flags and lamps, strung between three poles
  const poles = [[-9.6, -4.4], [0.4, -4.5], [10.4, -4.4]];
  for (const [x, z] of poles) s.rail([[x, 0, z], [x, 4.7, z]], 0.1, P.wood);
  for (let i = 0; i < 2; i++) {
    const [a, c] = [poles[i], poles[i + 1]], at = (t) => v(a[0] + (c[0] - a[0]) * t, 4.6 - 4 * t * (1 - t) * 0.9, a[1]);
    line([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 0.035, { curve: true, tip: 1 });
    for (let k = 1; k < 9; k++) { const p = at(k / 9); put(0.36, 0.36, F.bulb(11, [P.mustard, P.cream][k % 2]), p.x, p.y - 0.12, p.z + 0.03, { below: 0.18, sheets: 1, lit: true }); }
    line([[c[0], 4.4, c[1]], [(a[0] + c[0]) / 2, 3.55, a[1] + 3.4], [a[0], 3.9, a[1] + 5.4]].map((p) => v(...p)), 0.03, { curve: true, tip: 1 });
  }
  for (let i = 0; i < 10; i++) { const x = -9 + i * 2.05, t = ((x + 9.6) % 10) / 10; put(0.5, 0.5, (b) => { F.cut(b, "M-19 -40H19L0 -4Z", [P.coral, P.leaf, P.pink, P.blue, P.mustard][i % 5], 4.6); }, x, 3.95 - 4 * t * (1 - t) * 0.9, -4.36, { sheets: 1 }); }
  put(2.6, 1.3, (b) => F.planter(b, 230, P.plumMid), 5.6, 0, -4.2); block(5.6, -4.2, 1.15, 0.25);
  s.screen(put(2, 1.8, deckchair, -9, 0, 5.3, { scale: 1.3 }), -9, 5.3, 1.1, 0, 1.8);
  s.screen(s.leafy(put(3.4, 1.8, (b) => { for (const [x, y, r, k] of [[-90, -70, 50, 0], [-20, -92, 58, 1], [60, -74, 52, 0]]) clump(b, x, y, r, k ? [P.leafDeep, P.leafDark] : [P.leaf, P.leafDeep], k); F.slab(b, -130, -42, 260, 44, P.plum, 6); }, 9.6, 0, 5.4, { scale: 1.2 })), 9.6, 5.4, 1.6, 0, 1.8);
  s.areas.push([-9.7, 10.7, Z + 0.55, 4.5]);
  return s.finish({
    start: [-1, 2.6], sky: "#f6c9a8", light: [1, 0.94, 0.88], view: { x: [-4.6, 5.4], z: [-2.4, 2.4], wide: 2.6 },
    places: {
      yachiru: [[1.2, -1.2, 5], [-3.2, -2.6, 5], [5, 0.8, 5], [-4.2, 1.4, 4]],
      sheilfer: [[4, 1.6, 6], [-0.8, -0.6, 5], [7.6, 2.4, 5], [-5, 2.8, 5]],
      jiraiya: [[-2.6, 0.9, 7], [7.8, 0.6, 5], [0.8, 3.4, 5], [-7.6, -1.4, 5]],
    },
  });
}
