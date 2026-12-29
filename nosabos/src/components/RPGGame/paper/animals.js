import { INK } from "./brush";

// Sheilfer the hamster and Jiraiya the frog, from their stickers. Real
// animals: she runs on four paws and stands up to look at you, he hops.
// Feet at (0, 0), and turned to the right unless a pose says otherwise.
export const mix = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2, wave = (t) => Math.sin(t * TAU);
// One paw through a stride: planted for `down` of it, then swung forward.
export function pawfall(phase, down = 0.5) {
  const p = ((phase % 1) + 1) % 1;
  if (p < down) return { reach: 1 - (2 * p) / down, lift: 0, tip: Math.max(0, p / down - 0.8) * 2.4 };
  const q = (p - down) / (1 - down), e = q * q * (3 - 2 * q);
  return { reach: -1 + 2 * e, lift: Math.sin(Math.PI * q ** 0.85), tip: mix(0.5, -0.2, e) };
}
const plain = { from: 0.04, to: 0.05, tip: 0.45, again: 0 };

const HAM = { top: "#b9bad7", topShade: "#9f9cbd", mark: "#7c748c", white: "#fff5f3", shade: "#dccad2", far: "#d3c0ca", farShade: "#b9a3b1", blush: "#ec7464", mouth: "#3a1230", tongue: "#ec7464" };
// A path carried somewhere else. Only for paths made of point pairs.
const moved = (d, to) => d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, x, y) => to(+x, +y).map((v) => v.toFixed(1)).join(" "));
export const HAM_BEATS = 12;
const TROT = 42, DOWN = 0.56, HEAD = 0.66;
// Sheilfer never leaves four paws, except to lift one and say hello. Head,
// back and legs are one skin with one line round it; her face goes on top.
// `walk0…11`, `rest0…3` breathes, `lift` and `wave0…5` raise a paw, `laugh0…1`.
function hamFrame(pose) {
  const n = Number(pose.match(/\d+$/)?.[0] ?? 0), walking = pose.startsWith("walk"), t = walking ? n / HAM_BEATS : 0, beat = (at) => (walking ? Math.cos((t - at) * TAU * 2) : 0);
  const breath = pose.startsWith("rest") ? wave(n / 4) : 0, laugh = pose.startsWith("laugh") ? (n ? 1 : -1) : 0, up = pose === "lift" ? -0.6 : pose.startsWith("wave") ? wave(n / 6) : null;
  const hip = [-98, -124 + beat(0.1) * 4 + laugh * 4], chest = [36, -142 + beat(0.35) * 4 - breath * 1.5 + laugh * 5 - (up === null ? 0 : 5)];
  return { walking, t, breath, laugh, up, hip, chest, neck: { x: chest[0] + 58 - (up === null ? 0 : 8), y: chest[1] + 54 + beat(0.55) * 2 - breath * 2, r: beat(0.3) * 0.014 + laugh * 0.03 + (up === null ? 0 : -0.05 + up * 0.02) } };
}
function endFrame(pose) {
  const t = pose.endsWith("Still") ? 0 : Number(pose.slice(-1)) / 8, away = pose.startsWith("back");
  return { away, still: pose.endsWith("Still"), t, roll: wave(t) * 5, dip: Math.cos(t * TAU * 2) * 3, neck: { x: wave(t) * (away ? 3 : 6), y: (away ? -98 : -76) + Math.cos(t * TAU * 2) * 3, r: wave(t) * 0.022 } };
}
export const hamsterNeck = (pose) => (/^(front|back)/.test(pose) ? endFrame(pose) : hamFrame(pose)).neck;

