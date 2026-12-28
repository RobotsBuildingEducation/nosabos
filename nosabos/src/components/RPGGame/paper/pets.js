import { INK } from "./brush";
import { mix, pawfall } from "./animals";

// The app's own pets, in ink. Each keeps the shape, colours, moods and faces it
// has always had, and nothing is added.
// Feet at (0, 0). Poses are a view and a beat: front3, side0, backStill…
// "side" is turned to the right; Still0…3 is standing about; dance0…23 is four
// beats of a jig, facing us. Moods go by the pet's health: happy, healthy,
// unhappy, stressed, unhealthy, dead.
const TAU = Math.PI * 2, wave = (t) => Math.sin(t * TAU);
const plain = { from: 0.04, to: 0.05, tip: 0.45, again: 0 };
export const DANCE = 24;
function read(pose) {
  const [, view, still, n] = pose.match(/^(front|side|back|dance)(Still)?(\d*)$/), dance = view === "dance", t = Number(n || 0) / (dance ? DANCE : still ? 4 : 8);
  return { view, dance, still: Boolean(still) || dance, t, n: Number(n || 0), side: view === "side", away: view === "back" };
}
// Rises and falls once between two moments of the dance.
const swell = (t, a, b) => { const k = (t - a) / (b - a); return k > 0 && k < 1 ? Math.sin(k * Math.PI) ** 0.75 : 0; };
// The same, but gets there at once and holds it, as a robot would.
const snap = (t, a, b) => { const k = Math.max(0, Math.min(1, Math.min(t - a, b - t) / 0.045)); return k * k * (3 - 2 * k); };
const beatUp = (t) => Math.abs(Math.sin(t * TAU * 2));
const weary = (mood) => mood === "unhappy" || mood === "unhealthy" || mood === "dead";

// A pet that is poorly loses its colour. `tone` is what it fades towards.
const worn = new Map();
function look(palette, mood, sick) {
  if (mood !== "unhealthy" && mood !== "dead") return palette;
  const key = `${mood}${sick}${Object.values(palette)[0]}`;
  if (!worn.has(key)) {
    const [k, ...tone] = mood === "dead" ? [0.9, 1, 1, 1.05] : sick;
    worn.set(key, Object.fromEntries(Object.entries(palette).map(([name, hex]) => {
      const v = parseInt(hex.slice(1), 16), c = [v >> 16, (v >> 8) & 255, v & 255], grey = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
      return [name, `#${c.map((u, i) => Math.max(0, Math.min(255, Math.round(mix(u, grey * tone[i], k)))).toString(16).padStart(2, "0")).join("")}`];
    })));
  }
  return worn.get(key);
}

