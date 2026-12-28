import { P } from "../brush";
import { canopy, grove, trunk } from "../cards";
import * as F from "./props";
import { stage } from "./stage";

// A village clinic: chairs to wait on, a wall of little drawers, and a corner
// cut off for the big window where the doctor sees people.
const MINT = "#bcdccb", GREEN = "#7fb39c", H = 5.4, Z = -4.8;
const heart = (b, x, y, k, tone, w = 5) => F.cut(b, `M${x} ${y + 26 * k}C${x - 46 * k} ${y - 6 * k} ${x - 24 * k} ${y - 38 * k} ${x} ${y - 14 * k}C${x + 24 * k} ${y - 38 * k} ${x + 46 * k} ${y - 6 * k} ${x} ${y + 26 * k}Z`, tone, w);

function drawers(b) {
  b.fill("M-170 -340H170V0H-170Z", P.wood);
  F.jars(b, -156, 156, -264, 58, 4); F.jars(b, -156, 156, -188, 52, 11);
  for (const y of [-264, -188]) F.slab(b, -160, y, 320, 11, P.woodDeep, 4.6);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
    const x = -156 + i * 52.5, y = -170 + j * 41; F.slab(b, x, y, 48, 36, (i * 3 + j) % 7 === 3 ? P.mustard : "#dba77a", 4);
    if ((i + j * 2) % 9 === 4) { F.slab(b, x + 3, y + 5, 42, 34, "#e8bb90", 4); b.dot(x + 24, y + 6, 9, 5, P.leaf); }
    b.fill(F.rect(x + 13, y + 7, 22, 9), P.cream, F.quiet); b.dot(x + 24, y + 24, 3.6, 3.6, P.plum);
  }
  F.slab(b, -178, -352, 356, 18, P.woodDeep); b.ink("M-170 -336V-2M170 -336V-2M-170 -2H170", 6, { tip: 0.5 });
}
function bones(b) {
  // He has worked here longer than anybody
  const bone = (d, w = 8) => { b.ink(d, w + 8, { tip: 1, again: 0 }); b.ink(d, w, { tip: 1, again: 0, color: P.cream }); };
  b.ink("M44 -4V-300M44 -300C44 -318 4 -318 2 -296M20 -4H70", 7);
  bone("M0 -226V-140", 9); bone("M-14 -132L-20 -74L-17 -14M14 -132L18 -74L18 -14", 8); bone("M-17 -12H-34M18 -12H34", 8);
  for (const [y, w] of [[-212, 32], [-196, 36], [-180, 34], [-164, 26]]) bone(`M${-w} ${y + 8}C${-w * 0.8} ${y - 8} ${w * 0.8} ${y - 8} ${w} ${y + 8}`, 6);
  bone("M-24 -136C-12 -122 12 -122 24 -136", 11); bone("M-36 -214L-52 -168L-44 -122M36 -214L56 -176L72 -214", 7);
  F.cut(b, "M-34 -270C-38 -312 38 -312 34 -270C32 -256 22 -252 20 -238H-20C-22 -252 -32 -256 -34 -270Z", P.cream, 5.4); b.dot(-13, -272, 8, 9, P.plum); b.dot(13, -272, 8, 9, P.plum); b.ink("M-9 -250C-4 -246 4 -246 9 -250M0 -262v4", 4, { again: 0 });
}
function eyes(b) {
  F.slab(b, -64, -190, 128, 190, P.cream, 6);
  // Pictures instead of letters, so everybody can read it
  F.star(b, 0, -156, 21, P.red, 4.4); heart(b, -26, -108, 0.44, P.deep, 4); b.dot(24, -110, 14, 14, P.leafDeep); b.ink(F.oval(24, -110, 14), 4);
  for (const [x, c] of [[-34, P.mustard], [0, P.coral], [34, P.plumMid]]) F.cut(b, `M${x - 11} -58L${x} -80L${x + 11} -58Z`, c, 3.8);
  for (let i = 0; i < 5; i++) { b.dot(-40 + i * 20, -36, 5, 5, P.plum); b.dot(-40 + i * 20, -18, 3, 3, P.plum); }
}
function giraffe(b) {
  const d = "M-22 0V-96C-18 -128 -14 -190 -12 -300C-22 -304 -34 -314 -32 -328C-30 -344 -6 -350 8 -350L14 -368L22 -350C38 -344 36 -318 24 -308C24 -220 26 -140 40 -100V0Z";
  F.cut(b, d, P.mustard, 5.6); b.within(d, () => { for (const [x, y, k] of [[-2, -276, 9], [12, -236, 10], [-4, -196, 11], [14, -156, 12], [-6, -116, 12], [22, -84, 13], [-8, -52, 13], [24, -24, 12]]) b.dot(x, y, k, k * 1.1, "#c98a45"); });
  b.dot(-8, -330, 4.4, 5, "#0b090c"); b.ink("M-30 -318c6 4 12 4 16 0", 4, { again: 0 });
  for (let i = 0; i < 12; i++) b.ink(`M44 ${-20 - i * 26}h${i % 2 ? 12 : 22}`, 4.6, { tip: 0.8, again: 0 });
}
function couch(b) {
  b.fill("M-150 -78H150V0H-150Z", GREEN); for (const x of [-138, -42, 54]) { F.slab(b, x, -62, 84, 52, "#93c4ad", 4.4); b.dot(x + 42, -46, 5, 5, P.plum); } b.ink("M-150 -78H150", 5);
}
function tank(b) {
  F.slab(b, -76, -62, 152, 62, P.woodDeep); b.ink("M0 -60V-4M-10 -34v8M10 -34v8", 4.6);
  F.slab(b, -82, -170, 164, 106, P.water, 6); b.fill("M-78 -84C-40 -98 10 -78 78 -90V-66H-78Z", "#f3dcaa", F.quiet); b.ink("M-80 -152C-50 -160 -20 -146 10 -154S60 -148 80 -154", 5, { color: P.cream, again: 0 });
  const fish = (x, y, c, k) => { b.fill(`M${x} ${y}C${x + 12 * k} ${y - 14} ${x + 30 * k} ${y - 12} ${x + 36 * k} ${y}C${x + 30 * k} ${y + 12} ${x + 12 * k} ${y + 12} ${x} ${y}L${x - 12 * k} ${y - 9}V${y + 9}Z`, c, F.quiet); b.ink(`M${x} ${y}C${x + 12 * k} ${y - 14} ${x + 30 * k} ${y - 12} ${x + 36 * k} ${y}C${x + 30 * k} ${y + 12} ${x + 12 * k} ${y + 12} ${x} ${y}L${x - 12 * k} ${y - 9}V${y + 9}L${x} ${y}`, 3.8, { tip: 0.6, again: 0 }); b.dot(x + 27 * k, y - 2, 2.4, 2.6, "#0b090c"); };
  fish(-40, -126, P.coral, 1); fish(40, -112, P.mustard, -1); fish(18, -138, P.pink, 0.7);
  b.ink("M-62 -84C-70 -100 -54 -108 -62 -124M56 -84C48 -98 64 -108 58 -122M64 -86C70 -98 62 -104 70 -112", 6, { color: P.leafDeep, again: 0 });
}
const seat = (tone) => (b) => { b.ink("M-28 -58L-32 -2M28 -58L32 -2", 8, { tip: 0.7, again: 0 }); F.cut(b, "M-32 -74L-30 -140C-28 -150 28 -150 30 -140L32 -74Z", tone, 5.4); F.cut(b, "M-36 -74H36L40 -56H-40Z", tone, 5.4); };