const EARS = { front: [[-150, -286, 50], [150, -286, 50]], side: [[-134, -300, 52], [124, -302, 43]] };
const SKULL = {
  front: "M-158 -252C-122 -314 -64 -334 0 -334C64 -334 122 -314 158 -252C180 -212 180 -182 194 -138C208 -76 172 -18 100 0C40 14 -40 14 -100 0C-172 -18 -208 -76 -194 -138C-180 -182 -180 -212 -158 -252Z",
  side: "M-168 -238C-140 -310 -74 -336 0 -336C70 -336 132 -308 156 -252C172 -216 178 -186 196 -146C212 -92 184 -28 116 -4C50 14 -40 12 -104 -6C-178 -30 -200 -92 -188 -150C-182 -186 -180 -204 -168 -238Z",
};
// Her head as part of the body: its outline, and the fur inside it.
function hamSkull(h, view, neck) {
  const { fill, dot } = h, cos = Math.cos(neck.r) * HEAD, sin = Math.sin(neck.r) * HEAD, to = (x, y) => [neck.x + x * cos - y * sin, neck.y + x * sin + y * cos];
  const side = view === "side", ears = EARS[side ? "side" : "front"], skull = moved(SKULL[side ? "side" : "front"], to), c = side ? 46 : 0, lay = (d, color) => fill(moved(d, to), color);
  const lobes = ears.map(([x, y, r]) => [[...to(x, y), r * HEAD], [...to(x * 0.94, y + 14), r * HEAD]]);
  return { to, shapes: [skull, ...lobes], coat() {
    ears.forEach(([x, y, r], i) => {
      const lean = side ? 1 : x > 0 ? -0.5 : 0.5;
      h.coat(lobes[i], side && !i ? HAM.topShade : HAM.top);
      if (view === "back") return;
      dot(...to(x + 9 * lean, y + 6), r * 0.52 * HEAD, r * 0.56 * HEAD, HAM.mark);
      dot(...to(x + 16 * lean, y + 20), r * 0.44 * HEAD, r * 0.36 * HEAD, HAM.topShade);
    });
    h.within(skull, () => {
      if (view === "back") {
        lay("M-260 -400L260 -400L260 40L-260 40Z", HAM.top);
        lay("M90 -400C170 -240 160 -110 80 40L260 40L260 -400Z", HAM.topShade);
        return;
      }
      lay("M-260 -400L260 -400L260 60L-260 60Z", HAM.white);
      // Grey hood, rising to a white peak between the eyes
      lay(`M-260 -400L260 -400L260 -104C${c + 160} -156 ${c + 96} -170 ${c + 54} -164C${c + 32} -160 ${c + 22} -188 ${c} -188C${c - 22} -188 ${c - 32} -160 ${c - 54} -164C${c - 120} -170 ${c - 190} -140 -260 -92Z`, HAM.top);
      if (!side) lay("M120 -340C164 -270 172 -200 172 -120L260 -80L260 -400Z", HAM.topShade);
      lay(`M${c - 34} -400L${c + 40} -400C${c + 38} -320 ${c + 20} -262 ${c + 4} -236C${c - 16} -262 ${c - 32} -320 ${c - 34} -400Z`, HAM.mark);
      // Cheeks turn out of the light
      lay(side ? "M-110 -14C-40 -30 100 -30 176 -70C196 -90 206 -110 212 -130L260 -130L260 60L-110 60Z" : "M-230 -90C-180 -30 -90 -20 0 -20C110 -20 170 -60 176 -150L240 -130L240 60L-230 60Z", HAM.shade);
    });
  } };
}

