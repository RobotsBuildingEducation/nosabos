import { P } from "../brush";
import { town } from "../cards";
import * as F from "./props";
import { stage } from "./stage";

// A corner café: a long counter under the menu, and a few steps up to the
// tables by the big windows.
const SAGE = "#8fae98", WALL = "#fbe9d2";
const UP = 0.54, Z = -4.4;

function machine(b) {
  F.slab(b, -66, -96, 132, 74, P.red); b.fill(F.rect(-66, -96, 132, 18), P.coral, F.quiet);
  F.slab(b, -74, -112, 148, 16, P.stone); F.slab(b, -70, -22, 140, 20, P.plum);
  F.dial(b, -36, -66, 12); F.dial(b, 36, -66, 12, P.plum, [4, 1]);
  b.ink("M-30 -50V-34M30 -50V-34M-42 -40H-18M18 -40H42", 8); b.ink("M0 -70H1M-10 -84H10", 7);
  for (const x of [-48, -16, 16, 48]) F.cup(b, x, -114, P.cream, 0.8);
  F.cup(b, -30, -23, P.mustard, 0.7); F.steam(b, 62, -128);
}
function cakes(b) {
  F.slab(b, -98, -86, 196, 86, "#dcebe8", 5.6);
  F.slab(b, -98, -8, 196, 9, P.wood, 4); b.ink("M-96 -46H96", 5);
  // Bottom shelf, then the top one
  F.cut(b, "M-80 -10V-34H-34V-10Z", P.pink, 4.4); b.ink("M-80 -22H-34", 4, { color: P.cream, tip: 1 }); b.dot(-57, -38, 6, 6, P.red);
  for (const x of [-8, 22]) { F.cut(b, `M${x - 13} -10C${x - 16} -30 ${x + 16} -30 ${x + 13} -10Z`, P.mustard, 4); b.ink(`M${x - 4} -22l3 8M${x + 5} -22l2 8`, 3); }
  F.cut(b, "M46 -10L84 -10L84 -30Z", P.woodDeep, 4.2); b.ink("M52 -14L82 -24", 3.4, { color: P.cream });
  F.cut(b, "M-84 -48C-82 -66 -44 -66 -42 -48Z", P.coral, 4.2); F.cut(b, "M-22 -48V-68H14V-48Z", P.cream, 4.2); b.dot(-4, -72, 6, 6, P.red); b.dot(-15, -71, 5, 5, P.red); b.dot(7, -71, 5, 5, P.red);
  for (const x of [40, 64, 84]) { b.dot(x, -57, 11, 9, P.wood); b.ink(F.oval(x, -57, 11, 9), 3.8); b.dot(x, -57, 3, 3, "#dcebe8"); }
  b.ink("M-90 -66L-78 -80M-90 -54L-68 -80M70 -30L88 -52", 5, { color: P.cream, tip: 0.3, again: 0 });
}
function menu(b) {
  F.slab(b, -120, -128, 240, 128, P.woodDeep, 6); b.fill(F.rect(-109, -117, 218, 106), "#36454a", F.quiet);
  const chalk = (d, color = P.cream) => b.ink(d, 4.4, { color, tip: 0.4, again: 0 });
  chalk("M-92 -80V-98H-66V-80ZM-66 -94c8 0 8 9 0 9M-86 -106c-4 -4 4 -5 0 -9M-74 -106c-4 -4 4 -5 0 -9");
  chalk("M-92 -34C-92 -58 -62 -58 -62 -34ZM-84 -34V-24H-70V-34", P.pink);
  for (const y of [-92, -42]) chalk(`M-46 ${y}h34m8 0h12M-46 ${y + 12}h22`);
  chalk("M28 -104V-22", P.stoneDeep);
  chalk("M46 -96h50M46 -82h34M46 -68h44", P.mustard); chalk("M50 -30C56 -52 88 -52 94 -30ZM60 -44l4 -12M80 -45l-4 -12", P.coral);
}
function record(b) {
  F.slab(b, -48, -92, 96, 60, P.wood); b.ink("M-40 -32L-44 0M40 -32L44 0M0 -92V-34", 6); b.dot(-10, -62, 4, 4, P.cream); b.dot(10, -62, 4, 4, P.cream);
  F.cut(b, "M-50 -92H50L44 -106H-44Z", P.woodDeep, 4.6);
  b.dot(-6, -106, 34, 9, "#0b090c"); b.dot(-6, -106, 10, 3, P.red); b.ink("M32 -108L14 -112", 4);
  F.cut(b, "M20 -108C26 -132 6 -150 -4 -178C22 -186 54 -180 66 -164C50 -148 38 -128 32 -108Z", P.mustard, 5); b.dot(30, -172, 26, 8, P.woodDeep);
}
const lamp = (tone, dark) => (b) => F.pendant(b, tone, dark);

