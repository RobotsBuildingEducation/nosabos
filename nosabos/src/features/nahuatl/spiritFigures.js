import { surface } from "./pixelArt.js";
import { blob, celFill, curveThrough, disc, flame, glow, leaf, lerp, marigoldBloom, rgba, taper, tau } from "./smoothArt.js";

// The dead who share the levels with the dog, each one somebody: the
// resting dead of Chiconauhmictlan by their candles, the dead blown like
// flags at Pancuecuetlacayan holding on to the line, the archers of
// Temiminaloyan on the mesas, and the dead drifting downriver at
// Apanohuayan. Native game pixels; each figure is drawn in
// its own local frame. The mesa ranks face the viewer.

const ease = (u) => u * u * (3 - 2 * u);

// A soft closed shape through `pts`, added to `path`.
function addShape(path, pts) {
  curveThrough(path, pts, { closed: true });
}

// An ellipse added to `path` as its own piece.
function addOval(path, [x, y, rx, ry = rx, rot = 0]) {
  path.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx);
  path.ellipse(x, y, rx, ry, rot, 0, tau);
}

function stroke(ctx, color, width, pts) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  curveThrough(ctx, pts);
  ctx.stroke();
}

// The sleeve overlaps the upper arm. The wrist narrows before the hand
// turns onto its support (a dog, another hand, or a held object).
function spiritArm(c, shoulder, elbow, wrist, fingers, width, cloth, river = false) {
  const skin = river ? "#c7e1d8" : "#e5c9ba";
  const shadow = river ? "#849da2" : "#ad929f";
  const cuff = [lerp(shoulder[0], elbow[0], 0.64), lerp(shoulder[1], elbow[1], 0.64)];
  stroke(c, shadow, width, [cuff, elbow]);
  disc(c, shadow, ...elbow, width * 0.5);
  const mid = [(elbow[0] + wrist[0]) / 2, (elbow[1] + wrist[1]) / 2];
  taper(c, skin, ...elbow, ...mid, ...wrist, width, width * 0.56);
  stroke(c, cloth, width * 1.24, [shoulder, cuff]);
  const dx = fingers[0] - wrist[0], dy = fingers[1] - wrist[1];
  disc(c, skin, wrist[0] + dx * 0.46, wrist[1] + dy * 0.46,
    Math.hypot(dx, dy) * 0.57, width * 0.34, Math.atan2(dy, dx));
}

// A closed eye: a lid line that sags a little, tilted by `tilt`.
function lid(ctx, color, x, y, w = 0.85, tilt = 0) {
  const dx = Math.cos(tilt) * w / 2, dy = Math.sin(tilt) * w / 2;
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - dx, y - dy);
  ctx.quadraticCurveTo(x - Math.sin(tilt) * 0.35, y + Math.cos(tilt) * 0.35, x + dx, y + dy);
  ctx.stroke();
}

// A three-quarter profile with a distinct brow, cheek plane and jaw. The
// hairline and headwear belong to the individual pose.
function spiritProfile(c, x, y, radius, tilt, river = false) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(radius, radius);
  const shadow = river ? "#74999c" : "#9b93aa";
  const ink = river ? "#355b65" : "#564963";
  blob(c, shadow, [[-0.61, -0.42], [0.6, -0.6], [0.88, -0.35], [0.96, -0.04], [1.16, 0.2], [0.93, 0.29], [0.78, 0.66], [0.41, 0.9], [-0.02, 0.89], [-0.46, 0.54]]);
  blob(c, river ? "#d1e8df" : "#ecd7c7", [[-0.14, -0.46], [0.62, -0.57], [0.88, -0.29], [0.96, -0.03], [1.12, 0.17], [0.83, 0.24], [0.79, 0.5], [0.42, 0.72], [0.03, 0.64], [-0.26, 0.24]]);
  disc(c, river ? "#a7cdc6" : "#c7a9a8", -0.48, 0.03, 0.26, 0.36, -0.22);
  stroke(c, ink, 0.13, [[0.18, -0.32], [0.47, -0.4], [0.7, -0.32]]);
  stroke(c, ink, 0.14, [[0.27, -0.07], [0.49, 0.01], [0.71, -0.08]]);
  stroke(c, ink, 0.09, [[0.6, 0.42], [0.79, 0.41], [0.9, 0.37]]);
  c.restore();
}

// ---------------------------------------------------------------------------
// Chiconauhmictlan: the resting dead

// The dead at rest are pale and see-through, cool on the side away from
// their candle and warm on the side toward it, and they fade into a little
// mist of their own where they sit.
const REST_TONE = { light: "#f6f9ff", base: "#d0dcf4", shade: "#797fa9", ink: "#3c3c78" };

// Who rests where, which way they face, and the candle each one keeps (two
// old people share one).
export const RESTING = [
  { x: 60, y: 259, kind: "sleeper", dir: -1, candle: 47, h: 4 },
  { x: 84, y: 256, kind: "kneeler", dir: 1, candle: 103, h: 6 },
  { x: 122, y: 258, kind: "elder", dir: -1, candle: 103, h: 6 },
  { x: 178, y: 259, kind: "mother", dir: 1, candle: 191, h: 5 },
  { x: 226, y: 257, kind: "childDog", dir: -1, candle: 210, h: 4 },
  { x: 264, y: 260, kind: "couple", dir: 1, candle: 275, h: 5 },
  { x: 306, y: 256, kind: "reader", dir: 1, candle: 315, h: 4 },
  { x: 346, y: 259, kind: "stargazer", dir: -1, candle: 337, h: 5 },
  { x: 618, y: 258, kind: "flute", dir: 1, candle: 628, h: 5 },
  { x: 672, y: 257, kind: "praying", dir: -1, candle: 662, h: 6 },
];