export function hamsterBody(h, pose) {
  if (/^(front|back)/.test(pose)) return hamsterEnd(h, pose);
  const { fill, ink, mass, dot, coat, flank } = h, { walking, t, up, hip, chest, neck } = hamFrame(pose), [hx, hy] = hip, [cx, cy] = chest;
  const step = (home, phase, far) => { const s = walking ? pawfall(phase, DOWN) : { reach: 0, lift: 0, tip: 0 }; return { x: home + s.reach * TROT, y: -s.lift * 20 - (far ? 13 : 0), lift: s.lift, tip: s.tip }; };
  const foot = ({ x, y, tip }, r, long) => [[x - 10, y - r - Math.max(0, tip) * 14, r], [x + long, y - r + Math.max(0, tip) * 5, r * 0.94]];
  const hind = (phase, far) => {
    const p = step(far ? -58 : -92, phase, far), k = far ? 0.92 : 1, root = [hx + (far ? 30 : 4), hy + 20];
    return { p, bones: [[...root, 54 * k], [mix(root[0], p.x, 0.45) + 8, mix(root[1], p.y, 0.44), 37 * k], [mix(root[0], p.x, 0.86) - 6, p.y - 33, 22 * k], [p.x - 8, p.y - 19, 18 * k]], paw: foot(p, 17 * k, 24) };
  };
  const fore = (phase, far) => {
    const p = step(far ? 88 : 48, phase, far), k = far ? 0.92 : 1, root = [cx + (far ? 40 : 10), cy + 38];
    return { p, bones: [[...root, 36 * k], [mix(root[0], p.x, 0.42) - 5, mix(root[1], p.y, 0.45), 25 * k], [mix(root[0], p.x, 0.9), p.y - 32, 18.5 * k], [p.x - 3, p.y - 18, 17 * k]], paw: foot(p, 16 * k, 16) };
  };
  const toes = ({ x, y }, long) => ink(`M${x + long} ${y - 2}L${x + long - 1} ${y - 13}M${x + long + 11} ${y - 4}L${x + long + 9} ${y - 14}`, 6, { tip: 0.4, again: 0 });
  h.part("far", () => {
    const legs = [hind(t + 0.5, true), fore(t + 0.25, true)];
    mass(legs.flatMap((l) => [l.bones, l.paw]), HAM.far, () => { for (const { p } of legs) fill(`M${p.x - 46} ${p.y - 10}L${p.x + 60} ${p.y - 10}L${p.x + 60} ${p.y + 20}L${p.x - 46} ${p.y + 20}Z`, HAM.farShade); });
  });
  h.part("body", () => {
    const back = hind(t, false), front = up === null ? fore(t + 0.75, false) : null, head = hamSkull(h, "side", neck);
    // The lifted paw comes up from under her chin
    const arm = front ? null : [[cx + 14, cy + 48, 34], [cx + 74, cy + 82, 24], [cx + 130, cy + 74, 20], [cx + 172 + up * 9, cy + 28 - up * 18, 20]];
    const spine = [[hx - 2, hy, 80], [mix(hx, cx, 0.45), mix(hy, cy, 0.5) - 6, 90], [cx, cy, 83], [cx + 34, cy - 4, 74]];
    mass([spine, [[hx - 70, hy + 34, 17], [hx - 92, hy + 28, 13]], back.bones, back.paw, ...(front ? [front.bones, front.paw] : [arm]), ...head.shapes], HAM.white, () => {
      // Grey runs from her hood down her back, darker along the spine
      fill(`M${hx - 120} ${hy + 8}C${hx - 60} ${hy + 18} ${hx - 10} ${hy + 8} ${hx + 44} ${hy - 14}C${cx - 60} ${cy - 24} ${cx - 30} ${cy - 20} ${cx + 40} ${cy - 10}L${cx + 60} ${cy - 200}L${hx - 120} ${cy - 200}Z`, HAM.top);
      ink(`M${hx - 64} ${hy - 28}C${hx - 44} ${hy - 66} ${hx + 16} ${cy - 76} ${cx - 10} ${cy - 74}`, 19, { color: HAM.mark, from: 0.5, to: 0.05, tip: 0.15, again: 0 });
      // Shade under the belly and down the back of each leg
      fill(`M${hx + 30} -68C${hx + 70} -82 ${cx - 40} -84 ${cx + 10} -72L${cx + 10} -20L${hx + 30} -20Z`, HAM.shade);
      dot(neck.x - 34, neck.y - 4, 84, 34, HAM.shade, 0.1);
      for (const leg of front ? [back, front] : [back]) { coat(leg.bones, HAM.shade); coat(leg.paw, HAM.shade); coat(leg.bones.map(([x, y, r]) => [x + r * 0.2, y - 2, r * 0.86]), HAM.white); coat(leg.paw.map(([x, y, r]) => [x + 3, y - 2, r * 0.9]), HAM.white); }
      head.coat();
      if (arm) coat(arm, HAM.white);
    });
    // Only the lines a hand would add: the thigh, her cheek, a raised arm
    const [kx, ky, kr] = back.bones[1];
    ink(`M${hx + 40} ${hy - 22}C${hx + 66} ${hy - 6} ${kx + kr + 18} ${ky - 22} ${kx + kr + 5} ${ky + 8}`, 9, { from: 0.5, to: 0.1, tip: 0.12, again: 0 });
    ink(moved("M-196 -112C-192 -56 -164 -26 -112 -10C-92 -4 -74 0 -54 2", head.to), 9, { from: 0.35, to: 0.45, tip: 0.1, again: 0 });
    if (front) { const [ex, ey, er] = front.bones[1]; ink(`M${ex - er - 5} ${ey + 8}C${ex - er - 8} ${ey - 8} ${ex - er - 6} ${ey - 18} ${ex - er + 4} ${ey - 30}`, 8, { from: 0.1, to: 0.5, tip: 0.12, again: 0 }); }
    else { flank(arm, -1, 9, [0.36, 1], { from: 0.3, to: 0.05 }); flank(arm, 1, 9, [0.3, 1], { from: 0.4, to: 0.05 }); const [x, y] = arm[3]; h.at(x, y, 0.35 + up * 0.2, () => ink("M-6 -18L-5 -7M5 -18L4 -7", 6, { tip: 0.4, again: 0 })); }
    toes(back.p, 14); if (front) toes(front.p, 8);
  });
}

