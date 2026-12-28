import { P } from "../brush";
import { town } from "../cards";
import * as F from "./props";
import { stage } from "./stage";

// The top floor of a newspaper, behind the clock on the front of the building.
// From in here the clock runs backwards.
const Z = -5, H = 6, WALL = "#a9b9c8", BRASS = P.mustard, WOOD = "#a9624f";

function typewriter(b) {
  F.slab(b, -26, -92, 52, 44, P.cream, 4.4); b.ink("M-18 -80H16M-18 -70H8", 3.4); b.ink("M-46 -52H46", 11); b.ink("M-44 -52H44", 5, { color: P.stone, tip: 1 });
  F.cut(b, "M-40 -48H40L52 -8H-52Z", P.leafDeep, 5.4); b.fill("M-34 -26H34L40 -11H-40Z", P.night, F.quiet); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) b.dot(-28 + i * 11 + j * 3, -22 + j * 8, 3, 2.6, P.cream);
  F.slab(b, -54, -8, 108, 8, P.plum, 4);
}
function press(b) {
  b.fill("M-180 -250H180V0H-180Z", "#59708a"); F.slab(b, -180, -250, 360, 250, "#59708a", 6.4);
  for (const [x, y, r] of [[-104, -186, 44], [-10, -186, 36], [76, -176, 48]]) { F.disc(b, x, y, r, r, P.stone, 6); b.dot(x, y, r * 0.55, r * 0.55, P.cream); b.ink(F.oval(x, y, r * 0.55), 4.4); b.dot(x, y, 6, 6, P.plum); b.ink(`M${x} ${y}L${x + r * 0.4} ${y - r * 0.3}`, 5); }
  b.ink("M-148 -186C-150 -232 -60 -240 -46 -186M26 -186C30 -230 120 -236 124 -176", 6, { color: P.cream, tip: 1 });
  F.slab(b, -156, -116, 210, 42, P.night, 5); for (let i = 0; i < 4; i++) { F.slab(b, -146 + i * 50, -104, 38, 26, P.cream, 3.6); b.ink(`M${-140 + i * 50} -96h24M${-140 + i * 50} -89h18`, 3, { again: 0 }); }
  F.slab(b, 84, -112, 70, 62, P.red, 5.4); b.dot(104, -92, 7, 7, P.leaf); b.dot(130, -92, 7, 7, BRASS); b.ink("M118 -76V-62M106 -62H130", 6);
  b.fill("M-180 -52H180V0H-180Z", "#465a72", F.quiet); b.ink("M-180 -53H180M-120 -40V-8M-40 -40V-8M40 -40V-8", 5); for (const x of [-166, 166]) for (const y of [-236, -30]) b.dot(x, y, 5, 5, P.plum);
}
function wire(b) {
  F.slab(b, -56, -72, 112, 72, WOOD, 6); b.ink("M-56 -44H56M-10 -58h20M-10 -24h20", 5);
  F.slab(b, -46, -94, 92, 22, P.plum, 5); F.cut(b, "M-38 -94V-134C-34 -168 34 -168 38 -134V-94Z", "#d3e6ee", 5.4); F.disc(b, -8, -114, 15, 15, BRASS, 4.4); F.disc(b, 18, -112, 9, 9, BRASS, 4); b.ink("M-28 -134C-26 -148 -18 -154 -10 -156", 5, { color: P.cream, tip: 0.3 });
  // It has been talking all night and nobody has torn it off
  b.ink("M44 -88C90 -96 78 -50 62 -40C40 -26 96 -26 84 -8C70 6 110 4 124 -4", 17, { tip: 1 }); b.ink("M44 -88C90 -96 78 -50 62 -40C40 -26 96 -26 84 -8C70 6 110 4 124 -4", 9, { color: P.cream, tip: 1 });
}
function clues(b) {
  F.slab(b, -140, -190, 280, 190, "#d9a877", 7); const pins = [[-104, -150], [-24, -128], [56, -158], [104, -92], [16, -48], [-86, -54]];
  pins.forEach(([x, y], i) => b.at(x, y, ((i * 37) % 9) / 40 - 0.1, () => { F.slab(b, -25, -6, 50, 42, i % 3 === 1 ? P.mustard : P.cream, 4); if (i % 3 === 0) { b.fill("M-18 28L-4 8L6 20L12 12L20 28Z", P.leafDeep, F.quiet); } else if (i % 3 === 1) b.ink("M-16 8H14M-16 18H16M-16 27H4", 3.4, { again: 0 }); else { b.dot(0, 18, 10, 11, P.plumMid); b.dot(-3, 16, 1.6, 2, P.cream); b.dot(4, 16, 1.6, 2, P.cream); } }));
  b.ink(`M${pins.slice(0, 5).map((p) => p.join(" ")).join("L")}M${pins[5].join(" ")}L${pins[1].join(" ")}`, 4, { color: P.red, tip: 1, again: 0 }); for (const [x, y] of pins) b.dot(x, y, 5, 5, P.red);
}
function mike(b) {
  b.ink("M0 -6V-70", 8); F.cut(b, "M-32 0C-28 -14 28 -14 32 0Z", P.plum, 5); F.slab(b, -20, -138, 40, 62, P.stone, 5.6); b.ink("M-18 -122H18M-18 -108H18M-18 -94H18", 4.4); b.ink("M-32 -122V-88C-30 -66 30 -66 32 -88V-122", 5);
}
function files(b) { for (let j = 0; j < 3; j++) { F.slab(b, -56, -210 + j * 68, 112, 66, j === 1 ? "#93a9bb" : "#86a0b4", 5.4); b.fill(F.rect(-20, -196 + j * 68, 40, 16), P.cream, F.quiet); b.ink(`M-14 ${-166 + j * 68}H14`, 6); } F.slab(b, -44, -236, 60, 24, "#d9a877", 4.4); F.cut(b, "M24 -212L20 -236H48L44 -212Z", P.coral, 4.4); b.ink("M28 -238L22 -262M36 -238V-268M42 -238L52 -258", 5, { color: P.leafDeep }); }
const sheet = (k) => (b) => b.at(0, 0, k, () => { b.fill("M-34 -24H34V24H-34Z", P.cream, F.quiet); b.ink("M-35 -24H34V24H-34V-24", 4, { tip: 0.5, again: 0 }); b.ink("M-24 -12H22M-24 0H16M-24 12H20", 3, { again: 0, color: P.stoneDeep }); });

