import * as THREE from "three";
import { P } from "../brush";
import { grove, tuft } from "../cards";
import { v } from "../paper";
import * as F from "./props";
import { stage } from "./stage";

// A travelling fair after dark. The tent in the middle belongs to somebody who
// says they can see tomorrow.
const GOLD = P.mustard, DARK = "#6b4a86", FRONT = -1.3;

function roof(b) {
  const top = -330, lip = 0, a = 540, edge = `M${-a} ${lip}C-300 -70 -120 -150 0 ${top}C120 -150 300 -70 ${a} ${lip}Z`;
  b.fill(edge, DARK, F.quiet);
  b.within(edge, () => { for (let i = -4; i <= 4; i += 1) if (i % 2 === 0) b.fill(`M0 ${top}C${i * 26 - 10} -160 ${i * 90 - 40} -70 ${i * 120 - 60} 10H${i * 120 + 60}C${i * 90 + 40} -70 ${i * 26 + 10} -160 0 ${top}Z`, GOLD, F.quiet); });
  b.ink(`M${-a} ${lip}C-300 -70 -120 -150 0 ${top}C120 -150 300 -70 ${a} ${lip}`, 8, { tip: 0.6 });
  for (let i = -4; i < 4; i++) b.ink(`M0 ${top}C${i * 26 + 12} -160 ${i * 90 + 42} -70 ${i * 120 + 60} 4`, 5, { tip: 0.5, again: 0 });
  for (let i = 0; i < 9; i++) { const x = -a + i * 120; b.fill(`M${x} -4H${x + 120}V24C${x + 112} 62 ${x + 8} 62 ${x} 24Z`, i % 2 ? P.cream : P.coral, F.quiet); b.ink(`M${x} 22C${x + 8} 62 ${x + 112} 62 ${x + 120} 22`, 6.4, { tip: 0.6 }); }
  b.ink(`M${-a} -4H${a}M${-a} -4V24M${a} -4V24`, 6); b.ink(`M0 ${top}V${top - 60}`, 7); F.cut(b, `M2 ${top - 60}C24 ${top - 74} 40 ${top - 46} 70 ${top - 58}L64 ${top - 26}C40 ${top - 14} 22 ${top - 40} 2 ${top - 28}Z`, P.red, 5);
}
const drape = (b) => { F.cut(b, "M-56 -360H60C64 -260 20 -200 -14 -150C4 -90 6 -40 -2 0H-58Z", P.coral, 6.4); b.ink("M-30 -356C-26 -260 -44 -200 -40 -150C-42 -90 -34 -40 -36 -4M8 -356C14 -270 -14 -210 -26 -152M34 -354C34 -290 14 -230 -10 -170", 5, { tip: 0.3 }); b.ink("M-56 -150C-40 -138 -20 -140 -10 -154", 13, { tip: 1 }); b.ink("M-56 -150C-40 -138 -20 -140 -10 -154", 6, { color: GOLD, tip: 1 }); };
function seerTable(b) {
  F.cut(b, "M-96 -92C-60 -104 60 -104 96 -92C104 -60 112 -20 118 0C80 12 40 -4 0 6C-40 -4 -80 12 -118 0C-112 -20 -104 -60 -96 -92Z", P.plum, 6);
  for (const [x, y, r] of [[-66, -40, 11], [-20, -56, 8], [28, -30, 12], [74, -54, 9], [-40, -14, 7], [66, -14, 7]]) F.star(b, x, y, r, GOLD, 0); b.ink("M-98 -90C-60 -78 60 -78 98 -90", 5);
  // Three cards face down, and one turned over
  for (const [x, r, c] of [[-70, -0.2, P.red], [-52, 0.05, P.red], [66, 0.15, P.cream]]) b.at(x, -96, r, () => F.slab(b, -11, -22, 22, 28, c, 4)); F.star(b, 66, -103, 7, GOLD, 0);
  F.cut(b, "M-26 -92L-18 -108H18L26 -92Z", GOLD, 5);
}
function crystal(b) { b.dot(0, -34, 34, 34, "#bfe3ee"); b.dot(8, -26, 22, 20, "#a9cdf0"); b.ink("M-14 -26C-6 -44 10 -20 18 -38", 5, { color: P.pink, tip: 0.3 }); F.star(b, 6, -50, 6, P.cream, 0); b.ink(F.oval(0, -34, 34), 5.6, { tip: 0.5 }); b.ink("M-22 -44C-20 -54 -12 -60 -4 -61", 5, { color: P.cream, tip: 0.3, again: 0 }); }
function wagon(b) {
  b.fill("M-190 -240H190V0H-190Z", "#4f8a78"); for (let x = -160; x < 190; x += 40) b.ink(`M${x} -234V-46`, 4, { tip: 0.4, again: 0 }); b.fill("M-190 -44H190V0H-190Z", P.red, F.quiet); b.ink("M-190 -45H190", 5);
  for (let x = -170; x < 180; x += 68) { F.star(b, x + 16, -22, 12, GOLD, 3.6); }
  F.slab(b, 60, -214, 92, 170, P.red, 6); F.slab(b, 76, -198, 60, 56, GOLD, 5); b.dot(136, -112, 5, 5, GOLD);
  F.slab(b, -138, -200, 124, 92, GOLD, 6); b.ink("M-76 -200V-108M-138 -154H-14", 5); F.cut(b, "M-138 -200H-92C-96 -170 -112 -150 -138 -142Z", P.coral, 4.6); F.cut(b, "M-14 -200H-60C-56 -170 -40 -150 -14 -142Z", P.coral, 4.6);
}
function popcorn(b) {
  F.disc(b, -52, -34, 34, 34, P.red, 6); b.ink("M-52 -66V-2M-84 -34H-20M-74 -56L-30 -12M-30 -56L-74 -12", 4); F.disc(b, 60, -20, 20, 20, P.plum, 5); b.ink("M96 -88L132 -104", 9);
  F.slab(b, -88, -98, 184, 54, P.red, 6); b.fill("M-88 -82H96V-74H-88Z", GOLD, F.quiet); F.star(b, 4, -70, 17, GOLD, 4);
  F.slab(b, -78, -206, 164, 108, "#e6efef", 6); const heap = "M-76 -100V-140C-66 -160 -50 -150 -44 -164C-30 -178 -14 -160 0 -170C18 -182 34 -164 46 -160C60 -162 74 -150 84 -138V-100Z"; b.fill(heap, P.cream, F.quiet); b.ink("M-76 -140C-66 -160 -50 -150 -44 -164C-30 -178 -14 -160 0 -170C18 -182 34 -164 46 -160C60 -162 74 -150 84 -138", 5); for (let i = 0; i < 12; i++) b.ink(`M${-62 + ((i * 47) % 134)} ${-112 - ((i * 23) % 34)}c-6 -8 8 -12 9 -3`, 3.6, { color: "#dfa64a", again: 0 });
  for (let i = 0; i < 6; i++) { const x = -92 + i * 33; b.fill(`M${x} -236H${x + 33}V-208C${x + 30} -194 ${x + 3} -194 ${x} -208Z`, i % 2 ? P.cream : P.red, F.quiet); b.ink(`M${x} -209C${x + 3} -194 ${x + 30} -194 ${x + 33} -209`, 4.6, { again: 0 }); } b.ink("M-94 -236H108M-93 -236V-208M106 -236V-208", 6);
}
function palmSign(b) {
  b.ink("M0 -100V-2", 14, { tip: 0.9 }); b.ink("M0 -98V-6", 6, { color: P.wood, tip: 1 });
  F.slab(b, -62, -262, 124, 168, P.plum, 6.4); F.cut(b, "M-30 -112C-42 -140 -44 -166 -40 -190C-38 -200 -26 -200 -26 -188L-24 -174L-22 -222C-20 -234 -8 -234 -8 -222V-180L-4 -234C-2 -246 10 -246 10 -234L10 -180L16 -222C18 -232 30 -232 28 -220L24 -160L36 -172C46 -180 54 -168 46 -160C34 -146 32 -126 24 -112Z", P.cream, 5); F.star(b, 0, -146, 14, P.red, 3.6);
}
function slide(b) {
  F.cut(b, "M-90 0L-60 -480H60L90 0Z", P.cream, 8); b.within("M-90 0L-60 -480H60L90 0Z", () => { for (let i = 0; i < 5; i++) b.fill(`M-110 ${-i * 110}L110 ${-i * 110 - 60}V${-i * 110 - 110}L-110 ${-i * 110 - 50}Z`, P.red, F.quiet); });
  F.cut(b, "M-84 -478L0 -590L84 -478Z", P.deep, 8); b.ink("M0 -588V-630", 7); b.ink("M-90 0L-60 -480M60 -480L90 0", 8); b.ink("M110 -400C150 -300 -140 -290 -120 -200C-100 -120 150 -130 150 -20", 26, { tip: 1 }); b.ink("M110 -400C150 -300 -140 -290 -120 -200C-100 -120 150 -130 150 -20", 14, { color: GOLD, tip: 1 });
}
const wheelArt = (b) => { const R = 330; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; b.ink(`M0 0L${Math.cos(a) * R} ${Math.sin(a) * R}`, 9, { color: P.coral, tip: 1, again: 0 }); } for (const [r, w, c] of [[R, 20, "#0b090c"], [R, 9, GOLD], [R * 0.62, 16, "#0b090c"], [R * 0.62, 7, P.pink]]) b.ink(F.oval(0, 0, r), w, { color: c, tip: 1, from: 0, to: 0, again: 0 }); F.star(b, 0, 0, 58, GOLD, 6); };
const flame = (k) => (b) => { F.cut(b, `M-34 0C-60 -40 -30 -66 -${22 - k * 6} -112C-4 -92 0 -84 4 -72C12 -96 ${16 + k * 8} -110 14 -138C48 -108 58 -40 34 0Z`, P.coral, 5.4); b.fill("M-16 0C-30 -26 -10 -44 -4 -70C10 -52 26 -30 16 0Z", GOLD, F.quiet); };