// Each pose is layers, back to front: shapes, ovals [x, y, rx, ry, rot] and
// limbs [points, width] that make one silhouette, and the lines drawn on it.
// `accents` are the real things they hold, drawn last and not faded.
// `chest` is where their light gathers.
const lap = [[-6.2, 0], [-6.1, -2.4], [-4.2, -4.6], [-0.6, -5.4], [3.2, -4.9], [5.6, -3.2], [6.0, -1.2], [5.6, 0]];
const crossed = [[-5.8, 0], [-5.4, -2.4], [-2.2, -3.8], [2.2, -3.8], [5.4, -2.4], [6.0, 0]];
const POSES = {
  // A grandmother on her knees, her rebozo over her head, a marigold in her
  // folded hands.
  kneeler: {
    chest: -10,
    layers: [{
      shapes: [
        lap,
        [[-3.6, -4.6], [-3.8, -8.4], [-2.8, -12.2], [-0.6, -13.4], [1.4, -12.6], [2.6, -9.6], [3.0, -6.0], [0.6, -4.8]],
        [[2.9, -16.3], [1.9, -18.1], [-0.4, -18.6], [-2.6, -17.4], [-3.6, -14.8], [-4.6, -10.8], [-5.8, -6.4], [-7.0, -2.4],
          [-7.6, 0], [-4.6, 0], [-3.6, -5], [-2.2, -12], [0.4, -15.2]],
        [[2.9, -15.9], [3.75, -14.9], [2.9, -14.5]],
      ],
      ovals: [[0.9, -15.3, 2.3, 2.4]],
      arms: [
        [[1, -11.5], [3.4, -8.1], [3.1, -6.5], [3.8, -6.1], 1.1, "#aa97ac"],
        [[-1.6, -11.4], [-1.2, -6.9], [2.6, -6.1], [3.7, -6.4], 1.45, "#94839f"],
      ],
      details(c, k) {
        foldedSkirt(c, "#9690ac", "#d7ced7");
        blob(c, "#8784ab", [[1.9,-17.7], [-1.6,-18.4], [-3.8,-15], [-5.4,-7.2], [-7.1,-0.6], [-4.5,-1.2], [-2.6,-8], [-1.5,-14.6]]);
        blob(c, "#8f7b9a", [[-3.2,-12], [-0.4,-10.5], [1.8,-8.7], [2.6,-6.5], [0.7,-6.1], [-3.2,-8.4]]);
        stroke(c, "#ebc6ac", 0.5, [[-3.1,-10.9], [-0.8,-9.7], [1.7,-7.6]]);
        // The rebozo's edge around her face and down her front, its stripes.
        stroke(c, rgba(k.ink, 0.5), 0.4, [[2.7, -17.0], [1.3, -16.2], [0.6, -14.6], [1.0, -13.2], [2.4, -11.4], [3.2, -8.0]]);
        for (const [dx, a] of [[0, 0.28], [0.9, 0.22]]) {
          stroke(c, rgba(k.ink, a), 0.28, [[-1.8 + dx, -17.4], [-3.0 + dx, -14.6], [-4.2 + dx, -10.4], [-5.4 + dx, -6], [-6.4 + dx, -2.2]]);
        }
        stroke(c, rgba(k.light, 0.4), 0.3, [[-2.2, -17.6], [-3.4, -14.6], [-4.6, -10.4], [-5.8, -6]]);
        stroke(c, rgba(k.light, 0.35), 0.3, [[-4.2, -3.8], [-0.6, -4.8], [3.4, -4.2]]);
        spiritProfile(c, 0.94, -15.1, 2.3, 0.12);
      },
    }],
    accents(c) {
      stroke(c, "#3e5e34", 0.3, [[3.4, -5.6], [4.3, -6.6]]);
      marigoldBloom(c, 4.4, -6.9, 0.95, "#f49b2a");
    },
  },
  // Another on her knees with her hair loose, hands together, face lifted
  // toward the arch where Mictecacihuatl waits.
  praying: {
    chest: -10,
    layers: [{
      shapes: [
        lap,
        [[-3.6, -4.6], [-3.8, -8.4], [-2.8, -12.2], [-0.6, -13.4], [1.4, -12.6], [2.6, -9.6], [3.0, -6.0], [0.6, -4.8]],
        [[-0.4, -17.8], [-2.6, -16.8], [-3.6, -13.6], [-4.2, -9.4], [-3.6, -6.6], [-2.4, -9.8], [-1.6, -13.2], [-0.2, -15.4]],
        [[3.0, -16.8], [3.9, -16.4], [3.1, -15.5]],
      ],
      ovals: [[1.1, -15.7, 2.25, 2.35, -0.2]],
      arms: [
        [[1.2, -11.7], [4.7, -8.1], [4.15, -10.65], [3.8, -12.25], 1.12, "#ada2b5"],
        [[-1.9, -11.3], [-0.6, -7.25], [3.0, -10.4], [3.7, -12.3], 1.4, "#9893af"],
      ],
      tint: {
        shapes: [
          [[-0.4, -17.8], [-2.6, -16.8], [-3.6, -13.6], [-4.2, -9.4], [-3.6, -6.6], [-2.4, -9.8], [-1.6, -13.2], [-0.2, -15.4]],
          [[-1.2, -16.2], [-0.4, -17.6], [1.2, -18.1], [2.8, -17.4], [3.3, -16.6], [1.8, -16.9], [0.2, -16.4], [-0.6, -15.2]],
        ],
      },
      details(c, k) {
        foldedSkirt(c, "#8d91b4", "#d1cde0");
        blob(c, "#9495b1", [[-3.5,-9.7], [-2.8,-11.8], [-0.8,-12.6], [1.2,-11.4], [2,-9.3], [0.1,-8.9], [-1.7,-8.1], [-3.6,-7.3]]);
        stroke(c, "#ecd9b9", 0.48, [[-3.2,-8.6], [-1.5,-9.6], [0.3,-10.3], [1.6,-10.5]]);
        // Strands of her hair, and the line between her hands.
        for (const dx of [0, 0.8]) stroke(c, rgba(k.ink, 0.3), 0.26, [[-0.8 + dx, -17.6], [-2.4 + dx, -15.6], [-3.0 + dx, -12], [-3.2 + dx, -8.4]]);
        stroke(c, rgba(k.light, 0.45), 0.3, [[-0.6, -17.9], [1.2, -18.1], [2.6, -17.2]]);
        lid(c, rgba(k.ink, 0.75), 2.5, -16.0, 0.8, -0.25);
        stroke(c, rgba(k.light, 0.35), 0.3, [[-4.2, -3.8], [-0.6, -4.8], [3.4, -4.2]]);
      },
    }],
  },
  // An old man with knees up and his palm hat on, both hands on his stick.
  elder: {
    chest: -9,
    layers: [{
      shapes: [
        [[-5.0, -0.6], [-5.2, -5.4], [-4.4, -10.6], [-2.6, -13.0], [-0.2, -12.6], [0.8, -9.6], [0.4, -5], [-1.0, -1.2]],
        [[-4.6, 0], [-3.6, -2.8], [0.8, -7.0], [3.0, -8.6], [4.6, -8.0], [5.4, -4.2], [6.6, -0.2], [6.6, 0]],
        [[-3.0, -17.0], [-2.6, -19.0], [-0.9, -20.0], [0.9, -19.2], [1.4, -17.2]],
        [[1.3, -15.9], [2.2, -14.9], [1.2, -14.5]],
      ],
      ovals: [[-0.7, -15.3, 2.2, 2.3], [-0.8, -17.1, 5.6, 1.05, -0.06]],
      arms: [[[0, -11.5], [1.3, -8.5], [3.7, -9.2], [4.5, -9.0], 1.2, "#81969b"]],
      details(c, k) {
        blob(c, "#779ca5", [[-4.2,-11.5], [-2.7,-13.2], [0.4,-11.6], [-0.3,-6.4], [-2.5,-6.8], [-5.1,-5.5]]);
        blob(c, "#8c795f", [[-3.1,-17], [-2.5,-19], [-1.0,-20], [0.8,-19.3], [1.4,-17.4]]);
        disc(c, "#cdb892", -0.8, -17.1, 5.45, 0.8, -0.06);
        blob(c, "#8692a1", [[-4.8,-1.5], [-2.5,-3.8], [1.9,-7.9], [3.3,-8.2], [4.2,-6.3], [1.4,-4.6], [-1.3,-1.1]]);
        // The brim's lit edge, the band, the sarape over his shoulder.
        stroke(c, rgba(k.light, 0.55), 0.35, [[-6.2, -16.8], [-3.4, -17.9], [0.4, -18.0], [4.6, -17.4]]);
        stroke(c, rgba(k.ink, 0.45), 0.5, [[-2.9, -17.6], [-1.0, -18.1], [1.3, -17.7]]);
        stroke(c, rgba(k.ink, 0.4), 0.3, [[-6.0, -16.6], [-1.2, -16.2], [4.6, -16.9]]);
        for (const dy of [0, 1.1]) stroke(c, rgba(k.ink, 0.3), 0.32, [[-4.8, -9.4 + dy], [-2.6, -11.4 + dy], [0.4, -10.8 + dy]]);
        stroke(c, rgba(k.ink, 0.3), 0.3, [[3.6, -8.2], [5.0, -4.0], [5.8, -0.8]]);
        spiritProfile(c, -0.65, -15.35, 2.1, 0.08);
        // A white moustache.
        stroke(c, rgba(k.light, 0.85), 0.5, [[1.6, -14.0], [0.8, -13.8], [0.1, -14.1]]);
      },
    }, {
      arms: [[[-2.25, -11.6], [-1.0, -7.1], [3.7, -8.0], [4.9, -7.65], 1.5, "#7597a0"]],
      limbs: [[[[6.2, 0.6], [4.8, -6.0], [3.2, -16.6]], 0.7]],
      details(c, k) {
        stroke(c, rgba(k.light, 0.5), 0.25, [[5.9, -1.2], [4.7, -7.6], [3.5, -15.6]]);
      },
    }],
  },
  // A mother with her little one asleep against her chest.
  mother: {
    gesture: { layer: 1, x: -1.65, y: -11.5, swing: 0.085 },
    chest: -9,
    layers: [{
      shapes: [
        [[-6.8, 0], [-6.4, -2.6], [-4.0, -4.8], [0.2, -5.6], [4.8, -5.0], [7.0, -2.4], [7.4, 0]],
        [[-3.8, -4.4], [-3.8, -8.4], [-2.8, -12.4], [-0.8, -13.6], [1.2, -13.0], [2.4, -10.6], [2.6, -6.4], [0.6, -4.8]],
        [[2.9, -15.0], [3.5, -14.0], [2.7, -13.8]],
      ],
      ovals: [[1.0, -15.4, 2.2, 2.3, 0.25]],
      limbs: [[[[-0.8, -16.8], [-2.6, -15.4], [-3.5, -12.6], [-4.0, -9.6], [-3.9, -7.6]], 1.1]],
      tint: {
        shapes: [[[-1.2, -16.6], [0.4, -17.8], [2.4, -17.5], [3.1, -16.2], [1.4, -16.6], [0.0, -15.8], [-1.0, -14.6]]],
        limbs: [[[[-0.8, -16.8], [-2.6, -15.4], [-3.5, -12.6], [-4.0, -9.6], [-3.9, -7.6]], 1.1]],
      },
      details(c, k) {
        blob(c, "#bd8e96", [[-3.4,-11.8], [-1.5,-13], [2,-10.7], [2.5,-8.8], [0,-8.4], [-3.7,-10]]);
        blob(c, "#9585a0", [[-6.4,-1.4], [-4.0,-4.5], [-0.1,-5.3], [3.3,-4.9], [5.8,-3], [2.8,-2.5], [-0.4,-3.5], [-3.6,-1]]);
        stroke(c, "#d7afad", 0.5, [[-5.9,-2.1], [-2.8,-4.1], [-0.8,-4.3]]);
        blob(c, "#ad99ad", [[-1.8,-4.3], [1.1,-4.7], [4.1,-4.1], [6.2,-2.5], [5.3,-1.6], [2.4,-2], [0.7,-3.4]]);
        // Her braid's plaits, the folds of her skirt.
        for (let j = 0; j < 4; j++) {
          const y = -15.2 + j * 1.9, x = -2.4 - j * 0.45;
          stroke(c, rgba(k.light, 0.35), 0.25, [[x - 0.5, y - 0.4], [x + 0.4, y + 0.3]]);
        }
        stroke(c, rgba(k.light, 0.45), 0.3, [[-0.2, -17.6], [1.4, -17.9], [2.6, -17.2]]);
        stroke(c, rgba(k.ink, 0.3), 0.3, [[-3.8, -3.6], [-1.4, -0.8]]);
        stroke(c, rgba(k.ink, 0.3), 0.3, [[5.0, -4.0], [6.4, -0.8]]);
        spiritProfile(c, 1.0, -15.25, 2.13, 0.34);
      },
    }, {
      // The child, wrapped up, its head under her chin.
      shapes: [[[0.8, -5.2], [0.6, -7.6], [1.6, -9.6], [3.4, -10.0], [5.0, -8.6], [5.4, -6.4], [5.0, -5.0]]],
      ovals: [[2.8, -11.0, 1.5, 1.5]],
      tint: { shapes: [[[1.4, -11.4], [2.2, -12.5], [3.8, -12.2], [4.3, -11.0], [3.2, -11.4], [2.2, -10.6]]] },
      details(c, k) {
        blob(c, "#79aaa8", [[1,-9], [4.5,-9.6], [5.4,-7], [4.9,-5.2], [1.2,-5.5]]);
        for (const dy of [0, 1.3]) stroke(c, rgba(k.ink, 0.55), 0.28, [[1.0, -8.0 + dy], [3.0, -8.8 + dy], [5.2, -7.8 + dy]]);
        lid(c, rgba(k.ink, 0.7), 3.6, -10.8, 0.55, 0.2);
      },
    }, {
      // Her arm around it.
      arms: [[[-1.65, -11.5], [-1.1, -6.4], [3.35, -5.9], [4.9, -6.65], 1.55, "#bf969d"]],
    }],
    accents(c) {
      leaf(c, "#d24f7a", -3.9, -7.4, 1.4, 0.5, 1.9);
      leaf(c, "#d24f7a", -3.9, -7.4, 1.3, 0.5, 1.1);
    },
  },
  // A child asleep against the dog who waited for them, the dog sitting
  // up and keeping watch over them both.
  childDog: {
    gesture: { layer: 1, x: -0.8, y: -7.5, swing: 0.055 },
    chest: -8,
    layers: [{
      dim: true,
      shapes: [
        [[-6.2, -0.2], [-6.4, -3.0], [-5.0, -5.6], [-3.0, -8.4], [-1.2, -10.4], [0.6, -10.6], [1.4, -8.4], [1.0, -4.6], [1.4, -0.2]],
        [[-1.4, -10.0], [-0.8, -13.4], [1.2, -14.6], [2.2, -12.8], [1.4, -9.8]],
        [[2.4, -15.6], [5.6, -14.8], [5.8, -13.9], [2.6, -13.4]],
        [[-0.4, -15.6], [-1.6, -19.0], [0.9, -16.4]],
        [[0.6, -16.0], [0.9, -19.6], [2.2, -16.2]],
      ],
      ovals: [[-3.8, -2.8, 2.8, 2.7], [1.2, -14.8, 1.9, 1.6], [0.9, -0.35, 1.2, 0.5]],
      limbs: [
        [[[0.2, -6.6], [0.4, -0.4]], 1.1],
        [[[-6.2, -0.6], [-8.6, -0.4], [-9.6, -1.4]], 0.7],
      ],
      details(c, k) {
        blob(c, "#7887a4", [[-5.6,-2.2], [-4.7,-5.8], [-1.8,-9.2], [0.7,-12.4], [0,-7.8], [-2.7,-4.8], [-2.1,-2]]);
        stroke(c, "#daa96e", 0.8, [[-1.1,-10.5], [0,-10], [1.35,-10.6]]);
        disc(c, "#b4e8de", 0.3, -9.9, 0.5);
        blob(c, "#828499", [[-0.1,-15.6], [0.5,-16.2], [2.2,-16.1], [3.1,-15.2], [5.2,-14.5], [3.8,-14.1], [2.3,-14.6], [0.7,-13.8]]);
        blob(c, "#b09aab", [[0.85,-18.7], [1.5,-16.8], [1.9,-16.1], [1.1,-16.45]]);
        disc(c, "#d9bd84", 2.05, -15.2, 0.48, 0.29);
        lid(c, rgba(k.ink, 0.7), 2.2, -15.1, 0.7, 0.1);
        c.fillStyle = rgba(k.ink, 0.6);
        c.beginPath();
        c.ellipse(5.6, -14.6, 0.35, 0.3, 0, 0, tau);
        c.fill();
        stroke(c, rgba(k.ink, 0.35), 0.25, [[-0.4, -16.2], [-1.2, -18.2]]);
        stroke(c, rgba(k.ink, 0.35), 0.25, [[1.0, -16.6], [1.0, -18.8]]);
        stroke(c, rgba(k.light, 0.45), 0.3, [[-5.4, -5.0], [-3.0, -8.2], [-1.0, -12.4], [0.6, -14.4]]);
        stroke(c, rgba(k.ink, 0.3), 0.3, [[-3.2, -1.2], [-2.0, -3.6]]);
      },
    }, {
      shapes: [
        [[0.0, 0], [0.4, -2.0], [3.2, -2.8], [6.4, -2.2], [7.2, 0]],
        [[1.2, -1.6], [1.0, -4.6], [1.6, -7.2], [3.0, -7.8], [4.4, -6.8], [4.8, -4.4], [4.6, -1.6]],
      ],
      ovals: [[2.9, -9.4, 1.75, 1.8, -0.2]],
      arms: [[[2.1, -6.9], [1.1, -5.35], [-0.4, -6.7], [-0.85, -7.55], 1.05, "#b48699"]],
      tint: { shapes: [[[1.0, -9.6], [1.3, -11.0], [2.9, -11.4], [4.5, -10.6], [3.6, -10.1], [2.2, -10.3]]] },
      details(c, k) {
        blob(c, "#b48699", [[1.3,-6.8], [2.6,-7.5], [4.2,-6.9], [4.6,-5.4], [3.1,-5.6], [1.1,-4.8]]);
        spiritProfile(c, 2.9, -9.4, 1.65, -0.13);
        stroke(c, rgba(k.ink, 0.3), 0.25, [[2.0, -2.2], [4.0, -1.2]]);
        stroke(c, rgba(k.ink, 0.3), 0.25, [[2.8, -7.4], [3.0, -5.0]]);
      },
    }],
  },
  // Two who found each other again, her head on his shoulder, his arm
  // around her.
  couple: {
    gesture: { layer: 1, x: 0.15, y: -4.65, swing: 0.035 },
    chest: -9,
    layers: [{
      shapes: [
        [[-8.6, 0], [-8.2, -2.6], [-4.6, -3.8], [-0.6, -3.6], [0.6, -1.6], [0.4, 0]],
        [[-7.2, -1.6], [-7.4, -7.6], [-6.6, -11.4], [-4.6, -12.6], [-2.0, -12.6], [-0.2, -11.4], [0.4, -7.4], [0.0, -1.6]],
        [[-4.0, -13.4], [-2.6, -13.4], [-2.6, -12.0], [-4.0, -12.0]],
      ],
      ovals: [[-3.3, -15.0, 2.15, 2.35, 0.12]],
      arms: [
        [[-0.8, -11.45], [2.4, -11.4], [5.15, -10.7], [5.85, -9.9], 1.3, "#91a2a3"],
        [[-5.85, -10.9], [-5.05, -5.65], [-0.8, -4.7], [0.7, -4.55], 1.5, "#869b9e"],
      ],
      tint: { shapes: [[[-5.4, -15.4], [-5.2, -16.8], [-3.6, -17.5], [-1.6, -17.0], [-1.1, -15.6], [-2.4, -16.2], [-4.2, -16.2]]] },
      details(c, k) {
        blob(c, "#849a9c", [[-7.1,-10.8], [-5.5,-12.3], [-3.8,-11.3], [-1.1,-9], [-1.8,-6.1], [-4.6,-8.1], [-6.9,-8.3]]);
        stroke(c, "#dec7a1", 0.48, [[-6.8,-10.4], [-4.4,-10.3], [-2.1,-8.6]]);
        stroke(c, rgba(k.light, 0.5), 0.35, [[-4.8, -16.9], [-3.4, -17.3], [-2.0, -16.9]]);
        lid(c, rgba(k.ink, 0.75), -4.1, -15.0, 0.7, 0.12);
        lid(c, rgba(k.ink, 0.75), -2.5, -14.8, 0.7, 0.12);
        stroke(c, rgba(k.ink, 0.35), 0.3, [[-4.4, -12.4], [-3.3, -10.8], [-2.2, -12.4]]);
        stroke(c, rgba(k.ink, 0.3), 0.3, [[-6.4, -8], [-4.6, -5.6], [-1.2, -4.8]]);
      },
    }, {
      shapes: [
        [[-0.4, 0], [-0.6, -1.8], [1.0, -3.6], [4.8, -3.8], [8.2, -2.6], [8.6, 0]],
        [[0.4, -1.6], [0.6, -6.8], [1.2, -9.6], [3.0, -10.8], [5.4, -10.6], [6.6, -9.2], [6.8, -5.4], [6.6, -1.6]],
      ],
      ovals: [[1.4, -13.0, 1.95, 2.15, -0.45]],
      limbs: [[[[2.8, -14.6], [4.4, -12.6], [5.6, -10.0], [6.0, -7.0]], 1.0]],
      tint: {
        shapes: [[[-0.7, -13.0], [-0.4, -14.6], [1.2, -15.2], [2.9, -14.6], [3.4, -13.2], [2.2, -13.9], [0.6, -14.0]]],
        limbs: [[[[2.8, -14.6], [4.4, -12.6], [5.6, -10.0], [6.0, -7.0]], 1.0]],
      },
      details(c, k) {
        blob(c, "#b08b9f", [[0.8,-9.3], [2.4,-10.6], [5.6,-10.4], [6.7,-8.1], [4.5,-8.6], [1.4,-7.3]]);
        lid(c, rgba(k.ink, 0.75), 0.6, -13.4, 0.65, -0.45);
        lid(c, rgba(k.ink, 0.75), 2.0, -12.7, 0.65, -0.45);
        stroke(c, rgba(k.light, 0.55), 0.35, [[0.0, -14.6], [1.6, -15.2], [3.0, -14.2]]);
        for (let j = 0; j < 3; j++) stroke(c, rgba(k.ink, 0.35), 0.25, [[4.2 + j * 0.6, -12.6 + j * 1.8], [5.0 + j * 0.6, -12.0 + j * 1.8]]);
        stroke(c, rgba(k.ink, 0.3), 0.3, [[4.8, -9.4], [3.6, -6.6], [1.4, -4.6]]);
      },
      arms: [[[4.1, -9.6], [3.9, -6.1], [1.05, -4.85], [-0.2, -4.65], 1.35, "#b28fa1"]],
    }],
    light: [9.5, -1],
  },
  // Someone lying on their back, hands behind their head, one knee up,
  // watching the rivers turn overhead.
  stargazer: {
    chest: -4,
    layers: [{
      shapes: [
        [[-7.0, -0.2], [-7.2, -2.8], [-5.4, -3.8], [-1.6, -3.6], [0.8, -3.2], [1.4, -0.2]],
        [[0.8, -0.2], [1.0, -2.6], [5.0, -2.2], [9.6, -1.5], [10.0, -0.2]],
        [[-8.6, -4.3], [-8.0, -5.0], [-7.6, -4.2]],
      ],
      ovals: [[-8.8, -2.4, 2.0, 2.0], [10.2, -0.9, 0.8, 0.75], [6.8, -0.4, 0.9, 0.5]],
      limbs: [
        [[[0.8, -2.0], [4.2, -6.4], [6.4, -0.6]], 1.7],
        [[[-6.4, -3.2], [-7.8, -6.0], [-10.4, -3.6]], 1.1],
      ],
      tint: { shapes: [[[-10.7, -1.0], [-10.8, -3.0], [-9.8, -4.3], [-8.6, -4.5], [-9.4, -3.2], [-9.6, -1.4]]] },
      details(c, k) {
        // The sky's light on the face turned up to it, an eye open on it.
        stroke(c, rgba(k.light, 0.75), 0.4, [[-9.8, -4.2], [-8.4, -4.5], [-7.0, -3.4]]);
        c.fillStyle = rgba(k.ink, 0.8);
        c.beginPath();
        c.ellipse(-7.9, -3.3, 0.3, 0.36, 0, 0, tau);
        c.fill();
        stroke(c, rgba(k.ink, 0.35), 0.3, [[0.6, -3.4], [0.9, -0.4]]);
        stroke(c, rgba(k.ink, 0.3), 0.3, [[-5.0, -3.6], [-3.0, -1.6]]);
        stroke(c, rgba(k.ink, 0.3), 0.28, [[3.0, -5.0], [3.8, -3.2]]);
      },
    }],
  },
  // A young woman reading a letter by her candle.
  reader: {
    gesture: { layer: 1, x: -1.3, y: -11.35, swing: 0.09 },
    chest: -9,
    layers: [{
      shapes: [
        crossed,
        [[-3.4, -2.6], [-3.8, -7.2], [-2.8, -11.6], [-0.8, -12.9], [1.2, -12.0], [1.8, -8.6], [1.6, -3.2]],
        [[2.9, -14.5], [3.5, -13.6], [2.7, -13.3]],
      ],
      ovals: [[1.0, -14.7, 2.15, 2.25], [-1.3, -15.8, 1.15, 1.1]],
      tint: {
        shapes: [[[-1.0, -15.4], [-0.6, -16.6], [1.0, -17.0], [2.6, -16.3], [3.1, -15.2], [1.8, -15.8], [0.2, -15.5], [-0.4, -14.4]]],
        ovals: [[-1.3, -15.8, 1.15, 1.1]],
      },
      details(c, k) {
        foldedSkirt(c, "#8197a7", "#c9dbd1");
        blob(c, "#668e9b", [[-3.5,-9.7], [-2.8,-11.8], [-0.8,-12.6], [1.2,-11.4], [2,-9.3], [0.1,-8.9], [-1.7,-8.1], [-3.6,-7.3]]);
        stroke(c, "#ecd9b9", 0.48, [[-3.2,-8.6], [-1.5,-9.6], [0.3,-10.3], [1.6,-10.5]]);
        stroke(c, rgba(k.light, 0.5), 0.3, [[-0.8, -16.6], [0.8, -17.0], [2.4, -16.2]]);
        stroke(c, rgba(k.ink, 0.4), 0.3, [[-1.6, -16.6], [-0.6, -15.0]]);
        spiritProfile(c, 1.0, -14.7, 2.12, 0.25);
        stroke(c, rgba(k.ink, 0.3), 0.3, [[-4.2, -2.4], [-1, -3.4], [2.4, -2.6]]);
      },
    }, {
      arms: [[[-1.3, -11.35], [-0.95, -7.2], [2.2, -8.2], [3.35, -8.65], 1.45, "#70939f"]],
    }],
    accents(c) {
      // The letter, lit through by the candle, and her fingers on its edge.
      c.beginPath();
      curveThrough(c, [[3.0, -11.6], [4.8, -11.4], [6.4, -10.8], [6.3, -8.8], [6.2, -6.9], [4.4, -7.3], [2.8, -7.6], [2.9, -9.6]], { closed: true });
      c.fillStyle = celFill(c, 6.4, -11, 2.8, -7.4, "#fff8e6", "#f6e6c0", "#d8c49a");
      c.fill();
      for (let j = 0; j < 4; j++) {
        const y = -10.4 + j * 0.85;
        stroke(c, rgba("#6a4a3a", 0.55), 0.22, [[3.5, y], [5.8, y + 0.4]]);
      }
      glow(c, 5.4, -9.2, 4, "#ffd08a", 0.35);
      stroke(c, "#ebcebb", 0.43, [[2.77, -8.5], [3.12, -8.74], [3.46, -8.71]]);
    },
  },
  // Someone playing a little clay flute.
  flute: {
    chest: -10,
    layers: [{
      shapes: [
        crossed,
        [[-3.2, -2.6], [-3.6, -7.2], [-2.8, -11.8], [-0.8, -13.1], [1.2, -12.2], [1.6, -8.6], [1.4, -3.2]],
        [[2.7, -15.6], [3.4, -15.0], [2.7, -14.6]],
        [[-0.6, -17.2], [-2.6, -16.0], [-3.4, -13.0], [-3.4, -10.4], [-2.4, -12.4], [-1.2, -14.8]],
      ],
      ovals: [[0.8, -15.2, 2.15, 2.3]],
      tint: {
        shapes: [
          [[-0.6, -17.2], [-2.6, -16.0], [-3.4, -13.0], [-3.4, -10.4], [-2.4, -12.4], [-1.2, -14.8]],
          [[-1.4, -15.6], [-0.8, -17.0], [0.8, -17.5], [2.5, -16.8], [2.9, -15.8], [1.4, -16.2], [-0.2, -15.6], [-0.6, -14.4]],
        ],
      },
      details(c, k) {
        foldedSkirt(c, "#a38a9f", "#e0c3bb");
        blob(c, "#9980a1", [[-3.5,-9.7], [-2.8,-11.8], [-0.8,-12.6], [1.2,-11.4], [2,-9.3], [0.1,-8.9], [-1.7,-8.1], [-3.6,-7.3]]);
        stroke(c, "#ecd9b9", 0.48, [[-3.2,-8.6], [-1.5,-9.6], [0.3,-10.3], [1.6,-10.5]]);
        stroke(c, rgba(k.light, 0.5), 0.3, [[-1.0, -17.2], [0.6, -17.6], [2.2, -16.8]]);
        for (const dx of [0, 0.8]) stroke(c, rgba(k.ink, 0.28), 0.25, [[-1.4 + dx, -16.6], [-2.6 + dx, -14.0], [-2.9 + dx, -11.0]]);
        spiritProfile(c, 0.8, -15.25, 2.03, -0.12);
        stroke(c, rgba(k.ink, 0.3), 0.3, [[-4.2, -2.4], [-1, -3.4], [2.4, -2.6]]);
      },
    }, {
      arms: [
        [[0.75, -11.7], [3.85, -9.1], [5.9, -11.05], [6.45, -11.83], 1.1, "#ad96aa"],
        [[-1.6, -11.55], [0.05, -8.65], [3.55, -11.7], [4.55, -12.91], 1.4, "#9d839e"],
      ],
    }],
    accents(c) {
      stroke(c, "#a8603a", 0.8, [[2.9, -14.0], [5.2, -12.6], [7.6, -11.0]]);
      stroke(c, "#e8a070", 0.25, [[3.2, -14.2], [5.3, -12.9], [7.4, -11.4]]);
      c.fillStyle = "#4a2418";
      for (const u of [0.45, 0.62, 0.8]) {
        c.beginPath();
        c.arc(2.9 + 4.7 * u, -14.0 + 3.0 * u, 0.15, 0, tau);
        c.fill();
      }
      for (const [x, y] of [[4.45, -13.0], [6.3, -11.8]]) {
        stroke(c, "#efd3bd", 0.46, [[x - 0.35, y + 0.4], [x, y - 0.13], [x + 0.33, y]]);
      }
    },
  },
  // Someone asleep on their side under their rebozo, hands under the cheek.
  sleeper: {
    chest: -3,
    layers: [{
      shapes: [
        [[-7.0, 0], [-7.4, -2.2], [-5.6, -4.6], [-2.0, -4.4], [1.6, -3.8], [4.4, -3.6], [6.4, -3.0], [6.6, 0]],
        [[6.0, -3.6], [7.6, -4.4], [8.8, -3.6], [6.6, -2.6]],
      ],
      ovals: [[7.4, -2.4, 1.9, 1.85], [8.6, -0.8, 1.3, 0.75]],
      details(c, k) {
        blob(c, "#789699", [[-7.1,-1.3], [-5.5,-4.5], [-1.6,-4.3], [4.2,-3.3], [5.6,-1.4], [4.2,0], [-6.4,0]]);
        for (const [dy, a] of [[0, 0.75], [0.9, 0.5]]) {
          stroke(c, rgba(k.light, a), 0.42, [[-6.4, -2.6 + dy], [-4.6, -3.8 + dy], [-1.6, -3.4 + dy], [2.4, -3.0 + dy], [5.4, -2.4 + dy]]);
        }
        stroke(c, rgba(k.light, 0.5), 0.3, [[-6.8, -3.0], [-5.4, -4.4], [-2.0, -4.2], [2, -3.6]]);
        lid(c, rgba(k.ink, 0.75), 8.1, -2.2, 0.65, 0.2);
      },
    }],
    light: [11.5, -0.5],
  },
};

