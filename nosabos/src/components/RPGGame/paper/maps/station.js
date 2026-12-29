import * as THREE from "three";
import { P } from "../brush";
import { canopy, grove, hills, town, trunk } from "../cards";
import { inkLine, panel, plain, v } from "../paper";
import * as F from "./props";
import { stage } from "./stage";

// A small station on a line through the hills. The train comes, waits a while
// and goes again; a footbridge crosses to nowhere much.
const EDGE = -3.1, DEEP = -0.8, UP = 3.1, GREEN = "#4f8a78", FROM = 4.4, TO = 9;

const wheels = (b, list) => { for (const x of list) { F.disc(b, x, -30, 30, 30, P.plum, 5); b.dot(x, -30, 13, 13, P.stone); } };
function engine(b) {
  F.cut(b, "M-300 -52V-150C-296 -214 -240 -262 -160 -268H296V-52Z", GREEN, 6.4); b.fill("M-300 -110H296V-86H-300Z", P.mustard, F.quiet);
  F.cut(b, "M-262 -164C-252 -206 -216 -234 -170 -238V-164Z", P.pale, 5.4); b.ink("M-240 -178L-206 -218", 6, { color: P.cream, tip: 0.3 });
  for (const x of [-60, 40, 200]) { F.slab(b, x, -236, 76, 76, P.pale, 5); b.ink(`M${x + 12} -172L${x + 34} -222`, 5, { color: P.cream, tip: 0.3 }); }
  F.slab(b, -146, -240, 62, 186, "#3f7264", 5); F.slab(b, -134, -226, 38, 56, P.pale, 4.4); b.ink("M-94 -140v14", 5);
  F.disc(b, -276, -84, 13, 13, P.cream, 4.6); F.slab(b, -330, -66, 60, 18, P.red); b.ink("M-300 -111H296M-300 -85H296", 5); F.slab(b, -20, -282, 120, 16, P.stone);
  F.slab(b, -290, -54, 580, 14, P.plum, 4); wheels(b, [-210, -130, 120, 200]);
}
function coach(b) {
  F.cut(b, "M-298 -52V-250C-296 -264 -288 -268 -276 -268H276C288 -268 296 -264 298 -250V-52Z", P.cream, 6.4); b.fill("M-298 -128H298V-54H-298Z", GREEN, F.quiet); b.fill("M-298 -136H298V-120H-298Z", P.mustard, F.quiet);
  const inside = [["#4b3255", 0], [P.coral, 1], [P.plumMid, 2], ["#e39a63", 1], [P.night, 0]];
  [-206, -122, -38, 46, 130].forEach((x, i) => { F.slab(b, x, -236, 72, 84, P.pale, 5); const [c, k] = inside[i]; if (i !== 2) { b.dot(x + 36, -172, 17, 18, c); if (k) b.fill(k === 1 ? `M${x + 20} -180L${x + 24} -204L${x + 36} -188L${x + 48} -204L${x + 52} -180Z` : `M${x + 18} -186H${x + 54}V-194H${x + 18}ZM${x + 26} -194H${x + 46}V-212H${x + 26}Z`, c, F.quiet); b.ink(`M${x} -152H${x + 72}`, 6); } });
  for (const x of [-280, 228]) { F.slab(b, x, -240, 52, 186, "#3f7264", 5); F.slab(b, x + 9, -226, 34, 60, P.pale, 4.2); }
  b.ink("M-298 -137H298M-298 -119H298", 4.6); F.slab(b, -290, -54, 580, 14, P.plum, 4); wheels(b, [-220, -140, 140, 220]);
}
function booth(b) {
  b.fill("M-150 -290H150V0H-150Z", "#e58f77"); b.fill("M-150 -96H150V0H-150Z", GREEN);
  F.slab(b, -104, -226, 208, 122, P.night, 5.6); b.fill("M-104 -226H104V-200H-104Z", "#6b3f4a", F.quiet);
  // Rolls of tickets, a lamp, and a rubber stamp
  for (const [x, c] of [[-74, P.pink], [-44, P.mustard], [-14, P.blue]]) { F.disc(b, x, -168, 13, 13, c, 4); b.ink(`M${x + 12} -166v24`, 5, { color: c, tip: 1, again: 0 }); }
  b.ink("M56 -226V-196", 4); F.cut(b, "M34 -178C38 -198 74 -198 78 -178Z", P.leafDeep, 4.4); b.ink("M44 -122V-140M36 -122H54", 7);
  for (let x = -100; x < 110; x += 26) b.ink(`M${x} -226V-106`, 3.4, { color: P.mustard, tip: 1, again: 0 });
  F.slab(b, -124, -108, 248, 16, P.cream); b.ink("M-150 -40H150", 4.4); for (let x = -126; x < 140; x += 42) b.ink(`M${x} -88V-6`, 4, { tip: 0.4, again: 0 });
  F.slab(b, -62, -276, 124, 40, P.cream, 5); b.at(0, -256, -0.12, () => { b.fill("M-34 -12H34V12H-34Z", P.mustard, F.quiet); b.ink("M-34 -12H34V12H-34ZM12 -12V12", 4.2, { tip: 0.6 }); });
}
function departures(b) {
  b.ink("M-150 -4V-330M150 -4V-330", 15, { tip: 0.9 }); b.ink("M-150 -8V-326M150 -8V-326", 7, { color: GREEN, tip: 1 });
  F.slab(b, -180, -366, 360, 206, GREEN, 6.4); b.fill("M-164 -350H164V-176H-164Z", "#2d2638", F.quiet);
  [P.leaf, P.blue, P.coral, P.mustard].forEach((c, j) => {
    const y = -340 + j * 41;
    // Where it goes, for people who cannot read yet: hills, sea, town, sun
    F.slab(b, -154, y, 46, 32, P.cream, 3.4);
    if (j === 0) b.fill(`M-150 ${y + 28}L-136 ${y + 8}L-126 ${y + 20}L-120 ${y + 12}L-112 ${y + 28}Z`, c, F.quiet);
    if (j === 1) b.ink(`M-150 ${y + 14}c8 -8 10 6 18 0s10 6 18 0M-150 ${y + 23}c8 -8 10 6 18 0s10 6 18 0`, 4, { color: c, again: 0 });
    if (j === 2) b.fill(`M-148 ${y + 28}V${y + 14}H-138V${y + 6}H-126V${y + 18}H-114V${y + 28}Z`, c, F.quiet);
    if (j === 3) b.dot(-131, y + 16, 9, 9, c);
    [[0, 9, 1, 5], [1, 0, 4, 0], [1, 1, 2, 5], [1, 2, 0, 0]][j].concat(j % 2 ? 2 : 1).forEach((n, i) => { const x = -94 + i * 27 + (i > 1 ? 14 : 0) + (i > 3 ? 34 : 0); b.fill(F.rect(x, y, 23, 32), "#4a4058", F.quiet); F.figure(b, n, x + 5, y + 6, 3.6, i > 3 ? P.mustard : P.cream); b.ink(`M${x} ${y + 16}h23`, 2.2, { tip: 1, again: 0 }); });
    b.dot(-34, y + 11, 2.6, 2.6, P.cream); b.dot(-34, y + 21, 2.6, 2.6, P.cream);
    b.dot(142, y + 16, 7, 7, j ? P.mustard : P.leaf);
  });
}
function post(b) {
  b.ink("M0 -4V-262", 16, { tip: 0.9 }); b.ink("M0 -8V-262", 8, { color: GREEN, tip: 1 }); F.slab(b, -22, -14, 44, 14, P.plum);
  F.disc(b, 0, -306, 50, 49, GREEN, 6); F.dial(b, 0, -306, 42, P.cream, [5.2, 1.1]); b.ink("M-24 -262H24", 9);
}
function trolley(b) {
  b.ink("M96 -20L118 -96", 9); F.slab(b, -106, -34, 204, 12, P.wood); for (const x of [-72, 66]) F.disc(b, x, -13, 14, 13, P.plum, 5);
  b.at(-26, -34, 0, () => F.cases(b)); F.slab(b, 46, -76, 46, 40, "#d9a877"); b.ink("M69 -76V-38M46 -58H92", 4);
}