export default function clinic(options) {
  const s = stage({ ...options, sun: [2.5, 12, -7.5] });
  const { put, far, box, wall, thing, block, floor, hang } = s;
  floor([-10.5, 10.5, Z, 9], (b) => {
    b.fill("M-1100 -600H1100V1000H-1100Z", "#eef3e6"); F.tiles(b, [-10.5, 10.5, Z, 9], { size: 1.5, color: "#dfeade", line: "#a5bdb0" });
    // Follow the line: coral for the desk, blue for the doctor
    const way = (d, c) => { b.ink(d, 15, { color: c, tip: 0.9, again: 0 }); };
    way("M-900 210H-420C-300 210 -270 160 -270 60V-60", P.coral); way("M-900 250H60C260 250 300 180 320 60", P.blue);
  }, { base: "#eef3e6" });
  // The garden behind the window
  far(40, 3.4, (b) => grove(b, 4000, [P.leaf, P.leafDeep]), 5, -0.4, -10); s.ground(P.leaf, -0.35, -10.4);
  put(1.2, 2.4, trunk, 7.4, -0.3, -5.6); s.leafy(put(4, 2.6, (b) => canopy(b, [P.pink, P.rose], 1), 7.4, 1.3, -5.4, { below: 0.02 }));
  const lower = (b, w) => { b.fill(F.rect(0, -H * 100, w, H * 100), "#f7f3e6"); F.wainscot(b, w, 140, MINT, { gap: 70 }); F.trim(b, w, H * 100, GREEN, 24); };
  wall([-9, Z], [3.6, Z], H, (b, w) => {
    lower(b, w);
    // Posters: a proud tooth, and fruit
    F.slab(b, 120, -400, 130, 170, P.pale); F.cut(b, "M150 -340C146 -376 178 -376 185 -364C192 -376 224 -376 220 -340C218 -310 210 -276 200 -278C192 -280 192 -306 185 -306C178 -306 178 -280 170 -278C160 -276 152 -310 150 -340Z", P.cream, 5); b.dot(174, -336, 3.6, 4, "#0b090c"); b.dot(196, -336, 3.6, 4, "#0b090c"); b.ink("M178 -326c4 5 10 5 14 0", 3.6, { again: 0 });
    F.slab(b, 290, -380, 104, 138, P.mustard); b.dot(342, -304, 26, 25, P.red); b.ink(F.oval(342, -304, 26, 25), 5); b.ink("M342 -328l8 -16", 5); F.dial(b, 890, -424, 40, GREEN, [3.4, 5.6]);
  }, { cap: GREEN });
  const win = [[0.55, 5.25, 1.25, 4.6]];
  wall([3.6, Z], [8.4, -1.5], H, lower, { holes: win, over: (b) => F.frame(b, win[0], { bars: [2, 1] }), cap: GREEN });
  wall([8.4, -1.5], [8.4, 4.8], H, (b, w) => { lower(b, w); heart(b, 250, -330, 2, P.coral, 6); b.ink("M170 -330H214L230 -366L252 -286L270 -330H330", 7, { color: P.cream, tip: 0.8, again: 0 }); }, { cap: GREEN });
  const door = [[1.4, 3.5, 0, 3.7]];
  wall([-9, 4.8], [-9, Z], H, lower, { holes: door, over: (b) => F.frame(b, door[0], { bars: [0, 0], sill: false, glint: false, color: GREEN }), cap: GREEN });

  // Waiting
  [[-8, P.coral], [-7.05, P.mustard], [-6.1, P.blue]].forEach(([x, c]) => put(1, 1.7, seat(c), x, 0, -3.95)); block(-7.05, -3.95, 1.4, 0.24);
  thing("fish", [-7.2, 0.5, 0.82, 0.3], 2.2, [put(1.9, 2, tank, -7.2, 0, 0.5)]);
  s.lay(2.8, 1.5, (b) => { F.roundRug(b, 130, 0.5, [P.mustard, P.cream, P.coral]); }, -5.4, 0, 3);
  put(1.3, 1, (b) => { F.slab(b, -46, -34, 34, 34, P.red, 4.6); F.slab(b, -8, -34, 34, 34, P.blue, 4.6); b.at(-10, -34, 0.1, () => F.slab(b, -17, -33, 33, 33, P.mustard, 4.6)); b.dot(48, -17, 17, 17, P.leaf); b.ink(F.oval(48, -17, 17), 4.6); }, -5.3, 0, 3);
  // The desk, and the drawers behind it
  thing("medicine", [-2.6, Z + 0.35, 1.75, 0.3], 3.7, [put(3.7, 3.7, drawers, -2.6, 0, Z + 0.35)], { high: 3.5 });
  box(-2.6, 0, -1.7, 3.7, 1.15, 0.85, { front: (b) => { b.fill("M-190 -120H190V0H-190Z", MINT); b.fill("M-190 -120H190V-98H-190Z", GREEN, F.quiet); heart(b, 0, -48, 0.9, P.coral); b.ink("M-190 -97H190M-190 -8H190M-150 -84V-20M150 -84V-20", 4.6); }, side: "#94c0ab", top: P.cream, base: MINT, bright: true });
  const bowl = put(1, 0.8, (b) => { for (const [x, y, c] of [[-16, -36, P.red], [4, -40, P.leaf], [20, -34, P.red]]) { b.dot(x, y, 13, 13, c); b.ink(F.oval(x, y, 13), 4); } F.cut(b, "M-38 -30H38C34 -6 14 0 0 0C-14 0 -34 -6 -38 -30Z", P.pale, 5); }, -3.7, 1.15, -1.55);
  put(1.2, 0.9, (b) => { F.papers(b, -14, -6, 5); b.ink("M22 -8L36 -34", 5, { color: P.red, tip: 1 }); F.cut(b, "M26 -8V-24H44V-8Z", P.plumMid, 4); }, -1.7, 1.15, -1.55);
  thing("apples", [-2.6, -1.7, 1.85, 0.45], 2.1, [bowl]);
  // Behind the screen: the doctor's corner
  thing("skeleton", [1.65, Z + 0.55, 0.45, 0.25], 3.4, [put(1.7, 3.5, bones, 1.55, 0, Z + 0.55)], { high: 3.2 });
  thing("eyes", [2.95, Z + 0.1, 0.55, 0.1], 2, [put(1.4, 2.1, eyes, 2.98, 1.65, Z + 0.12)], { high: 3.6 });
  box(5, 0, -0.9, 3, 0.78, 1, { front: couch, side: "#6d9f89", top: P.cream, base: GREEN, bright: true });
  put(1.2, 0.6, (b) => F.cushion(b, 0, -22, 0.05, P.pale, 34), 6, 0.76, -0.95); block(5, -0.9, 1.5, 0.5);
  put(1.4, 0.7, (b) => { b.ink("M-40 -6C-50 -40 -10 -50 0 -26C10 0 40 -8 34 -34", 7, { tip: 1 }); b.ink("M-40 -6C-50 -40 -10 -50 0 -26C10 0 40 -8 34 -34", 3, { tip: 1, color: P.deep }); F.disc(b, 35, -38, 10, 10, P.stone, 4); }, 4.3, 0.79, -0.7);
  thing("height", [7.9, 0.9, 0.3, 0.3], 3.7, [put(1.1, 3.9, giraffe, 7.75, 0, 0.9)], { high: 3.6 });
  for (const [x, z, k] of [[-0.15, -1.75, 1], [0.4, -1.25, -1]]) put(1, 2.5, (b) => { F.slab(b, -38, -216, 76, 200, k > 0 ? P.pale : "#b4d3e4", 5.6); for (let i = 0; i < 6; i++) b.dot(-20 + (i % 2) * 40, -190 + i * 32, 7, 7, P.cream); b.ink("M-36 -16V0M36 -16V0", 7); }, x, 0, z, { turn: k * 0.75 });
  block(0.12, -1.5, 0.4, 0.4);
  thing("plant", [-8.2, 3.6, 0.3, 0.3], 2.6, [s.leafy(put(3.2, 2.8, (b) => F.palm(b, GREEN), -8.2, 0, 3.5, { scale: 0.9 }))]);
  // A sign over the desk, and round lamps
  hang(put(1.8, 1.1, (b) => { F.slab(b, -74, -84, 148, 84, P.cream, 6); heart(b, 0, -40, 1, P.red); }, 0, 0, 0, { below: 0.05 }), -2.6, 4.05, -0.9, { up: 3, top: 0.86, swing: 0.05 });
  for (const x of [-6.6, 2.8]) hang(put(1.5, 0.7, (b) => { F.cut(b, "M-62 -10C-58 -44 58 -44 62 -10C40 6 -40 6 -62 -10Z", P.cream, 5.6); b.ink("M-60 -10C-40 -20 40 -20 60 -10", 4); }, 0, 0, 0, { below: 0.12 }), x, 4.8, 0, { up: 3, top: 0.36, swing: 0.04 });
  s.screen(put(2.6, 1.7, (b) => { for (const [x, c] of [[-52, P.leafDeep], [52, P.coral]]) b.at(x, 0, 0, () => seat(c)(b)); }, 6.4, 0, 5.2, { scale: 1.1 }), 6.4, 5.2, 1.2, 0, 1.7);
  s.areas.push([-8.5, 7.8, -0.4, 4.4], [-8.5, 3.6, -4, 0], [3.4, 5.4, -2.9, 0], [5.4, 7.4, -1.6, 0]);
  return s.finish({
    start: [-0.8, 2], sky: "#d5ebe6", view: { x: [-3.4, 3.2], z: [-2, 2.4], reach: 0.95, wide: 2.6 },
    places: {
      yachiru: [[-2.6, -3.4, 7], [3, -2, 6], [1.6, 0.6, 5], [6.3, 0.6, 5]],
      jiraiya: [[4.2, 0.8, 7], [-5.8, -0.4, 5], [1.2, 2.8, 5]],
      neko: [[-6.2, -2.8, 7], [-3.6, 0.2, 5], [-5.4, 1.8, 6], [2.4, -0.4, 5]],
    },
  });
}