// Draws a layer's silhouette, opaque, `grow` wider all round.
function silhouette(c, layer, color, grow = 0) {
  c.fillStyle = color;
  c.strokeStyle = color;
  c.lineCap = "round";
  c.lineJoin = "round";
  const path = new Path2D();
  for (const pts of layer.shapes || []) addShape(path, pts);
  for (const oval of layer.ovals || []) addOval(path, oval);
  c.fill(path);
  if (grow) {
    c.lineWidth = grow * 2;
    c.stroke(path);
  }
  for (const [pts, width] of layer.limbs || []) {
    c.lineWidth = width + grow * 2;
    c.beginPath();
    curveThrough(c, pts);
    c.stroke();
  }
}

// Fills a group of shapes, ovals and limbs with one color.
function fillGroup(c, group, color) {
  silhouette(c, group, color);
}

// One layer of a resting soul: the silhouette, then the spirit's own light
// laid into it, the night on its far side, the candle on its near side.
function paintLayer(c, layer, top, [lx, ly]) {
  const k = REST_TONE;
  silhouette(c, layer, "#ffffff");
  c.globalCompositeOperation = "source-in";
  const dim = layer.dim ? 0.8 : 1;
  const body = c.createLinearGradient(0, top, 0, 0);
  body.addColorStop(0, rgba(k.light, 0.95 * dim));
  body.addColorStop(0.5, rgba(k.base, 0.86 * dim));
  body.addColorStop(1, rgba(k.shade, 0.72 * dim));
  c.fillStyle = body;
  c.fillRect(-20, top - 4, 40, -top + 6);
  c.globalCompositeOperation = "source-atop";
  const side = lx >= 0 ? 1 : -1;
  const back = c.createLinearGradient(-side * 9, 0, side * 2, 0);
  back.addColorStop(0, rgba(k.shade, 0.55));
  back.addColorStop(1, rgba(k.shade, 0));
  c.fillStyle = back;
  c.fillRect(-20, top - 4, 40, -top + 6);
  const reach = Math.hypot(lx, ly - top * 0.5) + 8;
  const warm = c.createRadialGradient(lx, ly, 0, lx, ly, reach);
  warm.addColorStop(0, "rgba(255,206,140,0.9)");
  warm.addColorStop(0.55, "rgba(255,192,122,0.42)");
  warm.addColorStop(1, "rgba(255,180,110,0)");
  c.fillStyle = warm;
  c.fillRect(-20, top - 4, 40, -top + 6);
  // Hair, a shade darker, so a face reads as a face.
  if (layer.tint) fillGroup(c, layer.tint, rgba(k.ink, 0.6));
  layer.details?.(c, k);
  c.globalCompositeOperation = "source-over";
  for (const arm of layer.arms ?? []) spiritArm(c, ...arm);
}