export default function fair(options) {
  const s = stage({ ...options, sun: [-7, 11, -5] });
  const { put, far, box, wall, thing, block, floor, line, rail, hang, world, lay } = s;
  s.ground("#6f9a72", -0.03, -13);
  floor([-18, 20, -9, 9], (b) => {
    b.fill("M-1900 -1000H2100V1000H-1900Z", "#6f9a72");
    for (let i = 0; i < 44; i++) { const x = -1780 + b.roll() * 3700, y = -880 + b.roll() * 1700, l = 60 + b.roll() * 150; b.fill(`M${x} ${y}C${x + l * 0.3} ${y - 20} ${x + l * 0.7} ${y - 18} ${x + l} ${y}C${x + l * 0.6} ${y + 12} ${x + l * 0.3} ${y + 12} ${x} ${y}Z`, i % 3 ? "#648d6c" : "#80a97d", F.quiet); }
    // Trodden by everybody who came tonight
    b.fill("M-240 -160H240C330 -40 500 20 900 0C1300 -20 1700 20 2100 10V210C1600 230 1100 260 700 270C520 420 420 700 440 1000H-420C-440 700 -480 460 -640 330C-900 240 -1400 260 -1900 250V60C-1400 40 -900 60 -620 20C-420 -20 -300 -80 -240 -160Z", "#e6c7a8"); b.ink("M-240 -160C-300 -80 -420 -20 -620 20C-900 60 -1400 40 -1890 60M240 -160C330 -40 500 20 900 0C1300 -20 1700 20 2090 10M-1890 250C-1400 260 -900 240 -640 330C-480 460 -440 700 -420 990M2090 210C1600 230 1100 260 700 270C520 420 420 700 440 990", 5, { tip: 0.4 });
    for (const [x, y] of [[-300, 260], [180, 330], [900, 110], [-1100, 150], [-90, 560], [560, 160]]) b.ink(`M${x} ${y}l30 -9M${x + 50} ${y - 4}l22 -6`, 6, { tip: 0.4 });
  }, { base: "#6f9a72" });
  far(50, 3.2, (b) => grove(b, 5000, ["#4f7a72", "#3f5f6c"]), 0, -0.3, -12.6);
  // Up on threads: a moon and some stars
  hang(far(2.4, 2.4, (b) => { b.dot(0, -110, 92, 92, "#fff0c9"); b.ctx.globalCompositeOperation = "destination-out"; b.dot(44, -134, 78, 78, "#000000"); b.ctx.globalCompositeOperation = "source-over"; }, 0, 0, 0, { lit: true }), -5.4, 2.7, -20, { up: 8, top: 1.7, swing: 0.1 });
  for (const [x, y, r] of [[-13, 4, 15], [-9.4, 5, 10], [-1.6, 5.2, 12], [2.6, 4.2, 16], [6.4, 5.3, 11], [13.6, 4.6, 15], [17, 5.4, 10]]) hang(far(0.7, 0.7, (b) => F.star(b, 0, -34, r * 1.5, "#ffe7a6", 0), 0, 0, 0, { lit: true }), x, y, -19, { up: 5, top: 0.5, swing: 0.12 });

  // The big wheel goes round; its cabins stay the right way up
  const spin = new THREE.Group(), rim = far(7.2, 7.2, wheelArt, 0, 0, 0, { below: 3.6 }), cabins = Array.from({ length: 8 }, (_, i) => far(1.2, 1.1, (b) => { b.ink("M-30 -84L0 -100L30 -84", 5); F.cut(b, "M-40 -48H40C36 -14 20 0 0 0C-20 0 -36 -14 -40 -48Z", [P.coral, P.blue, P.pink, P.leaf][i % 4], 6); F.cut(b, "M-46 -84C-30 -104 30 -104 46 -84Z", GOLD, 5); b.ink("M-32 -84V-48M32 -84V-48", 5); }, 0, 0, 0));
  spin.add(rim, ...cabins); spin.position.set(9.6, 3.5, -10.4); spin.scale.setScalar(0.82); world.add(spin); s.loose.add(spin);
  far(5, 6.4, (b) => { b.ink("M-160 0L0 -330L160 0", 22, { tip: 1 }); b.ink("M-160 0L0 -330L160 0", 11, { color: P.deep, tip: 1 }); b.ink("M-90 -140H90", 9); }, 9.6, 0, -10.3, { scale: 1.06 });
  // Somebody else's tent, further off
  far(3.4, 3.4, (b) => { b.fill("M-120 -130H120V0H-120Z", P.cream, F.quiet); for (let i = 0; i < 6; i += 2) b.fill(F.rect(-120 + i * 40, -130, 40, 130), P.deep, F.quiet); F.cut(b, "M-26 0L0 -110L26 0Z", P.plum, 5); b.ink("M-120 -130V-4M120 -130V-4M-120 -4H120", 6); F.cut(b, "M-150 -126C-80 -150 -20 -210 0 -290C20 -210 80 -150 150 -126Z", P.deep, 6.4); b.fill("M-60 -130C-30 -170 -8 -220 0 -280C8 -220 30 -170 60 -130Z", P.cream, F.quiet); b.ink("M-60 -130C-30 -170 -8 -220 0 -280C8 -220 30 -170 60 -130M-150 -126H150", 5); F.cut(b, "M2 -290L38 -304L2 -318Z", P.red, 4); }, 12.4, 0, -7.4);
  s.move((t) => { const a = t * 0.14; rim.rotation.z = -a; cabins.forEach((c, i) => { const k = -a + (i * Math.PI) / 4; c.position.set(Math.cos(k) * 3.3, Math.sin(k) * 3.3 - 0.95, 0.05); }); });
  far(4, 6.6, slide, -12.4, -0.2, -9, { scale: 0.86 });

  // The tent: canvas round the back, its roof and the two drapes in front
  const ring = [[-4.6, FRONT], [-3.8, -3.3], [-1.5, -4.7], [1.5, -4.7], [3.8, -3.3], [4.6, FRONT]];
  ring.slice(1).forEach((p, i) => wall(ring[i], p, 3.7, (b, w) => { const n = Math.round(w / 74), k = w / n; for (let j = 0; j < n; j++) b.fill(F.rect(j * k, -370, k + 1, 370), (i + j) % 2 ? DARK : "#8a62a4", F.quiet); let d = ""; for (let j = 1; j < n; j++) d += `M${j * k} -366V-4`; b.ink(d, 4, { tip: 0.4, again: 0 }); b.ink(`M0 -4H${w}M2 -366V0`, 5); }, { thick: 0 }));
  s.screen(put(11.4, 5, roof, 0, 3.55, FRONT + 0.05, { below: 0.7, sheets: 4 }), 0, FRONT, 5, 3.2, 7);
  for (const k of [-1, 1]) { put(1.5, 3.8, drape, k * 4.2, 0, FRONT + 0.02, { sheets: 4 }).scale.setX(k < 0 ? 1 : -1); rail([[k * 4.75, 0, FRONT + 0.1], [k * 4.75, 3.6, FRONT + 0.1]], 0.11, P.wood); block(k * 4.45, FRONT, 0.3, 0.12); }
  lay(6.4, 2.5, (b) => { b.fill("M-300 -112H300V112H-300Z", P.red); b.ink("M-300 -112H300V112H-300Z", 6); b.ink("M-276 -92H276V92H-276Z", 6, { color: GOLD, tip: 1 }); for (let x = -220; x < 240; x += 88) b.ink(`M${x} -50L${x + 40} 0L${x} 50L${x - 40} 0Z`, 5, { color: GOLD, tip: 0.8 }); }, 0, 0, -2.6);
  const ball = put(0.9, 0.9, crystal, 0, 1.05, -2.66, { lit: true });
  thing("crystal", [0, -2.75, 1.1, 0.4], 2.1, [put(2.7, 1.5, seerTable, 0, 0, -2.72), ball]);
  for (const [x, y, c] of [[-2.4, 2.5, GOLD], [2.3, 2.7, P.pink], [-0.9, 3, P.cream], [1.1, 3.05, GOLD]]) hang(put(0.6, 0.6, (b) => F.star(b, 0, -28, 24, c, 4.6), 0, 0, 0, { lit: true }), x, y, -3.4, { up: 1.4, top: 0.5, swing: 0.16 });
  for (const [x, z, c] of [[-3.1, -2.7, P.blue], [3.1, -2.8, P.coral]]) { put(1.4, 0.7, (b) => { F.cut(b, "M-56 -10C-62 -46 62 -46 56 -10C40 6 -40 6 -56 -10Z", c, 5.6); b.dot(0, -32, 5, 4, GOLD); }, x, 0, z); block(x, z, 0.5, 0.2); }

  // Next door: a wagon with somebody home, and something to eat
  const van = box(-8.7, 0.55, -2.9, 3.9, 2.4, 1.9, { front: wagon, side: "#3f7264", top: P.plum, base: "#4f8a78", bright: true });
  const arch = put(4.6, 1, (b) => { F.cut(b, "M-216 0C-190 -84 190 -84 216 0Z", P.plumMid, 6.4); b.ink("M-120 -52V-4M0 -62V-4M120 -52V-4", 4); }, -8.7, 2.9, -1.92, { below: 0.03 });
  const hoops = [-10, -7.4].map((x) => put(1.1, 1.2, (b) => { F.disc(b, 0, -50, 50, 50, P.red, 6); b.dot(0, -50, 36, 36, "#3b4a5e"); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; b.ink(`M${Math.cos(a) * 44} ${-50 + Math.sin(a) * 44}L${-Math.cos(a) * 44} ${-50 - Math.sin(a) * 44}`, 7, { color: P.red, tip: 1, again: 0 }); } b.ink(F.oval(0, -50, 36), 4); F.disc(b, 0, -50, 11, 11, GOLD, 4.4); }, x, 0, -1.86, { sheets: 4 }));
  put(1.3, 0.92, (b) => { b.fill("M-61 -90H61V0H-61Z", "#ffd97f", F.quiet); b.ink("M0 -90V0M-61 -45H61", 5); }, -9.46, 1.63, -1.93, { lit: true, sheets: 1, below: 0 });
  thing("wagon", [-8.7, -2.8, 2, 0.95], 2.4, [van, arch, ...hoops], { high: 3.6 });
  s.steps([-8.1, -7.2, -1.9, -1.3], 0, 0.4, 2, "back", { front: P.woodDeep, side: P.woodDeep, tread: P.wood, second: P.wood, walk: false }); block(-7.65, -1.6, 0.45, 0.3);
  thing("popcorn", [8, -1.1, 1, 0.35], 2.8, [put(2.6, 2.6, popcorn, 8, 0, -1.1)]);
  thing("sign", [5.9, 0.3, 0.5, 0.2], 3, [put(1.5, 2.8, palmSign, 5.9, 0, 0.3)], { high: 2.7 });
  // A fire, and logs to sit on
  lay(4, 2, (b) => b.dot(0, 0, 184, 88, "#e3ab7e"), -5.6, 0.004, 1.5, { lit: true, bare: 0 });
  put(1.6, 0.5, (b) => { for (const [x, r] of [[-20, 0.18], [22, -0.2], [0, 0]]) b.at(x, -10, r, () => F.slab(b, -46, -14, 92, 20, P.woodDeep, 5)); }, -5.6, 0, 1.55);
  const fire = [0, 1].map((k) => s.leafy(put(1.4, 1.6, flame(k), -5.6, 0.16, 1.5 + k * 0.02, { lit: true, below: 0.04 }))); s.loose.add(fire[0]); s.loose.add(fire[1]); s.move((t) => { const k = t ? Math.floor(t * 6) % 2 : 0; fire[0].visible = k === 0; fire[1].visible = k === 1; });
  thing("fire", [-5.6, 1.5, 0.5, 0.2], 1.9, []);
  put(1.9, 0.7, (b) => { F.cut(b, "M-76 -6V-38H70V-6C40 4 -50 4 -76 -6Z", P.woodDeep, 5.6); F.disc(b, 72, -22, 12, 17, P.wood, 5); b.ink("M72 -30c6 2 4 14 -2 12M-50 -26h44M-20 -14h50", 4); }, -8, 0, 1.6); block(-8, 1.6, 0.8, 0.16);
  // Lamps on strings, from the tent out to both sides
  const string = (a, b, sag, n) => { const at = (t) => v(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * sag, a[2] + (b[2] - a[2]) * t); line([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 0.035, { curve: true, tip: 1 }); for (let k = 1; k < n; k++) { const p = at(k / n), c = [GOLD, P.pink, "#ffe7a6", P.coral, "#a9dcec"][k % 5]; put(0.4, 0.5, (q) => { F.slab(q, -5, -40, 10, 8, P.plum, 3); q.dot(0, -20, 13, 15, c); q.ink(F.oval(0, -20, 13, 15), 4, { again: 0 }); }, p.x, p.y - 0.42, p.z + 0.02, { lit: true, sheets: 1, below: 0.03 }); } };
  rail([[-12, 0, -0.6], [-12, 4.1, -0.6]], 0.1, P.wood); rail([[12.2, 0, -0.6], [12.2, 4.1, -0.6]], 0.1, P.wood);
  string([-5.2, 3.7, FRONT + 0.1], [-12, 4.1, -0.6], 0.6, 8); string([5.2, 3.7, FRONT + 0.1], [12.2, 4.1, -0.6], 0.6, 8);
  for (let i = 0; i < 6; i++) put(0.6, 0.42, (b) => tuft(b, i), [-10.6, 5.4, -4.4, 10.8, -11.4, 9.4][i], 0, [4.6, -2.8, 4.8, 4.2, 0.2, -3.4][i], { sheets: 1 });
  s.screen(s.leafy(put(3.4, 1.9, (b) => { for (const [x, y, r] of [[-86, -56, 52], [70, -52, 50], [-8, -84, 60]]) { b.dot(x, y, r, r * 0.9, "#3f5f6c"); b.ink(`M${x - r} ${y}C${x - r} ${y - r * 1.2} ${x + r} ${y - r * 1.2} ${x + r} ${y}`, 6); } b.fill("M-140 -50H124V4H-140Z", "#3f5f6c", F.quiet); }, -10.4, -0.05, 5.6, { scale: 1.2 })), -10.4, 5.6, 1.7, 0, 1.9);
  s.screen(put(2, 1.9, (b) => { b.ink("M-60 -4V-120M60 -4V-120", 14, { tip: 0.9 }); b.ink("M-80 -96H80M-80 -46H80", 17, { tip: 1 }); b.ink("M-80 -96H80M-80 -46H80", 9, { color: P.wood, tip: 1 }); F.slab(b, -46, -158, 92, 56, GOLD, 6); b.ink("M-22 -130H14M2 -142L18 -130L2 -118", 6); }, 10.4, 0, 5.4, { scale: 1.15 }), 10.4, 5.4, 1, 0, 1.9);
  s.areas.push([-11.6, 11.7, -0.95, 4.6], [-4, 4, -2.3, 0], [-3.5, 3.5, -3.9, -2]);
  return s.finish({
    start: [0.2, 2.6], sky: "#4a4276", light: [0.74, 0.72, 0.98], view: { x: [-6, 6.8], z: [-2.4, 2.6] },
    places: {
      yoruichi: [[0, -3.6, 12], [-1.8, -2, 6], [1.8, -1.8, 5]],
      yachiru: [[1.7, 0.4, 5], [7.2, 0.4, 6], [-3.6, 2.2, 5], [3.4, 3, 4]],
      sheilfer: [[-3.9, 0.7, 6], [4.2, 1.6, 5], [9.4, 0.6, 5], [-1.2, 3.8, 5]],
    },
  });
}
