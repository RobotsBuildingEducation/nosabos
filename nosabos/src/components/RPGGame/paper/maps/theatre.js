import * as THREE from "three";
import { P } from "../brush";
import * as F from "./props";
import { stage } from "./stage";

// A little theatre between performances: a cardboard sea on the stage, and
// everything that makes it work left lying about in front.
const UP = 0.96, FRONT = -1.4, BACK = -6.6, H = 6.7, GOLD = P.mustard, DARK = "#7d3f52";

const wave = (tone, foam) => (b) => {
  let d = "M-760 0V-60"; for (let i = 0; i < 12; i++) { const x = -760 + i * 126; d += `C${x + 20} -104 ${x + 74} -128 ${x + 104} -92C${x + 84} -96 ${x + 76} -78 ${x + 92} -66C${x + 106} -56 ${x + 120} -56 ${x + 126} -60`; } d += "V0Z";
  F.cut(b, d, tone, 6); for (let i = 0; i < 12; i++) { const x = -760 + i * 126; b.ink(`M${x + 20} -72C${x + 36} -100 ${x + 66} -106 ${x + 84} -98M${x + 10} -30C${x + 40} -48 ${x + 70} -46 ${x + 96} -34`, 6, { color: foam, tip: 0.4, again: 0 }); }
};
function ship(b) {
  b.ink("M0 -120V-370", 10); F.cut(b, "M8 -360C80 -330 130 -260 128 -170H8Z", P.cream, 6.4); b.fill("M8 -300C50 -290 90 -262 112 -226H8Z", P.coral, F.quiet); b.ink("M8 -360C80 -330 130 -260 128 -170H8M10 -300C50 -290 90 -262 112 -226H10", 5); F.cut(b, "M-8 -340C-60 -300 -90 -240 -92 -170H-8Z", P.cream, 6);
  F.cut(b, "M0 -368L46 -388L0 -406Z", P.red, 5); F.cut(b, "M-170 -140C-100 -112 80 -112 176 -160C160 -80 120 -30 80 0H-90C-130 -40 -160 -90 -170 -140Z", P.wood, 7); b.ink("M-160 -108C-90 -84 80 -84 162 -122M-140 -66C-80 -48 70 -48 136 -76", 5); for (const x of [-70, -10, 50]) F.disc(b, x, -88, 13, 12, GOLD, 4.6);
}
function curtain(b) {
  F.cut(b, "M-130 -500H130C126 -380 90 -290 30 -200C70 -130 84 -60 78 0H-130Z", P.red, 7); b.within("M-130 -500H130C126 -380 90 -290 30 -200C70 -130 84 -60 78 0H-130Z", () => { for (const x of [-100, -44, 14, 70]) b.fill(`M${x} -500C${x + 6} -340 ${x - 30} -260 ${x * 0.5 - 40} -200C${x * 0.7 - 20} -130 ${x - 10} -60 ${x - 6} 0H${x + 14}C${x + 14} -60 ${x * 0.7} -130 ${x * 0.5 - 24} -200C${x - 4} -260 ${x + 30} -340 ${x + 26} -500Z`, "#b9443f", F.quiet); });
  b.ink("M-72 -496C-68 -340 -90 -260 -86 -200C-82 -130 -78 -60 -80 -4M-14 -496C-8 -350 -50 -260 -56 -204M44 -496C50 -370 0 -280 -24 -206M92 -494C90 -390 50 -300 4 -214M-40 -190C-14 -130 -10 -60 -12 -4M4 -188C34 -130 40 -60 36 -4", 5, { tip: 0.3 }); b.ink("M-130 -204C-90 -178 -20 -178 28 -204", 20, { tip: 1 }); b.ink("M-130 -204C-90 -178 -20 -178 28 -204", 11, { color: GOLD, tip: 1 });
}
function rack(b) {
  b.ink("M-130 -4V-236M130 -4V-236M-140 -232H140M-150 -4H-110M110 -4H150", 11, { tip: 0.95 }); b.ink("M-136 -232H136", 5, { color: P.stone, tip: 1 });
  const gown = (x, c, trim, w = 34) => { b.ink(`M${x} -232v14`, 4); F.cut(b, `M${x - 15} -206L${x} -216L${x + 15} -206L${x + 12} -156L${x + w} -34H${x - w}L${x - 12} -156Z`, c, 5); b.ink(`M${x - 12} -156H${x + 12}M${x - w + 3} -48H${x + w - 3}`, 6, { color: trim, tip: 1 }); };
  gown(-94, P.pink, P.cream); gown(-34, P.deep, GOLD, 28); gown(22, GOLD, P.red); F.cut(b, "M70 -206C84 -218 104 -218 112 -206L124 -60C104 -48 80 -48 62 -60Z", P.leafDeep, 5); for (let i = 0; i < 4; i++) b.ink(`M${72 + i * 3} ${-176 + i * 30}h${40 - i}`, 5, { color: P.leaf, again: 0 });
  // Hats along the top
  F.cut(b, "M-124 -240L-112 -278L-100 -262L-90 -284L-80 -262L-68 -278L-58 -240Z", GOLD, 5); F.cut(b, "M-8 -240H64L52 -246L40 -300L10 -246Z", P.plumMid, 5); F.star(b, 32, -262, 8, GOLD, 0); F.cut(b, "M84 -240C80 -274 128 -274 126 -240Z", P.red, 5); b.ink("M76 -240H136", 7);
}
function spot(b) {
  b.ink("M0 -130L-46 -2M0 -130L46 -2M0 -130V-20", 9, { tip: 0.8, again: 0 }); b.at(0, -170, -0.42, () => { F.slab(b, -46, -40, 92, 78, P.plum, 6); F.cut(b, "M-46 -34L-78 -52V50L-46 32Z", P.plumMid, 5.4); b.ink("M46 -20H60M46 10H60M-20 -40V38M10 -40V38", 5); });
}
function director(b) {
  b.ink("M-46 -2L42 -82M46 -2L-42 -82M-46 -82V-176M46 -82V-176", 10, { tip: 0.9, again: 0 }); F.cut(b, "M-50 -172H50V-132H-50Z", P.deep, 5.6); F.star(b, 0, -152, 13, GOLD, 0); F.cut(b, "M-50 -88H50L46 -72H-46Z", P.deep, 5.4); b.ink("M-60 -112H-34M34 -112H60", 9);
  F.cut(b, "M58 -112L96 -132V-84L58 -100Z", P.coral, 5); b.ink("M58 -106H48", 7);
}
function trunk(b) {
  F.cut(b, "M-86 -66C-80 -118 80 -118 86 -66Z", P.wood, 6); F.slab(b, -86, -68, 172, 68, "#dba77a", 6); b.ink("M-52 -104V-2M52 -104V-2", 13, { tip: 1 }); b.ink("M-52 -102V-4M52 -102V-4", 6, { color: GOLD, tip: 1 }); F.slab(b, -13, -78, 26, 28, GOLD, 4.6);
  // A sword nobody put away, and a mask
  b.ink("M-120 -4L-66 -150", 10); b.ink("M-118 -8L-68 -146", 4, { color: P.stone, tip: 1 }); b.ink("M-82 -128L-58 -120", 8); F.cut(b, "M100 -44C98 -76 150 -76 148 -44C146 -16 134 -4 124 -4C114 -4 102 -16 100 -44Z", P.cream, 5); b.ink("M110 -46c4 -6 10 -6 12 0M126 -46c4 -6 10 -6 12 0M112 -26C118 -16 130 -16 136 -26", 4.4, { again: 0 });
}
const seats = (n) => (b) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 96; F.cut(b, `M${x - 42} 0V-92C${x - 38} -126 ${x + 38} -126 ${x + 42} -92V0Z`, P.red, 6); b.ink(`M${x - 28} -84C${x - 26} -104 ${x + 26} -104 ${x + 28} -84V-30H${x - 28}Z`, 4.6, { tip: 0.5 }); F.slab(b, x + 42, -58, 12, 58, WOODEN, 4.4); } F.slab(b, (-(n - 1) / 2) * 96 - 54, -58, 12, 58, WOODEN, 4.4); };
const WOODEN = P.woodDeep;

