import * as THREE from "three";
import { P } from "../brush";
import { town } from "../cards";
import { panel, plain, v } from "../paper";
import * as F from "./props";
import { stage } from "./stage";

// A fishing harbour as the lamps come on. Something was in that crate, and
// somebody walked off down the pier with it.
const EDGE = -1.5, SEA = -0.75, PIER = [1.4, 4.2, -9.4], NAVY = "#3f5a7a";

function trawler(b) {
  b.ink("M-60 -190V-420M-60 -410L120 -170M-60 -410L-210 -150M-60 -360L30 -300", 6, { tip: 0.7 }); F.cut(b, "M-58 -424L-4 -408L-58 -392Z", P.red, 4.6);
  F.slab(b, -170, -262, 150, 110, P.cream, 6); F.slab(b, -186, -278, 182, 20, P.red); F.slab(b, -154, -242, 48, 44, P.mustard, 5); F.slab(b, -90, -242, 48, 44, P.mustard, 5); b.ink("M-170 -178H-20", 4.4);
  F.cut(b, "M-262 -168C-180 -138 90 -138 262 -204C252 -110 214 -40 178 0H-206C-240 -50 -256 -110 -262 -168Z", NAVY, 7); b.fill("M-226 -40H200L178 0H-206Z", P.red, F.quiet);
  b.ink("M-260 -164C-180 -134 90 -134 258 -198", 12, { color: P.cream, tip: 0.8, again: 0 }); b.ink("M-236 -112C-160 -92 90 -92 236 -132M-226 -40H198", 5);
  F.disc(b, 170, -110, 15, 15, P.stone, 5); F.disc(b, -40, -96, 26, 26, P.coral, 5); b.dot(-40, -96, 13, 13, NAVY); b.ink(F.oval(-40, -96, 13), 4);
  for (const x of [60, 100, 140]) F.disc(b, x, -150 - x * 0.05, 16, 13, "#d9a877", 4.6);
}
function dinghy(b) {
  b.ink("M-60 -66L96 -104", 8, { color: P.wood, tip: 0.9 }); b.ink("M-60 -70L96 -108M-60 -61L96 -99", 4, { tip: 0.6 });
  F.cut(b, "M-140 -76C-60 -56 60 -56 146 -84C132 -36 108 -10 88 0H-100C-122 -20 -136 -46 -140 -76Z", P.coral, 6.4); b.ink("M-138 -72C-60 -50 60 -50 142 -78M-126 -40C-60 -26 60 -26 124 -44", 5); b.ink("M-138 -74C-60 -53 60 -53 144 -81", 8, { color: P.cream, tip: 0.8, again: 0 });
}
function lighthouse(b) {
  F.cut(b, "M-240 0C-220 -60 -150 -50 -120 -92C-60 -120 80 -124 120 -84C160 -60 220 -54 250 0Z", P.plumMid, 8); b.ink("M-140 -40l40 -20M60 -60l60 24", 6);
  F.cut(b, "M-76 -96L-48 -560H48L76 -96Z", P.cream, 8); b.within("M-76 -96L-48 -560H48L76 -96Z", () => { for (const y of [-210, -390]) b.fill(F.rect(-90, y - 80, 180, 80), P.red, F.quiet); b.fill("M20 -560H60L90 -96H34Z", "#4b325533", F.quiet); });
  b.ink("M-76 -100L-48 -558M76 -100L48 -558M-66 -210H66M-62 -290H62M-54 -390H54M-50 -470H50", 7, { tip: 0.6 });
  F.slab(b, -74, -576, 148, 18, P.plum); F.slab(b, -40, -650, 80, 76, P.mustard, 7); b.ink("M0 -650V-576M-74 -576V-606H74V-576", 5); F.cut(b, "M-54 -648C-46 -700 46 -700 54 -648Z", P.red, 7); b.ink("M0 -690V-716", 6); F.slab(b, -14, -160, 30, 62, P.plum, 6); F.slab(b, -8, -340, 18, 26, P.plum, 5);
}
function shed(b) {
  b.fill("M-170 -270H170V0H-170Z", "#86a7a0"); for (let x = -140; x < 170; x += 30) b.ink(`M${x} -262V-6`, 4, { tip: 0.4, again: 0 });
  F.slab(b, -44, -206, 100, 206, P.woodDeep, 6); b.ink("M-40 -150H52M-40 -56H52M-40 -56L52 -150", 6); b.dot(42, -104, 5, 5, P.mustard);
  F.slab(b, 84, -190, 62, 56, P.mustard, 5.4); b.ink("M115 -190V-134M84 -162H146", 4.4);
  F.disc(b, -108, -170, 34, 34, P.coral, 5.6); b.dot(-108, -170, 18, 18, "#86a7a0"); b.ink(F.oval(-108, -170, 18), 4.6); b.ink("M-108 -204V-190M-108 -150V-136M-142 -170H-128M-88 -170H-74", 9, { color: P.cream, tip: 1 });
}
function net(b) {
  b.ink("M-140 -4V-200M140 -4V-200M-150 -194H150", 13, { tip: 0.9 }); b.ink("M-140 -8V-196M140 -8V-196M-146 -194H146", 6, { color: P.wood, tip: 1 });
  let d = ""; for (let i = 0; i <= 12; i++) { const x = -128 + i * 21; d += `M${x} -190C${x + 8} -130 ${x - 14} -90 ${x + 6} ${-46 - ((i * 29) % 34)}`; } for (let j = 0; j < 6; j++) d += `M-128 ${-170 + j * 22}C-60 ${-150 + j * 22} 60 ${-154 + j * 22} 126 ${-172 + j * 22}`;
  b.ink(d, 3.4, { color: "#33504f", tip: 0.7, again: 0 }); for (const [x, y, c] of [[-120, -58, P.coral], [-70, -40, P.mustard], [-10, -46, P.coral], [54, -38, P.mustard], [112, -60, P.coral]]) F.disc(b, x, y, 12, 12, c, 4.4);
}
function openCrate(b) {
  b.fill("M-80 -84H80V0H-80Z", P.night, F.quiet); F.cut(b, "M-84 -84L-96 -152L64 -160L80 -84Z", "#d9a877", 5.6); b.ink("M-90 -118L72 -124", 4.4);
  for (const x of [-50, -20, 16, 46]) b.ink(`M${x} -84C${x - 12} -104 ${x + 14} -108 ${x + 4} -122`, 5, { color: P.mustard, tip: 0.4 });
  F.slab(b, -84, -66, 168, 66, P.wood, 6); b.ink("M-84 -34H84M-40 -66V0M42 -66V0", 5); b.dot(0, -50, 14, 11, P.cream); b.ink("M-6 -50h12", 4);
}
function pots(b) {
  const trap = (x, y) => { F.cut(b, `M${x - 60} ${y}V${y - 34}C${x - 56} ${y - 74} ${x + 56} ${y - 74} ${x + 60} ${y - 34}V${y}Z`, "#8b6a72", 5.6); let d = ""; for (let i = -2; i <= 2; i++) d += `M${x + i * 22} ${y - 2}V${y - 56 + Math.abs(i) * 7}`; b.ink(`${d}M${x - 58} ${y - 28}H${x + 58}`, 4, { color: P.mustard, tip: 0.8, again: 0 }); b.dot(x, y - 24, 14, 13, P.night); };
  trap(-52, 0); trap(66, 0); trap(4, -62); F.disc(b, 96, -74, 16, 15, P.coral, 5);
}
const gull = (b) => { F.cut(b, "M-46 -34C-30 -30 -26 -54 -6 -58C12 -72 34 -66 34 -50C34 -28 8 -12 -14 -16C-28 -18 -40 -26 -46 -34Z", P.cream, 5); b.fill("M-40 -34C-24 -28 -10 -42 8 -40C0 -22 -26 -18 -40 -34Z", P.stoneDeep, F.quiet); b.ink("M-6 -16L-8 -2M6 -18L6 -2M-22 -38C-10 -30 2 -34 8 -40", 4.4); F.cut(b, "M34 -56L54 -50L33 -46Z", P.mustard, 4); b.dot(22, -56, 3.4, 3.6, "#0b090c"); };
const bollard = (b) => { F.cut(b, "M-20 0V-44C-34 -50 -30 -70 0 -70C30 -70 34 -50 20 -44V0Z", P.plum, 5.4); b.ink("M-22 -24C-10 -14 10 -14 24 -26M-20 -14C-8 -6 10 -6 20 -14", 6, { color: P.mustard, tip: 1 }); };
const paw = (b, x, y, r) => b.at(x, y, r, () => { b.dot(0, 0, 13, 9, "#7d5c78"); for (const [u, w] of [[-13, -11], [-5, -16], [5, -16], [14, -11]]) b.dot(u, w, 4.4, 4, "#7d5c78"); });