// Cloth pools over the near knee and turns into shadow under the far one.
function foldedSkirt(c, dye, edge) {
  blob(c, dye, [[-5.9, -1], [-5.5, -2.7], [-3.7, -4], [-0.8, -4.4], [1.4, -4.2], [0, -3.5], [-2, -2.8], [-3.6, -1.1]]);
  blob(c, "rgba(75,61,96,0.32)", [[-2.3, -0.7], [-0.9, -2.6], [1.1, -3.7], [3.2, -3.7], [4.9, -2.7], [2.9, -2.9], [1.2, -1.7], [0.5, -0.6]]);
  stroke(c, edge, 0.44, [[-5.2, -2.6], [-3.7, -3.5], [-2, -3.9]]);
}

// A resting soul baked once: its layers composited back to front with a
// hairline of night between them, faded into mist where it sits.
const REST_SCALE = 1.4;
const BOX = { w: 34, h: 26, x: 17, y: 23 };
function restingSprite(spot, res, moving) {
  const pose = POSES[spot.kind];
  const local = [(spot.candle - spot.x) * spot.dir / REST_SCALE, 0.4];
  const light = pose.light ?? local;
  const top = -19;
  const frame = (c) => {
    c.translate(BOX.x, BOX.y);
    c.scale(spot.dir, 1);
  };
  return surface(BOX.w, BOX.h, (o) => {
    frame(o);
    pose.layers.forEach((layer, n) => {
      if ((n >= (pose.gesture?.layer ?? Infinity)) !== moving) return;
      const sprite = surface(BOX.w, BOX.h, (c) => {
        frame(c);
        paintLayer(c, layer, top, light);
      }, res);
      if (n) {
        o.save();
        o.globalCompositeOperation = "destination-out";
        silhouette(o, layer, "rgba(0,0,0,0.75)", 0.2);
        o.restore();
      }
      o.save();
      o.setTransform(1, 0, 0, 1, 0, 0);
      o.drawImage(sprite, 0, 0);
      o.restore();
    });
    // They thin into mist where they meet the ground.
    o.globalCompositeOperation = "destination-out";
    const fade = o.createLinearGradient(0, -3.6, 0, 0.8);
    fade.addColorStop(0, "rgba(0,0,0,0)");
    fade.addColorStop(1, "rgba(0,0,0,0.92)");
    o.fillStyle = fade;
    o.fillRect(-BOX.x, -3.6, BOX.w, 5);
    o.globalCompositeOperation = "source-over";
    if (!moving) glow(o, 0, -0.9, 9, REST_TONE.light, 0.18, 1.4);
    if ((spot.kind === "reader") === moving) pose.accents?.(o, REST_TONE);
  }, res);
}