export default function cafe(options) {
  const s = stage({ ...options, sun: [-4, 12, -7.5] });
  const { put, far, box, wall, thing, block, floor, hang } = s;
  floor([-9.5, 11.5, Z, 8], (b) => {
    b.fill("M-1000 -600H1200V900H-1000Z", "#f7e2cb"); F.tiles(b, [-9.5, 11.5, Z, 8], { size: 1.15, diagonal: true, color: "#e7a98d", line: "#b77c6f" });
  });
  // The street outside
  far(30, 7, (b) => { b.fill("M-1500 -700H1500V0H-1500Z", P.sky, F.quiet); b.at(0, -90, 0, () => town(b), 0.9); b.fill("M-1500 -96H1500V0H-1500Z", P.path, F.quiet); b.ink("M-1500 -96H1500", 6); }, 3, -0.6, -9.5);
  // Behind the counter: boards up to the shelf, and a shelf with everything on it
  wall([-8, Z], [2.4, Z], 5.8, (b, w) => {
    b.fill(F.rect(0, -580, w, 580), WALL); F.wainscot(b, w, 150, SAGE); F.trim(b, w, 580, SAGE, 30);
    for (const y of [-196, -262]) { F.jars(b, 90, 470, y, 52, y === -196 ? 2 : 9); F.slab(b, 70, y, 420, 13, P.wood, 4.8); b.ink(`M110 ${y + 14}l12 16M440 ${y + 14}l12 16`, 5); }
    F.picture(b, 610, -400, 96, 120, P.woodDeep, F.SCENES[1]); F.picture(b, 730, -350, 86, 72, P.plum, F.SCENES[3]); F.picture(b, 850, -430, 120, 92, P.mustard, F.SCENES[0]); F.dial(b, 895, -270, 34, P.coral);
    b.hatch(520, -540, 190, 34, { n: 11 }); b.hatch(30, -530, 40, 80, { n: 4 });
  });
  put(2.7, 1.5, menu, -5.2, 3.35, Z + 0.14, { tilt: -0.015, below: 0.1 });
  // The window side
  const holes = [[0.7, 3.1, 1.35, 4.7], [3.7, 6.1, 1.35, 4.7], [6.7, 8.4, 1.35, 4.7]];
  wall([2.4, Z], [11.4, Z], 5.8, (b, w) => { b.fill(F.rect(0, -580, w, 580), "#e58f77"); F.wainscot(b, w, 118, SAGE); F.trim(b, w, 580, SAGE, 30); for (const [x, y] of [[20, -470], [320, -500], [324, -300], [616, -420], [622, -220], [850, -480], [18, -240]]) b.ink(`M${x} ${y}h30v13h-30Z`, 3.4, { tip: 0.3, again: 0 }); },
    { holes, arch: 0.7, over: (b) => holes.forEach((h) => F.frame(b, h, { arch: 0.7, bars: [1, 2] })) });
  // Left: the door to the street stands open
  const door = [[1.3, 3.2, 0, 3.7]], side = [[5, 7.4, 1.5, 3.9]];
  wall([-8, 4.4], [-8, Z], 5.8, (b, w) => { b.fill(F.rect(0, -580, w, 580), "#f0d8bd"); F.wainscot(b, w, 150, "#7f9f8b"); F.trim(b, w, 580, SAGE, 30); }, { holes: [...door, ...side], over: (b) => { F.frame(b, door[0], { bars: [0, 0], sill: false, glint: false, color: P.woodDeep }); F.frame(b, side[0]); } });
  far(12, 5, (b) => { b.fill("M-600 -500H600V0H-600Z", P.sky, F.quiet); b.at(0, 0, 0, () => town(b), 1); }, -13, -0.3, 0.5, { turn: Math.PI / 2 });
  // Right: bricks, and whatever people have left behind
  wall([11.4, Z], [11.4, 4.4], 5.8, (b, w) => { b.fill(F.rect(0, -580, w, 580), "#cf7d69"); F.trim(b, w, 580, SAGE, 30); F.picture(b, 150, -390, 150, 110, P.cream, F.SCENES[3]); F.picture(b, 340, -350, 90, 120, P.mustard, F.SCENES[2]); F.picture(b, 480, -400, 120, 96, P.woodDeep, F.SCENES[0]); });

  // Counter, with a gap at the end to get behind it
  const wood = (b) => { b.fill("M-300 -120H300V0H-300Z", P.wood); for (let x = -278; x < 280; x += 92) { b.fill(F.rect(x, -100, 78, 78), "#dba77a", F.quiet); b.ink(F.rect(x, -100, 78, 78), 4.4, { tip: 0.4 }); } b.ink("M-300 -10H300", 5); };
  box(-5, 0, -2.1, 5.4, 1.18, 0.95, { front: wood, side: P.woodDeep, top: P.cream });
  const coffee = put(1.7, 1.65, machine, -6.4, 1.18, -2.1), sweet = put(2.1, 1.1, cakes, -3.7, 1.18, -1.95);
  thing("machine", [-6.35, -2.1, 1.3, 0.5], 2.9, [coffee]);
  thing("cakes", [-3.7, -2.1, 1.35, 0.5], 2.3, [sweet]);
  block(-5, -2.1, 2.7, 0.5);
  for (const x of [-6.4, -5, -3.6]) hang(put(1, 0.8, lamp(P.coral, P.red), 0, 0, 0, { below: 0.2 }), x, 3.15, -1.5, { up: 4, swing: 0.04 });
  // Two steps up to the good tables
  s.raise([3, 11.4, Z, -0.7], UP, { l: true, f: [4.9, 7.3] });
  box(7.2, 0, (Z - 0.7) / 2, 8.4, UP, -0.7 - Z, { front: (b) => { b.fill("M-430 -60H430V0H-430Z", P.woodDeep); b.ink("M-420 -28H420", 4); for (let x = -390; x < 400; x += 96) b.ink(`M${x} -52V-4`, 4.4); }, side: P.woodDeep, top: (b) => { b.fill("M-430 -200H430V200H-430Z", P.wood); F.boards(b, [-4.2, 4.2, -1.9, 1.9]); } });
  s.steps([4.9, 7.3, -0.7, -0.1], 0, UP, 2, "back", { front: P.woodDeep, side: P.woodDeep, tread: P.wood, second: P.wood }); s.ledges.push([4.9, -0.4, 0, 0.3], [7.3, -0.4, 0, 0.3]);
  const table = (id, x, z, y, tone, on, chairs) => {
    const t = put(1.7, 1.7, (b) => { F.roundTable(b, tone); on(b); }, x, y, z);
    chairs.forEach(([dx, c]) => put(1, 1.6, (b) => F.chair(b, c), x + dx, y, z - 0.08).scale.setX(dx < 0 ? 1 : -1));
    if (id) thing(id, [x, z, 0.5, 0.3], 1.75, [t], { y }); else block(x, z, 0.5, 0.3);
    chairs.forEach(([dx]) => block(x + dx, z - 0.08, 0.16, 0.14));
  };
  table("flowers", 8.9, -2.6, UP, P.cream, (b) => { F.cut(b, "M-10 -100L-13 -128H13L10 -100Z", P.blue, 4); for (const [x, y, c] of [[-14, -146, P.pink], [2, -156, P.mustard], [15, -142, P.pink]]) { b.ink(`M0 -126L${x} ${y}`, 3.6); b.dot(x, y, 10, 9, c); b.ink(F.oval(x, y, 10, 9), 3.4); } F.cup(b, 36, -96); }, [[-1.02, P.coral], [1.02, P.coral]]);
  table(null, 4.5, -2.9, UP, P.cream, (b) => { F.cup(b, -22, -96, P.blue); F.steam(b, -26, -120); F.papers(b, 24, -94, 2); }, [[1.02, P.coral]]);
  table("book", -5.4, 1.7, 0, P.mustard, (b) => { F.cut(b, "M-38 -100L-4 -106V-94L-36 -88ZM-4 -106L30 -100L28 -88L-4 -94Z", P.cream, 4); F.cup(b, 42, -98, P.leafDeep, 0.9); }, [[-1.02, P.blue], [1.02, P.blue]]);
  table(null, 1, -2.6, 0, P.mustard, (b) => { F.cup(b, 0, -96); F.steam(b, -4, -120); }, [[-1.02, P.blue], [1.02, P.blue]]);
  hang(put(1, 0.8, lamp(P.mustard, "#dfa64a"), 0, 0, 0, { below: 0.2 }), 8.9, 3.6, -2.4, { up: 4 }); hang(put(1, 0.8, lamp(P.mustard, "#dfa64a"), 0, 0, 0, { below: 0.2 }), 4.5, 3.5, -2.7, { up: 4 });
  thing("record", [9.9, 1.5, 0.55, 0.3], 2.1, [put(1.4, 2.1, record, 9.9, 0, 1.5)]);
  thing("plant", [2.35, -3.8, 0.4, 0.3], 2.6, [s.leafy(put(3.2, 2.8, F.palm, 2.35, 0, -3.7, { scale: 0.92 }))]);
  s.lay(3, 1.5, (b) => F.rug(b, 3, 1.5, P.plumMid), -6.3, 0, 3.2, { turn: 0.06 });
  // Close to the viewer: someone's plant and the back of a chair
  s.screen(s.leafy(put(3.2, 2.8, (b) => F.palm(b, P.blue), -8.6, 0, 5.9, { scale: 1.15 })), -8.6, 5.9, 1.4, 0, 3);
  s.screen(s.leafy(put(3.2, 2.8, F.palm, 11.6, 0, 5.8, { scale: 1.15 })), 11.6, 5.8, 1.4, 0, 3);
  s.areas.push([-7.4, 10.8, -0.2, 4.2], [-7.4, -1.6, -1.4, 0], [-1.75, 2.6, -3.7, 0], [-7.4, -1.6, -3.7, -2.95], [3.3, 10.8, -3.8, -0.2]);
  return s.finish({
    start: [-0.6, 2.6], sky: P.sky, view: { x: [-2.6, 5.8], z: [-1.6, 2.2], reach: 0.94, wide: 2.4 },
    places: {
      yachiru: [[-5, -3.35, 7], [-1, -1.2, 5], [2.8, 1.6, 4], [-0.6, 1.4, 4]],
      neko: [[3.4, 2.8, 7], [6.2, -2.2, 6], [-7, 2.9, 6], [0.4, 0.6, 5]],
      yoruichi: [[7.1, -2.9, 7], [6, 1.4, 5], [-2.4, 2.4, 4], [8.2, 2.6, 5]],
    },
  });
}