// Coming towards us, or going away.
function hamsterEnd(h, pose) {
  const { fill, ink, mass, dot, coat } = h, { away, still, t, roll, dip, neck } = endFrame(pose);
  const leg = (x, phase, top, wide, far) => {
    const { reach, lift } = still ? { reach: 0, lift: 0 } : pawfall(phase, DOWN), near = (1 + reach * (away ? -1 : 1)) / 2, y = -lift * 24 - (1 - near) * 10 - (far ? 13 : 0), k = (far ? 0.9 : 0.96) + near * 0.08;
    return { x, y, near, lift, shapes: [[[x * 0.9 + roll * 0.6, top, wide], [x * 1.02, mix(top, y, 0.55), mix(wide, 20, 0.6) * k], [x, y - 21, 18.5 * k]], [[x - 8 * k, y - 16 * k, 16 * k], [x + 8 * k, y - 16 * k, 16 * k]]] };
  };
  const pair = (hind, far) => [-1, 1].map((s) => leg(s * (hind ? 72 : 42), t + (s < 0 ? 0 : 0.5) + (hind ? 0 : 0.75), hind ? -74 : -84, hind ? 42 : 30, far));
  const paws = (legs) => { for (const { x, y, lift } of legs) if (!away && lift < 0.4) ink(`M${x - 6} ${y - 2}V${y - 13}M${x + 6} ${y - 2}V${y - 13}`, 6, { tip: 0.4, again: 0 }); };
  h.part("far", () => { const legs = pair(!away, true); mass(legs.flatMap((l) => l.shapes), HAM.far); paws(legs); });
  h.part("body", () => {
    const legs = pair(away, false).sort((a, b) => a.near - b.near), head = hamSkull(h, away ? "back" : "front", neck);
    const trunk = away ? [[roll * 0.5, -152 + dip, 78], [roll, -122 + dip, 92], [roll, -108 + dip, 88]] : [[roll, -124 + dip, 84], [roll * 0.7, -110 + dip, 78]];
    mass([trunk, ...head.shapes, ...legs.flatMap((l) => l.shapes)], HAM.white, () => {
      if (away) head.coat();
      coat(trunk, HAM.white);
      if (away) {
        h.within(`M${roll - 130} -260L${roll + 130} -260L${roll + 130} -92C${roll + 80} -66 ${roll + 40} -84 ${roll} -84C${roll - 40} -84 ${roll - 80} -66 ${roll - 130} -92Z`, () => { coat(trunk, HAM.topShade, 2); coat(trunk.map(([x, y, r]) => [x - 14, y - 4, r]), HAM.top); });
        // One dark stripe, from between her ears to her tail
        const [x, y] = head.to(0, -350);
        fill(`M${x - 22} ${y}L${x + 22} ${y}C${x + 18} -260 ${roll + 20} -190 ${roll + 5} -104C${roll} -98 ${roll} -98 ${roll - 5} -104C${roll - 20} -190 ${x - 18} -260 ${x - 22} ${y}Z`, HAM.mark);
      } else {
        fill("M30 -200C90 -120 70 -60 -40 -44L60 0L160 -60L140 -200Z", HAM.shade);
        dot(neck.x, neck.y + 10, 96, 30, HAM.shade);
      }
      for (const l of legs) { coat(l.shapes[0], HAM.shade); coat(l.shapes[1], HAM.shade); coat(l.shapes[0].map(([x, y, r]) => [x - r * 0.16, y, r * 0.88]), HAM.white); coat(l.shapes[1].map(([x, y, r]) => [x - 2, y - 2, r * 0.9]), HAM.white); }
      if (!away) head.coat();
    });
    if (away) {
      // Where her cheeks meet her back, a short tail, and the haunches
      for (const s of [-1, 1]) {
        ink(`M${roll + s * 106} ${-120 + dip}C${roll + s * 100} ${-136 + dip} ${roll + s * 92} ${-150 + dip} ${roll + s * 80} ${-160 + dip}`, 8, { from: 0.05, to: 0.7, tip: 0.1, again: 0 });
        ink(`M${roll + s * 98} ${-104 + dip}C${roll + s * 66} -106 ${roll + s * 42} -84 ${roll + s * 40} -52`, 8, { from: 0.4, to: 0.3, tip: 0.12, again: 0 });
      }
      ink(`M${roll - 15} ${-86 + dip}C${roll - 16} ${-58 + dip} ${roll + 16} ${-58 + dip} ${roll + 15} ${-86 + dip}`, 8, { from: 0.3, to: 0.3, tip: 0.2, again: 0 });
    } else for (const s of [-1, 1]) ink(moved(s < 0 ? "M-172 -36C-150 -14 -122 -4 -66 6" : "M172 -36C150 -14 122 -4 66 6", head.to), 9, { from: 0.1, to: 0.6, tip: 0.1, again: 0 });
    paws(legs);
  });
}

// Her face, neck at the origin. From behind there is none.
export function hamsterHead(h, view, face = "open") {
  const { fill, ink, dot } = h, side = view === "side", c = side ? 46 : 0;
  if (view === "back") return;
  h.ctx.save(); h.ctx.scale(HEAD, HEAD);
  h.part("face", () => {
    const eyes = side ? [[-40, 1], [134, 0.74]] : [[-88, 1], [88, 1]];
    for (const [x, k] of eyes) dot(x + (x < c ? -6 : 6) * k, -252, 15 * k, 9, HAM.mark, x < c ? -0.35 : 0.35);
    for (const [x, k] of side ? [[-92, 1], [178, 0.5]] : [[-134, 1], [134, 1]]) dot(x, -100, 29 * k, 14, HAM.blush, 0.06);
    if (face === "blink") for (const [x, k] of eyes) ink(`M${x - 28 * k} -192C${x - 12 * k} -178 ${x + 12 * k} -178 ${x + 28 * k} -192`, 13, plain);
    else if (face === "joy") ink(side ? "M-74 -214L-10 -188L-70 -166M158 -214L112 -190L156 -168" : "M-124 -214L-60 -188L-120 -166M124 -214L60 -188L120 -166", 14, { tip: 0.45, again: 0 });
    else for (const [x, k] of eyes) { dot(x, -190, 30 * k, 35, INK); dot(x - 9 * k, -204, 11 * k, 12, "#ffffff"); dot(x + 9 * k, -174, 6 * k, 6, "#ffffff"); }
    // Nose, the two soft curves under it, and a small open mouth
    if (face === "joy") {
      fill(`M${c - 54} -138C${c - 34} -148 ${c - 16} -132 ${c} -140C${c + 16} -132 ${c + 34} -148 ${c + 52} -138C${c + 60} -84 ${c + 34} -52 ${c} -52C${c - 36} -52 ${c - 62} -84 ${c - 54} -138Z`, HAM.mouth);
      dot(c + 4, -72, 34, 18, HAM.tongue);
      ink(`M${c - 54} -138C${c - 34} -148 ${c - 16} -132 ${c} -140C${c + 16} -132 ${c + 34} -148 ${c + 52} -138C${c + 60} -84 ${c + 34} -52 ${c} -52C${c - 36} -52 ${c - 62} -84 ${c - 54} -138`, 11, plain);
    } else {
      fill(`M${c - 18} -132H${c + 18}C${c + 20} -102 ${c + 10} -88 ${c} -88C${c - 12} -88 ${c - 20} -102 ${c - 18} -132Z`, HAM.mouth);
      dot(c + 1, -98, 11, 9, HAM.tongue);
      ink(`M${c - 34} -142C${c - 28} -126 ${c - 8} -126 ${c} -142C${c + 8} -126 ${c + 28} -126 ${c + 34} -142M${c - 18} -132C${c - 20} -102 ${c - 12} -87 ${c} -87C${c + 12} -87 ${c + 20} -102 ${c + 18} -132`, 9, { tip: 0.5, again: 0 });
    }
    dot(c, -156, 13, 9, INK);
  }, { shade: 0 });
  h.ctx.restore();
}

