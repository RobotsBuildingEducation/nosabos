import { P } from "../brush";
import { canopy, clayHouse, flower, grove, hills, trunk, tuft } from "../cards";
import { v } from "../paper";
import * as F from "./props";
import { stage } from "./stage";

// Moving day: a house with its front taken off, half of it already in boxes,
// and the lorry waiting on the grass.
const UP = 0.34, Z = -4.4, L = -1.6, R = 12.6, MID = 6;

function lorry(b) {
  b.fill("M-220 -290H220V0H-220Z", P.cream); b.fill("M-220 -60H220V0H-220Z", P.coral); b.fill("M150 -290H220V-60H150Z", P.shade, F.quiet);
  // A snail, who also carries a house about
  F.cut(b, "M-120 -96C-60 -78 60 -78 104 -92C130 -102 124 -140 104 -146L96 -116C40 -108 -60 -112 -120 -96Z", P.mustard, 5.4);
  F.disc(b, -6, -156, 66, 62, P.leafDeep, 5.6); b.ink("M-44 -150C-40 -196 34 -196 34 -152C32 -120 -20 -122 -20 -150C-18 -172 12 -170 10 -152", 5.4, { tip: 0.4 });
  F.cut(b, "M-34 -206L-6 -240L24 -206Z", P.red, 5); b.ink("M100 -144L96 -172M112 -142L118 -168", 5); b.dot(96, -174, 5, 5, P.plum); b.dot(118, -170, 5, 5, P.plum); b.ink("M100 -126l6 1", 6);
  b.ink("M-216 -286V-4M216 -286V-4M-216 -62H216M-200 -272H190", 5.6);
}
function cab(b) {
  F.cut(b, "M-92 -30V-120L-52 -206H92V-30Z", P.coral, 6); b.fill("M-92 -76H92V-30H-92Z", P.red, F.quiet);
  F.cut(b, "M-72 -124L-42 -188H8V-124Z", P.pale, 5); F.cut(b, "M24 -188H74V-124H24Z", P.pale, 5);
  b.ink("M14 -200V-36M28 -108H44M-92 -78H92", 5); F.disc(b, -80, -62, 10, 11, P.mustard, 4.4); F.slab(b, -104, -44, 40, 16, P.stone);
  b.ink("M-58 -150L-44 -180M38 -140L56 -176", 5, { color: P.cream, tip: 0.3 });
}
function wheel(b) { F.disc(b, 0, -42, 42, 42, P.plum, 6); b.dot(0, -42, 22, 22, P.stone); b.ink(F.oval(0, -42, 22), 4); b.dot(0, -42, 6, 6, "#0b090c"); }
function shelf(b) {
  b.fill("M-92 -250H92V0H-92Z", P.woodDeep); b.fill("M-80 -238H80V-8H-80Z", "#6e4350", F.quiet);
  F.books(b, -78, 34, -178, 56, 3); F.jars(b, -76, -20, -108, 40, 5); b.at(30, -108, 0.5, () => F.books(b, -10, 34, 0, 46, 8));
  F.slab(b, -60, -40, 74, 32, "#d9a877", 4.6); b.fill("M-30 -40H-16V-24H-30Z", P.cream, F.quiet);
  for (const y of [-178, -108]) F.slab(b, -82, y, 164, 11, P.wood, 4.6);
  b.ink("M-92 -250H93V-2H-92V-250M-80 -238V-8M80 -238V-8", 5.6, { tip: 0.5 });
}
function bed(b) {
  F.cut(b, "M-138 0V-150C-134 -176 -104 -176 -100 -150V0Z", P.wood, 5.6); F.cut(b, "M112 0V-92C116 -108 138 -108 142 -92V0Z", P.wood, 5.4);
  F.cut(b, "M-100 -88C-20 -98 60 -96 114 -88V-40H-100Z", P.cream, 5.4); for (let x = -80; x < 110; x += 26) b.ink(`M${x} -88V-46`, 4, { color: P.pale, tip: 1, again: 0 });
  F.slab(b, -102, -42, 216, 18, P.woodDeep); F.cushion(b, -66, -106, -0.12, P.pink, 32);
}
function wardrobe(b) {
  F.slab(b, -82, -276, 164, 268, P.leafDeep, 6); b.fill("M-70 -262H12V-22H-70Z", P.night, F.quiet);
  b.ink("M-70 -232H12", 5); for (const [x, c] of [[-52, P.pink], [-30, P.mustard], [-6, P.blue]]) { b.ink(`M${x} -232v10`, 3.6); F.cut(b, `M${x - 10} -216L${x} -224L${x + 10} -216L${x + 14} -128H${x - 14}Z`, c, 4); }
  F.cut(b, "M12 -262L82 -262V-22H12Z", "#7ba486", 5); b.ink("M26 -244H68V-150H26ZM26 -132H68V-40H26ZM22 -146V-130", 4.2); b.ink("M-74 -8V0M74 -8V0", 9);
}
const marks = {
  glass: (b) => b.ink("M22 -52C22 -34 46 -34 46 -52ZM34 -38V-18M24 -16H44", 4.4, { color: P.woodDeep }),
  up: (b) => b.ink("M22 -20V-48M14 -40L22 -50L30 -40M42 -20V-48M34 -40L42 -50L50 -40", 4.6, { color: P.woodDeep }),
  heart: (b) => b.ink("M34 -18C10 -34 20 -54 34 -42C48 -54 58 -34 34 -18", 4.6, { color: P.red }),
  cat: (b) => b.ink("M18 -20V-50L26 -42H40L48 -50V-20ZM28 -32v3M39 -32v3", 4.4, { color: P.woodDeep }),
};