export function makeRestingSouls(res) {
  return RESTING.map(spot => ({
    body: restingSprite(spot, res * REST_SCALE, false),
    gesture: POSES[spot.kind].gesture ? restingSprite(spot, res * REST_SCALE, true) : null,
  }));
}

export function drawRestingSoul(ctx, spot, sprite, x, water, phase) {
  const bob = Math.sin(phase) * 0.72 + Math.sin(phase * 0.6) * 0.22;
  const pose = POSES[spot.kind];
  const draw = () => {
    ctx.rotate(Math.sin(phase * 0.66) * 0.034);
    ctx.scale(REST_SCALE, REST_SCALE * (1 + Math.sin(phase * 0.91) * 0.014));
    ctx.drawImage(sprite.body, -BOX.x, -BOX.y, BOX.w, BOX.h);
    if (sprite.gesture) {
      const { x: px, y: py, swing } = pose.gesture;
      ctx.translate(px * spot.dir, py);
      ctx.rotate(spot.dir * swing * Math.sin(phase * 0.85));
      ctx.drawImage(sprite.gesture, -BOX.x - px * spot.dir, -BOX.y - py, BOX.w, BOX.h);
    }
  };
  ctx.save();
  ctx.translate(x, water + bob);
  ctx.save();
  ctx.scale(1, -0.23);
  ctx.globalAlpha *= 0.2;
  draw();
  ctx.restore();
  draw();
  ctx.restore();
  stroke(ctx, "rgba(207,221,252,0.44)", 0.48, [[x - 13, water + 0.8], [x - 6, water + 1.4 + bob * 0.4], [x - 1, water + 0.6]]);
  return water + bob + pose.chest * REST_SCALE;
}