const FROG = { skin: "#6fb64c", light: "#8fc94a", shade: "#4b9650", far: "#4b9650", farShade: "#37794a", belly: "#fdfdf6", bellyShade: "#a9d6b0", blush: "#e2456a", mouth: "#0c3527", tongue: "#e2456a" };
export const HOP = 10;
// One hop, drawing by drawing: where his body is, how it tilts and squashes,
// and where his feet are. The world lifts him off the ground meanwhile. `ends`
// is an arm seen from the front: elbow, hand and its size; `point` says it is
// in the air. Side on, his arms are in ARMS.
const HOPS = [
  { y: 14, r: 0.04, w: 1.07, l: 0.88, hind: [-30, 0], ends: [118, -56, 82, 0, 15] },
  { y: -14, r: -0.2, w: 0.98, l: 1.04, hind: [-84, 0], point: 1.95, ends: [116, -96, 98, -38, 15] },
  { y: -30, r: -0.3, w: 0.96, l: 1.08, hind: [-164, 6], point: 2.15, ends: [124, -116, 108, -66, 15] },
  { y: -30, r: -0.2, w: 0.98, l: 1.06, hind: [-190, -20], point: 2, ends: [124, -112, 108, -60, 15] },
  { y: -26, r: -0.06, w: 1, l: 1.03, hind: [-176, -46], point: 1.45, ends: [122, -100, 104, -44, 17] },
  { y: -22, r: 0.08, w: 1, l: 1.03, hind: [-118, -50], point: 0.75, ends: [118, -84, 100, -20, 20] },
  { y: -14, r: 0.16, w: 1, l: 1.02, hind: [-56, -36], point: 0.6, ends: [116, -70, 94, -4, 19] },
  { y: 12, r: 0.1, w: 1.08, l: 0.87, hind: [-26, 0], ends: [120, -54, 86, 0, 16] },
  { y: 4, r: 0.02, w: 1.03, l: 0.95, hind: [-28, 0], ends: [110, -62, 76, 0, 15] },
  { y: 0, r: 0, w: 1, l: 1, hind: [-28, 0] },
];
// Side on there is a drawing between every two of those.
const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
const between = (rows, u) => { const i = Math.floor(u), row = (k) => rows[Math.max(0, Math.min(rows.length - 1, i + k))]; return row(0).map((_, c) => spline(row(-1)[c], row(0)[c], row(1)[c], row(2)[c], u - i)); };
const hopAt = (u) => { const [y, r, w, l, x, z] = between(HOPS.map((f) => [f.y, f.r, f.w, f.l, ...f.hind]), u); return { y, r, w, l, hind: [x, z] }; };
// His front legs side on, the same way round as his hind ones: the elbow is
// always behind and the hand always points where he is going. This is the wrist
// through the hop, twice a beat, and which way the hand hangs: he pushes off,
// folds them back along his side, reaches out and gives under his own weight.
// The last row is how he sits.
const ARMS = [
  [104, -16, 0], [104, -20, 0.35], [96, -38, 1.0], [68, -58, 1.7], [38, -68, 2.1], [22, -76, 2.35], [18, -76, 2.4], [32, -68, 2.2], [66, -58, 1.7], [108, -56, 1.1],
  [146, -60, 0.65], [164, -48, 0.35], [154, -28, 0.15], [130, -16, 0], [104, -16, 0], [104, -16, 0], [104, -16, 0], [104, -16, 0], [104, -16, 0], [104, -16, 0],
];
const UPPER = 68, LOWER = 68;
// `sit0…3` breathes, `blink` and `joy` are faces, `wave0…5` and `lift` raise an
// arm. The body, eyes, near leg and near arm are one skin with one line round it.
export function frog(h, pose) {
  const [, view = "", kind = pose] = pose.match(/^(front|back)(.*)$/) ?? [], n = Number(pose.match(/\d+$/)?.[0] ?? 0);
  if (view) return frogEnd(h, view === "back", kind.toLowerCase(), n);
  const { fill, ink, mass, at, coat, flank, hem, skin } = h, hop = pose.startsWith("hop"), f = hop ? hopAt(n / 2) : HOPS[HOP - 1], breath = pose.startsWith("sit") ? wave(n / 4) : 0, joy = pose.startsWith("joy");
  const up = pose.startsWith("wave") ? wave(n / 6) : pose === "lift" || joy ? 0 : null;
  const [w, l] = [f.w * (1 + breath * 0.012), f.l * (1 - breath * 0.014) * (joy && n ? 1.04 : 1)], cy = -128 * l + f.y;
  const place = ([x, y]) => [x * Math.cos(f.r) * w - y * Math.sin(f.r) * l, cy + x * Math.sin(f.r) * w + y * Math.cos(f.r) * l];
  // The same place, seen from his own body, which is what the skin is drawn on
  const local = ([x, y, ...rest]) => { const u = x, v = y - cy; return [(u * Math.cos(f.r) + v * Math.sin(f.r)) / w, (v * Math.cos(f.r) - u * Math.sin(f.r)) / l, ...rest]; };
  const toes = (x, y, k, tip = 0) => at(x, y, tip, () => ink("M10 -4L26 -6M4 -12L18 -17", 7, { tip: 0.4, again: 0 }), k);
  const hind = (far) => {
    const hip = place([-74 + (far ? 40 : 0), 60]), [fx, fy] = [f.hind[0] + (far ? 46 : 0), f.hind[1] - (far ? 15 : 0)], out = Math.hypot(fx - hip[0], fy - hip[1]);
    // Folded, the knee comes up beside him; in the air the whole leg trails out
    const fold = Math.max(0, 1 - (out - 60) / 110), knee = [mix(mix(hip[0], fx, 0.5), hip[0] + 20, fold), mix(mix(hip[1], fy, 0.5) - 6, hip[1] - 26, fold)], tip = fy < -4 || f.hind[1] > 0 ? 0.7 : 0;
    const k = far ? 0.88 : 1, foot = [[fx - 26, fy - 14, 15 * k], [fx + 8, fy - 13, 14 * k], [fx + 40 * Math.cos(tip), fy - 12 + 40 * Math.sin(tip) * (tip ? 0.6 : 0), 14 * k]];
    return { fold, shapes: [[[hip[0], hip[1], mix(34, 52, fold) * k], [knee[0], knee[1], mix(27, 46, fold) * k], [mix(knee[0], fx - 26, 0.6), mix(knee[1], fy - 14, 0.6), mix(21, 34, fold) * k], [fx - 26, fy - 16, 16 * k]], foot], foot: [fx + 34, fy], tip };
  };
  const fore = (far) => {
    // The far one comes a little after the near one, and stands a little ahead
    const k = far ? 0.88 : 1, u = hop ? n : HOP * 2 - 1, [wx, wy, a] = between(ARMS, u - (far && u > 2 && u < 14 ? 0.8 : 0));
    const root = place(far ? [122, 34] : [92, 14]), hand = far ? [Math.min(wx, between(ARMS, u)[0] + 6) + 34, wy - 13] : [wx, wy], [dx, dy] = [hand[0] - root[0], hand[1] - root[1]], l = Math.hypot(dx, dy) || 1, d = Math.min(UPPER + LOWER - 3, l);
    // Two bones of fixed length; the far elbow stays hidden behind his belly
    const along = d / 2 + (UPPER ** 2 - LOWER ** 2) / (2 * d), out = Math.sqrt(Math.max(0, UPPER ** 2 - along ** 2)) * (far ? 0.35 : 1), elbow = [root[0] + (dx * along - dy * out) / l, Math.min(-25 * k, root[1] + (dy * along + dx * out) / l)], wrist = [root[0] + (dx * d) / l, root[1] + (dy * d) / l];
    const tip = [wrist[0] + Math.cos(a) * 34, wrist[1] + Math.sin(a) * 34 + 3];
    return { shapes: [[[...root, 31 * k], [...elbow, 25 * k], [mix(elbow[0], wrist[0], 0.55), mix(elbow[1], wrist[1], 0.55), 19 * k], [...wrist, 15 * k], [...tip, 13 * k]]], hand: tip, angle: a };
  };
  h.part("far", () => mass([...hind(true).shapes, ...fore(true).shapes], FROG.far, () => fill("M-240 -14H240V20H-240Z", FROG.farShade)));
  const leg = hind(false), planted = fore(false), limb = leg.shapes.map((list) => list.map(local));
  // Raised, the same arm bends at the elbow and comes up beside his cheek
  const arm = up === null ? planted.shapes.map((list) => list.map(local)) : [[[100, 10, 28], [142, 56, 24], [196, 30, 20], [214 + up * 9, -34 - (pose === "lift" ? -22 : 0), 20]]];
  h.part("body", () => at(0, cy, f.r, () => {
    const [near, far] = [[-22, -92, 58], [122, -96, 49]];
    mass(["M-172 40C-190 -20 -170 -84 -108 -106C-40 -128 70 -128 128 -106C176 -84 186 -10 172 44C156 100 90 126 0 126C-92 126 -156 100 -172 40Z", [near, [near[0], near[1] + 20, near[2]]], [far, [far[0] - 4, far[1] + 20, far[2]]], ...limb, ...arm], FROG.skin, () => {
      fill("M-90 -200C0 -150 110 -150 210 -180V-60C120 -100 20 -104 -70 -84Z", FROG.light);
      fill("M-240 -120C-150 -60 -150 60 -60 100C30 130 120 120 200 60V160H-240Z", FROG.shade);
      // White underneath, and up his chest in front of the near arm
      const belly = "M-44 130C-28 78 30 72 64 40C88 16 88 -12 124 -16C156 -18 178 20 164 130Z";
      fill(belly, FROG.belly);
      h.within(belly, () => fill("M-60 60C10 104 110 110 220 60V150H-60Z", FROG.bellyShade));
      // The near leg and arm lie over all that, darker underneath
      for (const [list, ...ends] of [limb, arm]) {
        if (list === arm[0] && up === null) { skin(list, FROG.skin, FROG.shade); continue; }
        for (const part of [list, ...ends]) coat(part, FROG.shade);
        for (const part of [list, ...ends]) coat(part.map(([x, y, r]) => [x + r * 0.05, y - r * 0.2, r * 0.84]), FROG.skin);
      }
    });
    // Folded, the thigh is one curve over the top; stretched, two lines that
    // fade out before they reach the hip
    const [, [kx, ky, kr]] = limb[0];
    if (leg.fold > 0.6) ink(Array.from({ length: 22 }, (_, i) => { const a = mix(-2.9, 0.75, i / 21); return `${i ? "L" : "M"}${(kx + Math.cos(a) * (kr + 5)).toFixed(1)} ${(ky + Math.sin(a) * (kr + 5)).toFixed(1)}`; }).join(""), 10, { from: 0.55, to: 0.06, tip: 0.1, again: 0 });
    else for (const s of [-1, 1]) flank(limb[0], s, 10, [0.08, 0.8], { from: 0.5, to: 0.05 });
    if (up === null) hem(arm[0], 9.5, [0.1, 0.06], { crook: true, from: 0.2, to: 0.2 });
    else for (const s of [-1, 1]) flank(arm[0], s, 9.5, [0.26, 1], { from: 0.5, to: 0.04 });
    if (up !== null) { const [x, y] = arm[0][3]; at(x, y, up * 0.25, () => ink("M-8 -18L-7 -7M8 -18L7 -7", 7, { tip: 0.4, again: 0 })); }
    frogFace(h, [[near[0] + 6, near[1] - 2, 37, 41], [far[0] + 8, far[1], 26, 37]], 62, joy ? "joy" : pose === "blink" ? "blink" : "open", [[-46, 0.96], [160, 0.5]]);
    const [lx, ly] = local(leg.foot), [ax, ay] = local(planted.hand);
    toes(lx, ly - 2, 1, leg.tip * 0.6 - f.r);
    if (up === null) at(ax, ay, planted.angle - f.r, () => ink("M-9 -5L5 -7M-9 5L6 4", 7, { tip: 0.4, again: 0 }));
  }, w, l));
}
function frogFace(h, eyes, c, face, cheeks) {
  const { fill, ink, dot } = h;
  for (const [x, k] of cheeks) dot(x, -30, 28 * k, 14, FROG.blush);
  for (const [x, y, rx, ry] of eyes) {
    const k = rx / 37;
    if (face === "blink") { ink(`M${x - rx} ${y + 2}C${x - rx * 0.4} ${y + 18} ${x + rx * 0.4} ${y + 18} ${x + rx} ${y + 2}`, 13, plain); continue; }
    dot(x, y, rx, ry, INK);
    if (face === "joy") { dot(x - 5 * k, y + 13, 17 * k, 18, "#ffffff"); dot(x + 7 * k, y - 18, 13 * k, 9, "#ffffff", -0.5); }
    else { dot(x + 11 * k, y - 19, 12 * k, 8, "#ffffff", 0.6); dot(x + 20 * k, y - 4, 4 * k, 4, "#ffffff"); }
  }
  if (face === "joy") {
    const d = `M${c - 38} -68C${c - 24} -78 ${c - 12} -64 ${c} -66C${c + 12} -64 ${c + 24} -78 ${c + 36} -68C${c + 44} -20 ${c + 34} 22 ${c} 24C${c - 36} 22 ${c - 46} -20 ${c - 38} -68Z`;
    fill(d, FROG.mouth); h.within(d, () => dot(c + 8, 12, 36, 26, FROG.tongue)); ink(d.slice(0, -1), 11, plain);
  } else ink(`M${c - 32} -54C${c - 26} -36 ${c - 6} -36 ${c} -52C${c + 6} -36 ${c + 26} -36 ${c + 32} -54M${c - 9} -28C${c - 3} -32 ${c + 4} -32 ${c + 10} -29`, 9, { tip: 0.5, again: 0 });
}
// From the front or the back: the same hop, seen end on.
function frogEnd(h, away, kind, n) {
  const { fill, ink, mass, at, coat, flank, hem, skin } = h, f = kind.startsWith("hop") ? HOPS[n] : HOPS[HOP - 1], air = kind.startsWith("hop") && n > 1 && n < 7, w = 2 - f.l + (f.w - 1) * 0.3, l = f.l, cy = -128 * l + f.y;
  // His legs hang while he is up, and are drawn in again as the ground comes
  const hang = n === 6 ? 0.78 : 1;
  const leg = (s) => air ? [[[s * 104, cy + 70 * hang, 44], [s * 134, cy + 112 * hang, 28], [s * 122, cy + 150 * hang, 18]], [[s * 122, cy + 152 * hang, 15], [s * 140, cy + 168 * hang, 14]]] : [[[s * 118, -64, 56], [s * 136, -34, 40], [s * 118, -18, 17]], [[s * 104, -13, 14], [s * 158, -13, 14]]];
  const [ex, ey, hx, hy, hr] = f.ends ?? [];
  const hand = (s) => f.point ? [[[s * 106, cy + 22, 28], [s * ex, ey, 21], [s * hx, hy - 16, hr + 1], [s * (hx - 5), hy - 2, hr]]] : f.ends ? [[[s * 106, cy + 22, 28], [s * ex, ey, 21], [s * hx, hy - 16, 16]], [[s * (hx - 12), hy - 13, 13], [s * (hx + 14), hy - 13, 13]]] : [[[s * 104, -104, 28], [s * 82, -52, 20], [s * 70, -16, 16]], [[s * 58, -13, 13], [s * 84, -13, 13]]];
  const local = (list) => list.map(([x, y, r]) => [x / w, (y - cy) / l, r]);
  if (away) h.part("far", () => mass([...hand(-1), ...hand(1)], FROG.far, () => fill("M20 -300H240V40H20C80 -20 90 -80 60 -140Z", FROG.farShade)));
  h.part("body", () => at(0, cy, 0, () => {
    const legs = [leg(-1), leg(1)].map((shapes) => shapes.map(local)), hands = away ? [] : [hand(-1), hand(1)].map((shapes) => shapes.map(local)), trunk = "M-168 44C-184 -16 -166 -80 -108 -102C-50 -120 50 -120 108 -102C166 -80 184 -16 168 44C152 100 92 126 0 126C-92 126 -152 100 -168 44Z";
    const over = (limbs) => { for (const shapes of limbs) { if (limbs === hands && f.point) { skin(shapes[0], FROG.skin, FROG.shade); continue; } for (const part of shapes) coat(part, FROG.shade); for (const part of shapes) coat(part.map(([x, y, r]) => [x - r * 0.12, y - r * 0.1, r * 0.86]), FROG.skin); } };
    mass([trunk, [[-104, -94, 58], [-98, -70, 58]], [[104, -94, 58], [98, -70, 58]], ...legs.flat(), ...hands.flat()], FROG.skin, () => {
      if (!away) { over(legs); fill(trunk, FROG.skin); }
      fill("M-200 -180H200V-80C120 -60 60 -70 0 -70C-60 -70 -120 -60 -200 -80Z", FROG.light);
      h.within(trunk, () => fill("M100 -90C160 -20 130 80 0 100C-80 104 -140 80 -200 40V160H220V-120Z", FROG.shade));
      if (away) { over(legs); return; }
      const belly = "M-92 130C-104 50 -70 -8 0 -10C70 -8 104 50 92 130Z";
      h.within(trunk, () => { fill(belly, FROG.belly); h.within(belly, () => fill("M-140 60C-60 104 60 104 140 60V150H-140Z", FROG.bellyShade)); });
      over(hands);
    });
    for (const [i, s] of [[0, -1], [1, 1]]) {
      // From the front his sides fold over his haunches, from behind the
      // haunches lie over his sides
      const [[x, y, r]] = legs[i][0], arc = (from, to, k) => Array.from({ length: 16 }, (_, n) => { const a = mix(from, to, n / 15); return `${n ? "L" : "M"}${(x + s * Math.cos(a) * k).toFixed(1)} ${(y + Math.sin(a) * k).toFixed(1)}`; }).join("");
      if (away) ink(arc(-1.2, -4.0, r + 5), 9.5, { from: 0.4, to: 0.12, tip: 0.1, again: 0 });
      else ink(`M${s * 170} 40C${s * 160} 74 ${s * 138} 98 ${s * 104} 112`, 9.5, { from: 0.1, to: 0.5, tip: 0.1, again: 0 });
      if (!away && f.point) hem(hands[i][0], 9, [0.2, 0.2]);
      else if (!away) for (const e of [-1, 1]) flank(hands[i][0], e, 9, [0.18, 1], { from: 0.5, to: 0.05 });
    }
    if (!away) frogFace(h, [[-104, -96, 37, 41], [104, -96, 37, 41]], 0, kind === "blink" ? "blink" : "open", [[-104, 1], [104, 1]]);
    else ink("M-6 -96C-2 -40 -2 10 -6 60", 9, { color: FROG.farShade, tip: 0.2, again: 0 });
  }, w, l));
}