export default function theatre(options) {
  const s = stage({ ...options, sun: [-4, 12, 6] });
  const { put, far, box, wall, thing, block, floor, hang, world, lay, line } = s;
  floor([-12, 12, FRONT - 0.1, 9], (b) => {
    b.fill("M-1300 -300H1300V1000H-1300Z", DARK); for (let y = -110, j = 0; y < 900; y += 74, j++) for (let x = -1190 + (j % 2) * 60; x < 1190; x += 120) b.ink(`M${x} ${y - 13}L${x + 17} ${y}L${x} ${y + 13}L${x - 17} ${y}Z`, 4, { color: "#9c5566", tip: 0.8, again: 0 });
    b.fill("M-150 -150H150V1000H-150Z", P.red); b.ink("M-151 -140V990M151 -140V990", 6, { tip: 0.6 }); b.ink("M-128 -140V990M128 -140V990", 7, { color: GOLD, tip: 1 });
  }, { base: DARK });
  // The frame of the stage, all gilding
  const hole = [[4.3, 17.7, 0, 5.1]], swirl = (b, x, y, k) => b.ink(`M${x} ${y}c${30 * k} -40 ${70 * k} -10 ${46 * k} 14c${-20 * k} 18 ${-40 * k} -6 ${-22 * k} -16`, 6, { color: GOLD, tip: 0.5, again: 0 });
  wall([-11, FRONT], [11, FRONT], H, (b, w) => {
    b.fill(F.rect(0, -H * 100, w, H * 100), "#a9566a"); for (let x = 30; x < w; x += 74) b.fill(F.rect(x, -H * 100, 20, H * 100), "#b7667a", F.quiet); F.wainscot(b, w, 110, WOODEN, { rail: GOLD, gap: 60 }); F.trim(b, w, H * 100, GOLD, 24);
    for (const x of [220, w - 220]) { b.ink(`M${x} -250V-296M${x - 34} -330C${x - 34} -290 ${x + 34} -290 ${x + 34} -330`, 12, { tip: 1 }); b.ink(`M${x} -250V-296M${x - 34} -330C${x - 34} -290 ${x + 34} -290 ${x + 34} -330`, 5, { color: GOLD, tip: 1, again: 0 }); F.cut(b, `M${x - 16} -246C${x - 16} -224 ${x + 16} -224 ${x + 16} -246Z`, GOLD, 4.4); for (const u of [-34, 34]) { F.slab(b, x + u - 13, -338, 26, 10, GOLD, 4); b.dot(x + u, -356, 13, 17, "#ffe7a6"); b.ink(F.oval(x + u, -356, 13, 17), 4.4); } }
  }, { holes: hole, cap: GOLD, over: (b, w) => {
    const [l, r] = [430, 1770], d = `M${l - 24} 0V-430C${l - 20} -506 ${l + 60} -536 ${l + 170} -536H${r - 170}C${r - 60} -536 ${r + 20} -506 ${r + 24} -430V0`, even = { tip: 1, from: 0, to: 0, again: 0, rough: 0.3 }; b.ink(d, 62, even); b.ink(d, 48, { ...even, color: GOLD }); b.ink(d, 9, { ...even, color: "#dfa64a" });
    F.cut(b, `M${w / 2 - 92} -530C${w / 2 - 80} -622 ${w / 2 + 80} -622 ${w / 2 + 92} -530C${w / 2 + 40} -500 ${w / 2 - 40} -500 ${w / 2 - 92} -530Z`, GOLD, 6); b.dot(w / 2 - 28, -556, 20, 24, P.cream); b.dot(w / 2 + 30, -552, 20, 24, P.plumMid); b.ink(`${F.oval(w / 2 - 28, -556, 20, 24)}${F.oval(w / 2 + 30, -552, 20, 24)}`, 4.4); b.ink(`M${w / 2 - 38} -548c6 8 14 8 20 0M${w / 2 + 20} -540c6 -8 14 -8 20 0M${w / 2 - 36} -562v3M${w / 2 - 22} -562v3M${w / 2 + 23} -558v3M${w / 2 + 37} -558v3`, 3.8, { again: 0 });
  } });
  for (const k of [-1, 1]) wall(k < 0 ? [-11, 5] : [11, FRONT], k < 0 ? [-11, FRONT] : [11, 5], H, (b, w) => {
    b.fill(F.rect(0, -H * 100, w, H * 100), "#8f4a5e"); F.wainscot(b, w, 110, WOODEN, { rail: GOLD, gap: 60 }); F.trim(b, w, H * 100, GOLD, 24);
    // A box for people who like to be looked at
    b.fill(F.rect(w / 2 - 120, -470, 240, 180), P.night, F.quiet); F.cut(b, `M${w / 2 - 120} -470H${w / 2 - 50}C${w / 2 - 60} -400 ${w / 2 - 90} -360 ${w / 2 - 120} -340Z`, P.red, 5.4); F.cut(b, `M${w / 2 + 120} -470H${w / 2 + 50}C${w / 2 + 60} -400 ${w / 2 + 90} -360 ${w / 2 + 120} -340Z`, P.red, 5.4); F.cut(b, `M${w / 2 - 150} -300H${w / 2 + 150}C${w / 2 + 140} -226 ${w / 2 + 70} -210 ${w / 2} -210C${w / 2 - 70} -210 ${w / 2 - 140} -226 ${w / 2 - 150} -300Z`, GOLD, 6.4); swirl(b, w / 2 - 70, -250, 1); swirl(b, w / 2 + 70, -250, -1);
  }, { cap: GOLD });

  // The stage, and the way up to it
  s.raise([-6.7, 6.7, BACK, FRONT + 0.2], UP, { f: [-5.6, -3.6], l: true, r: true, b: true });
  box(0, 0, (BACK + FRONT) / 2 + 0.1, 13.4, UP, FRONT - BACK + 0.2, { front: (b) => { b.fill("M-680 -100H680V0H-680Z", WOODEN); b.fill("M-680 -100H680V-84H-680Z", GOLD, F.quiet); for (let x = -650; x < 660; x += 118) F.slab(b, x, -70, 100, 56, "#b06f5c", 4.6); b.ink("M-680 -83H680", 5); }, side: WOODEN, top: (b) => { b.fill("M-680 -300H680V300H-680Z", P.wood); F.boards(b, [-6.8, 6.8, -2.9, 2.9], { wide: 0.56 }); }, bright: true });
  s.steps([-5.6, -3.6, FRONT + 0.2, FRONT + 1.4], 0, UP, 4, "back", { front: WOODEN, side: WOODEN, tread: P.wood, second: "#dba77a" }); s.ledges.push([-5.6, FRONT + 0.8, 0, 0.6], [-3.6, FRONT + 0.8, 0, 0.6]);
  lay(6.4, 2.2, (b) => b.dot(0, 0, 300, 98, "#f3cfa0"), 0.8, UP + 0.004, -2.6, { bare: 0 });
  for (let x = -2.9; x < 6.6; x += 1.05) { put(0.7, 0.4, (b) => { F.cut(b, "M-24 0C-24 -30 24 -30 24 0Z", GOLD, 5); b.ink("M-10 -4V-18M0 -4V-21M10 -4V-18", 3.4, { again: 0 }); }, x, UP, FRONT + 0.08, { sheets: 3 }); }
  // A painted sky, three rows of sea and a ship between them
  far(15, 4.9, (b) => { b.fill("M-750 -490H750V0H-750Z", "#6a7fb8", F.quiet); b.fill("M-750 -240C-400 -330 -100 -210 260 -290C480 -330 640 -280 750 -300V0H-750Z", "#8fa3d0", F.quiet); for (let i = 0; i < 18; i++) F.star(b, -690 + ((i * 251) % 1380), -466 + ((i * 97) % 190), 12 + (i % 3) * 5, P.cream, 0); }, 0, UP, BACK + 0.1);
  hang(put(2, 2, (b) => { F.disc(b, 0, -92, 78, 78, GOLD, 6); b.dot(-24, -100, 5, 6, "#0b090c"); b.dot(20, -100, 5, 6, "#0b090c"); b.ink("M-24 -74C-10 -60 12 -60 24 -76", 5, { again: 0 }); b.dot(-42, -82, 10, 7, P.coral); b.dot(40, -84, 10, 7, P.coral); }, 0, 0, 0), -2.7, 2.35, BACK + 0.6, { up: 3, top: 1.7, swing: 0.06 });
  s.clouds([[0.2, 3.3, BACK + 0.7, 0.5], [5, 2.9, BACK + 0.8, 0.42]]);
  const roll = (z, tone, foam, y, n) => { const m = put(15.4, 1.4, wave(tone, foam), 0, UP + y, z, { sheets: 3 }); s.loose.add(m); s.move((t) => { m.position.x = Math.sin(t * 0.7 + n) * 0.26; m.position.y = UP + y + Math.sin(t * 1.4 + n) * 0.03; }); };
  roll(BACK + 1.15, P.deep, P.blue, 0.34, 0); roll(BACK + 1.85, P.blue, P.pale, 0.14, 2.1); roll(BACK + 2.55, P.water, P.cream, -0.06, 4.2);
  const boat = new THREE.Group(), hull = put(3.8, 4.3, ship, 0, 0, 0, { to: boat, scale: 0.8 }); void hull; boat.position.set(2.6, UP + 0.5, BACK + 1.5); world.add(boat); s.loose.add(boat); s.move((t) => { boat.rotation.z = Math.sin(t * 0.9) * 0.05; boat.position.y = UP + 0.5 + Math.sin(t * 1.4) * 0.05; });
  thing("ship", [2.6, BACK + 2.6, 1.6, 0.1], 3, [], { y: UP, high: 3.6 }); block(0, BACK + 2.4, 6.6, 0.3);
  for (const k of [-1, 1]) { s.leafy(put(2.7, 5.2, curtain, k * 5.55, UP - 0.1, FRONT - 0.35)).scale.setX(k < 0 ? 1 : -1); block(k * 6.1, FRONT - 0.4, 0.5, 0.2); }
  s.screen(put(13.6, 1.3, (b) => { for (let i = 0; i < 12; i++) { const x = -672 + i * 112; b.fill(`M${x} -120H${x + 112}V-50C${x + 104} 6 ${x + 8} 6 ${x} -50Z`, i % 2 ? P.red : "#b9443f", F.quiet); b.ink(`M${x} -52C${x + 8} 6 ${x + 104} 6 ${x + 112} -52M${x} -118V-52`, 5.4, { tip: 0.5 }); b.ink(`M${x + 12} -32C${x + 30} -10 ${x + 82} -10 ${x + 100} -32`, 6, { color: GOLD, tip: 0.8, again: 0 }); } }, 0, 4.35, FRONT - 0.3, { sheets: 2 }), 0, FRONT - 0.3, 6.6, 4.3, 5.6);

  // In front, everything that makes it work
  thing("costumes", [-8.6, 0.5, 1.4, 0.25], 3.2, [put(3.2, 3.1, rack, -8.6, 0, 0.5)], { high: 2.9 });
  const lamp = put(2, 2.4, spot, 7.9, 0, 1.4); put(0.5, 1.1, (b) => { b.dot(0, -50, 12, 48, "#ffe7a6"); b.ink(F.oval(0, -50, 12, 48), 5); }, 7.24, 1.62, 1.44, { lit: true, tilt: 0.42, sheets: 1 });
  thing("spotlight", [7.9, 1.4, 0.5, 0.25], 2.7, [lamp]);
  thing("chair", [3.9, 0.9, 0.6, 0.25], 2.2, [put(2.3, 1.9, director, 3.9, 0, 0.9)]);
  thing("chest", [-0.2, 0.2, 1, 0.3], 1.8, [put(3.2, 1.7, trunk, -0.2, 0, 0.2)]);
  put(1.4, 3.6, (b) => { b.ink("M-44 -4L-14 -300M44 -4L14 -300M60 -4L20 -296", 11, { tip: 0.95, again: 0 }); let d = ""; for (let i = 0; i < 7; i++) d += `M${-38 + i * 4} ${-36 - i * 40}H${38 - i * 4}`; b.ink(d, 9, { tip: 1, again: 0 }); b.ink("M-43 -6L-15 -296M43 -6L15 -296", 4, { color: P.wood, tip: 1 }); F.cut(b, "M-16 -304H20L16 -340H-12Z", P.blue, 5); }, 9.9, 0, -0.5); block(9.9, -0.5, 0.45, 0.2);
  // The house, empty for now, with an aisle up the middle
  for (const [z, y] of [[4.6, 0], [6, 0]]) for (const k of [-1, 1]) s.screen(put(7, 1.4, seats(7), k * 5.2, y, z), k * 5.2, z, 3.4, 0, 1.2);
  for (const k of [-1, 1]) block(k * 5.2, 4.6, 3.3, 0.2);
  void line;
  s.areas.push([-10.4, 10.4, FRONT + 0.55, 4.6], [-5.1, -4.1, -2.4, 0.4], [-5.2, 5.2, BACK + 3.05, FRONT - 0.15]);
  return s.finish({
    start: [0.4, 2.5], sky: "#5a3346", light: [0.96, 0.9, 0.95], view: { x: [-4.4, 4.4], z: [-2.6, 2], reach: 0.98, wide: 2.8, lift: 0.6 },
    places: {
      yachiru: [[1.6, -2.4, 7], [-2.6, -2.6, 6], [-5.8, 1.8, 5]],
      yoruichi: [[2.4, 1.9, 7], [5.8, 2.4, 5], [-2.4, 1.8, 5], [-6.6, 2.2, 5]],
      sheilfer: [[-0.6, -2.7, 7], [6.2, 0.4, 5], [-4.8, 2.8, 5], [3.6, -2.6, 5]],
    },
  });
}