// One eye with a feeling in it. `s` is -1 for the left one, `r` its half width.
function eye(h, kind, x, y, r, s, color, w = 15) {
  const o = { color, tip: 0.7, from: 0.1, to: 0.1, again: 0, wobble: 0.5 }, { ink, dot } = h;
  if (kind === "arc") ink(`M${x - r} ${y + r * 0.45}C${x - r * 0.55} ${y - r * 0.6} ${x + r * 0.55} ${y - r * 0.6} ${x + r} ${y + r * 0.45}`, w, o);
  if (kind === "cup") ink(`M${x - r} ${y - r * 0.35}C${x - r * 0.55} ${y + r * 0.6} ${x + r * 0.55} ${y + r * 0.6} ${x + r} ${y - r * 0.35}`, w, o);
  if (kind === "squeeze") ink(`M${x + s * r * 0.6} ${y - r * 0.75}L${x - s * r * 0.55} ${y}L${x + s * r * 0.6} ${y + r * 0.75}`, w, o);
  if (kind === "cross") ink(`M${x - r * 0.62} ${y - r * 0.62}L${x + r * 0.62} ${y + r * 0.62}M${x + r * 0.62} ${y - r * 0.62}L${x - r * 0.62} ${y + r * 0.62}`, w, o);
  if (kind === "line") ink(`M${x - r} ${y}H${x + r}`, w, o);
  if (kind === "dizzy") ink(Array.from({ length: 26 }, (_, i) => { const a = i / 26 * TAU * 1.9, q = r * (0.12 + 0.88 * i / 26); return `${i ? "L" : "M"}${(x + s * Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join(""), w * 0.72, o);
  if (kind === "round") { dot(x, y, r * 0.62, r * 0.78, color); dot(x - r * 0.2, y - r * 0.3, r * 0.2, r * 0.22, "#ffffff"); }
}
const EYES = { happy: "arc", healthy: "round", unhappy: "cup", stressed: "squeeze", unhealthy: "dizzy", dead: "cross" };

// ——— Ghost: 24 wide by 26 tall, a round top on straight sides, three soft
// lobes, two navy eyes set low, and nothing else. About 360 tall.
// `turn`: 0 looks at us, half a turn looks away. `trail`: how far the hem lags.
const GHOST = { body: "#e6ecfa", shade: "#c2cde8", light: "#ffffff", eye: "#2f3566" };
export function ghost(h, { turn = 0, trail = 0, beat = 0, mood = "happy" } = {}) {
  const { fill, ink } = h, C = look(GHOST, mood, [0.9, 0.98, 1.03, 0.88]);
  const X = (x, y) => (x - trail * Math.max(0, (y + 230) / 230) ** 1.7).toFixed(1);
  const lobe = (i) => Math.sin((beat / 4 + i / 3) * Math.PI * 2) * 7;
  const at = (x, y) => `${X(x, y)} ${y.toFixed(1)}`;
  const [l, m, r] = [lobe(0), lobe(1), lobe(2)], back = trail * 0.34;
  const dome = `C${at(-164, -120)} ${at(-166, -190)} ${at(-157, -232)}C${at(-142, -314)} ${at(-84, -352)} ${at(0, -352)}C${at(84, -352)} ${at(142, -314)} ${at(157, -232)}C${at(166, -190)} ${at(164, -120)} ${at(160, -34)}`;
  const hem = `C${at(162, 2 + r)} ${at(146, 8 + r)} ${at(116, 8 + r)}C${at(86 - back, 8 + r)} ${at(74 - back, -4)} ${at(62 - back, -20)}C${at(52 - back, -2 + m)} ${at(34 - back, 6 + m)} ${at(0 - back, 6 + m)}C${at(-34 - back, 6 + m)} ${at(-52 - back, -4 + m)} ${at(-62 - back, -20)}C${at(-74 - back, -4)} ${at(-90 - back, 8 + l)} ${at(-118 - back, 8 + l)}C${at(-148 - back, 8 + l)} ${at(-164, 0 + l)} ${at(-160, -34)}`;
  const body = `M${at(-160, -34)}${dome}${hem}Z`;
  fill(body, C.body);
  h.within(body, () => {
    // Shade keeps to the far edge and the undersides of the lobes
    fill(`M${at(92, -350)}C${at(136, -300)} ${at(134, -150)} ${at(128, -20)}L${at(150, 30)}L${at(200, 0)}L${at(200, -360)}Z`, C.shade);
    fill(`M${at(-190, -14 + l)}C${at(-120, 0 + l)} ${at(-60, -22)} ${at(0, -8 + m)}C${at(60, -20)} ${at(110, -2 + r)} ${at(190, -16)}V40H-300Z`, C.shade);
  });
  ink(`M-118 -252C-106 -290 -82 -312 -50 -324`, 14, { color: C.light, tip: 0.6, again: 0 });
  ink(`M${at(-160, -34)}${dome}`, 13, { from: 0.03, to: 0.04, tip: 0.5 });
  ink(`M${at(160, -34)}${hem}`, 13, { from: 0.03, to: 0.04, tip: 0.5, again: 0 });
  for (const side of [-0.56, 0.56]) {
    const seen = Math.cos(turn + side);
    if (seen < 0.2) continue;
    const x = 136 * Math.sin(turn + side), w = 38 * Math.min(1, seen * 1.12);
    if (mood !== "happy") { eye(h, EYES[mood], x, mood === "unhappy" ? -160 : -176, 34 * Math.min(1, seen * 1.12), Math.sign(side), C.eye, 16); continue; }
    ink(`M${x - w} -158C${x - w * 0.62} -200 ${x + w * 0.62} -200 ${x + w} -158`, 17, { color: C.eye, tip: 0.75, from: 0.08, to: 0.08, again: 0 });
  }
}
// The same ghost by pose, as the others go.
export function ghostBody(h, pose, mood) {
  const { dance, t, n, side, away } = read(pose);
  if (!dance) { h.part("body", () => ghost(h, { beat: n % 4, turn: side ? 0.5 : away ? Math.PI : 0, mood })); return; }
  // Two beats of swaying, then right round
  const k = Math.max(0, Math.min(1, (t - 0.5) / 0.46)), turn = k * k * (3 - 2 * k) * TAU;
  h.part("body", () => ghost(h, { beat: (n / 2) % 4, turn, trail: Math.cos(t * TAU * 2) * (t < 0.5 ? 30 : 0) + (k > 0 && k < 1 ? Math.sin(k * Math.PI) * 26 : 0) }));
}
// Where something on a round front ends up when that front turns to the side.
const round = (a, turn, r) => ({ x: Math.sin(a + turn) * r, k: Math.max(0, Math.cos(a + turn)) });

// ——— Alien: a soft purple block on four short legs.
const PURPLE = { body: "#9a7fd6", shade: "#7c5fc0", eye: "#2a1f45", glint: "#f6f1ff", cheek: "#dca6d6", leg: "#5a3fa6", farLeg: "#432d83" };
export function alien(h, pose, mood = "happy") {
  const { fill, ink, mass, dot, at, coat, grown } = h, { dance, still, t, side, away } = read(pose), low = weary(mood), ALIEN = look(PURPLE, mood, [0.72, 1.02, 0.98, 1.12]);
  // The jig: a kick to the left, a kick to the right, then quick little steps
  const [left, right] = [swell(t, 0, 0.25), swell(t, 0.25, 0.5)], tap = (i) => (i % 2 ? swell(t, 0.625, 0.75) + swell(t, 0.875, 1) : swell(t, 0.5, 0.625) + swell(t, 0.75, 0.875));
  const lift = dance ? 6 + beatUp(t) * 14 : low ? -16 + Math.max(0, wave(t)) * 4 : still ? Math.max(0, wave(t)) * 5 : 9 + Math.cos((t + 0.06) * TAU * 2) * 9, tilt = dance ? (left - right) * 0.1 + (t > 0.5 ? wave(t * 4) * 0.045 : 0) : still ? 0 : wave(t) * (side ? 0.022 : 0.04) + (side ? 0.05 : 0);
  const legs = [-119, -42, 35, 112].map((x, i) => {
    const far = side ? i % 2 === 1 : false, s = still ? { reach: 0, lift: 0 } : pawfall(t + (i % 2) * 0.5 + (i > 1 ? 0.12 : 0), 0.34);
    const end = side ? 0 : ((1 - s.reach * (away ? -1 : 1)) / 2) * 7, fx = x + (side ? s.reach * 50 : 0), fy = -s.lift * 26 - (far ? 13 : 0) - end;
    if (dance) { const kick = i < 2 ? left : right, o = i < 2 ? -1 : 1, up = tap(i), kx = x + o * kick * (i % 3 ? 26 : 52), ky = -kick * (i % 3 ? 22 : 46) - up * 32; return { far, shape: [[x * 0.96, -62 - lift, 25], [mix(x, kx, 0.55), mix(-70, ky, 0.5), 24], [kx, ky - 23, 23]] }; }
    if (low && still) return { far, shape: [[x * 0.96, -52, 25], [x * 1.05, -36, 24], [x * 1.1, -22, 22]] };
    return { far, shape: [[x * 0.96, -62 - lift, 25], [mix(x, fx, 0.6), mix(-70, fy, 0.55), 24], [fx, fy - 23, 23]] };
  });
  h.part("far", () => { const back = legs.filter((l) => l.far); if (back.length) mass(back.map((l) => l.shape), ALIEN.farLeg); });
  // The block and the legs in front are one skin, darker towards the feet
  const up = ([px, py, r]) => [px * Math.cos(tilt) + (py + 46 + lift) * Math.sin(tilt), (py + 46 + lift) * Math.cos(tilt) - px * Math.sin(tilt), r];
  const front = legs.filter((l) => !l.far).map((l) => l.shape.map(up));
  h.part("near", () => at(0, -46 - lift, tilt, () => {
    mass(["M-178 -130C-184 -226 -166 -288 -96 -296C-40 -304 40 -304 96 -296C166 -288 184 -226 178 -130C182 -60 168 -10 112 -4C50 4 -50 4 -112 -4C-168 -10 -182 -60 -178 -130Z", ...front], ALIEN.body, () => {
      fill("M-220 -62C-120 -44 84 -42 126 -78C152 -130 150 -220 130 -320H220V70H-220Z", ALIEN.shade);
      for (const l of front) {
        grown(l, ALIEN.shade);
        const [, m, e] = l;
        coat([[mix(m[0], e[0], 0.45), mix(m[1], e[1], 0.45), 25], e], ALIEN.leg);
      }
    });
  }));
  if (away) return;
  h.part("face", () => at(0, -46 - lift, tilt, () => {
    const turn = side ? 0.62 : 0, put = (a) => round(a, turn, 172);
    const { x } = put(0), line = (d, w = 11) => ink(d, w, { color: ALIEN.eye, tip: 0.6, again: 0 });
    for (const a of [-0.25, 0.25]) {
      const { x, k } = put(a), e = k ** 0.7, s = Math.sign(a);
      if (mood === "stressed" || mood === "dead") { eye(h, EYES[mood], x, -164, 25, s, ALIEN.eye, 11); continue; }
      const half = mood === "unhealthy" ? 0.55 : 1;
      dot(x, -166 + (1 - half) * 20, 17 * e, 26 * half, ALIEN.eye); if (half === 1) dot(x - 6 * e, -178, (mood === "healthy" ? 5 : 7) * e, mood === "healthy" ? 6 : 8, ALIEN.glint);
      // Heavy lids, or brows that turn up in the middle
      if (mood === "unhealthy") line(`M${x - 25} -168H${x + 25}`);
      if (mood === "unhappy") line(`M${x + s * 28} -204L${x - s * 14} -216`, 10);
    }
    if (mood === "happy") for (const a of [-0.52, 0.52]) { const { x, k } = put(a); if (k > 0.3) dot(x, -132, 19 * k, 10, ALIEN.cheek); }
    line({
      happy: `M${x - 25} -92C${x - 14} -70 ${x + 14} -70 ${x + 25} -92`, healthy: `M${x - 17} -90C${x - 9} -76 ${x + 9} -76 ${x + 17} -90`, unhappy: `M${x - 24} -76C${x - 13} -98 ${x + 13} -98 ${x + 24} -76`,
      stressed: `M${x - 30} -78L${x - 15} -92L${x} -78L${x + 15} -92L${x + 30} -78`, unhealthy: `M${x - 26} -78C${x - 16} -96 ${x - 6} -94 ${x} -82C${x + 6} -72 ${x + 16} -70 ${x + 26} -86`, dead: `M${x - 22} -84H${x + 22}`,
    }[mood]);
  }), { shade: 0 });
}

// ——— Slime: a dome with a ball on a stalk and gold stars in its eyes. It hops.
const GREEN = { body: "#5fc92e", shade: "#46a024", light: "#8ed848", eye: "#26391a", gold: "#f7c948", cheek: "#f0a0ae" };
// How squashed (under 1) or stretched it is in each drawing of a hop.
const JELLY = [0.8, 1.02, 1.16, 1.1, 1.02, 1.04, 1.1, 0.88];
// Any moment of that, for the two hops of its jig.
const jelly = (list, u) => { const x = (((u % 1) + 1) % 1) * list.length, i = Math.floor(x); return mix(list[i], list[(i + 1) % list.length], x - i); };
export function slime(h, pose, mood = "happy") {
  const { fill, ink, mass, dot, at } = h, { dance, still, t, n, side, away } = read(pose), low = weary(mood) && mood !== "dead", SLIME = look(GREEN, mood, [0.62, 1.05, 1.06, 0.72]);
  const hop = dance ? t * 2 : 0, dir = t < 0.5 ? 1 : -1;
  const tall = dance ? jelly([0.74, 1.0, 1.2, 1.12, 1.02, 1.06, 1.14, 0.84], hop) : low ? 0.8 + wave(t) * 0.02 : mood === "dead" ? 0.94 : still ? 1 + wave(t) * 0.035 : JELLY[n], wide = low ? 1.06 : 1 / Math.sqrt(tall) ** 1.3, W = 196 * wide, H = 268 * tall, lean = dance ? jelly([0, 24, 34, 16, -4, -18, -22, -8], hop) * dir : side && !still ? [0, 16, 20, 10, 0, -8, -12, -4][n] : 0;
  const X = (x, y) => (x * wide + lean * (-y / 268)).toFixed(1), Y = (y) => (y * tall).toFixed(1), p = (x, y) => `${X(x, y)} ${Y(y)}`;
  const base = dance ? jelly([1.04, 0.86, 0.72, 0.72, 0.78, 0.8, 0.86, 1], hop) : still ? 1 : [1, 0.86, 0.74, 0.74, 0.8, 0.8, 0.86, 1][n];
  // Sad, it sags into a puddle
  const body = low ? `M${p(-150, 0)}C${p(-236, 4)} ${p(-254, -24)} ${p(-222, -56)}C${p(-190, -90)} ${p(-176, -150)} ${p(-136, -204)}C${p(-104, -246)} ${p(-54, -268)} ${p(0, -268)}C${p(54, -268)} ${p(104, -246)} ${p(136, -204)}C${p(176, -150)} ${p(190, -90)} ${p(222, -56)}C${p(254, -24)} ${p(236, 4)} ${p(150, 0)}C${p(60, 7)} ${p(-60, 7)} ${p(-150, 0)}Z` : `M${p(-108 * base, 0)}C${p(-176 * base, 2)} ${p(-200, -34)} ${p(-196, -92)}C${p(-188, -178)} ${p(-110, -266)} ${p(0, -268)}C${p(110, -266)} ${p(188, -178)} ${p(196, -92)}C${p(200, -34)} ${p(176 * base, 2)} ${p(108 * base, 0)}C${p(50, 7)} ${p(-50, 7)} ${p(-108 * base, 0)}Z`;
  // The ball swings a beat after the body
  const late = dance ? jelly([26, 12, -18, -26, -8, 14, 24, 32], hop) : low ? 34 + wave(t - 0.2) * 3 : still ? wave(t - 0.2) * 6 : [22, 10, -14, -20, -6, 12, 20, 26][n], top = -H, bx = lean + 66 + (side ? -24 - late * 0.7 : dance ? -dir * 26 + lean * 0.6 : 0), by = top - 78 + late;
  h.part("behind", () => { ink(`M${lean + 4} ${top + 16}C${lean + 4} ${top - 22} ${lean + 16} ${top - 48} ${bx - 14} ${by + 6}`, 22, { from: 0, to: 0, tip: 1, again: 0, rough: 0.1 }); ink(`M${lean + 4} ${top + 16}C${lean + 4} ${top - 22} ${lean + 16} ${top - 48} ${bx - 14} ${by + 6}`, 7, { from: 0, to: 0, tip: 1, again: 0, color: SLIME.shade }); });
  h.part("behind", () => mass([[[bx, by, 25], [bx + 1, by, 25]]], SLIME.body, () => { dot(bx - 8, by - 9, 13, 10, SLIME.light); fill(`M${bx - 30} ${by + 16}C${bx} ${by + 14} ${bx + 14} ${by} ${bx + 16} ${by - 30}H${bx + 60}V${by + 60}H${bx - 30}Z`, SLIME.shade); }));
  h.part("body", () => mass([body], SLIME.body, () => {
    fill(`M${-W - 40} ${-H * 0.16}C${-W * 0.4} ${-H * 0.02} ${W * 0.5} ${-H * 0.04} ${W * 0.7} ${-H * 0.42}C${W * 0.8} ${-H * 0.66} ${W * 0.62} ${-H * 0.86} ${W * 0.5} ${-H}H${W + 60}V40H${-W - 40}Z`, SLIME.shade);
    ink(`M${-W * 0.66 + lean * 0.7} ${-H * 0.68}C${-W * 0.5 + lean * 0.7} ${-H * 0.84} ${-W * 0.26 + lean * 0.8} ${-H * 0.92} ${W * 0.04 + lean * 0.9} ${-H * 0.925}`, 17, { color: SLIME.light, tip: 0.5, again: 0 });
  }));
  if (away) return;
  h.part("face", () => {
    const turn = side ? 0.38 : 0, put = (a) => round(a, turn, 186 * wide), y = -H * 0.6, squint = Math.min(1, tall);
    for (const a of [-0.44, 0.44]) {
      const { x, k } = put(a), e = Math.min(1, k ** 0.8 * 1.08), cx = x + lean * 0.6;
      const s = Math.sign(a), lid = (d) => fill(d, SLIME.eye);
      if (mood === "dead") { eye(h, "cross", cx, y, 34, s, SLIME.eye, 14); continue; }
      if (mood === "unhealthy") { ink(`M${cx - 38} ${y}H${cx + 38}`, 14, { color: SLIME.eye, tip: 0.7, again: 0 }); dot(cx + 4, y + 13, 13, 9, SLIME.eye); continue; }
      // Heavy lids, or lids that slope down and out with worry
      if (mood === "unhappy") { lid(`M${cx - 40} ${y - 8}H${cx + 40}C${cx + 42} ${y + 18} ${cx + 22} ${y + 34} ${cx} ${y + 34}C${cx - 22} ${y + 34} ${cx - 42} ${y + 18} ${cx - 40} ${y - 8}Z`); continue; }
      if (mood === "stressed") { lid(`M${cx - s * 36} ${y - 32}L${cx + s * 42} ${y - 4}C${cx + s * 40} ${y + 22} ${cx + s * 18} ${y + 34} ${cx - s * 4} ${y + 34}C${cx - s * 32} ${y + 34} ${cx - s * 44} ${y + 6} ${cx - s * 36} ${y - 32}Z`); continue; }
      dot(cx, y, 43 * e, 43 * squint, SLIME.eye);
      at(cx, y, 0, () => ink(mood === "healthy" ? "M0 -17V2M-17 0H17" : "M0 -20V20M-19 0H19", 13, { color: SLIME.gold, tip: 0.55, from: 0.3, to: 0.3, again: 0, wobble: 0.3 }), e, squint);
    }
    if (mood === "happy") for (const a of [-0.82, 0.82]) { const { x, k } = put(a); if (k > 0.2) dot(x + lean * 0.5, -H * 0.36, 20 * Math.max(0.5, k), 10, SLIME.cheek); }
    const x = put(0).x + lean * 0.5, m = -H * (low ? 0.27 : 0.34);
    ink({
      happy: `M${x - 37} ${m - 8}C${x - 20} ${m + 14} ${x + 20} ${m + 14} ${x + 37} ${m - 8}`, healthy: `M${x - 34} ${m - 8}C${x - 28} ${m + 10} ${x - 6} ${m + 10} ${x} ${m - 7}C${x + 6} ${m + 10} ${x + 28} ${m + 10} ${x + 34} ${m - 8}`, unhappy: `M${x - 32} ${m + 10}C${x - 18} ${m - 12} ${x + 18} ${m - 12} ${x + 32} ${m + 10}`,
      stressed: `M${x - 44} ${m + 7}L${x - 22} ${m - 9}L${x} ${m + 7}L${x + 22} ${m - 9}L${x + 44} ${m + 7}`, unhealthy: `M${x - 34} ${m - 4}C${x - 22} ${m - 14} ${x - 10} ${m + 14} ${x} ${m + 4}C${x + 10} ${m - 8} ${x + 22} ${m + 12} ${x + 34} ${m - 2}`, dead: `M${x - 24} ${m}H${x + 24}`,
    }[mood], 12, { color: SLIME.eye, tip: 0.6, again: 0 });
  }, { shade: 0 });
}

// ——— Robot: a screen for a face, a rounded chest, and one long tread.
const STEEL = { metal: "#9fb4c9", shade: "#7891ab", light: "#bccbdb", far: "#6b829b", screen: "#222a38", glow: "#5fe0d8", bulb: "#f0934e", wheel: "#3a4452", dark: "#232a35", cleat: "#56657a" };
const RUST = [0.86, 1.03, 1.02, 0.9];
export function robotNeck(pose, mood) {
  const { dance, still, t, side } = read(pose);
  if (dance) return { x: (snap(t, 0.02, 0.23) - snap(t, 0.27, 0.48)) * 9, y: -200 - beatUp(t - 0.03) * 9, r: (snap(t, 0.27, 0.48) - snap(t, 0.02, 0.23)) * 0.11 + (snap(t, 0.77, 0.86) - snap(t, 0.89, 0.98)) * 0.09 };
  if (weary(mood)) return { x: 0, y: -186 - wave(t - 0.12) * 2, r: mood === "unhappy" ? 0.03 : -0.05 };
  const late = still ? wave(t - 0.12) * 4 : Math.cos((t - 0.14) * TAU * 2) * 5;
  return { x: side ? (still ? 6 : 16) : 0, y: -196 - late, r: side && !still ? 0.05 : still ? 0 : wave(t) * 0.02 };
}
export function robotBody(h, pose, mood = "happy") {
  const { fill, ink, mass, dot, at } = h, { dance, still, t, side, away } = read(pose), ROBOT = look(STEEL, mood, RUST), bob = dance ? beatUp(t) * 9 : weary(mood) ? -2 : still ? wave(t) * 4 : Math.cos(t * TAU * 2) * 5, y = -bob;
  // The tread: cleats run along the bottom and back over the top
  h.part("body", () => mass(["M-88 -58H88C116 -58 122 -40 122 -29C122 -10 112 1 88 1H-88C-112 1 -122 -10 -122 -29C-122 -40 -116 -58 -88 -58Z"], ROBOT.wheel, () => {
    const run = still ? 0 : -t * 48 * 2;
    for (let i = -4; i < 8; i++) { const x = i * 48 + (((run % 48) + 48) % 48) - 24; if (side) { ink(`M${x} -6V-16`, 13, { color: ROBOT.cleat, tip: 0.9, again: 0 }); ink(`M${-x} -44V-54`, 13, { color: ROBOT.cleat, tip: 0.9, again: 0 }); } }
    if (side) for (const x of [-70, 0, 70]) { dot(x, -29, 15, 15, ROBOT.dark); dot(x, -29, 6, 6, ROBOT.shade); }
    else for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const v = -58 + ((((i + (still ? 0 : t * 2 * (away ? -1 : 1))) % 3) + 3) % 3) * 21; ink(`M${s * 52} ${v}H${s * 108}`, 9, { color: ROBOT.cleat, tip: 0.9, again: 0 }); }
    if (!side) fill("M-34 -70H34V10H-34Z", ROBOT.dark);
  }));
  const arm = (x, far, swing) => mass([[[x, -146 + y, 21], [x + swing * 0.6, -120 + y, 20], [x + swing, -98 + y, 19]]], far ? ROBOT.far : ROBOT.metal, () => { if (!far) fill(`M${x + 6} -180H${x + 60}V-60H${x + swing + 6}Z`, ROBOT.shade); });
  const swing = still ? 0 : wave(t) * 9;
  if (side) h.part("far", () => arm(66, true, -swing + 10));
  else if (dance) h.part("far", () => {
    // Left arm, right arm, both, and a shrug
    for (const s of [-1, 1]) {
      const k = Math.min(1, (s < 0 ? snap(t, 0.02, 0.23) : snap(t, 0.27, 0.48)) + snap(t, 0.52, 0.73) + 0.45 * snap(t, 0.77, 0.98)), a = mix(1.45, -1.42, k);
      const e = [s * mix(140, 178, Math.sin(k * Math.PI * 0.5)), mix(-120, -150, k) + y];
      mass([[[s * 118, -152 + y, 21], [...e, 20], [e[0] + s * 4 * k, e[1] + Math.sin(a) * mix(24, 46, k), 19]]], ROBOT.metal, () => { if (s > 0) fill(`M${e[0] + 6} -300H${e[0] + 60}V-40H${e[0] + 6}Z`, ROBOT.shade); });
    }
  });
  else h.part("far", () => { arm(-138, false, 0); arm(138, false, 0); });
  h.part("body", () => at(0, y, 0, () => {
    // A short dark neck, then the chest
    ink("M0 -178V-216", 46, { from: 0, to: 0, tip: 1, again: 0, rough: 0.1 }); ink("M0 -176V-218", 26, { from: 0, to: 0, tip: 1, again: 0, rough: 0.1, color: ROBOT.far });
    const w = side ? 104 : 126;
    mass([`M${-w + 26} -186H${w - 26}C${w - 2} -184 ${w + 2} -160 ${w} -128C${w + 2} -92 ${w - 6} -70 ${w - 28} -68H${-w + 28}C${-w + 6} -70 ${-w - 2} -92 ${-w} -128C${-w - 2} -160 ${-w + 2} -184 ${-w + 26} -186Z`], ROBOT.metal, () => {
      fill(`M${w - 30} -200H${w + 30}V-50H${-w - 20}V-84C${-w * 0.4} -78 ${w - 46} -84 ${w - 34} -110Z`, ROBOT.shade);
      if (!away) { const x = side ? 42 : 0; fill(`M${x - 15} -148H${x + 14}L${x + 15} -119H${x - 14}Z`, ROBOT.glow); }
      else { ink("M-50 -148H50M-50 -124H50", 9, { color: ROBOT.shade, tip: 0.6, again: 0 }); }
    });
  }));
  if (side) h.part("near", () => arm(-34, false, swing + 4));
}
// Its head, neck at the origin. `off` is the bulb between blinks.
export function robotHead(h, view, face = "open", mood = "happy") {
  const { fill, ink, mass, dot } = h, ROBOT = look(STEEL, mood, RUST), dark = face === "off" || weary(mood), side = view === "side", away = view === "back";
  h.cover("M-40 -10H40V90H-40Z");
  h.part("behind", () => {
    ink("M0 -130V-196", 30, { from: 0, to: 0, tip: 1, again: 0, rough: 0.1 }); ink("M0 -130V-198", 11, { from: 0, to: 0, tip: 1, again: 0, rough: 0.1, color: ROBOT.shade });
    mass([[[0, -204, 17], [2, -208, 17]]], dark ? ROBOT.shade : ROBOT.bulb, () => dot(-6, -212, 6, 6, dark ? ROBOT.metal : "#ffc98f"));
  });
  h.part("face", () => {
    mass(["M-118 -146H118C138 -144 142 -128 141 -78C142 -28 138 -4 116 -2H-116C-138 -4 -142 -28 -141 -78C-142 -128 -138 -144 -118 -146Z"], ROBOT.metal, () => {
      fill(side ? "M-160 -160H-62C-86 -110 -84 -40 -66 10H-160Z" : "M112 -160H160V20H-160V-18C-40 -12 96 -14 112 -40Z", ROBOT.shade);
      if (side) fill("M-160 -20C-40 -12 80 -14 160 -20V20H-160Z", ROBOT.shade);
      ink("M-96 -134H20", 8, { color: ROBOT.light, tip: 0.4, again: 0 });
      if (away) { ink("M-70 -104H70M-70 -76H70M-70 -48H70", 10, { color: ROBOT.shade, tip: 0.6, again: 0 }); return; }
      const [l, r] = side ? [-34, 150] : [-98, 98];
      fill(`M${l + 10} -126H${r - 10}C${r} -124 ${r + 1} -118 ${r} -74C${r + 1} -34 ${r} -26 ${r - 10} -24H${l + 10}C${l} -26 ${l - 1} -34 ${l} -74C${l - 1} -118 ${l} -124 ${l + 10} -126Z`, ROBOT.screen);
      ink(`M${l + 22} -108L${l + 40} -112`, 8, { color: "#4a566b", tip: 0.6, again: 0 });
      // Two happy arcs and a smile, all light
      const lit = { color: ROBOT.glow, tip: 0.8, from: 0.08, to: 0.08, again: 0, wobble: 0.4 }, c = side ? 62 : 0, k = side ? 0.86 : 1;
      if (mood !== "happy") {
        if (mood === "dead") { ink("M-52 -76H52", 11, { ...lit, color: "#5a6b6a" }); return; }
        for (const s of [-1, 1]) {
          if (mood === "healthy" && face !== "blink") fill(`M${s * 54 - 15} -94H${s * 54 + 14}L${s * 54 + 15} -62H${s * 54 - 14}Z`, ROBOT.glow);
          else eye(h, mood === "stressed" ? "squeeze" : mood === "unhappy" ? "cup" : "line", s * 54, mood === "unhappy" ? -72 : -76, mood === "unhealthy" ? 25 : 24, s, ROBOT.glow, 12);
        }
        return;
      }
      ink(face === "blink" ? `M${c - 74 * k} -80H${c - 34 * k}M${c + 34 * k} -80H${c + 74 * k}` : `M${c - 78 * k} -72C${c - 68 * k} -100 ${c - 42 * k} -100 ${c - 32 * k} -72M${c + 32 * k} -72C${c + 42 * k} -100 ${c + 68 * k} -100 ${c + 78 * k} -72`, 13, lit);
      ink(`M${c - 32 * k} -60C${c - 20 * k} -38 ${c + 20 * k} -38 ${c + 32 * k} -60`, 13, lit);
    });
  });
}

// ——— Axolotl: a pink egg with feathery gills, a white belly and a fin tail.
const PINK = { body: "#f9a8d4", shade: "#ec83bb", light: "#fbcfe8", belly: "#fdf2f8", bellyShade: "#f3cfe2", far: "#e27fb3", gill: "#fb7185", tip: "#f43f5e", soft: "#fecdd3", farGill: "#d9546d", cheek: "#f472b6", eye: "#3f1d2b" };
export function axolotl(h, pose, mood = "happy") {
  const { fill, ink, mass, dot, at, coat, grown, skin, hem } = h, { dance, still, t, side, away } = read(pose), low = weary(mood), AXO = look(PINK, mood, [0.6, 1.07, 0.97, 1.01]);
  // The jig: one arm up, the other, then both, wiggling all the while
  const [left, right] = [swell(t, 0, 0.27) + swell(t, 0.5, 0.78), swell(t, 0.25, 0.52) + swell(t, 0.5, 0.78)];
  const bob = dance ? beatUp(t) * 11 : low ? -10 + wave(t) * 2 : still ? wave(t) * 4 : 6 - Math.cos((t - 0.05) * TAU * 2) * 6, roll = dance ? wave(t * 2) * 0.085 : still ? 0 : wave(t) * (side ? 0.03 : 0.055) + (side ? 0.06 : 0), y = -48 - bob;
  const wag = dance ? wave(t * 2 - 0.1) * 0.36 : low ? 0.22 + wave(t) * 0.03 : still ? wave(t) * 0.12 : wave(t - 0.1) * 0.2;
  // Everything is one skin, drawn on the egg. `up` says where a spot on the
  // ground is from there, and `spun` turns a few points about one of them.
  const up = ([px, py, ...r]) => [px * Math.cos(roll) + (py - y) * Math.sin(roll), (py - y) * Math.cos(roll) - px * Math.sin(roll), ...r];
  const spun = (x, yy, a, list) => list.map(([px, py, ...r]) => [x + px * Math.cos(a) - py * Math.sin(a), yy + px * Math.sin(a) + py * Math.cos(a), ...r]);
  const leg = (x, phase, far) => { const s = dance ? { reach: 0, lift: x < 0 ? right : left } : still ? { reach: 0, lift: 0 } : pawfall(phase, 0.36), near = side || dance ? 1 : (1 + s.reach * (away ? -1 : 1)) / 2, fx = x + (side ? s.reach * 60 : 0), fy = -s.lift * 26 - (far ? 13 : 0) - (1 - near) * 8; return [[[x * 0.94, side ? -72 : -58, side ? 30 : 25], [mix(x, fx, 0.7), mix(-70, fy, 0.62), 26], [fx, fy - 21, 21]], [[fx - 14, fy - 18, 18], [fx + (side ? 22 : 14), fy - 17, 17]]]; };
  // One gill: a stalk with a bright tip, waving a little
  const gill = (x, yy, a, l, far) => {
    const fan = Math.cos(a) < 0 ? -1 : 1, put = (list) => spun(x, yy, a + (dance ? wave(t * 4 + l / 200) * 0.2 - fan * 0.12 : low ? fan * 0.42 + wave(t + l / 200) * 0.02 : still ? wave(t + l / 200) * 0.05 : wave(t * 2 + l / 200) * 0.09), list);
    return { far, stalk: put([[0, 1, 8], [l * 0.5, -4, 14], [l * 0.86, -2, 13], [l + 5, -2, 15]]), twigs: [[[l * 0.5, -4, 12], [l * 0.62, -22, 9]], [[l * 0.5, -4, 12], [l * 0.6, 17, 9]]].map(put), tip: put([[l + 4, -2]])[0], spot: put([[l * 0.42, -4]])[0] };
  };
  const three = (x, s, k, far) => [[-224, -0.42, 62], [-176, -0.04, 66], [-130, 0.34, 58]].map(([yy, a, l]) => gill(x + (yy === -224 ? -s * 14 : yy === -130 ? s * 6 : 0), yy, s > 0 ? a : Math.PI - a, l * k, far));
  const gills = side ? [...three(96, 1, 0.62, true), ...three(-114, -1, 0.92)] : [...three(-118, -1, 1), ...three(118, 1, 1)];
  const sprout = (g) => { grown(g.stalk, g.far ? AXO.farGill : AXO.gill, { twigs: g.twigs, edge: 10 }); if (!g.far) { dot(...g.tip, 17, 18, AXO.tip); dot(...g.spot, 9, 6, AXO.soft); } };
  const s = side ? -1 : 1, tail = away ? spun(0, -84, wag, [[0, -10, 32], [6, 34, 27], [26, 66, 13]]) : spun(s * 60, -50, wag, [[-s * 10, -8, 44], [s * 68, -2, 30], [s * 116, -26, 24], [s * 142, -66, 13]]);
  const legs = (side ? [leg(-26, t, false)] : [leg(-50, t), leg(50, t + 0.5)]).map((l) => l.map((list) => list.map(up)));
  const raised = (x, s, k) => { const u = Math.min(1, k); return [[x - s * 7, -84, 25], [x + s * mix(4, 34, u), mix(-62, -88, u), 25], [x + s * mix(27, 84 + wave(t * 8) * 6, u), mix(-44, -146, u), 22]]; };
  const swing = still ? 0 : wave(t) * 14, arm = (x, s, lift) => dance ? raised(x, s, s < 0 ? left : right) : [[x - s * 7, -82, 24], [x + s * 2, -62, 26], [x + s * 27, -44 - lift, 21]];
  // From the side the near arm lies across him, swinging against the leg
  const arms = side ? [[[118, -84, 22], [130, -64, 23], [150, -48 + swing * 0.6, 19]]] : [arm(-122, -1, swing), arm(122, 1, -swing)], near = [[-66, -96, 34], [-40, -70, 27], [-6 + swing * 0.8, -46 - Math.abs(swing) * 0.3, 21]];
  if (side) h.part("far", () => mass(leg(44, t + 0.5, true), AXO.far));
  h.part("body", () => at(0, y, roll, () => {
    const egg = "M0 -290C74 -292 116 -254 128 -196C142 -160 146 -110 138 -64C128 -14 84 10 0 10C-84 10 -128 -14 -138 -64C-146 -110 -142 -160 -128 -196C-116 -254 -74 -292 0 -290Z";
    mass([egg, tail, ...legs.flat(), ...arms, ...gills.flatMap((g) => [g.stalk, ...g.twigs])], AXO.body, () => {
      if (!away) {
        // The tail goes on behind him, so it is the darker for it
        coat(tail, side ? AXO.body : AXO.shade);
        if (side) coat(tail.map(([x, yy, r]) => [x - 4, yy + r * 0.62, r * 0.6]), AXO.shade);
        const [a, b, c] = tail.slice(1).map(([x, yy, r]) => [x + s * 3, yy - r * 0.45]);
        if (side) ink(`M${a}Q${b} ${c}`, 13, { color: AXO.light, tip: 0.3, again: 0 });
      }
      for (const g of gills) if (g.far) sprout(g);
      fill(egg, AXO.body);
      h.within(egg, () => {
        fill("M74 -310C126 -240 116 -120 88 -64C64 -26 -60 -20 -170 -50V40H190V-310Z", AXO.shade);
        ink("M-98 -214C-90 -244 -70 -262 -40 -270", 18, { color: AXO.light, tip: 0.5, again: 0 });
      });
      for (const [bone, foot] of legs) {
        grown(bone, AXO.shade, { twigs: [foot] });
        coat(bone.slice(1).map(([x, yy, r]) => [x - 3, yy - 2, r * 0.84]), AXO.body); coat(foot.map(([x, yy, r]) => [x, yy - 2, r * 0.9]), AXO.body);
        dot((foot[0][0] + foot[1][0]) / 2, foot[0][1] + 12, 34, 9, AXO.light);
      }
      if (!away) {
        const c = side ? 44 : 0, k = side ? 0.86 : 1, belly = `M${c - 78 * k} -120C${c - 82 * k} -148 ${c - 60 * k} -154 ${c} -154C${c + 60 * k} -154 ${c + 82 * k} -148 ${c + 80 * k} -120V-50C${c + 80 * k} -24 ${c + 60 * k} -18 ${c} -18C${c - 60 * k} -18 ${c - 82 * k} -24 ${c - 78 * k} -50Z`;
        fill(belly, AXO.belly); h.within(belly, () => fill(`M${c - 100} -44C${c} -26 ${c + 50} -40 ${c + 56} -160H${c + 120}V0H${c - 100}Z`, AXO.bellyShade));
      }
      const reach = () => arms.forEach((list, i) => grown(list, side || i ? AXO.shade : AXO.body));
      if (!dance) reach();
      for (const g of gills) if (!g.far) sprout(g);
      // Dancing, the hands come up in front of the gills
      if (dance) reach();
      if (side) skin(near, AXO.body, AXO.shade);
      if (away) { grown(tail, AXO.body, { dark: AXO.shade }); const [a, b, c] = tail; ink(`M${a[0] - 6} ${a[1] + 4}Q${b[0] - 8} ${b[1]} ${c[0] - 2} ${c[1]}`, 12, { color: AXO.light, tip: 0.3, again: 0 }); }
    });
    if (side) hem(near, 11, [0.3, 0.3]);
  }));
  if (away) return;
  h.part("face", () => at(0, y, roll, () => {
    const turn = side ? 0.27 : 0, put = (a) => round(a, turn, 138);
    if (mood === "happy" || mood === "healthy") for (const a of [-0.88, 0.88]) { const { x, k } = put(a); if (k > 0.2) dot(x, -154, 23 * Math.max(0.45, k), 14, AXO.cheek); }
    for (const a of [-0.68, 0.68]) { const { x, k } = put(a), w = 37 * Math.max(0.55, Math.min(1, k * 1.25)) * (side && a > 0 ? 0.8 : 1); if (mood !== "happy") { eye(h, EYES[mood], x, mood === "unhappy" ? -200 : -208, mood === "healthy" ? 33 : 32, Math.sign(a), AXO.eye, 14); continue; } ink(`M${x - w} -196C${x - w * 0.5} -230 ${x + w * 0.5} -230 ${x + w} -196`, 15, { color: AXO.eye, tip: 0.65, again: 0 }); }
  }), { shade: 0 });
}

// ——— Dog: ginger, long brown ears, a cream face and front, brown paws.
const GINGER = { fur: "#e5952a", shade: "#c8740c", dark: "#a85d04", cream: "#fef3c7", creamShade: "#ecd6a0", ear: "#92400e", earShade: "#74320a", paw: "#78350f", farPaw: "#5a270b", far: "#b9690c", nose: "#111827" };
const DULL = [0.34, 1.12, 1.04, 0.66];
export function dogNeck(pose, mood) {
  const { dance, side, still, t } = read(pose);
  if (dance) return { x: (paws(t)[1] - paws(t)[0]) * -9, y: -188 - beatUp(t - 0.03) * 10, r: (paws(t)[0] - paws(t)[1]) * 0.12 };
  if (mood === "dead") return { x: 0, y: -44, r: 0 };
  if (weary(mood)) return { x: 0, y: -166 + wave(t) * 2.5, r: mood === "unhappy" ? 0.035 : -0.045 };
  const b = still ? wave(t) * 2.5 : Math.cos((t - 0.12) * TAU * 2) * 8;
  return side ? { x: still ? 92 : 102, y: -184 + b, r: still ? 0 : 0.03 + Math.cos((t - 0.2) * TAU * 2) * 0.03 } : { x: still ? 0 : wave(t) * 5, y: -186 + b, r: still ? 0 : wave(t) * 0.03 };
}
// Which front paw he is waving, and how high: one, the other, then a quick
// left, right, left, right.
const paws = (t) => [swell(t, 0, 0.27) + 0.4 * (swell(t, 0.5, 0.63) + swell(t, 0.75, 0.88)), swell(t, 0.25, 0.52) + 0.4 * (swell(t, 0.63, 0.76) + swell(t, 0.87, 1))];
export function dogBody(h, pose, mood = "happy") {
  const { fill, ink, mass, dot, skin, hem } = h, { dance, still, t, side, away } = read(pose), DOG = look(GINGER, mood, DULL), b = dance ? -beatUp(t) * 9 : still ? wave(t) * 1.5 : Math.cos(t * TAU * 2) * 8, wag = dance ? wave(t * 6) * 1.25 : weary(mood) ? -0.5 + wave(t) * 0.12 : still ? wave(t * 2) : wave(t * 2 + 0.2);
  if (side) {
    // A trot: opposite corners together
    const step = (home, phase, far) => { const s = still ? { reach: 0, lift: 0, tip: 0 } : pawfall(phase, 0.42); return { x: home + s.reach * 74, y: -s.lift * 34 - (far ? 15 : 0), tip: s.tip, reach: s.reach }; };
    const hind = (phase, far) => { const p = step(-92, phase, far), k = far ? 0.9 : 1, hx = -86 + (far ? 16 : 0), heel = [p.x - 24 - p.tip * 14, p.y - 44 - p.tip * 12]; return { p, k, bones: [[hx, -128 + b, 54 * k], [mix(hx, heel[0], 0.4) + 18, -92 + b * 0.5, 40 * k], [heel[0], heel[1], 21 * k], [p.x - 6, p.y - 20, 20 * k]] }; };
    const fore = (phase, far) => { const p = step(84, phase, far), k = far ? 0.9 : 1, sx = 74 + (far ? 14 : 0) + p.reach * 10; return { p, k, bones: [[sx, -138 - b * 0.5, 44 * k], [mix(sx, p.x, 0.5) - 6 - p.tip * 10, mix(-138, p.y, 0.5), 27 * k], [p.x - 4, p.y - 22, 20 * k]] }; };
    const foot = ({ p, k }) => [[p.x - 10, p.y - 19 * k, 19 * k], [p.x + 18, p.y - 18 * k, 18 * k]];
    const sock = (l, color) => { const { x, y } = l.p; fill(`M${x - 50} ${y - 34}C${x - 20} ${y - 42} ${x + 20} ${y - 40} ${x + 60} ${y - 34}V${y + 24}H${x - 50}Z`, color); };
    const toes = (l) => { const { x, y } = l.p; ink(`M${x + 12} ${y - 3}V${y - 14}M${x + 25} ${y - 4}V${y - 13}`, 6, { tip: 0.4, again: 0 }); };
    h.part("far", () => { const legs = [hind(t + 0.5, true), fore(t, true)]; mass(legs.flatMap((l) => [l.bones, foot(l)]), DOG.far, () => legs.forEach((l) => sock(l, DOG.farPaw))); });
    const legs = [hind(t, false), fore(t + 0.5, false)];
    h.part("body", () => {
      mass([[[-120, -164 + b, 20], [-152, -196 + b, 17], [-164 + wag * 12, -236 + b, 14]], [[-94, -150 + b, 58], [-20, -148 + b * 0.4, 60], [66, -158 - b * 0.5, 62], [92, -192 - b * 0.5, 48]], ...legs.flatMap((l) => [l.bones, foot(l)])], DOG.fur, () => {
        fill("M-230 -118C-120 -96 -20 -92 60 -96V-20H-230Z", DOG.shade);
        // Cream down the chest and along the belly
        fill("M150 -270C96 -220 84 -160 58 -122C20 -100 -30 -96 -66 -86C-30 -70 60 -66 110 -96C150 -120 170 -200 180 -270Z", DOG.cream);
        for (const l of legs) { const [, m, e] = l.bones; fill(`M${m[0] - 60} ${m[1] - 10}C${m[0] - 12} ${m[1]} ${e[0] - 6} ${e[1] - 20} ${e[0] - 6} ${e[1] + 30}H${m[0] - 80}Z`, DOG.shade); sock(l, DOG.paw); }
        dot(104, -196, 74, 36, DOG.shade, 0.3);
      });
      ink(`M-52 ${-176 + b}C-24 ${-158 + b} -22 ${-122 + b} -48 ${-98 + b}`, 9, { from: 0.4, to: 0.1, tip: 0.15, again: 0 });
      legs.forEach((l) => { if (l.p.y > -8) toes(l); });
    });
    return;
  }
  if (mood === "dead") {
    // Flat out on his front, paws every which way
    h.part("body", () => mass([[[-84, -58, 56], [0, -66, 66], [84, -58, 56]], ...[-150, -62, 62, 150].map((x) => [[x * 0.8, -34, 28], [x, -20, 21], [x + Math.sign(x) * 14, -19, 19]])], DOG.fur, () => {
      fill("M20 -160C90 -120 96 -60 60 20H190V-160Z", DOG.shade); for (const x of [-150, -62, 62, 150]) dot(x + Math.sign(x) * 10, -16, 32, 26, DOG.paw);
    }));
    return;
  }
  const roll = dance ? (paws(t)[1] - paws(t)[0]) * -8 : still ? 0 : wave(t) * 6;
  const leg = (x, phase, far) => { const s = still ? { reach: 0, lift: 0 } : pawfall(phase, 0.44), near = (1 + s.reach * (away ? -1 : 1)) / 2, y = -s.lift * 32 - (1 - near) * 10 - (far ? 14 : 0), k = (far ? 0.88 : 0.96) + near * 0.08; return { x, y, k, near, shapes: [[[x * 0.9 + roll, -120, 38 * k], [x, y - 50, 27 * k], [x, y - 24, 24 * k]], [[x - 12, y - 20 * k, 20 * k], [x + 12, y - 20 * k, 20 * k]]] }; };
  const socks = (legs, color) => legs.forEach(({ x, y, up }) => up > 0.3 ? dot(x, y - 14, 37, 30, color) : fill(`M${x - 48} ${y - 38}C${x - 16} ${y - 46} ${x + 16} ${y - 46} ${x + 48} ${y - 38}V${y + 24}H${x - 48}Z`, color));
  const behind = [-66, 66].map((x, i) => leg(x, t + i / 2 + 0.5, true)), ahead = [-48, 48].map((x, i) => leg(x, t + i / 2, false)).sort((p, q) => p.near - q.near);
  if (dance) ahead.forEach((l, i) => {
    // A front paw comes up beside him and waves
    const k = paws(t)[i], s = i ? 1 : -1, u = Math.min(1, k);
    if (u < 0.02) return;
    const x = l.x + s * 88 * u, y = -128 * u + wave(t * 8) * 9 * (u > 0.6 ? 1 : 0);
    Object.assign(l, { y, up: u, x, shapes: [[[s * 46 + roll, -126, 37], [mix(l.x, x, 0.5) + s * 8 * u, mix(-74, -112, u), 27], [x, y - 24, 23]], [[x - 11, y - 20, 20], [x + 11, y - 21, 20]]] });
  });
  const tail = () => mass([[[roll, -170, 22], [roll + wag * 14, -210, 18], [roll + wag * 40, -250, 14]]], DOG.fur, () => fill(`M${roll + 6} -160L${roll + 16 + wag * 40} -280H200V-160Z`, DOG.dark));
  if (!away) h.part("behind", tail);
  const brush = [[roll * 0.8, -112, 30], [roll + 5 + wag * 9, -146, 21], [roll + 13 + wag * 25, -190, 17], [roll + 21 + wag * 45, -230, 13]];
  h.part("far", () => mass(behind.flatMap((l) => l.shapes), DOG.far, () => socks(behind, DOG.farPaw)));
  // Behind his head nothing needs a paper edge
  if (away) h.cover("M-190 -440H190V-176H-190Z");
  h.part("body", () => {
    mass([[[roll, -196 + b * 0.4, 66], [roll, -150 + b * 0.4, 86], [roll * 0.6, -118 + b * 0.4, 78]], ...(away ? [[[roll - 44, -230, 50], [roll + 44, -230, 50]]] : []), ...ahead.flatMap((l) => l.shapes)], DOG.fur, () => {
      fill("M52 -280C78 -200 70 -120 34 -84C50 -60 60 -50 60 -30H160V-280Z", DOG.shade);
      if (!away) { fill("M-52 -280C-60 -200 -60 -130 -40 -96C-20 -78 20 -78 40 -96C60 -130 60 -200 52 -280Z", DOG.cream); dot(roll, -196, 90, 34, DOG.shade); }
      socks(ahead, DOG.paw);
    });
    // From behind his tail grows out of the small of his back
    if (away) { skin(brush, DOG.fur, DOG.shade); hem(brush, 11, [0.14, 0.14], { from: 0.42, to: 0.42, tip: 0.02 }); }
    ink(`M${roll * 0.6} -84C${roll * 0.6 - 3} -74 ${roll * 0.6 - 2} -66 ${roll * 0.6} -56`, 8, { tip: 0.2, again: 0 });
    if (!away) for (const l of ahead) if (l.y > -8) ink(`M${l.x - 7} -3V-15M${l.x + 7} -3V-15`, 6, { tip: 0.4, again: 0 });
  });
  // From behind, the part of it that passes his head is lifted out in front
  if (away) { const top = new Path2D(); top.rect(-300, -520, 600, 374); h.lift("tail", "body", [h.swath(brush, 13), top]); }
}
// His head, neck at the origin.
export function dogHead(h, view, face = "open", mood = "happy", flop = 0) {
  const { fill, ink, mass, dot } = h, DOG = look(GINGER, mood, DULL), side = view === "side", away = view === "back";
  h.ctx.save(); h.ctx.scale(0.94, 0.94);
  h.cover(side ? "M-190 -40H80V120H-190Z" : "M-80 -20H80V120H-80Z");
  const ear = (d, dark) => mass([d], DOG.ear, () => fill(dark, DOG.earShade));
  if (side) {
    // The far ear grows out of the top of his head: one line runs over both
    const skull = "M-126 -76C-144 -162 -110 -234 -26 -242C46 -248 98 -224 114 -178C120 -158 128 -146 144 -136C182 -124 200 -100 194 -70C186 -30 140 -8 84 -2C30 8 -40 12 -84 -8C-112 -22 -122 -44 -126 -76Z";
    const brow = "M60 -250C86 -240 105 -212 114 -178C120 -158 128 -146 144 -136";
    h.part("face", () => { mass([skull, "M10 -242C46 -246 70 -262 108 -254C156 -242 178 -196 172 -150C168 -118 146 -104 128 -114C112 -122 104 -150 96 -170C80 -204 40 -220 10 -200Z"], DOG.fur, () => {
      fill(`${brow}L240 -120V-320H60Z`, DOG.ear);
      fill("M58 -250C100 -240 128 -200 138 -160C142 -146 150 -134 156 -90H90V-200Z", DOG.earShade);
      fill(`M-160 -320H50L60 -250${brow.slice(8)}V60H-160Z`, DOG.fur);
      fill("M-160 -60C-100 -20 0 -6 90 -30V40H-160Z", DOG.shade);
      // Cream from between the eyes down over the muzzle
      fill("M60 -190C84 -196 104 -186 116 -164C126 -146 150 -138 220 -130V10C140 24 60 22 10 -4C-16 -26 -8 -66 22 -84C52 -104 40 -150 60 -190Z", DOG.cream);
      fill("M0 -20C60 6 140 -2 210 -56V30H0Z", DOG.creamShade);
    }); ink("M141 -138C127 -147 120 -158 114 -178C105 -210 88 -236 66 -246", 11, { from: 0, to: 0.45, tip: 0.25, again: 0 }); });
    h.part("face", () => {
      for (const [x, k] of [[36, 1], [112, 0.66]]) {
        if (face === "blink") { ink(`M${x - 24 * k} -138C${x - 8 * k} -126 ${x + 10 * k} -126 ${x + 24 * k} -138`, 12, plain); continue; }
        dot(x, -142, 27 * k, 30, "#ffffff"); dot(x + 4 * k, -138, 21 * k, 25, INK); dot(x - 3 * k, -148, 7 * k, 8, "#ffffff");
      }
      fill("M150 -134C172 -142 200 -132 202 -114C200 -96 180 -88 166 -92C150 -100 142 -118 150 -134Z", DOG.nose);
      ink("M174 -92C172 -72 158 -58 138 -56C114 -54 92 -62 82 -78", 10, { tip: 0.45, again: 0 });
      ink("M160 -124L172 -127", 7, { color: "#5b6474", tip: 0.6, again: 0 });
    }, { shade: 0 });
    h.part("fringe", () => ear("M-86 -224C-48 -246 -18 -220 -14 -164C-10 -110 -18 -50 -46 -24C-74 -2 -112 -14 -122 -54C-134 -110 -128 -190 -86 -224Z", "M-60 -240C-20 -200 -30 -80 -70 -10C-30 -10 0 -60 10 -240Z"));
  } else {
    const skull = "M-138 -76C-150 -160 -132 -228 -64 -240C-22 -246 22 -246 64 -240C132 -228 150 -160 138 -76C128 -22 66 2 0 2C-66 2 -128 -22 -138 -76Z";
    h.part("face", () => mass([skull], DOG.fur, () => {
      fill("M84 -260C130 -190 124 -70 70 -10H180V-260Z", DOG.shade);
      if (away) return;
      fill("M-84 -124C-84 -160 -56 -170 -32 -166C-12 -162 12 -162 32 -166C56 -170 84 -160 84 -124C96 -60 70 20 0 22C-70 20 -96 -60 -84 -124Z", DOG.cream);
      fill("M-90 -30C-40 0 40 -4 84 -60V30H-90Z", DOG.creamShade);
    }));
    if (!away) h.part("face", () => {
      for (const s of [-1, 1]) {
        const x = s * 56;
        if (mood === "dead") { eye(h, "cross", x, -142, 30, s, INK, 12); continue; }
        if (face === "blink" || mood === "unhealthy") { ink(`M${x - 25} -138C${x - 8} -126 ${x + 8} -126 ${x + 25} -138`, 12, plain); if (mood === "unhealthy") ink(`M${x + s * 30} -168L${x - s * 16} -180`, 10, { tip: 0.5, again: 0 }); continue; }
        // Worried brows turn up in the middle, tense ones press down
        if (mood === "unhappy") ink(`M${x + s * 32} -186L${x - s * 18} -202`, 11, { tip: 0.5, again: 0 });
        if (mood === "stressed") ink(`M${x + s * 30} -202L${x - s * 20} -188`, 11, { tip: 0.5, again: 0 });
        dot(x, -144, 28, 30, "#ffffff"); dot(x - s * 3, -140, 22, 25, INK); dot(x - s * 3 - 8, -150, 7, 8, "#ffffff");
      }
      fill("M-30 -112C-22 -124 22 -124 30 -112C32 -96 14 -82 0 -82C-14 -82 -32 -96 -30 -112Z", DOG.nose);
      ink("M-14 -110L0 -112", 7, { color: "#5b6474", tip: 0.6, again: 0 });
      ink({
        happy: "M-52 -72C-40 -52 -12 -50 0 -66C12 -50 40 -52 52 -72M0 -82V-66", healthy: "M-34 -70C-26 -53 -8 -53 0 -66C8 -53 26 -53 34 -70M0 -82V-66", unhappy: "M-34 -42C-20 -62 20 -62 34 -42M0 -82V-58",
        stressed: "M-40 -48L-20 -60L0 -48L20 -60L40 -48M0 -82V-60", unhealthy: "M-44 -36C-26 -60 26 -60 44 -36M0 -82V-56", dead: "M-28 -54H28M0 -82V-54",
      }[mood], 10, { tip: 0.45, again: 0 });
    }, { shade: 0 });
    // The ears swing from where they grow
    const hang = (s, piece) => { h.ctx.save(); h.ctx.translate(s * 104, -224); h.ctx.rotate(-s * flop * 0.09); if (weary(mood)) h.ctx.scale(1, 1.06); h.ctx.translate(-s * 104, 224); piece(); h.ctx.restore(); };
    for (const s of [-1, 1]) h.part("fringe", () => hang(s, () => ear(`M${s * 96} -226C${s * 138} -250 ${s * 184} -218 ${s * 196} -146C${s * 206} -84 ${s * 200} -30 ${s * 166} -20C${s * 128} -12 ${s * 112} -56 ${s * 112} -104C${s * 112} -150 ${s * 92} -190 ${s * 96} -226Z`, s > 0 ? "M160 -260C176 -190 176 -80 150 0H240V-260Z" : "M-120 -240C-112 -150 -110 -60 -140 0H-90V-240Z")));
  }
  h.ctx.restore();
}

// What the world needs to know to walk each of them about: its size on the
// page, how much ground one drawing of the walk covers (`stride`), or how many
// drawings a second it takes when it goes by the clock (`beat`), how many when
// standing (`pace`), how high it hops, and where the top of its head is.
const views = ["front", "side", "back"], run = (name, n) => Array.from({ length: n }, (_, i) => `${name}${i}`);
const names = [...views.flatMap((v) => run(`${v}Still`, 4)), ...views.flatMap((v) => run(v, 8))], once = /\d$/;
const faces = (draw) => ({ draw: (b, name) => draw(b, ...name.split("-")), names: ["front-open", "side-open", "front-blink", "side-blink", "back-open"], once: /blink|back/ });
export const PETS = {
  dog: { scale: 0.29, stride: 0.128, pace: 6, top: 1.42, neck: dogNeck, body: { w: 1.6, h: 1.05, below: 0.08, draw: dogBody, names, once }, head: { w: 1.5, h: 1.05, below: 0.12, ...faces(dogHead) } },
  alien: { scale: 0.35, stride: 0.129, pace: 4, top: 1.32, body: { w: 1.7, h: 1.45, below: 0.08, draw: alien, names, once } },
  robot: { scale: 0.33, beat: 16, pace: 3, top: 1.52, neck: robotNeck, body: { w: 1.4, h: 1, below: 0.08, draw: robotBody, names, once }, head: { w: 1.2, h: 1, below: 0.12, ...faces(robotHead) } },
  slime: { scale: 0.34, beat: 25, leap: 0.36, pace: 5, top: 1.36, body: { w: 1.8, h: 1.75, below: 0.08, draw: slime, names, once } },
  axolotl: { scale: 0.24, pen: 1.25, stride: 0.1, run: 0.8, pace: 4, top: 0.94, body: { w: 1.4, h: 1, below: 0.08, draw: axolotl, names, once } },
};