// The families drift past these lights along the bank.
export function paintShoreCandles(ctx) {
  // Their candles, each on a little clay dish, and the warm pool around it.
  const done = new Set();
  for (const { candle: cx, y, h } of RESTING) {
    if (done.has(cx)) continue;
    done.add(cx);
    const base = y + 1.2;
    glow(ctx, cx, base, 9, "#ffb860", 0.28, 2.6);
    ctx.fillStyle = "#5a3a2a";
    ctx.beginPath();
    ctx.ellipse(cx, base, 2.2, 0.75, 0, 0, tau);
    ctx.fill();
    ctx.fillStyle = celFill(ctx, cx + 1, base - h, cx - 1, base, "#fffaf0", "#f4ead8", "#c9bca2");
    ctx.beginPath();
    ctx.moveTo(cx - 0.9, base - 0.2);
    ctx.lineTo(cx - 0.9, base - h + 0.3);
    ctx.quadraticCurveTo(cx, base - h - 0.2, cx + 0.9, base - h + 0.3);
    ctx.lineTo(cx + 0.9, base - 0.2);
    ctx.closePath();
    ctx.fill();
    // A drip down its side.
    ctx.strokeStyle = "#fffaf0";
    ctx.lineWidth = 0.35;
    ctx.beginPath();
    ctx.moveTo(cx + 0.55, base - h + 0.4);
    ctx.lineTo(cx + 0.55, base - h + 1.6);
    ctx.stroke();
    ctx.strokeStyle = "#2a1a1a";
    ctx.lineWidth = 0.3;
    ctx.beginPath();
    ctx.moveTo(cx, base - h);
    ctx.lineTo(cx, base - h - 0.8);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// Pancuecuetlacayan: the dead blown like flags

const WIND_LOOKS = [
  // A woman in a long skirt, her hair streaming.
  { light: "#f6f1ff", base: "#d9c9fb", ink: "#4a3c6a", sash: "#b23a2e", size: 1.35, skirt: true },
  // A man in white cotton, his sash streaming.
  { light: "#f4faf8", base: "#c9e0db", ink: "#2e4a48", sash: "#3ba39a", size: 1.35, skirt: false },
  // A child in a little dress.
  { light: "#fffaf0", base: "#eadcc4", ink: "#5a4a3a", sash: "#e8b04a", size: 1.05, skirt: true },
];

// A soul hanging on to the line with both hands while the wind swings the
// rest of them out sideways like a flag, a ripple running down them. Drawn
// hanging straight down in its own frame (hands at 0, +y toward the feet),
// then swung out by the wind.
export function drawWindSoul(ctx, x, top, t, i) {
  const look = WIND_LOOKS[i % WIND_LOOKS.length];
  const gust = 0.5 + 0.5 * Math.sin(t * 0.7 + i * 0.9);
  const swing = 0.55 + gust * 0.45;
  const strength = 0.6 + gust * 0.6;
  const cs = Math.cos(swing), sn = Math.sin(swing), z = look.size;
  // Local to world: the ripple runs from the hands to the feet, more the
  // further from the hands, and cloth `loose` ripples more.
  const P = ([lx, ly], loose = 1) => {
    const ripple = Math.sin(t * 7.5 + i * 1.3 - ly * 0.55) * (0.05 + ly * 0.045) * strength * loose;
    const rx = (lx + ripple) * z, ry = ly * z;
    return [x + rx * cs + ry * sn, top - rx * sn + ry * cs];
  };
  const shape = (pts, loose) => {
    ctx.beginPath();
    curveThrough(ctx, pts.map((q) => P(q, loose)), { closed: true });
  };
  const line = (pts, color, width, loose) => stroke(ctx, color, width * z, pts.map((q) => P(q, loose)));
  const flutter = Math.sin(t * 9 + i * 2.1) * 0.6 * strength;
  const [mx, my] = P([1, 8]);
  glow(ctx, mx, my, 11 * z, look.light, 0.22, 9 * z);
  const [fx, fy] = P([0, 0]), [ex, ey] = P([0, 15.5]);
  const body = ctx.createLinearGradient(fx, fy, ex, ey);
  body.addColorStop(0, rgba(look.light, 0.96));
  body.addColorStop(0.5, rgba(look.base, 0.9));
  body.addColorStop(1, rgba(look.base, 0.55));
  // Whatever streams straight out downwind from a point on them, whichever
  // way the body has swung: a ribbon `len` long, snapping as it goes.
  const streamer = (from, len, w0, w1, droop, phase, fill) => {
    const mid = [];
    for (let k = 0; k <= 10; k++) {
      const u = k / 10;
      const snapY = Math.sin(t * 8 + i * 1.7 + phase - u * 5) * u * 1.3 * strength;
      mid.push([from[0] + u * len * z, from[1] + (u * u * droop + snapY) * z, lerp(w0, w1, u) * z]);
    }
    ctx.fillStyle = fill;
    ctx.beginPath();
    curveThrough(ctx, mid.map(([px, py, w]) => [px, py - w]));
    curveThrough(ctx, [...mid].reverse().map(([px, py, w]) => [px, py + w]), { move: false });
    ctx.closePath();
    ctx.fill();
    return mid;
  };
  // The sash from the waist, out with the wind.
  streamer(P([1.3, 9.0]), 11, 0.5, 0.12, 2.6, 0, rgba(look.sash, 0.88));
  // Long hair streaming downwind from the head.
  if (look.skirt && i % 3 === 0) {
    const hair = streamer(P([0.8, 2.4]), 7.5, 1.1, 0.15, 1.4, 1.2, rgba(look.base, 0.94));
    stroke(ctx, rgba(look.ink, 0.28), 0.2, hair.slice(1, 9).map(([px, py]) => [px, py - 0.2]));
  }
  // The body: a long skirt flaring out with the wind, or shirt and trousers.
  ctx.fillStyle = body;
  if (look.skirt) {
    const hem = i % 3 === 0 ? 15.4 : 12.4;
    shape([
      [-1.9, 4.4], [-1.7, 6.6], [-1.3, 8.8], [-1.8, 10.6], [-2.4, hem - 2.4], [-2.6, hem], [-1.0, hem - 0.4 + flutter * 0.3],
      [0.6, hem + 0.4], [2.2, hem - 0.2 - flutter * 0.3], [3.8, hem + 0.6 + flutter], [3.2, hem - 2.4], [2.0, 10.6], [1.3, 8.8],
      [1.7, 6.6], [1.9, 4.4], [0, 4.0],
    ], 1.2);
    ctx.fill();
    line([[-2.2, hem - 1.3], [0.6, hem - 0.9], [3.2, hem - 0.6]], rgba("#d24f7a", 0.6), 0.32, 1.2);
    line([[-2.0, hem - 2.1], [0.6, hem - 1.7], [3.0, hem - 1.4]], rgba("#3ba39a", 0.5), 0.26, 1.2);
  } else {
    shape([[-1.9, 4.4], [-1.8, 7.0], [-1.6, 9.6], [1.6, 9.6], [1.8, 7.0], [1.9, 4.4], [0, 4.0]]);
    ctx.fill();
    shape([[-1.6, 9.2], [-1.7, 12.4], [-1.6, 15.4], [-0.3, 15.5 + flutter * 0.3], [-0.1, 12.2], [0.1, 9.6]], 1.2);
    ctx.fill();
    shape([[0.1, 9.6], [0.4, 12.2], [0.9, 15.2 + flutter * 0.4], [2.2, 15.0], [1.8, 12.2], [1.6, 9.2]], 1.2);
    ctx.fill();
    line([[-1.2, 5.0], [0, 6.4], [1.2, 5.0]], rgba(look.ink, 0.35), 0.24);
  }
  // The sleeves and shoulder yoke stay taut while the hem and sash snap out.
  shape([[-2.1,4.4], [-1,4.1], [0,4.8], [1.1,4.1], [2.2,4.5], [2.5,6.2], [1.3,6], [0,7.1], [-1.4,6.1], [-2.6,6.3]]);
  ctx.fillStyle = rgba(look.sash, 0.76);
  ctx.fill();
  line([[-1.6,5.2], [0,6.3], [1.5,5.2]], look.light, 0.45);
  // The sash knotted at the waist.
  line([[-1.4, 9.0], [0, 9.3], [1.5, 9.0]], rgba(look.sash, 0.95), 0.6);
  // Both arms up to the line.
  for (const side of [-1, 1]) line([[side * 0.7, 0.2], [side * 1.25, 2.4], [side * 1.8, 4.7]], look.light, 0.85);
  line([[-1.25, 2.4], [-1.8, 4.7]], rgba(look.ink, 0.25), 0.22);
  // The head between the arms, eyes shut against the wind.
  const [hx, hy] = P([0, 3.0]);
  const hr = 1.6 * z;
  ctx.fillStyle = celFill(ctx, hx - hr, hy - hr, hx + hr, hy + hr, look.light, rgba(look.light, 0.97), rgba(look.base, 0.97));
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, tau);
  ctx.fill();
  shape([[-1.5, 2.6], [-1.2, 1.6], [0, 1.3], [1.3, 1.6], [2.4, 2.2], [1.4, 2.4], [0.4, 2.0], [-0.8, 2.2]], 1.2);
  ctx.fillStyle = rgba(look.ink, 0.35);
  ctx.fill();
  for (const dx of [-0.6, 0.6]) {
    const [ix, iy] = P([dx, 3.25]);
    lid(ctx, rgba(look.ink, 0.85), ix, iy, 0.6 * z, -swing);
  }
  // Both fists closed on the line.
  ctx.fillStyle = look.light;
  for (const dx of [-0.7, 0.7]) {
    const [px, py] = P([dx, 0]);
    ctx.beginPath();
    ctx.ellipse(px, py, 0.65 * z, 0.72 * z, 0, 0, tau);
    ctx.fill();
  }
  ctx.strokeStyle = rgba(look.ink, 0.5);
  ctx.lineWidth = 0.2;
  for (const dx of [-0.7, 0.7]) {
    const [px, py] = P([dx, 0]);
    ctx.beginPath();
    ctx.moveTo(px - 0.3 * z, py - 0.1);
    ctx.lineTo(px + 0.3 * z, py - 0.1);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// Temiminaloyan: the ranks share the drummer's shell mask and feather colors.
const BONE = "#f9e5c0", INK = "#241725", GOLD = "#edb65f";

function mask(ctx, x, y, r, band) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, r);
  blob(ctx, "#95776d", [[-1, -0.6], [0, -1], [1, -0.6], [0.96, 0.32], [0.6, 0.52], [0.47, 0.95], [-0.48, 0.95], [-0.62, 0.51], [-0.97, 0.32]]);
  blob(ctx, BONE, [[-0.98, -0.6], [-0.25, -0.9], [0.86, -0.6], [0.76, 0.22], [0.42, 0.53], [0.38, 0.79], [-0.49, 0.79], [-0.64, 0.41], [-0.94, 0.2]]);
  for (const side of [-1, 1]) {
    disc(ctx, INK, side * 0.45, -0.08, 0.34, 0.24, -side * 0.24);
    disc(ctx, "#ffb24e", side * 0.43, -0.06, 0.085);
    disc(ctx, GOLD, side * 1.03, 0.39, 0.17, 0.22);
  }
  blob(ctx, INK, [[0, 0.09], [-0.16, 0.38], [0.16, 0.38]]);
  stroke(ctx, "#795154", 0.1, [[-0.36, 0.58], [0, 0.65], [0.35, 0.57]]);
  stroke(ctx, band, 0.29, [[-0.96, -0.53], [0, -0.69], [0.91, -0.55]]);
  ctx.restore();
}

function plume(ctx, x, y, length, width, angle, color) {
  leaf(ctx, color, x, y, length, width, angle);
  const dx = Math.cos(angle), dy = Math.sin(angle);
  stroke(ctx, GOLD, width * 0.21, [[x, y], [x + dx * length * 0.77, y + dy * length * 0.77]]);
}

// Shape each segment separately so the joint bends without curving the bones.
// The bracer follows the forearm all the way to the grip.
function warriorArm(ctx, shoulder, elbow, wrist, width, wrap) {
  const [sx, sy] = shoulder, [ex, ey] = elbow, [wx, wy] = wrist;
  const midX = lerp(sx, ex, 0.45), midY = lerp(sy, ey, 0.45);
  taper(ctx, "#61454c", sx, sy, midX, midY, ex, ey, width * 1.2, width * 0.72);
  taper(ctx, "#d4ac87", sx, sy, midX - 0.2, midY, ex - 0.15, ey, width * 0.8, width * 0.45);
  disc(ctx, "#b68b73", ex, ey, width * 0.4);
  const cuffX = lerp(ex, wx, 0.33), cuffY = lerp(ey, wy, 0.33);
  taper(ctx, BONE, ex, ey, cuffX, cuffY, wx, wy, width * 0.68, width * 0.53);
  taper(ctx, wrap, cuffX, cuffY, lerp(ex, wx, 0.65), lerp(ey, wy, 0.65), wx, wy, width, width * 0.69);
  stroke(ctx, GOLD, width * 0.22, [[lerp(ex, wx, 0.7), lerp(ey, wy, 0.7)], [wx, wy]]);
  disc(ctx, "#e4bf99", wx, wy, width * 0.45);
}

const archerBodies = new Map();
const ARCHER_FRAME = { x: 13, y: 31, w: 26, h: 32 };
const ARCHER_DRESS = [
  { mantle: "#326a70", edge: "#7ac6b5", crest: "#358d83", quills: 5, spread: 0.32, lean: -0.38 },
  { mantle: "#843e46", edge: "#eba67b", crest: "#ae5345", quills: 3, spread: 0.34, lean: 0.16 },
  { mantle: "#885e3c", edge: "#e6c981", crest: "#c28c48", quills: 7, spread: 0.31, lean: 0 },
];

function archerBody(kneel, rank, res) {
  const key = [kneel, rank, res].join("/");
  if (archerBodies.has(key)) return archerBodies.get(key);
  const dress = ARCHER_DRESS[rank];
  const frame = ARCHER_FRAME;
  const sprite = surface(frame.w, frame.h, (c) => {
    c.translate(frame.x, frame.y);
    const hip = kneel ? -4 : -7, neck = hip - 6, head = neck - 2.6;
    // Reed shafts fan above the left shoulder. Their red flights distinguish
    // the quiver from the broader, overlapping feathers of the crest.
    for (let j = 0; j < 3; j++) {
      const x = -8.8 + j * 1.4, y = neck - 5 + j * 0.4;
      stroke(c, "#e1b787", 0.42, [[-4.5 + j * 0.45, neck + 1], [x, y]]);
      leaf(c, j === 1 ? "#fae2ae" : "#eb795a", x + 0.9, y + 1.5, 2.9, 0.92, -2.12);
    }
    stroke(c, "#542e31", 3, [[-5.1, neck - 1.3], [-2.5, hip]]);
    stroke(c, GOLD, 0.55, [[-6.4, neck - 0.6], [-4, neck - 2]]);

    // One knee takes the weight in the low rank. The standing rank braces
    // on a straight back leg and a turned-out front foot.
    for (const side of [-1, 1]) {
      const folded = kneel && side < 0;
      const knee = [side * (kneel ? 3.7 : 2.6), folded ? -0.95 : -3.3];
      const ankle = [side * (folded ? 5.9 : 3.55), -0.68];
      stroke(c, "#513741", 2.35, [[side * 1.2, hip], knee]);
      stroke(c, "#b48368", 1.6, [knee, ankle]);
      stroke(c, dress.mantle, 1.75, [[lerp(knee[0], ankle[0], 0.38), lerp(knee[1], ankle[1], 0.38)], ankle]);
      disc(c, "#593c36", ankle[0] + side * 0.35, -0.48, 1.55, 0.52);
    }
    blob(c, "#492c3b", [[-4.8, neck], [0, neck - 0.8], [4.2, neck], [4.7, hip - 0.5], [6, hip + 2], [2.9, hip + 1], [0, hip - 1], [-5.5, hip + 1.8]]);
    blob(c, dress.mantle, [[-4.6, neck], [-1.5, neck - 1.1], [3.8, neck - 0.3], [4.9, neck + 2.1], [2, neck + 4.3], [1.8, hip], [-2.1, hip], [-2.2, neck + 3.7], [-4.9, neck + 2.1]]);
    // A diagonal quiver strap crosses the padded vest. Scalloped feathers
    // on the bow shoulder break up the silhouette even at mesa distance.
    stroke(c, "#442e32", 1.25, [[-3.1, neck - 0.2], [-0.6, neck + 3], [1.6, hip]]);
    for (let j = 0; j < 3; j++) leaf(c, j === 1 ? dress.edge : dress.crest, 2.3 + j * 0.68, neck + j * 0.3, 3.1, 1.35, 0.9 - j * 0.25);
    disc(c, GOLD, -1.1, neck + 2.5, 0.9);
    disc(c, "#59b7b1", -1.1, neck + 2.4, 0.53);
    blob(c, dress.edge, [[-1.75, hip - 0.75], [1.8, hip - 0.75], [1.55, hip + 2.6], [0.15, hip + 3.35], [-1.45, hip + 2.6]]);
    stroke(c, dress.mantle, 0.65, [[-1.25, hip + 1.25], [0, hip + 2.1], [1.28, hip + 1.25]]);
    stroke(c, "#deb46e", 0.86, [[-2.2, hip - 0.55], [0, hip - 0.3], [2.2, hip - 0.6]]);

    for (let j = 0; j < dress.quills; j++) {
      const offset = j - (dress.quills - 1) / 2;
      const angle = -Math.PI / 2 + dress.lean + offset * dress.spread;
      const length = (rank === 1 ? 8.2 : 6.6) - Math.abs(offset) * 0.58;
      plume(c, offset * 0.58, head - 1.25, length, 1.65, angle, j % 2 ? dress.crest : dress.edge);
    }
    mask(c, 0, head, 2.4, dress.mantle);
    stroke(c, dress.edge, 0.52, [[-2.35, head - 0.96], [-0.25, head - 1.75], [2.15, head - 1.2]]);
    disc(c, "#61c4bb", 0, head - 1.7, 0.57);
  }, res);
  archerBodies.set(key, sprite);
  return sprite;
}

// The arrow and the bow hand occupy this same point at release.
export const bowHeight = (kneel) => (kneel ? -11 : -14);
export function drawArcher(ctx, x, y, { lift = 0, draw = 0, recoil = 0, kneel = false, i = 0, size = 1.2 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  const sprite = archerBody(kneel, i % 3, ctx.canvas.res > 2 ? 4 : 3);
  const frame = ARCHER_FRAME;
  ctx.drawImage(sprite, -frame.x, -frame.y, frame.w, frame.h);
  const shoulder = bowHeight(kneel) + 1;
  const grip = [lerp(3.4, 0, lift), shoulder + lerp(4.4, -1, lift)];
  const hand = [lerp(-2.8, -0.6 - draw * 1.1 - recoil * 1.5, lift), shoulder + lerp(3.6, -1.2 - draw, lift)];
  warriorArm(ctx, [-3.6, shoulder], [-4.6 - draw, shoulder + 2.7 - 3 * draw], hand, 1.65, "#703a36");
  warriorArm(ctx, [3.6, shoulder], [4, shoulder + 2.8 - lift], grip, 1.8, "#356d71");
  const [gx, gy] = grip;
  const bend = 1.55 + 1.35 * draw;
  // Cant the raised bow across the chest so the mask stays visible above it.
  const top = [gx - bend - lerp(1.7, 4.6, lift), gy - lerp(6.85, 4.9, lift)];
  const foot = [gx - bend + lerp(2.6, 5.3, lift), gy + lerp(6.65, 5.4, lift)];
  const stave = [top, [gx - lerp(0.4, 2.55, lift), gy - 2.5], grip, [gx + lerp(0.9, 2.6, lift), gy + 2.8], foot];
  stroke(ctx, "#41212a", 0.92, stave);
  stroke(ctx, GOLD, 0.35, stave);
  ctx.beginPath();
  ctx.moveTo(...top);
  ctx.lineTo(...(draw > 0 ? hand : [gx - bend, gy]));
  ctx.lineTo(...foot);
  ctx.strokeStyle = "#f4d2a7";
  ctx.lineWidth = 0.27;
  ctx.stroke();
  disc(ctx, "#dfb898", gx, gy, 0.83);
  if (draw > 0.1) {
    stroke(ctx, BONE, 0.52, [hand, grip]);
    disc(ctx, INK, gx, gy - 0.3, 0.55, 0.8);
  }
  if (recoil > 0.1) glow(ctx, gx, gy, 3, GOLD, recoil * 0.8);
  ctx.restore();
}

export function drawDrummer(ctx, x, drumTop, t, warn) {
  ctx.save();
  ctx.translate(x, drumTop);
  ctx.scale(1.28, 1.28);
  const beat = warn === null ? 0 : warn * 3.5 + warn * warn;
  const dip = warn === null ? 0.38 * Math.sin(t * 1.5) : 1.1 * Math.cos(beat * tau) ** 6;
  const neck = -20 + dip, head = neck - 3.8;
  // Long mantle and a collar of overlapping feathers, seen above the drum.
  blob(ctx, "#502030", [[-6, neck], [0, neck - 1], [6, neck], [8, -10], [9.6, -1], [4, -3], [0, -0.3], [-4, -3], [-9, -1], [-7, -11]]);
  blob(ctx, "#a74337", [[-5, neck], [5, neck], [4, -8], [3, -1], [-3, -1], [-4, -8]]);
  // Two shadowed folds part around a woven apron with a stepped gold border.
  for (const side of [-1, 1]) {
    blob(ctx, "#713042", [[side * 5, neck + 2], [side * 4.2, -9], [side * 7.6, -1.9], [side * 4.1, -3.5], [side * 2, -10]]);
    stroke(ctx, "#d98a5a", 0.55, [[side * 5.2, neck + 4], [side * 5, -9.4], [side * 7.5, -3.1]]);
  }
  blob(ctx, "#315b63", [[-2.3, -9.2], [2.4, -9.2], [2, -2.3], [0, -1], [-1.9, -2.4]]);
  stroke(ctx, GOLD, 1, [[-3.6, -9.3], [0, -8.7], [3.6, -9.3]]);
  stroke(ctx, "#c8dbb4", 0.52, [[-1.3, -6], [0, -4.7], [1.3, -6], [0, -7.3], [-1.3, -6]]);
  for (let j = -4; j <= 4; j++) {
    const angle = Math.PI / 2 - j * 0.16;
    plume(ctx, j * 1.35, neck + Math.abs(j) * 0.3, 7 - Math.abs(j) * 0.45, 1.55, angle, j % 2 ? "#275e65" : "#46a195");
  }
  stroke(ctx, GOLD, 0.8, [[-5.7, neck + 1], [0, neck + 5.2], [5.7, neck + 1]]);
  disc(ctx, GOLD, 0, neck + 5.3, 1.7);
  disc(ctx, "#66d9c5", 0, neck + 5.1, 1.1);
  // A tall fan with dark outer quills, turquoise vanes and amber shafts.
  for (let j = -4; j <= 4; j++) {
    const angle = -Math.PI / 2 + j * 0.21 + Math.sin(t * 2 + j * 0.3) * 0.024;
    plume(ctx, j * 0.63, head - 2.4, 11.8 - Math.abs(j) * 0.95, 1.65, angle, j % 2 ? "#20545e" : "#49a79a");
  }
  for (let j = -2; j <= 2; j++) plume(ctx, j * 1.05, head - 2.3, 5.7, 1.2, -Math.PI / 2 + j * 0.32, j % 2 ? "#ce5e41" : GOLD);
  mask(ctx, 0, head, 3.6, "#712c38");
  for (const side of [-1, 1]) {
    const swing = warn === null ? 0.48 : (1 - Math.cos(beat * tau + (side < 0 ? Math.PI : 0))) * 0.5;
    const lift = ease(swing);
    // Both elbows hang just outside the ribs. The forearm and mallet
    // rotate toward the viewer over the drum, shortening in projection.
    const shoulder = [side * 4.9, neck + 1.65];
    const elbow = [side * (7.4 + 0.55 * lift), neck + 7.35 - lift * 0.85];
    const tilt = lerp(0.65, -1.02, lift);
    const hand = [side * (4.9 + 1.1 * lift), elbow[1] + 5.8 * Math.sin(tilt) + 1.3 * Math.cos(tilt)];
    const pitch = lerp(0.92, -1.24, lift);
    const tip = [hand[0] - side * 2.7 * Math.cos(pitch), hand[1] + 6.9 * Math.sin(pitch) + 1.25 * Math.cos(pitch)];
    warriorArm(ctx, shoulder, elbow, hand, 2.7, "#416d6a");
    const butt = [lerp(hand[0], tip[0], -0.23), lerp(hand[1], tip[1], -0.23)];
    stroke(ctx, "#6b3c32", 1.35, [butt, tip]);
    stroke(ctx, GOLD, 0.45, [butt, tip]);
    disc(ctx, "#332332", ...tip, 1.55);
    disc(ctx, "#efb374", tip[0] - 0.3, tip[1] - 0.45, 1.05, 0.7);
    disc(ctx, BONE, ...hand, 1.18, 0.83, side * -0.35);
    if (warn !== null && swing < 0.12) glow(ctx, tip[0], 0.6, 5, GOLD, (1 - swing / 0.12) * 0.8, 1.7);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Apanohuayan: three travelers carried by the current.
function shawledTraveler(c) {
  const cloth = celFill(c, 2, -18, -5, -7, "#dcdfd7", "#91aaa9", "#596f87");
  // The hood opens around the cheek and falls into a long folded rebozo.
  blob(c, cloth, [[2.6,-18], [1,-19.7], [-1.9,-19.5], [-3.6,-17.2], [-4.1,-12.8], [-5.4,-7.9], [-3.3,-8.5], [0.8,-10.8], [2.3,-13.4]]);
  spiritProfile(c, 0.9, -16.4, 2.45, 0.13, true);
  blob(c, cloth, [[2.9,-18.1], [1,-19.6], [-1.7,-19.1], [-3,-16.6], [-3.7,-12.4], [-5.1,-8], [-2.6,-9.2], [0,-12.3], [-0.9,-15.6], [0.3,-17.6]]);
  stroke(c, "#dbe6d4", 0.4, [[2.5,-18.4], [0.1,-17.9], [-1.3,-15.4], [-0.5,-12.5], [-3.4,-9.1]]);
  stroke(c, "#697f89", 0.44, [[-1.7,-18], [-2.9,-15.3], [-3.3,-12.1], [-4.2,-9.5]]);
  spiritArm(c, [1.5,-13.3], [3.45,-10], [2.8,-8.35], [2.2,-8.6], 1.17, "#96a7a5", true);
  spiritArm(c, [-1.6,-13], [-1.6,-9.05], [1.05,-8.6], [2.35,-9.05], 1.48, "#84999f", true);
  stroke(c, "#799780", 0.37, [[2,-8.6], [2.75,-10.25], [3.6,-11.7]]);
  leaf(c, "#749c91", 2.75, -10.25, 1.45, 0.49, -2.35);
  marigoldBloom(c, 3.65, -11.8, 1.13, "#f6b35b");
}

function candleTraveler(c) {
  blob(c, "#808a9c", [[-2.9,-14], [-1.25,-15.15], [1.6,-14.7], [3.3,-12.1], [2.4,-9.1], [-0.2,-10.2], [-3.7,-8.25]]);
  stroke(c, "#d8bf98", 0.55, [[-3.5,-9.35], [-1.45,-10.55], [0.1,-11.25]]);
  blob(c, "#b87979", [[-1.9,-14.6], [0,-14], [2.2,-14.5], [1.2,-13], [-0.3,-11.9], [-0.45,-13.1]]);
  spiritProfile(c, 0.45, -16.7, 2.5, -0.05, true);
  stroke(c, "#828487", 0.43, [[1.5,-15.72], [2.2,-15.9], [2.87,-15.6]]);
  const palm = celFill(c, 1,-21, -2,-18, "#efe1b4", "#c7b892", "#8d8f87");
  blob(c, palm, [[-2.6,-18.7], [-2.4,-20.7], [-1.35,-21.9], [0.3,-21.4], [1.85,-21.6], [2.45,-19.2], [2.3,-18.4]]);
  stroke(c, "#6c777e", 0.63, [[-2.4,-19.25], [-0.2,-18.93], [2.3,-19.1]]);
  disc(c, palm, 0.05,-18.62,4.85,0.78,-0.075);
  stroke(c, "#e5d5ac", 0.35, [[-4.4,-18.6], [-2.45,-18.95], [1,-19.21], [4.4,-19.08]]);
  spiritArm(c, [1.8,-13.15], [4.25,-10.35], [4.45,-12.4], [4.02,-12.98], 1.35, "#a3adae", true);
  spiritArm(c, [-1.8,-13.2], [-1.2,-9], [2.56,-10.18], [3.7,-10.7], 1.54, "#8794a3", true);
  disc(c, "#986b56", 3.75,-10.85,1.52,0.48);
  blob(c, "#f4e6c3", [[3.18,-11.1], [3.18,-13.6], [3.7,-13.45], [4.23,-13.6], [4.22,-11.1]]);
  glow(c, 3.68,-14.4,3.15,"#ffd18a",0.34);
  flame(c, 3.68,-13.53,1.75,0.65);
}

function childTraveler(c) {
  // A box-cut huipil with a woven yoke and short open sleeves.
  blob(c, "#ad94a1", [[-3,-12.1], [-1.2,-13], [1.6,-12.7], [3.4,-11.2], [3.8,-8.7], [2.15,-8.4], [2,-6.7], [-2.6,-6.6], [-2.65,-8.65], [-4,-8.9]]);
  stroke(c, "#e0c8aa", 0.65, [[-2.65,-11.45], [-0.3,-10.8], [1.75,-11.4]]);
  for (const [x,y] of [[-2.1,-10.25], [-1.05,-9.9], [0.05,-9.75]]) disc(c, "#e1c8b0", x,y,0.26,0.36,-0.35);
  spiritProfile(c, 0.35,-15.0,2.35,0.21,true);
  blob(c, "#6f7c90", [[-2,-14.25], [-2.2,-16.4], [-0.85,-17.6], [1.1,-17.5], [2.3,-16.5], [2.42,-15.8], [1,-16.05], [-0.15,-15.9], [-1.15,-14.4]]);
  for (const [x,y] of [[-2.05,-15.2], [-2.5,-14.35], [-2.9,-13.52], [-3.55,-12.86]]) disc(c, "#788699", x,y,0.66,0.85,0.48);
  leaf(c, "#cd939d", -3.8,-12.45,1.75,0.6,2.74);
  leaf(c, "#d2aaaa", -3.8,-12.45,1.5,0.47,1.85);
  spiritArm(c, [1.65,-11.7], [3.6,-9.05], [3.7,-10.4], [3.35,-10.75], 1.0, "#b8a2ad", true);
  spiritArm(c, [-1.65,-11.55], [-1.3,-8.55], [1.4,-9.15], [2.7,-9.9], 1.22, "#af94a4", true);
  // A small clay bird nestled between the hands.
  blob(c, "#d4a17d", [[0.8,-10.85], [2.35,-10.6], [3.15,-11.45], [3.95,-11.6], [4.45,-11.2], [3.95,-10.95], [3.65,-9.85], [2.4,-9.7]]);
  disc(c, "#876e73", 2.7,-10.38,0.62,0.28,-0.14);
}

const travelers = [shawledTraveler, candleTraveler, childTraveler];
const robeColors = [
  ["#d7e5de", "#92b0b3", "#697e96"],
  ["#d7dfd4", "#a2b5b5", "#728799"],
  ["#e8dcd7", "#b5a9b8", "#7e859f"],
];

export function makeRiverSouls(res) {
  return travelers.map((paint, i) => surface(29, 29, c => {
    c.translate(15, 24);
    if (i === 2) c.scale(0.9, 0.9);
    const dye = celFill(c, 3,-14,-5,-2, ...robeColors[i]);
    // A single draped silhouette trails into the current below the waist.
    blob(c, dye, [[-0.9,-15], [1.6,-14.8], [2.9,-12.6], [2.1,-8.4], [2.55,-5.1], [1.15,-2.3], [-2.6,-0.6], [-10.4,0.9], [-7,-1.45], [-5,-4.3], [-3.05,-7.8], [-3.25,-12.3]]);
    blob(c, rgba(robeColors[i][2],0.66), [[-2.7,-10.3], [-1.1,-7.6], [-2.25,-4.15], [-6.45,-1.7], [-3.95,-4.65]]);
    stroke(c, rgba("#e2f3eb",0.65),0.42, [[1.65,-7.7], [1.3,-5.7], [-0.1,-3.55], [-3.85,-1.7]]);
    paint(c);
    c.globalCompositeOperation = "destination-out";
    const fade = c.createLinearGradient(0,-5,0,1.4);
    fade.addColorStop(0, "transparent");
    fade.addColorStop(1, "#000");
    c.fillStyle = fade;
    c.fillRect(-15,-5,29,10);
  }, res * 1.45));
}

export function drawRiverSoul(ctx, sprite, x, water, scale, phase) {
  const bob = Math.sin(phase) * 0.48;
  ctx.save();
  ctx.translate(x, water);
  ctx.scale(scale, scale);
  // The reflected silhouette stays below the same waterline as the hem.
  ctx.save();
  ctx.scale(1, -0.2);
  ctx.globalAlpha *= 0.14;
  ctx.drawImage(sprite, -15, -24 + bob, sprite.w, sprite.h);
  ctx.restore();
  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(Math.sin(phase * 0.76) * 0.026);
  const curl = Math.sin(phase - 0.8) * 0.46;
  blob(ctx, "rgba(168,222,219,0.18)", [[-1,-3], [-4,-1+curl], [-8,-0.8], [-13,-0.5+curl], [-10,-1.4], [-6,-1.85], [-3,-3.55]]);
  ctx.drawImage(sprite, -15, -24, sprite.w, sprite.h);
  ctx.restore();
  stroke(ctx, "rgba(190,234,227,0.35)", 0.34, [[-13,0.3], [-7,0.65+bob*0.32], [-3,0.28]]);
  ctx.restore();
}

// One of the dead rising from the lake at Chiconauhmictlan to the sky where
// the rivers meet, drawn about the light it carries in its cupped hands at
// (x, y), `s` times its size: someone whole again, face turned up, eyes
// closed, hair and clothes trailing down as it rises and its hem thinning
// away into a wisp. Each is somebody: a woman with her hair loose, an old
// man with his beard, a child, a woman in her rebozo. `body` thins it to
// nothing but its light as it nears the sky.
const RISING_TINTS = ["#e6f0ff", "#ddd0ff", "#d2fff4", "#f2e8ff"];
const fractional = (v) => v - Math.floor(v);
export function drawRisingSoul(ctx, x, y, s, t, i, alpha, body) {
  if (body <= 0.02 || alpha <= 0.01) return;
  const kind = i % 4;
  const z = kind === 2 ? 0.78 : 1;
  const tint = RISING_TINTS[kind];
  const k = { light: "#ffffff", base: tint, shade: tint, ink: "#3a3470" };
  const phase = t * 1.7 + i * 1.9;
  const sway = (py) => {
    const v = Math.max(0, (py + 4) / 16);
    return Math.sin(phase - v * 2.6) * v ** 1.5 * 2.2;
  };
  const at = (px, py) => [x + (px * z + sway(py * z)) * s, y + py * z * s];
  const pts = (list) => list.map(([px, py]) => at(px, py));
  ctx.save();
  ctx.globalAlpha *= alpha * body;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Hair trailing down behind: loose and long, a child's braids, or none.
  if (kind === 0 || kind === 3) {
    ctx.fillStyle = rgba("#b8b0e8", 0.75);
    ctx.beginPath();
    curveThrough(ctx, pts([[-1.1, -6.2], [-1.9, -4.4], [-2.1, -1.0], [-1.6, 3.0], [-0.6, 6.0], [0.4, 3.4], [1.5, -0.4], [1.8, -4.2], [1.2, -6.2]]), { closed: true });
    ctx.fill();
  } else if (kind === 2) {
    for (const side of [-1, 1]) stroke(ctx, rgba("#b8b0e8", 0.8), 0.5 * s, pts([[side * 1.0, -5.0], [side * 1.5, -3.0], [side * 1.4, -1.0]]));
  }
  // The body, its gown thinning into a wisp below.
  const fill = ctx.createLinearGradient(x, y - 6 * s * z, x, y + 12 * s * z);
  fill.addColorStop(0, rgba(tint, 0.96));
  fill.addColorStop(0.42, rgba(tint, 0.8));
  fill.addColorStop(0.75, rgba(tint, 0.3));
  fill.addColorStop(1, rgba(tint, 0));
  ctx.fillStyle = fill;
  ctx.beginPath();
  curveThrough(ctx, pts([
    [0, -4.2], [1.4, -3.9], [1.9, -2.6], [1.8, -0.4], [1.5, 2.2], [1.1, 5.0], [0.6, 8.4], [0.15, 12.2], [-0.15, 12.2], [-0.6, 8.4],
    [-1.1, 5.0], [-1.5, 2.2], [-1.8, -0.4], [-1.9, -2.6], [-1.4, -3.9],
  ]), { closed: true });
  ctx.fill();
  // The rivers' light along its shoulders and one side.
  stroke(ctx, "rgba(255,255,255,0.7)", 0.22 * s, pts([[-1.3, -3.9], [0, -4.25], [1.4, -3.9], [1.9, -2.6], [1.8, -0.4], [1.4, 2.6]]));
  // A rebozo over her shoulders, or the embroidered yoke of a huipil.
  if (kind === 3) {
    ctx.fillStyle = rgba("#c8b8f4", 0.8);
    ctx.beginPath();
    curveThrough(ctx, pts([[-2.1, -3.6], [0, -4.6], [2.1, -3.6], [2.3, -0.8], [1.4, -1.6], [0, -2.0], [-1.4, -1.6], [-2.3, -0.8]]), { closed: true });
    ctx.fill();
    for (const d of [0.5, 1.1]) stroke(ctx, rgba(k.ink, 0.3), 0.14 * s, pts([[-2.0, -3.4 + d], [0, -4.2 + d], [2.0, -3.4 + d]]));
  } else if (kind !== 1) {
    for (let j = 0; j < 5; j++) {
      const [dx, dy] = at(-1.0 + j * 0.5, -3.5 + Math.abs(j - 2) * 0.12);
      disc(ctx, j % 2 ? "#d24f7a" : "#3ba39a", dx, dy, 0.17 * s);
    }
  }
  // The sash and its loose end lag behind the shoulders in the current.
  const silk = ["#ab91ad", "#88a2ae", "#b8978f", "#8e91b4"][kind];
  blob(ctx, rgba(silk, 0.7), pts([[-1.65, 0.95], [0, 1.25], [1.6, 0.85], [1.55, 1.7], [-0.3, 2.15], [-1.55, 1.85]]));
  const flutter = Math.sin(phase * 1.4);
  blob(ctx, rgba(silk, 0.5), pts([[-1.45, 1.4], [-2.55, 2.6], [-2.65 + flutter, 4.9], [-3.5 + flutter, 6.6], [-2.1 + flutter, 5.5], [-1.7, 3.4], [-0.8, 1.8]]));
  // Folds falling from the cupped hands.
  stroke(ctx, "rgba(255,255,255,0.45)", 0.22 * s, pts([[0.7, 0.8], [0.9, 3.6], [0.4, 7.0]]));
  stroke(ctx, rgba(k.ink, 0.25), 0.22 * s, pts([[-0.7, 0.8], [-0.9, 3.6], [-0.4, 7.0]]));
  // Arms bent to the hands cupped round the light.
  for (const side of [-1, 1]) {
    spiritArm(ctx, at(side * 1.35, -3.25), at(side * 2.1, -0.62),
      at(side * 0.88, 0.22), at(side * 0.18, -0.16), 0.87 * s * z, silk);
  }
  // The head tipped back, face up to the sky, eyes closed.
  const [hx, hy] = at(0, -5.4);
  const r = 1.3 * s * z;
  ctx.fillStyle = celFill(ctx, hx, hy - r, hx, hy + r, "#ffffff", rgba(tint, 0.98), rgba(tint, 0.9));
  ctx.beginPath();
  ctx.arc(hx, hy, r, 0, tau);
  ctx.fill();
  if (kind === 1) {
    // His white beard and the hair at his temples.
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    curveThrough(ctx, [[hx - r * 0.75, hy + r * 0.1], [hx, hy + r * 1.45], [hx + r * 0.75, hy + r * 0.1], [hx, hy + r * 0.6]], { closed: true });
    ctx.fill();
    for (const side of [-1, 1]) disc(ctx, "rgba(184,176,232,0.8)", hx + side * r * 0.85, hy - r * 0.15, r * 0.25, r * 0.4);
  } else {
    blob(ctx, "#9291b2", [[hx - r, hy], [hx - r * 0.88, hy - r * 0.77], [hx - r * 0.1, hy - r * 1.03], [hx + r * 0.84, hy - r * 0.64], [hx + r, hy - r * 0.16], [hx + r * 0.49, hy - r * 0.45], [hx - r * 0.2, hy - r * 0.52], [hx - r * 0.8, hy + r * 0.2]]);
    if (kind === 0) marigoldBloom(ctx, hx - r * 0.88, hy - r * 0.22, r * 0.4, "#e7ae69");
  }
  lid(ctx, rgba(k.ink, 0.75), hx - r * 0.38, hy - r * 0.25, r * 0.45, Math.PI);
  lid(ctx, rgba(k.ink, 0.75), hx + r * 0.38, hy - r * 0.25, r * 0.45, Math.PI);
  stroke(ctx, rgba(k.ink, 0.45), 0.13 * s, [[hx - r * 0.25, hy + r * 0.25], [hx, hy + r * 0.38], [hx + r * 0.25, hy + r * 0.25]]);
  // Motes coming loose from the hem as it rises.
  for (let m = 0; m < 4; m++) {
    const u = fractional(t * 0.6 + m * 0.25 + i * 0.37);
    const [mx, my] = at(Math.sin(m * 2.1 + t) * 1.4, 7 + u * 6);
    disc(ctx, rgba("#ffffff", (1 - u) * 0.7), mx, my, 0.28 * s);
  }
  ctx.restore();
}