export default function harbour(options) {
  const s = stage({ ...options, sun: [-8, 10, -5] });
  const { put, far, box, thing, block, floor, line, rail, world, lay } = s;
  // Where the thief went: out of the crate, round the lamp and down the pier
  const trail = [[-3.2, 0.95], [-2.5, 1.25], [-1.7, 1.45], [-0.9, 1.4], [-0.1, 1.15], [0.7, 0.75], [1.4, 0.25], [2, -0.45], [2.4, -1.2]];
  floor([-19, 21, EDGE, 9], (b) => {
    b.fill("M-2000 -300H2200V1000H-2000Z", "#dcc3c0");
    for (let y = EDGE * 100 + 46, j = 0; y < 900; y += 92, j++) for (let x = -1890 + (j % 2) * 80; x < 2100; x += 170) { if ((x * 3 + j * 7) % 5 < 2) b.fill(F.rect(x, y, 164, 88), "#d2b5b5", F.quiet); if (j < 6) b.ink(`M${x} ${y + 88}V${y}H${x + 164}`, 4, { tip: 0.4, again: 0, color: "#a4818f" }); }
    b.fill("M-1900 -150H2100V-104H-1900Z", P.stone); b.ink("M-1900 -103H2100", 5.4, { tip: 0.6 }); for (let x = -1800; x < 2000; x += 150) b.ink(`M${x} -148V-106`, 5, { tip: 0.5 });
    trail.forEach(([x, z], i) => paw(b, x * 100, z * 100 + (i % 2 ? 9 : -9), i < 4 ? 1.3 : i < 7 ? 1.9 : 0.5));
    for (const [x, y] of [[640, 300], [-820, 330]]) { b.dot(x, y, 92, 34, "#b7c9d8"); b.ink(`M${x - 92} ${y}C${x - 90} ${y - 46} ${x + 84} ${y - 46} ${x + 92} ${y}`, 5, { tip: 0.4 }); b.ink(`M${x - 40} ${y - 6}h50M${x - 10} ${y + 10}h44`, 4, { color: P.cream }); }
  }, { base: "#dcc3c0" });
  s.water([-66, 68, -40, EDGE + 0.05], SEA, ({ fill, ink }) => {
    fill("M-600 -1200H600V0H-600Z", "#86a9c4"); for (const [x, y, w] of [[-420, -1050, 240], [60, -900, 280], [-300, -700, 260], [180, -520, 240], [-460, -330, 230], [20, -150, 270]]) { fill(`M${x} ${y}C${x + w * 0.3} ${y - 22} ${x + w * 0.7} ${y - 24} ${x + w} ${y}C${x + w * 0.7} ${y + 16} ${x + w * 0.3} ${y + 18} ${x} ${y}Z`, (x + y) % 40 ? "#6f93b3" : "#f1c7b4", F.quiet); ink(`M${x + 30} ${y + 34}c26 -12 44 8 72 -4`, 6, { tip: 0.3, again: 0 }); }
  }, { base: "#86a9c4" });
  const quay = panel(42, -SEA, plain(P.stoneDeep)); quay.position.set(1, SEA / 2, EDGE); world.add(quay); line([[-19, 0.01, EDGE], [21, 0.01, EDGE]], 0.08, { from: 0, to: 0 });
  // Across the water: the other side of town, the light, and the moon coming up
  far(64, 4.4, (b) => { b.fill("M-3200 0V-140C-2600 -260 -2300 -60 -2000 -120C-1500 -300 -900 -260 -500 -150C-300 -100 -100 -40 200 0Z", "#8d86ad", F.quiet); b.ink("M-3200 -140C-2600 -260 -2300 -60 -2000 -120C-1500 -300 -900 -260 -500 -150C-300 -100 -100 -40 200 0", 9, { tip: 0.4 }); b.at(-1000, -110, 0, () => town(b), 0.34); b.at(-2700, -110, 0, () => town(b), 0.3); }, 1, SEA, -26);
  far(5.4, 7.4, lighthouse, 9.4, SEA, -17, { scale: 0.76 }); far(0.8, 0.8, F.bulb(26, P.mustard), 9.4, 3.92, -16.9, { lit: true, below: 0.4 });
  far(3.4, 3.4, (b) => { b.dot(0, -170, 140, 140, "#fff0d8"); b.dot(-40, -200, 26, 22, "#f3dcc6"); b.dot(48, -140, 34, 30, "#f3dcc6"); }, 4.4, 0.6, -31, { lit: true });
  s.clouds([[-10, 3.6, -24, 1.3], [16, 3.4, -27, 1.5]], (b) => { b.fill("M-180 -10C-120 -50 -40 -28 0 -48C60 -76 120 -40 176 -12Z", "#d79fae", F.quiet); b.ink("M-180 -10C-120 -50 -40 -28 0 -48C60 -76 120 -40 176 -12", 6, { tip: 0.3 }); });
  const float = (mesh, y, k, n) => { s.loose.add(mesh); s.move((t) => { mesh.position.y = y + Math.sin(t * 1.1 + n) * 0.05; mesh.rotation.z = Math.sin(t * 0.8 + n * 2) * k; }); return mesh; };
  const boat = new THREE.Group(); put(5.6, 4.5, trawler, 0, 0, 0, { to: boat, below: 0.02 }); boat.position.set(-5.4, SEA, -3.6); world.add(float(boat, SEA - 0.1, 0.012, 0));
  thing("boat", [-5.4, EDGE - 0.25, 2.2, 0.2], 2.6, [], { solid: false, high: 3.4 });
  float(put(3.1, 1.3, dinghy, 7.6, SEA, -3.2), SEA - 0.08, 0.03, 2);
  const sail = far(2.4, 3, (b) => { F.cut(b, "M-6 -60V-270L90 -70Z", P.cream, 6); F.cut(b, "M-16 -70V-230L-76 -76Z", P.coral, 6); F.cut(b, "M-96 -50H104L78 -6H-66Z", P.plum, 6); }, -8, SEA, -20); s.loose.add(sail); s.move((t) => { sail.position.x = -8 + ((t * 0.12) % 30); sail.rotation.z = Math.sin(t) * 0.02; });

  // The pier, on its legs
  const [px0, px1, pz] = PIER;
  floor([px0, px1, pz, EDGE + 0.3], (b) => { b.fill("M100 -1000H500V0H100Z", P.wood); F.boards(b, [px0, px1, pz, EDGE + 0.3], { wide: 0.46, dark: "#a86f63", light: "#d99f77" }); paw(b, 262, -260, 0.4); paw(b, 276, -340, 0.2); paw(b, 256, -430, 0); paw(b, 280, -540, 0.2); paw(b, 262, -650, 0); }, { y: 0.03, base: P.wood });
  box((px0 + px1) / 2, -0.24, (pz + EDGE) / 2, px1 - px0, 0.25, EDGE - pz, { front: P.woodDeep, side: P.woodDeep, top: P.wood });
  for (let z = EDGE - 0.7; z > pz; z -= 2.2) for (const x of [px0, px1]) rail([[x, SEA - 0.2, z], [x, 0.55 + ((z * 7) % 1) * 0.06, z]], 0.2, P.woodDeep);
  put(1.2, 0.8, gull, px0, 0.52, EDGE - 5.1); put(1.2, 0.8, gull, px1, 0.52, EDGE - 2.9, { scale: 0.92 }).scale.setX(-0.92);
  thing("chest", [2.8, pz + 0.55, 0.5, 0.3], 1.5, [put(1.6, 1.2, (b) => { b.fill("M-60 -52H60V0H-60Z", P.mustard); F.cut(b, "M-60 -52C-58 -96 58 -96 60 -52Z", "#dfa64a", 5.6); F.slab(b, -60, -52, 120, 52, P.mustard, 5.6); b.ink("M-36 -50V-2M36 -50V-2", 6, { color: P.woodDeep, tip: 1 }); F.slab(b, -11, -60, 22, 24, P.plum, 4.4); }, 2.8, 0.03, pz + 0.55)]);

  // On the quay
  thing("shed", [-10.2, 0, 1.75, 0.85], 2.4, [box(-10.2, 0, 0, 3.4, 2.7, 1.7, { front: shed, side: "#6a8d8a", top: P.plumMid, base: "#86a7a0", bright: true }), put(4.2, 1.7, (b) => { F.cut(b, "M-196 0L-150 -140H150L196 0Z", P.plumMid, 6.4); for (let x = -150; x < 180; x += 38) b.ink(`M${x * 0.8} -136L${x} -4`, 4, { tip: 0.4, again: 0 }); }, -10.2, 2.66, 0.86, { below: 0.03 })], { high: 4 });
  thing("crate", [-3.9, 0.7, 0.85, 0.3], 1.9, [put(2, 1.8, openCrate, -3.9, 0, 0.7)]);
  thing("net", [8.6, 0.2, 1.45, 0.2], 2.3, [s.leafy(put(3.2, 2.2, net, 8.6, 0, 0.2))]);
  thing("traps", [12, 1.4, 1.2, 0.3], 1.6, [put(2.7, 1.5, pots, 12, 0, 1.4)]);
  box(-7, 0, 1, 1.1, 0.8, 0.8, { front: "#d9a877", side: "#b98a66", top: "#e8bb90", turn: 0.1 }); box(-6.9, 0.8, 1, 0.8, 0.6, 0.7, { front: P.blue, side: P.deep, top: P.pale, turn: -0.1 }); block(-7, 1, 0.55, 0.42);
  for (const x of [-7.8, -1.1, 6.2, 10.8]) put(0.9, 0.9, bollard, x, 0, EDGE + 0.42);
  // Two lamps, lit, with the light lying on the stones
  for (const [x, z, id] of [[-0.9, -0.1, "lamp"], [6.4, 2.4, null]]) {
    lay(3.6, 1.9, (b) => b.dot(0, 0, 168, 84, "#f3d3ad"), x, 0.004, z + 0.3, { bare: 0 });
    const m = put(1.2, 3.7, (b) => { b.ink("M0 -4V-268", 15, { tip: 0.9 }); b.ink("M0 -8V-266", 7, { color: NAVY, tip: 1 }); F.cut(b, "M-22 0L-12 -26H12L22 0Z", NAVY, 5); F.cut(b, "M-26 -322L-17 -268H17L26 -322Z", P.mustard, 5); F.cut(b, "M-34 -320L0 -354L34 -320Z", NAVY, 5.4); }, x, 0, z);
    put(0.6, 0.7, (b) => { F.cut(b, "M-24 -54L-16 -2H16L24 -54Z", "#ffe08a", 0); b.ink("M0 -54V-2", 4); }, x, 2.68, z + 0.02, { lit: true, sheets: 1, below: 0.01 });
    if (id) thing(id, [x, z, 0.2, 0.2], 3.7, [m], { high: 3.5 }); else block(x, z, 0.2, 0.2);
  }
  s.screen(put(2.6, 1.9, (b) => { for (const [x, y] of [[-50, 0], [50, 0], [0, -92]]) { F.cut(b, `M${x - 40} ${y}C${x - 52} ${y - 34} ${x - 52} ${y - 62} ${x - 40} ${y - 94}H${x + 40}C${x + 52} ${y - 62} ${x + 52} ${y - 34} ${x + 40} ${y}Z`, "#a86f63", 6); b.ink(`M${x - 48} ${y - 26}H${x + 48}M${x - 48} ${y - 68}H${x + 48}`, 7, { tip: 1 }); } }, -9.4, 0, 5.4, { scale: 1.1 }), -9.4, 5.4, 1.2, 0, 2);
  s.screen(put(1.9, 1.4, (b) => { for (const [r, y] of [[70, -16], [62, -40], [52, -62]]) { b.ink(`M${-r} ${y}C${-r} ${y - 26} ${r} ${y - 26} ${r} ${y}C${r} ${y + 22} ${-r} ${y + 22} ${-r} ${y}Z`, 24, { tip: 1 }); b.ink(`M${-r} ${y}C${-r} ${y - 26} ${r} ${y - 26} ${r} ${y}C${r} ${y + 22} ${-r} ${y + 22} ${-r} ${y}Z`, 14, { tip: 1, color: P.mustard }); } }, 9.8, 0, 5.5, { scale: 1.2 }), 9.8, 5.5, 1, 0, 1.2);
  line([v(-7.8, 0.4, EDGE + 0.4), v(-7.4, -0.1, -2.2), v(-7, 0.35, -3.5)], 0.05, { curve: true, tip: 1 }); line([v(6.2, 0.4, EDGE + 0.4), v(6.4, -0.2, -2.2), v(6.6, 0, -3.1)], 0.045, { curve: true, tip: 1 });
  s.areas.push([-13, 13.6, EDGE + 0.62, 4.6], [px0 + 0.45, px1 - 0.45, pz + 0.5, 0]);
  return s.finish({
    start: [-1.8, 2.9], sky: "#efb9ad", light: [0.92, 0.85, 0.97], view: { x: [-7.4, 8.4], z: [-7, 2.6] },
    places: {
      yoruichi: [[-2.2, 0.4, 6], [2.8, -4.6, 6, "away"], [0.8, 2.4, 5], [-6, 2.6, 5]],
      neko: [[4.8, 1, 7], [-5.2, 2, 6], [2.6, -2.8, 6], [9.8, 2.6, 6]],
      jiraiya: [[2.8, -7.4, 6], [1.8, 1.4, 5], [7.4, 1.6, 5], [-8, 2.4, 5]],
    },
  });
}
