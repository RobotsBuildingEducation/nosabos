import { P } from "../brush";
import { town } from "../cards";
import * as F from "./props";
import { stage } from "./stage";

// The lobby of a hotel that was grand once: a desk under its keys, a lift, and
// a staircase to the rooms.
const TEAL = "#6d9c9b", DEEP = "#4f7a80", GOLD = P.mustard, Z = -5.4, TOP = 2.1;

function keys(b) {
  F.slab(b, -150, -190, 300, 190, P.woodDeep, 6);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
    const x = -136 + i * 46, y = -176 + j * 43; b.fill(F.rect(x, y, 40, 36), "#6b3f4a", F.quiet); b.ink(`M${x} ${y + 36}V${y}H${x + 40}`, 3.4, { tip: 0.4, again: 0 });
    const k = (i * 7 + j * 5) % 6;
    if (k < 3) { b.ink(`M${x + 20} ${y + 4}v7`, 3.4); b.dot(x + 20, y + 21, 8, 10, [GOLD, P.coral, P.cream][k]); b.ink(F.oval(x + 20, y + 21, 8, 10), 3, { again: 0 }); } else if (k === 4) { b.at(x + 20, y + 32, -0.1, () => F.slab(b, -14, -16, 28, 15, P.cream, 3.2)); }
  }
}
function desk(b) {
  b.fill("M-250 -125H250V0H-250Z", "#a9624f"); b.fill("M-250 -125H250V-104H-250Z", GOLD, F.quiet);
  for (let x = -236; x < 236; x += 80) { F.slab(b, x, -90, 70, 72, "#c47a60", 4.6); b.ink(`M${x + 35} -84L${x + 62} -54L${x + 35} -24L${x + 8} -54Z`, 4.2, { color: GOLD, tip: 0.7 }); }
  b.ink("M-250 -103H250M-250 -10H250", 5);
}
function lift(b) {
  F.slab(b, -112, -330, 224, 330, GOLD, 6.4); b.fill("M-92 -300H92V0H-92Z", P.night, F.quiet);
  for (const m of [-1, 1]) { b.fill(F.rect(m < 0 ? -90 : 2, -298, 88, 298), "#b9895a", F.quiet); b.ink(`M${m * 46} -290L${m * 84} -230L${m * 46} -170L${m * 8} -230ZM${m * 46} -150L${m * 84} -90L${m * 46} -30L${m * 8} -90ZM${m * 46} -260V-200M${m * 46} -120V-60`, 4.6, { tip: 0.5 }); }
  b.ink("M0 -298V0M-92 0V-300H92V0", 5.6);
  // Which floor it thinks it is on
  F.cut(b, "M-66 -334C-62 -398 62 -398 66 -334Z", P.cream, 5.4); b.ink("M0 -338L-34 -366", 6); b.dot(0, -338, 6, 6, P.red); b.ink("M-50 -346l8 3M-26 -372l4 7M4 -380v8M34 -368l-5 7M52 -346l-8 3", 3.6, { again: 0 });
  F.slab(b, 126, -170, 24, 44, P.stone, 4.4); b.dot(138, -158, 5, 5, P.red); b.dot(138, -140, 5, 5, P.cream);
}
function trolley(b) {
  b.ink("M-86 -30V-196C-84 -248 84 -248 86 -196V-30", 13, { tip: 1 }); b.ink("M-86 -30V-196C-84 -248 84 -248 86 -196V-30", 6, { tip: 1, color: GOLD });
  F.slab(b, -66, -100, 116, 62, P.coral); b.ink("M-44 -100V-40M28 -100V-40", 5); F.slab(b, -48, -146, 88, 44, P.deep); b.ink("M-14 -146C-14 -157 8 -157 8 -146M-48 -132H40", 4.4);
  F.cut(b, "M-22 -150C-26 -178 20 -178 18 -150Z", P.pink, 5); b.ink("M-28 -150H26", 6);
  F.slab(b, -98, -38, 196, 14, GOLD); for (const x of [-72, 72]) F.disc(b, x, -11, 12, 12, P.plum, 5);
  b.ink("M-10 -226l0 22M10 -226l0 22", 4);
}
function settee(b) {
  // Round, with a palm growing out of the middle
  for (const [r, l, c] of [[-0.9, 104, P.leafDark], [0.9, 104, P.leafDark], [-0.45, 134, P.leafDeep], [0.5, 130, P.leafDeep], [0, 146, P.leaf]]) b.at(0, -150, r, () => { F.cut(b, `M0 0C-20 ${-l * 0.4} -14 ${-l * 0.8} 6 ${-l}C24 ${-l * 0.7} 20 ${-l * 0.3} 0 0Z`, c, 5); b.ink(`M2 -10L5 ${-l * 0.8}`, 3.6, { tip: 0.2, again: 0 }); });
  F.cut(b, "M-52 -74C-50 -170 50 -170 52 -74Z", P.red, 6); b.ink("M-24 -146V-84M24 -146V-84M0 -150V-84", 4.4, { tip: 0.4 });
  b.fill("M-134 -58C-134 -92 134 -92 134 -58V-24C134 6 -134 6 -134 -24Z", P.coral, F.quiet); b.fill("M-134 -50C-134 -22 134 -22 134 -50V-24C134 6 -134 6 -134 -24Z", P.red, F.quiet);
  b.ink("M-135 -58C-135 -93 135 -93 135 -58M-135 -56C-130 -24 130 -24 135 -56M-135 -58V-24C-134 7 134 7 135 -24V-58", 5.8, { tip: 0.45 });
  for (let x = -110; x < 120; x += 22) b.ink(`M${x} ${-10 + Math.abs(x) * 0.05 - 10}v14`, 3.6, { color: GOLD, tip: 0.4, again: 0 });
}
function chandelier(b) {
  b.ink("M0 -170V-60", 7); F.disc(b, 0, -62, 16, 14, GOLD);
  for (const [r, y] of [[118, -34], [70, -78]]) { b.ink(`M${-r} ${y - 14}C${-r * 0.8} ${y + 22} ${r * 0.8} ${y + 22} ${r} ${y - 14}`, 13, { tip: 1 }); b.ink(`M${-r} ${y - 14}C${-r * 0.8} ${y + 22} ${r * 0.8} ${y + 22} ${r} ${y - 14}`, 6, { tip: 1, color: GOLD }); for (const k of [-1, -0.5, 0, 0.5, 1]) { const x = k * r, w = y + 14 - k * k * 28; F.slab(b, x - 5, w - 32, 10, 24, P.cream, 3.6); b.dot(x, w - 42, 6, 10, P.mustard); b.ink(`M${x} ${w - 34}C${x - 9} ${w - 42} ${x - 2} ${w - 50} ${x + 1} ${w - 56}C${x + 9} ${w - 46} ${x + 6} ${w - 38} ${x} ${w - 34}`, 3, { again: 0 }); b.ink(`M${x} ${w + 4}v12`, 3); b.dot(x, w + 20, 5, 7, P.pale); } }
}