export default function newsroom(options) {
  const s = stage({ ...options, sun: [-1.4, 9, -7.5] });
  const { put, far, box, wall, thing, block, floor, hang, rail, lay, line } = s;
  floor([-11.5, 12.5, Z, 9], (b) => { b.fill("M-1200 -600H1300V1000H-1200Z", "#b67f70"); F.boards(b, [-11.5, 12.5, Z, 9], { along: true, wide: 0.7, dark: "#a26c62", light: "#c08b79" }); }, { base: "#b67f70" });
  far(46, 7.4, (b) => { b.fill("M-2300 -740H2300V0H-2300Z", "#cfe6ea", F.quiet); b.at(-600, 0, 0, () => town(b), 0.92); b.at(1500, 0, 0, () => town(b), 0.8); }, 0, -2.4, -12);
  // The clock, from behind
  const mid = 11.6, R = 2.15, up = 3.15, hole = [mid - R, mid + R, up - R, up + R], X = mid * 100, Y = -up * 100;
  wall([-11, Z], [12, Z], H, (b, w) => {
    b.fill(F.rect(0, -H * 100, w, H * 100), WALL); F.wainscot(b, w, 100, "#8f5a4c", { rail: "#c9a27c", gap: 70 }); F.trim(b, w, H * 100, "#8f5a4c", 26);
    for (const x of [470, 800, 1450, 1790]) { b.fill(F.rect(x, -574, 54, 466), "#c5705f", F.quiet); b.ink(`M${x} -572V-110M${x + 55} -572V-110`, 5, { tip: 0.6 }); for (let y = -550, j = 0; y < -130; y += 26, j++) b.ink(`M${x + 2} ${y}h50M${x + (j % 2 ? 18 : 36)} ${y}v24`, 3, { tip: 0.6, again: 0 }); }
  }, { holes: [hole], arch: "round", cap: "#8f5a4c", over: (b) => {
    const even = { tip: 1, from: 0, to: 0, again: 0 }; for (const [r, k, c] of [[R * 100 + 12, 40, "#0b090c"], [R * 100 + 12, 27, BRASS], [R * 72, 11, "#0b090c"], [R * 72, 4, BRASS]]) b.ink(F.oval(X, Y, r), k, { ...even, color: c, rough: 0.2 });
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, c = Math.cos(a), n = Math.sin(a); b.ink(`M${X + c * R * 74} ${Y + n * R * 74}L${X + c * R * 100} ${Y + n * R * 100}`, i % 3 ? 6 : 13, even); }
    b.ink(`M${X} ${Y}L${X - 86} ${Y - 84}`, 21, { tip: 0.6, to: 0.5 }); b.ink(`M${X} ${Y}L${X + 34} ${Y - 146}`, 14, { tip: 0.6, to: 0.5 }); F.disc(b, X, Y, 19, 19, BRASS, 6);
  } });
  wall([-11, 4.8], [-11, Z], H, (b, w) => { b.fill(F.rect(0, -H * 100, w, H * 100), "#93a5b6"); F.wainscot(b, w, 100, "#8f5a4c", { rail: "#c9a27c", gap: 70 }); F.trim(b, w, H * 100, "#8f5a4c", 26); F.picture(b, 330, -400, 150, 180, "#8f5a4c", (q, x, y, k, h) => { q.fill(F.rect(x, y, k, h), P.cream, F.quiet); q.ink(`M${x + 12} ${y + 22}H${x + k - 12}`, 9, { again: 0 }); q.fill(F.rect(x + 12, y + 40, k * 0.5, h * 0.36), P.stoneDeep, F.quiet); q.ink(`M${x + k * 0.62} ${y + 46}H${x + k - 12}M${x + k * 0.62} ${y + 62}H${x + k - 12}M${x + k * 0.62} ${y + 78}H${x + k - 16}M${x + 12} ${y + h - 26}H${x + k - 12}M${x + 12} ${y + h - 12}H${x + k - 30}`, 4, { again: 0 }); }); }, { cap: "#8f5a4c" });
  wall([12, Z], [12, 4.8], H, (b, w) => { b.fill(F.rect(0, -H * 100, w, H * 100), "#93a5b6"); F.wainscot(b, w, 100, "#8f5a4c", { rail: "#c9a27c", gap: 70 }); F.trim(b, w, H * 100, "#8f5a4c", 26); }, { cap: "#8f5a4c" });

  // The press, with the paper still running through it
  const engine = box(-8.6, 0, -3.5, 3.7, 2.55, 1.7, { front: press, side: "#465a72", top: "#7c92a8", base: "#59708a", bright: true });
  thing("press", [-8.6, -3.5, 1.85, 0.85], 2.4, [engine], { high: 2.8 });
  const web = s.water([-0.5, 0.5, 0, 3.6], 0, (b) => { b.fill("M-300 -600H300V0H-300Z", P.cream, F.quiet); for (let j = 0; j < 4; j++) { const y = -590 + j * 150; b.ink(`M-240 ${y + 26}H230`, 16, { tip: 0.9, again: 0 }); b.fill(F.rect(-240, y + 50, 220, 76), P.stoneDeep, F.quiet); b.ink(`M20 ${y + 58}H230M20 ${y + 82}H230M20 ${y + 106}H190`, 9, { again: 0, color: P.plumMid }); } }, { base: P.cream, size: 6, pace: -0.12 });
  web.rotation.x = 0; web.position.set(-6.1, 4.2, -3.5); s.loose.add(web); for (const x of [-6.6, -5.6]) line([[x, 2.4, -3.48], [x, 6, -3.48]], 0.05, { tip: 1 }); box(-6.1, 0, -3.5, 1.2, 0.5, 1, { front: P.cream, side: P.stone, top: P.cream }); box(-6.1, 1.9, -3.55, 1.3, 0.5, 0.5, { front: "#7c92a8", side: "#465a72", top: "#7c92a8" }); block(-6.1, -3.5, 0.6, 0.5);
  // Pipes that carry messages round the room
  for (const [y, c] of [[5.3, BRASS], [5.02, "#dfa64a"]]) rail([[-8.6, y, Z + 0.2], [-0.6, y, Z + 0.2]], 0.13, c);
  rail([[-5.25, 5.3, Z + 0.2], [-5.25, 1.4, Z + 0.2]], 0.13, BRASS);
  thing("clues", [-3.5, Z + 0.1, 1.3, 0.1], 1.7, [put(3, 2.1, clues, -3.55, 1.75, Z + 0.24)], { high: 3.7 });
  thing("clock", [0.6, Z + 0.1, 1.3, 0.1], 2.2, [], { high: 5 });
  thing("wire", [4.3, -4.1, 0.62, 0.3], 2, [put(2.7, 1.9, wire, 4.3, 0, -4.1)]);
  put(1.4, 2.9, files, 6.1, 0, -4.3); block(6.1, -4.3, 0.55, 0.3);

  // Desks: the editor's, and one for whoever is on tonight
  const deskFront = (tone) => (b) => { b.fill("M-160 -96H160V0H-160Z", tone); F.slab(b, -146, -78, 88, 66, "#c47a60", 4.6); F.slab(b, 58, -78, 88, 66, "#c47a60", 4.6); for (const x of [-102, 102]) b.ink(`M${x - 12} -46h24`, 6); b.fill("M-46 -78H46V0H-46Z", "#5b3443", F.quiet); b.ink("M-46 0V-78H46V0", 4.6); };
  const table = (x, z, y = 0) => { box(x, y, z, 3.1, 0.95, 1.05, { front: deskFront(WOOD), side: "#8f4f45", top: "#d9a07f", base: WOOD, bright: true }); block(x, z, 1.55, 0.52); };
  table(-4.2, -0.6); table(4.6, 0.7);
  thing("typewriter", [-4.2, -0.6, 1.5, 0.52], 2.1, [put(1.3, 1.1, typewriter, -4.3, 0.95, -0.5)], { solid: false });
  put(1, 0.8, (b) => F.papers(b, 0, -4, 7), -5.3, 0.95, -0.5); put(1.1, 1.2, (b) => { b.ink("M0 -4V-56", 7); F.slab(b, -18, -8, 36, 8, BRASS, 4); F.cut(b, "M-40 -54C-34 -86 34 -86 40 -54Z", P.leafDeep, 5); }, -3.2, 0.95, -0.55);
  thing("phone", [4.6, 0.7, 1.5, 0.52], 1.9, [put(1.1, 0.9, (b) => { F.cut(b, "M-34 0L-24 -36H24L34 0Z", P.red, 5.4); F.disc(b, 0, -17, 11, 10, P.cream, 4); b.ink("M-38 -44C-30 -62 30 -62 38 -44", 17, { tip: 1 }); b.ink("M-38 -44C-30 -62 30 -62 38 -44", 8, { color: P.red, tip: 1 }); }, 5.4, 0.95, 0.75)], { solid: false });
  put(1.3, 1.1, typewriter, 4.2, 0.95, 0.75); put(0.8, 0.7, (b) => { F.cup(b, 0, 0, P.blue, 1.2); F.steam(b, -4, -28); }, 3.4, 0.95, 0.9);
  for (const [x, z, k] of [[-0.4, 1.5, 0.3], [1.5, 2.9, -0.4], [-6.6, 2.4, 0.2], [7.2, 2.6, -0.2], [2, 1.2, 0.8]]) lay(1.1, 0.9, sheet(k), x, 0, z);
  for (const x of [-4.4, 5.2]) hang(put(1.2, 0.8, (b) => F.pendant(b, P.leafDeep, P.leafDark), 0, 0, 0, { below: 0.2 }), x, 4.1, 0.3, { up: 3, top: 0.6, swing: 0.04 });

  // The booth where the bulletin goes out
  const B = [7.4, 12], BZ = -1.7, pane = [[0.5, 4, 1.35, 3.1]];
  wall([B[0], BZ], [B[1], BZ], 3.6, (b, w) => { b.fill(F.rect(0, -360, w, 360), "#c9a27c"); F.wainscot(b, w, 112, WOOD, { rail: "#e8c79a", gap: 60 }); }, { holes: pane, over: (b) => F.frame(b, pane[0], { bars: [0, 0], color: WOOD }), cap: "#8f5a4c" });
  wall([B[0], BZ], [B[0], Z], 3.6, (b, w) => { b.fill(F.rect(0, -360, w, 360), "#b98f6c"); b.ink("M3 -356V0", 6); }, { cap: "#8f5a4c" });
  box(9.9, 0, -3, 2.4, 1.2, 0.8, { front: WOOD, side: "#8f4f45", top: "#d9a07f" });
  const mic = put(1, 1.5, mike, 9.9, 1.2, -2.8);
  put(1.7, 0.8, (b) => { F.slab(b, -70, -56, 140, 56, P.night, 5.6); }, 9.7, 3.62, BZ + 0.05); const onAir = put(1.6, 0.7, (b) => { b.fill("M-60 -46H60V0H-60Z", P.red, F.quiet); b.ink("M-34 -14C-46 -22 -46 -34 -34 -40M34 -14C46 -22 46 -34 34 -40", 5, { color: P.cream, tip: 0.6 }); F.slab(b, -8, -40, 16, 24, P.cream, 4); b.ink("M0 -14V-6M-14 -26C-12 -10 12 -10 14 -26", 4, { again: 0 }); }, 9.7, 3.67, BZ + 0.08, { lit: true, sheets: 1, below: 0 });
  thing("booth", [9.7, BZ, 2.3, 0.2], 1.9, [mic, onAir], { high: 4 });
  s.screen(put(2.4, 2.2, (b) => { b.ink("M0 -4V-170", 13, { tip: 0.9 }); b.ink("M-40 -2L0 -30L40 -2", 9); F.cut(b, "M-6 -170C-50 -166 -66 -120 -62 -52L-6 -46Z", P.coral, 6); F.cut(b, "M6 -168C44 -160 58 -120 60 -70L10 -66Z", P.deep, 6); F.cut(b, "M-34 -176C-30 -206 26 -208 32 -178Z", P.wood, 5.6); b.ink("M-52 -176H50", 8); }, -9.4, 0, 5.2, { scale: 1.15 }), -9.4, 5.2, 0.9, 0, 2.2);
  s.screen(put(3, 1.2, (b) => { for (const [x, n] of [[-70, 7], [0, 10], [72, 5]]) { for (let i = 0; i < n; i++) F.slab(b, x - 34 + ((i * 5) % 7) - 3, -11 - i * 9, 66, 10, i % 3 ? P.cream : P.stone, 3.8); b.ink(`M${x} ${-n * 9 - 2}V0`, 5, { color: P.red, tip: 1, again: 0 }); } }, 9.4, 0, 5.3, { scale: 1.2 }), 9.4, 5.3, 1.3, 0, 1.2);
  s.areas.push([-10.4, 11.4, -1, 4.4], [-10.4, 7, -2.2, -0.9], [-5.1, 6.9, Z + 0.5, -2]);
  return s.finish({
    start: [0.4, 2.4], sky: "#cfe6ea", view: { x: [-4.6, 5.6], z: [-2.2, 2.4], reach: 0.98, wide: 2.6 },
    places: {
      neko: [[-2, 0.6, 7], [0.8, -1.6, 6], [-6.6, 1, 6], [2.4, 2.6, 5]],
      yachiru: [[2.4, 0, 5], [7.4, 0.6, 5], [-1.8, -3.4, 5, "away"], [-0.6, 3.2, 4]],
      sheilfer: [[-6.6, -1.2, 6], [3, -2.6, 5], [6.8, 2.4, 5], [-3.4, 2.4, 5]],
    },
  });
}
