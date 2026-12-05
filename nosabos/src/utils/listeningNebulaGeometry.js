/**
 * Geometry for the Voice-Only "listening" glyph: a soft, living nebula.
 *
 * Three translucent organic cloud layers (each a smooth closed blob whose
 * outline slowly morphs and drifts at its own pace) stack into a cloud that is
 * dense at the heart and hazy at the edge, around a softly breathing core.
 * Faint ripple rings drift INWARD from the haze into the core, so the glyph
 * reads as something taking sound in rather than putting it out.
 *
 * Driven by two inputs:
 * - `time` (seconds of "flow"; the caller advances it faster while the learner
 *   speaks, so everything quickens together)
 * - `mic` (0..1): the cloud swells, its edges ripple, and the inward rings
 *   brighten and thicken.
 *
 * Everything is monochrome (currentColor + opacity) so it sits on any pill.
 */

export const NEBULA_VIEWBOX_SIZE = 24;
export const NEBULA_CENTER = 12;
export const NEBULA_LAYER_COUNT = 3;
export const NEBULA_RING_COUNT = 2;

const BLOB_POINTS = 10;
const TAU = Math.PI * 2;

// Outer haze → inner cloud. Each layer has its own size, density, harmonic
// mix, drift speed and seed so the morphs never line up into a pulse.
const LAYERS = [
  { radius: 8.4, opacity: 0.2, amps: [0.085, 0.06, 0.03], drift: 0.16, seed: 0.0, ripple: 0.1 },
  { radius: 6.1, opacity: 0.34, amps: [0.1, 0.07, 0.035], drift: -0.24, seed: 2.1, ripple: 0.08 },
  { radius: 3.9, opacity: 0.55, amps: [0.09, 0.06, 0.03], drift: 0.38, seed: 4.3, ripple: 0.06 },
];

const RING_PERIOD = 2.6; // seconds of flow time per inward ripple
const RING_START_RADIUS = 10.1;
const RING_END_RADIUS = 2.6;

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function fmt(n) {
  return Number.isFinite(n) ? n.toFixed(2) : "12.00";
}

/**
 * Smooth closed outline through radial points (Catmull-Rom → cubic Bézier),
 * so the blob has no corners at any point in its morph.
 */
function blobPath(radiusAt, rotation) {
  const pts = [];
  for (let i = 0; i < BLOB_POINTS; i += 1) {
    const theta = (i / BLOB_POINTS) * TAU;
    const r = radiusAt(theta);
    const a = theta + rotation;
    pts.push([NEBULA_CENTER + r * Math.cos(a), NEBULA_CENTER + r * Math.sin(a)]);
  }
  const n = pts.length;
  let d = `M ${fmt(pts[0][0])} ${fmt(pts[0][1])}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${fmt(c1x)} ${fmt(c1y)} ${fmt(c2x)} ${fmt(c2y)} ${fmt(p2[0])} ${fmt(p2[1])}`;
  }
  return `${d} Z`;
}

/**
 * Compute one frame of the listening nebula.
 *
 * @param {object} [params]
 * @param {number} [params.time=0] Flow time in seconds
 * @param {number} [params.mic=0]  Smoothed microphone level in [0, 1]
 * @returns {{
 *   layers: Array<{ d: string, opacity: number }>,
 *   core: { r: number, opacity: number },
 *   rings: Array<{ d: string, opacity: number, strokeWidth: number }>
 * }}
 */
export function computeListeningNebulaFrame({ time = 0, mic = 0 } = {}) {
  const t = Number.isFinite(time) ? time : 0;
  const level = clamp(Number.isFinite(mic) ? mic : 0, 0, 1);
  const swell = 1 + 0.06 * level;

  const layers = LAYERS.map((layer) => {
    const [a2, a3, a5] = layer.amps;
    const radiusAt = (theta) =>
      layer.radius *
      swell *
      (1 +
        a2 * Math.sin(2 * theta + t * 0.55 + layer.seed) +
        a3 * Math.sin(3 * theta - t * 0.8 + layer.seed * 1.7) +
        a5 * Math.sin(5 * theta + t * 1.3 + layer.seed * 0.6) +
        // Voice ripple: fine waves race around the edge while speaking.
        layer.ripple * level * Math.sin(7 * theta - t * 4.2 + layer.seed));
    return {
      d: blobPath(radiusAt, t * layer.drift + layer.seed),
      opacity: Math.round(clamp(layer.opacity * (1 + 0.35 * level), 0, 0.85) * 1000) / 1000,
    };
  });

  const core = {
    r: Math.round(clamp(1.65 + 0.22 * Math.sin(t * 1.8) + 0.7 * level, 1.2, 2.7) * 100) / 100,
    opacity: Math.round(clamp(0.9 + 0.1 * level, 0, 1) * 1000) / 1000,
  };

  const rings = [];
  for (let k = 0; k < NEBULA_RING_COUNT; k += 1) {
    const phase = (((t / RING_PERIOD + k / NEBULA_RING_COUNT) % 1) + 1) % 1;
    // Accelerates as it nears the core, like being drawn in.
    const base = RING_START_RADIUS - (RING_START_RADIUS - RING_END_RADIUS) * Math.pow(phase, 1.4);
    const ringRadiusAt = (theta) =>
      base * (1 + 0.04 * Math.sin(3 * theta + t * 0.9 + k * 2.4) + 0.03 * level * Math.sin(6 * theta - t * 3));
    const fade = Math.sin(Math.PI * phase);
    rings.push({
      d: blobPath(ringRadiusAt, k * 1.3),
      opacity: Math.round(clamp(fade * (0.16 + 0.42 * level), 0, 1) * 1000) / 1000,
      strokeWidth: Math.round((1 + 0.35 * level) * 100) / 100,
    });
  }

  return { layers, core, rings };
}

/** Rest frame for the initial render and prefers-reduced-motion. */
export const STATIC_LISTENING_NEBULA_FRAME = computeListeningNebulaFrame({ time: 0.9, mic: 0 });