export default function hotel(options) {
  const s = stage({ ...options, sun: [-6, 12, -6] });
  const { put, far, box, wall, thing, floor, hang, line, rail } = s;
  floor([-11, 13, Z, 9], (b) => {
    b.fill("M-1200 -700H1400V1000H-1200Z", P.cream); F.tiles(b, [-11, 13, Z, 9], { size: 1, color: "#a88fb0" });
    // A runner from the door to the desk, and another to the stairs
    b.fill("M-370 -170H-170V900H-370Z", P.red); b.ink("M-352 -166V890M-188 -166V890", 7, { color: GOLD, tip: 1 }); b.ink("M-371 -170V900M-169 -170V900M-371 -170H-169", 5.6, { tip: 0.6 });
  }, { base: P.cream });
  far(30, 7, (b) => { b.fill("M-1500 -700H1500V0H-1500Z", "#cfe6e4", F.quiet); b.at(0, -60, 0, () => town(b), 1.1); }, 5, 0.4, -10);
  // Teal and gold, with a fan on every panel
  const holes = [[14.1, 17, 2.75, 5.4]], fan = (b, x, y, r) => { for (let i = 0; i < 5; i++) { const a = Math.PI + (i * Math.PI) / 4; b.ink(`M${x} ${y}L${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`, 4, { color: GOLD, tip: 0.8, again: 0 }); } b.ink(`M${x - r} ${y}C${x - r} ${y - r * 1.34} ${x + r} ${y - r * 1.34} ${x + r} ${y}Z`, 5, { color: GOLD, tip: 0.8, again: 0 }); };
  wall([-10, Z], [12, Z], 6.2, (b, w) => {
    b.fill(F.rect(0, -620, w, 620), TEAL); for (let x = 0, i = 0; x < w; x += 220, i++) { b.fill(F.rect(x, -620, 26, 620), DEEP, F.quiet); b.ink(`M${x} -600V-20M${x + 27} -600V-20`, 5, { tip: 0.6 }); if (i !== 6 && i !== 7) fan(b, x + 124, -470, 52); }
    F.wainscot(b, w, 110, "#8f5a4c", { rail: GOLD, gap: 62 }); F.trim(b, w, 620, GOLD, 26);
  }, { holes, arch: 1, over: (b) => F.frame(b, holes[0], { arch: 1, bars: [2, 1], color: GOLD }), cap: DEEP });
  wall([-10, 4.6], [-10, Z], 6.2, (b, w) => { b.fill(F.rect(0, -620, w, 620), DEEP); F.wainscot(b, w, 110, "#8f5a4c", { rail: GOLD, gap: 62 }); F.trim(b, w, 620, GOLD, 26); F.picture(b, 200, -420, 190, 150, GOLD, F.SCENES[0]); F.picture(b, 560, -400, 130, 170, GOLD, F.SCENES[2]); }, { cap: DEEP });
  wall([12, Z], [12, 4.6], 6.2, (b, w) => { b.fill(F.rect(0, -620, w, 620), DEEP); F.wainscot(b, w, 110, "#8f5a4c", { rail: GOLD, gap: 62 }); F.trim(b, w, 620, GOLD, 26); F.picture(b, 560, -430, 170, 200, GOLD, F.SCENES[3]); }, { cap: DEEP });

  // The desk, and the keys nobody has handed back
  put(3.2, 2.1, keys, -2.7, 1.75, Z + 0.12, { below: 0.1 });
  box(-2.7, 0, -2.6, 5, 1.25, 0.95, { front: desk, side: "#8f4f45", top: "#e9d9d4" });
  const bell = put(0.6, 0.5, (b) => { F.cut(b, "M-20 -6C-20 -32 20 -32 20 -6Z", GOLD, 4.6); F.slab(b, -24, -7, 48, 7, P.plum, 4); b.dot(0, -30, 5, 4, P.plum); }, -2.2, 1.25, -2.35);
  put(1, 0.7, (b) => { F.cut(b, "M-40 -4L-2 -12L36 -4L34 -22L-2 -30L-38 -22Z", P.cream, 4.6); b.ink("M-2 -30V-12M-28 -18L-10 -21M6 -21L26 -18", 3.4); }, -3.5, 1.25, -2.4);
  put(1.1, 1.3, (b) => { b.ink("M0 -4V-60", 7); F.slab(b, -20, -8, 40, 8, GOLD, 4.4); F.cut(b, "M-46 -60C-40 -96 40 -96 46 -60Z", P.leafDeep, 5.4); }, -4.6, 1.25, -2.6);
  thing("bell", [-2.7, -2.6, 2.5, 0.5], 2.1, [bell]);
  thing("lift", [-7.4, Z + 0.15, 1.1, 0.2], 3.4, [put(3.2, 4.2, lift, -7.4, 0, Z + 0.14, { sheets: 2 })], { high: 3.6 });
  thing("luggage", [-7.4, 0.3, 0.9, 0.35], 2.7, [put(2.3, 2.6, trolley, -7.4, 0, 0.3)]);
  thing("settee", [3.4, 0.9, 1.35, 0.55], 2.9, [put(3, 3.1, settee, 3.4, 0, 1.2)]);
  thing("window", [10.2, Z + 0.1, 1.3, 0.2], 2.4, [], { y: TOP, high: 3.3 });

  // Stairs along the wall, up to the landing and the first two rooms
  s.steps([3.2, 7.9, Z, -3.5], 0, TOP, 9, "right", { front: "#d9c3c0", side: "#c3a7ab", tread: P.red, second: P.red });
  box(9.95, 0, (Z - 3.5) / 2, 4.1, TOP, -3.5 - Z, { front: (b) => { b.fill("M-210 -220H210V0H-210Z", "#d9c3c0"); F.slab(b, -70, -170, 130, 170, "#8f5a4c"); b.ink("M-5 -170V0M-18 -84v10M8 -84v10", 5); F.slab(b, 96, -150, 80, 60, GOLD, 4.8); b.ink("M112 -120h46M146 -132l14 12l-14 12", 5); }, side: "#c3a7ab", top: P.red });
  s.raise([7.9, 12, Z, -3.5], TOP, { f: true, l: [Z, -3.5] });
  s.ledges.push([5.55, -3.5, 2.35, 0]);
  const slope = (x) => Math.min(1, (x - 3.2) / 4.7) * TOP;
  rail([[3.2, 1.05, -3.45], [7.9, TOP + 1, -3.45], [12, TOP + 1, -3.45]], 0.11, GOLD);
  for (let x = 3.5; x < 12; x += 0.55) line([[x, slope(x) + 0.05, -3.45], [x, slope(x) + 0.95, -3.45]], 0.045);
  line([[3.2, 0, -3.45], [3.2, 1.3, -3.45]], 0.16, { color: P.woodDeep, tip: 1 });
  put(0.5, 0.5, (b) => F.disc(b, 0, -14, 14, 14, GOLD, 5), 3.2, 1.25, -3.4);
  thing("palm", [-9.1, -3.6, 0.35, 0.3], 2.7, [s.leafy(put(3.2, 2.8, (b) => F.palm(b, GOLD), -9, 0, -3.7))]);
  hang(put(2.8, 2.1, chandelier, 0, 0, 0, { below: 0.4 }), 1, 4.3, -0.8, { up: 4, top: 1.6, swing: 0.03 });
  s.screen(put(3, 1.5, (b) => { b.ink("M-120 -90V-4M120 -90V-4", 16, { tip: 0.9 }); b.ink("M-120 -88V-6M120 -88V-6", 8, { color: GOLD, tip: 1 }); b.dot(-120, -96, 14, 13, GOLD); b.dot(120, -96, 14, 13, GOLD); b.ink("M-120 -78C-60 -30 60 -30 120 -78", 19, { tip: 1 }); b.ink("M-120 -78C-60 -30 60 -30 120 -78", 11, { color: P.red, tip: 1 }); }, 6.4, 0, 5.2), 6.4, 5.2, 1.4, 0, 1.2);
  s.screen(s.leafy(put(3.2, 2.8, (b) => F.palm(b, GOLD), -9.6, 0, 5.7, { scale: 1.1 })), -9.6, 5.7, 1.4, 0, 3);
  s.areas.push([-9.4, 11.4, -1.9, 4.4], [-9.4, 2.7, -4.6, -1.8], [2.4, 11.4, -3.2, -1.8], [2.4, 11.3, Z + 0.45, -3.75]);
  return s.finish({
    start: [-2.7, 3], sky: "#dcebe6", view: { x: [-3.6, 6], z: [-2.6, 2.4], reach: 0.97, wide: 2.4, lift: 0.45 },
    places: {
      neko: [[0.6, -2.6, 8], [-2.4, -3.7, 4], [-0.4, -1.6, 5], [-5.4, -1.2, 6], [1, 2.2, 5]],
      yoruichi: [[-0.6, 0.4, 5], [9.6, -4.4, 5, "away"], [5.6, 2.4, 5], [-5.4, 2.4, 4]],
      jiraiya: [[1.2, -0.8, 5], [-5.6, 1.2, 5], [7.4, -1, 5], [3.6, 2.8, 5]],
    },
  });
}