export default function home(options) {
  const s = stage({ ...options, sun: [-5, 12, -6.5] });
  const { put, far, box, wall, thing, block, floor, line } = s;
  s.ground(P.leaf);
  floor([-16, 17, -7, 9], (b) => {
    b.fill("M-1700 -800H1800V1000H-1700Z", P.leaf);
    for (let i = 0; i < 46; i++) { const x = -1580 + b.roll() * 3260, y = -680 + b.roll() * 1560, l = 60 + b.roll() * 150; b.fill(`M${x} ${y}C${x + l * 0.3} ${y - 20} ${x + l * 0.7} ${y - 18} ${x + l} ${y}C${x + l * 0.6} ${y + 12} ${x + l * 0.3} ${y + 12} ${x} ${y}Z`, i % 3 ? "#8aad6d" : "#a9c88a", F.quiet); }
    // The way in from the lane, worn to the step
    b.fill("M-1700 250C-1200 220 -700 210 -160 20L-160 190C-500 330 -800 420 -1700 470Z", P.path); b.ink("M-1690 250C-1200 220 -720 210 -170 24M-1690 470C-900 420 -560 340 -170 196", 5.4, { tip: 0.4 });
    b.fill("M200 300H420C460 460 520 640 600 900H120C170 620 200 440 200 300Z", P.path); b.ink("M200 306C200 440 170 620 124 890M420 306C460 460 520 640 596 890", 5.4, { tip: 0.4 });
    for (const [x, y] of [[-900, 330], [-640, 270], [-420, 210], [-1200, 370], [300, 480], [330, 640]]) { b.dot(x, y, 34, 20, P.stone); b.ink(F.oval(x, y, 34, 20), 4.4, { tip: 0.4 }); }
    for (const [x, y] of [[-1000, 540], [-300, 520], [-820, 80], [760, 560], [1100, 480], [-1300, 60], [980, 760]]) { b.ink(`M${x} ${y}l-6 -15M${x + 8} ${y}l1 -19M${x + 16} ${y}l9 -14`, 4.4, { tip: 0.3, again: 0 }); flower(b, x + 34, y - 6, x % 200 ? P.cream : P.pink, 9); }
  }, { base: P.leaf });
  far(60, 7.8, hills, 0, -0.6, -22); far(56, 3, (b) => grove(b, 5600, [P.leafDeep, P.leafDark]), 0, -0.3, -13);
  far(3.9, 3.9, clayHouse, -11.6, 0, -7.4); s.clouds([[-8, 8.6, -18, 1.4], [6, 9.6, -20, 1.3]]);
  // A picket fence along the back of the garden
  s.put(13, 1.4, (b) => { b.ink("M-640 -44H640M-640 -86H640", 13, { tip: 1 }); b.ink("M-640 -44H640M-640 -86H640", 6, { color: P.cream, tip: 1 }); for (let x = -620, i = 0; x < 640; x += 38, i++) F.cut(b, `M${x - 12} 0V-104L${x + ((i * 5) % 5) - 2} -${120 + ((i * 7) % 9)}L${x + 12} -104V0Z`, P.cream, 4.4); }, -8.2, 0, -5.7, { sheets: 3 });

  // The house: a floor, three walls and the roof it still has
  s.raise([L, R, Z, 3], UP, { l: [0.1, 1.9], f: [1.9, 4.1], r: true });
  box((L + R) / 2, 0, (Z + 3) / 2, R - L, UP, 3 - Z, { front: P.stone, side: P.stoneDeep, top: (b) => { b.fill("M-720 -380H720V380H-720Z", P.wood); F.boards(b, [-7.1, 7.1, -3.7, 3.7]); } });
  s.steps([L - 0.56, L, 0.1, 1.9], 0, UP, 2, "right", { front: P.stoneDeep, side: P.stoneDeep, tread: P.stone, second: P.stone });
  s.steps([1.9, 4.1, 3, 3.56], 0, UP, 2, "back", { front: P.stoneDeep, side: P.stoneDeep, tread: P.stone, second: P.stone });
  const win = [[2.1, 4.3, 1.35, 3.3]], ghost = (b, x, y, w, h) => { b.fill(F.rect(x, y, w, h), "#fbe3ac", F.quiet); b.ink(`M${x + w / 2} ${y - 12}v7`, 5, { tip: 1 }); };
  wall([L, Z], [MID, Z], 4.4, (b, w) => {
    b.fill(F.rect(0, -440, w, 440), "#f3cd85"); for (let x = 24; x < w; x += 58) b.fill(F.rect(x, -440, 13, 440), "#eebf6d", F.quiet);
    // Paler squares where the pictures used to hang
    ghost(b, 60, -330, 96, 120); ghost(b, 480, -350, 110, 84); ghost(b, 612, -300, 74, 92);
    b.fill(F.rect(0, -24, w, 24), P.cream, F.quiet); b.ink(`M0 -25H${w}`, 5); F.trim(b, w, 440, P.cream, 20);
  }, { y: UP, holes: win, over: (b) => F.frame(b, win[0], { bars: [1, 1] }) });
  const win2 = [[2.5, 4.9, 1.5, 3.4]];
  wall([MID, Z], [R, Z], 4.4, (b, w) => {
    b.fill(F.rect(0, -440, w, 440), "#a9c6d8"); for (let i = 0; i < 17; i++) F.star(b, 40 + ((i * 173) % (w - 70)), -410 + ((i * 97) % 340), 9, P.cream, 0);
    b.fill(F.rect(0, -24, w, 24), P.cream, F.quiet); b.ink(`M0 -25H${w}`, 5); F.trim(b, w, 440, P.cream, 20);
  }, { y: UP, holes: win2, over: (b) => { F.frame(b, win2[0], { bars: [2, 0] }); F.cut(b, "M236 -352C262 -270 252 -200 226 -150H206L212 -352Z", P.coral, 5); F.cut(b, "M504 -352C480 -270 490 -200 514 -150H534L528 -352Z", P.coral, 5); b.ink("M196 -352H544", 8); } });
  wall([MID, -1.7], [MID, Z], 4.4, (b, w) => { b.fill(F.rect(0, -440, w, 440), "#f3cd85"); b.ink("M3 -436V0", 6); }, { y: UP });
  wall([L, -0.7], [L, Z], 4.4, (b, w) => { b.fill(F.rect(0, -440, w, 440), "#f3cd85"); b.ink("M3 -436V0", 6); }, { y: UP });
  wall([R, Z], [R, -0.2], 4.4, (b, w) => { b.fill(F.rect(0, -440, w, 440), "#a9c6d8"); b.ink(`M${w - 3} -436V0`, 6); F.picture(b, 130, -320, 110, 130, P.mustard, F.SCENES[2]); }, { y: UP });
  // Its front door, off its hinges and leaning
  put(1.6, 3.2, (b) => { F.slab(b, -62, -296, 124, 296, P.leafDeep, 6); b.ink("M-46 -278H46V-170H-46ZM-46 -150H46V-20H-46Z", 4.6); F.disc(b, 0, -224, 20, 24, P.pale, 4.4); b.dot(48, -140, 6, 6, P.mustard); }, L - 0.45, 0, -1.1, { tilt: 0.09 });
  put(16, 3.4, (b) => {
    const d = "M-770 0L-560 -210H-60L10 -282L80 -210H600L780 0Z";
    b.fill(d, P.coral); b.within(d, () => { for (let y = -262, j = 0; y < 0; y += 34, j++) { let k = ""; for (let x = -800 + (j % 2) * 25; x < 800; x += 50) k += `M${x} ${y}c4 26 44 26 48 0`; b.ink(k, 4, { tip: 0.4, again: 0, color: P.red }); } });
    b.ink("M-772 0L-560 -211H-58M-62 -210L10 -283L82 -210M78 -211H600L782 0M-776 0H784", 7, { tip: 0.5 }); F.disc(b, 10, -214, 24, 24, P.cream); b.ink("M10 -238V-190M-14 -214H34", 4);
    F.cut(b, "M380 -200V-320H440V-200Z", "#c98572", 6); F.slab(b, 368, -330, 84, 18, P.stone);
  }, (L + R) / 2, UP + 4.4, Z - 0.3, { sheets: 1, below: 0, res: 0.7 });

  // Living room, or what is left of it
  thing("sofa", [0.7, -3, 1.5, 0.5], 2, [put(3.6, 1.9, (b) => F.sofa(b, P.leafDeep, P.leafDark), 0.7, UP, -3), put(1, 1, (b) => F.cushion(b, 0, -40, 0.2, P.mustard), 0.1, UP + 0.62, -2.9)], { y: UP });
  thing("shelf", [4.95, -3.7, 0.92, 0.3], 2.9, [put(2.1, 2.8, shelf, 4.95, UP, -3.7)], { y: UP });
  put(2.6, 0.8, (b) => { F.cut(b, "M-112 0C-124 -18 -124 -36 -112 -52H112V0Z", P.plumMid, 5.4); F.disc(b, 112, -26, 15, 26, P.pink, 5); b.ink("M112 -36C120 -36 120 -16 111 -18", 4); b.ink("M-60 -52V0M50 -52V0", 7, { color: P.cream, tip: 1 }); }, 2, UP, 0.2, { turn: -0.05 });
  block(2, 0.2, 1.15, 0.14);
  thing("lamp", [3.4, -3.4, 0.24, 0.2], 3, [put(1.2, 3, F.standLamp, 3.4, UP, -3.4)], { y: UP });
  const crate = (x, z, w, h, mark, y = UP, turn = 0, d = 0.8) => box(x, y, z, w, h, d, { front: (b) => { b.fill(F.rect(-w * 50, -h * 100, w * 100, h * 100), "#dfb285"); b.fill(F.rect(-9, -h * 100, 18, h * 44), P.cream, F.quiet); b.ink(`M-9 ${-h * 100}v${h * 42}h18v${-h * 42}`, 3.6, { again: 0 }); b.at(w * 50 - 66, -4, 0, () => mark && marks[mark](b)); }, side: "#c08f66", top: "#ecc89d", turn });
  const pile = [crate(4.4, 1.5, 1.3, 0.9, "glass"), crate(4.5, 1.45, 1, 0.7, "cat", UP + 0.9, 0.12)];
  thing("boxes", [4.4, 1.5, 0.65, 0.42], 2.2, pile, { y: UP });
  // Bedroom
  thing("bed", [9.9, -2.9, 1.45, 0.55], 2, [put(3.1, 2, bed, 9.9, UP, -2.9)], { y: UP });
  thing("wardrobe", [7.2, -3.8, 0.85, 0.3], 3, [put(1.9, 3, wardrobe, 7.2, UP, -3.8)], { y: UP });
  crate(11.6, 0.8, 1.2, 0.8, "heart"); block(11.6, 0.8, 0.6, 0.42); crate(8, 0.9, 1.1, 0.75, "up", UP, -0.1); block(8, 0.9, 0.55, 0.42);

  // Outside: the lorry with its back open, and a plank up into it
  const van = box(-7.9, 0.5, -2.1, 4.4, 2.9, 2.2, { front: lorry, bright: true, side: (b) => { b.fill("M-110 -290H110V0H-110Z", P.night); F.slab(b, -84, -96, 90, 96, "#dfb285"); F.slab(b, -70, -170, 74, 72, "#c08f66"); F.slab(b, 20, -70, 70, 70, "#dfb285"); b.ink("M-108 -288H108V-2H-108V-288", 7); }, top: P.stone });
  const nose = put(2.2, 2.3, cab, -11.05, 0.28, -1.1);
  const wheels = [-10.9, -8.8, -6.6].map((x) => put(1, 1, wheel, x, 0, -0.92, { sheets: 5 }));
  thing("truck", [-8.8, -1.9, 3.2, 1.05], 2.6, [van, nose, ...wheels], { high: 3.3 });
  line([[-5.7, 0.55, -1.4], [-4.3, 0.04, -1.2]], 0.3, { color: P.wood, tip: 1, from: 0, to: 0 }); block(-5, -1.4, 0.7, 0.3);
  const post = put(1, 1.7, (b) => { b.ink("M0 -96V-2", 12, { tip: 0.8 }); b.ink("M0 -92V-4", 5, { color: P.wood, tip: 1 }); F.cut(b, "M-34 -96V-130C-32 -152 30 -152 34 -130V-96Z", P.red, 5.4); b.ink("M-16 -118H18", 5); F.slab(b, 32, -146, 6, 26, P.mustard, 4); }, -3.4, 0, 2.6);
  thing("mail", [-3.4, 2.6, 0.24, 0.2], 1.9, [post]);
  const tree = (x, z, k, tones, flip) => { put(1.2, 2.4, trunk, x, 0, z, { scale: k }); return [s.leafy(put(4, 2.6, (b) => canopy(b, tones, flip), x, 1.5 * k, z + 0.14, { below: 0.02, scale: k, seed: 7 })), s.leafy(put(4, 2.6, (b) => canopy(b, [tones[1], tones[1]], -flip), x + 0.35 * flip * k, 2.15 * k, z - 0.25, { below: 0.02, scale: k * 0.92, seed: 14 }))]; };
  tree(-13.4, -3.4, 1.3, [P.leaf, P.leafDeep], 1); tree(-3.9, -4.9, 1.15, [P.mustard, "#dd9a4c"], -1); block(-3.9, -4.9, 0.4, 0.3); tree(15, -5, 1.3, [P.leafDeep, P.leafDark], 1);
  for (let i = 0; i < 6; i++) put(0.6, 0.42, (b) => tuft(b, i), [-4.6, -11.8, -2.6, 6.2, 9.4, -7][i], 0, [4.4, 1.4, -3, 4.4, 4.6, 4.8][i], { sheets: 1 });
  line([v(-4.6, 0.9, -5.4), v(-4.6, 0.02, -5.4)], 0.02);
  s.areas.push([-12.4, L - 0.2, 0, 5], [-5.4, L - 0.3, -4.2, 5], [L - 0.9, R - 0.5, Z + 0.6, 2.8], [L, R, 3.4, 5], [2.3, 3.7, 2.4, 4]);
  // The two walls that stand inside, as far as they reach
  s.ledges.push([MID, (Z - 1.7) / 2, 0, (-1.7 - Z) / 2], [L, (Z - 0.7) / 2, 0.1, (-0.7 - Z) / 2]);
  return s.finish({
    start: [-3, 1.6], sky: P.sky, view: { x: [-8, 8], z: [-1.6, 3] },
    places: {
      jiraiya: [[-4.2, 0.7, 5], [-1, 1, 4], [3, -1.4, 5], [-8, 0.9, 5], [6.4, 1.8, 4]],
      yachiru: [[2.6, 1.6, 5], [9.2, 0.6, 5], [-2.6, 3.4, 4], [0.2, -1.4, 5]],
      sheilfer: [[6, 0.4, 6], [-0.4, 2.2, 5], [9.8, 2, 5], [3.2, 4.4, 5]],
    },
  });
}