export default function station(options) {
  const s = stage({ ...options, sun: [-7, 12, -5] });
  const { put, far, box, thing, block, floor, line, rail, world } = s;
  s.ground(P.leaf, DEEP - 0.04, -13);
  floor([-18, 20, EDGE, 9], (b) => {
    b.fill("M-1900 -400H2100V1000H-1900Z", "#eadfd6"); F.tiles(b, [-18, 20, -2.2, 9], { size: 1.3, color: "#dfcfcb", line: "#b9a3ae" });
    b.fill("M-1900 -310H2100V-262H-1900Z", P.stone); b.fill("M-1900 -258H2100V-226H-1900Z", P.mustard); b.ink("M-1900 -260H2100M-1900 -225H2100", 5, { tip: 0.6 });
    for (let x = -1780; x < 2000; x += 92) b.ink(`M${x} -308V-264`, 4.6, { tip: 0.5, again: 0 });
    for (const [x, y] of [[-300, 130], [420, 260], [-900, 300], [900, 60], [100, 480]]) b.hatch(x, y, 70, 26, { n: 5, width: 4, color: "#c9b1ad" });
  }, { base: "#eadfd6" });
  // Down on the line
  floor([-22, 24, -9.4, EDGE], (b) => {
    b.fill("M-2300 -1000H2500V-300H-2300Z", "#b7a3a6"); for (let x = -2180; x < 2400; x += 62) F.slab(b, x, -668, 30, 236, P.woodDeep, 4.4);
    for (const y of [-624, -476]) { b.ink(`M-2300 ${y}H2500`, 20, { tip: 1, again: 0 }); b.ink(`M-2300 ${y - 2}H2500`, 10, { tip: 1, again: 0, color: P.stone }); }
    for (let i = 0; i < 70; i++) { const x = -2160 + ((i * 611) % 4500), y = -900 + ((i * 197) % 560); b.dot(x, y, 9, 6, i % 2 ? P.stone : "#94808a"); }
    b.fill("M-2300 -1000H2500V-800H-2300Z", P.leaf); b.ink("M-2300 -800H2500", 5, { tip: 0.4 });
  }, { y: DEEP, base: "#b7a3a6", res: 0.6 });
  const face = panel(38, -DEEP, plain(P.stoneDeep)); face.position.set(1, DEEP / 2, EDGE); world.add(face);
  line([[-18, 0.01, EDGE], [20, 0.01, EDGE]], 0.075, { from: 0, to: 0 });
  far(64, 7.8, hills, 0, -1.4, -24); far(46, 3.6, (b) => b.at(0, 0, 0, () => town(b)), 9, -0.9, -17); far(50, 3, (b) => grove(b, 5000, [P.leafDeep, P.leafDark]), 0, -1.6, -12.6);
  s.clouds([[-9, 5.4, -19, 1.2], [4, 6.4, -21, 1.4], [15, 5.2, -18.5, 1]]);

  // The train: an engine and two coaches, with roofs
  const train = new THREE.Group();
  [[engine, -6.6], [coach, -0.5], [coach, 5.6]].forEach(([draw, x], i) => {
    put(6.8, 3.1, draw, x, 0, 0, { to: train, below: 0.02, seed: 3 + i });
    const roof = panel(i ? 5.9 : 4.6, 1.5, plain(i ? "#3f7264" : P.stone)); roof.rotation.x = -Math.PI / 2; roof.position.set(x + (i ? 0 : 0.7), 2.66, -0.75); roof.castShadow = true; train.add(roof, inkLine([v(x - (i ? 2.9 : 1.6), 2.67, -1.5), v(x + 2.9, 2.67, -1.5)], 0.05));
    if (i) train.add(inkLine([v(x - 3.3, 0.6, -0.1), v(x - 2.8, 0.6, -0.1)], 0.16, { tip: 1 }));
  });
  s.loose.add(train); world.add(train);
  // In, a wait at the platform, out, and a quiet moment
  const ROUND = 52, HERE = 27, RUN = 7, ease = (k) => 1 - (1 - k) ** 2.6;
  s.move((t) => { const u = (t + RUN) % ROUND, x = u < RUN ? 34 * (1 - ease(u / RUN)) : u < RUN + HERE ? 0 : -40 * Math.min(1, (u - RUN - HERE) / (RUN + 1)) ** 2.4; train.position.set(x, DEEP + 0.06 + (x && t ? Math.sin(t * 17) * 0.008 : 0), -5); train.visible = u < RUN * 2 + 1 + HERE; });

  // Tickets, and where they could take you
  box(-7.6, 0, -1.6, 3, 2.9, 1.5, { front: booth, side: "#c5705f", top: P.stone });
  const eaves = put(3.9, 1, (b) => { const w = 360 / 9; for (let i = 0; i < 9; i++) { b.fill(`M${-180 + i * w} -72H${-180 + (i + 1) * w}V-14C${-184 + (i + 1) * w} 8 ${-176 + i * w} 8 ${-180 + i * w} -14Z`, i % 2 ? P.cream : P.red, F.quiet); b.ink(`M${-180 + i * w} -16C${-176 + i * w} 8 ${-184 + (i + 1) * w} 8 ${-180 + (i + 1) * w} -16`, 5, { tip: 0.6 }); } b.ink("M-182 -72H182M-180 -72V-14M180 -72V-14", 6); }, -7.6, 2.62, -0.62);
  thing("tickets", [-7.6, -1.6, 1.5, 0.75], 1.9, [eaves], { high: 3.4 });
  thing("board", [-2.1, -2, 1.65, 0.2], 3.9, [put(3.8, 3.8, departures, -2.1, 0, -2)], { high: 3.8 });
  thing("clock", [1.9, -2, 0.26, 0.2], 3.8, [put(1.4, 3.8, post, 1.9, 0, -2)], { high: 3.6 });
  thing("cases", [-4.7, 1.8, 1.1, 0.3], 1.9, [put(2.7, 1.9, trolley, -4.7, 0, 1.8)]);
  thing("bench", [1.6, 0.4, 1.05, 0.25], 1.7, [put(2.3, 1.6, (b) => F.bench(b, 200, GREEN), 1.6, 0, 0.4)]);
  put(2.3, 1.6, (b) => F.bench(b, 200, GREEN), -11.6, 0, -1.2); block(-11.6, -1.2, 1.05, 0.25);

  // The footbridge: up along the platform, then over the line
  s.steps([FROM, TO, -2.5, -1], 0, UP, 12, "right", { front: "#cfa19a", side: "#b98a88", tread: "#f3e4dc", second: "#ead6d2" });
  const west = TO, east = 12, back = -8.6;
  s.raise([west, east, back, -1], UP, { f: true, r: true, b: true, l: [-2.5, -1] });
  s.ledges.push([(FROM + TO) / 2, -1, (TO - FROM) / 2, 0], [(FROM + TO) / 2, -2.5, (TO - FROM) / 2, 0]);
  const deck = panel(east - west, -1 - back, plain("#ead6d2")); deck.rotation.x = -Math.PI / 2; deck.position.set((east + west) / 2, UP, (back - 1) / 2); deck.receiveShadow = deck.castShadow = true; world.add(deck);
  box((east + west) / 2, 0, -1.6, east - west, UP - 0.02, 1.2, { front: (b) => { b.fill("M-150 -310H150V0H-150Z", "#cfa19a"); b.fill("M-86 0V-150C-84 -232 84 -232 86 -150V0Z", P.night); b.ink("M-87 0V-150C-84 -233 84 -233 87 -150V0", 6); for (const [x, y] of [[-130, -270], [90, -280], [104, -120], [-132, -90], [-60, -286]]) b.ink(`M${x} ${y}h34v14h-34Z`, 3.6, { tip: 0.3, again: 0 }); }, side: "#b98a88", top: "#ead6d2" });
  box((east + west) / 2, DEEP, -8.2, east - west, UP - DEEP - 0.02, 0.8, { front: "#cfa19a", side: "#b98a88", top: "#ead6d2" });
  // Iron rails, in the station's green
  const iron = (points) => rail(points, 0.11, GREEN);
  const slope = (x) => ((x - FROM) / (TO - FROM)) * UP;
  iron([[FROM, 1, -0.98], [TO, UP + 1, -0.98], [east, UP + 1, -0.98]]); iron([[east, UP + 1, -0.98], [east, UP + 1, back]]); iron([[west, UP + 1, -2.6], [west, UP + 1, back]]); iron([[west, UP + 1, back], [east, UP + 1, back]]);
  for (let x = FROM + 0.2; x < east; x += 0.62) line([[x, Math.min(UP, slope(x)) + 0.04, -0.98], [x, Math.min(UP, slope(x)) + 0.96, -0.98]], 0.05);
  for (let z = -2.8; z > back; z -= 0.75) for (const x of [west, east]) line([[x, UP, z], [x, UP + 0.96, z]], 0.05);
  line([[west, UP - 0.01, -2.5], [west, UP - 0.01, back]], 0.08); line([[west, UP - 0.3, -2.5], [west, UP - 0.3, back]], 0.06);
  thing("bridge", [10.5, back + 0.1, 1.2, 0.2], 1.7, [], { y: UP });
  // Lamps down the platform, and a tree that was here first
  for (const x of [-10.2, 14.4]) put(1.4, 3.9, (b) => { b.ink("M0 -4V-330", 14, { tip: 0.9 }); b.ink("M0 -8V-328", 6, { color: GREEN, tip: 1 }); b.ink("M0 -320C-10 -352 -44 -350 -46 -326", 8); b.at(-46, -272, 0, () => F.pendant(b, GREEN, "#3f7264"), 0.72); }, x, 0, -2.3);
  put(1.2, 2.4, trunk, 14.2, 0, 1.4, { scale: 1.2 }); block(14.2, 1.4, 0.4, 0.3);
  s.leafy(put(4, 2.6, (b) => canopy(b, [P.pink, P.rose], 1), 14.2, 1.8, 1.55, { scale: 1.25, below: 0.02 })); s.leafy(put(4, 2.6, (b) => canopy(b, [P.rose, "#b95a8e"], -1), 14.6, 2.6, 1.2, { scale: 1.15, below: 0.02, seed: 9 }));
  s.screen(put(3, 1.4, (b) => F.cases(b), -9.6, 0, 5.2, { scale: 1.3 }), -9.6, 5.2, 0.9, 0, 1.8);
  s.screen(put(2.6, 1.5, (b) => F.planter(b, 220, GREEN), 9.4, 0, 5.3, { scale: 1.2 }), 9.4, 5.3, 1.4, 0, 1.2);
  s.areas.push([-13, 13.4, -0.4, 4.6], [-13, FROM - 0.2, -2.1, 0], [FROM - 0.9, TO + 0.9, -2, -1.4], [TO + 0.5, east - 0.5, back + 0.5, -1.35]);
  return s.finish({
    start: [-1.2, 2.6], sky: P.sky, view: { x: [-7.4, 9.2], z: [-5.6, 2.6], lift: 0.7 },
    places: {
      yoruichi: [[-0.6, 0.2, 5], [-8.4, 0.6, 5], [3.4, 2.6, 5], [10.4, -4.4, 6, "away"]],
      sheilfer: [[3.6, 1.4, 6], [-3, 0.2, 5], [-6.8, 3.2, 5], [7.6, 1.4, 5]],
      yachiru: [[-6.4, 0.2, 6], [0.2, -1.3, 5, "away"], [6, 2.8, 5], [-10, 2.2, 5]],
    },
  });
}
