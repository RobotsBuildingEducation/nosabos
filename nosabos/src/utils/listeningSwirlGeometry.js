/**
 * Parametric geometry engine for the custom listening swirl icon.
 *
 * Models two opposing pairs (4 calligraphic tapered ribbons) continuously
 * flowing inward along curving vortex channels into a softly pulsing core.
 * Paired 180-degree symmetry keeps the optical center of mass rock-steady at
 * 13-16px while the staggered outer/inner wave cadence creates an unmistakably
 * fluid swirl motion (rather than rotating a rigid icon).
 */

export const SWIRL_VIEWBOX_SIZE = 24;
export const SWIRL_CENTER = 12;
export const SWIRL_PAIR_COUNT = 2;
export const SWIRL_RIBBON_COUNT = SWIRL_PAIR_COUNT * 2;

const R_OUT = 11.15;
const R_IN = 2.28;
// ~277 deg of graceful inward spiral curl from outer rim to core
const TOTAL_WIND = 1.54 * Math.PI;
// Sliding window along normalized spiral coordinate s in [0, 1]
const RIBBON_SPAN = 0.64;
const BASE_HALF_WIDTH = 1.28;

// Extra sample density near the leading nose (u -> 1) for a smooth rounded tip
const U_STOPS = [
  0.0, 0.08, 0.17, 0.26, 0.35, 0.44, 0.53, 0.62, 0.7, 0.78, 0.85, 0.91, 0.955,
  0.985, 1.0,
];

// Normalization factor for u^1.05 * (1 - u)^0.5 (peaks at u = 1.05 / 1.55)
const TAPER_PEAK = Math.pow(1.05 / 1.55, 1.05) * Math.pow(0.5 / 1.55, 0.5);
const RADIAL_POWER = 1.45;

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function taperProfile(u) {
  if (u <= 0 || u >= 1) return 0;
  return (Math.pow(u, 1.05) * Math.pow(1 - u, 0.5)) / TAPER_PEAK;
}

function formatCoord(n) {
  return Number.isFinite(n) ? n.toFixed(2) : "12.00";
}

/**
 * Sample spiral position and exact analytical unit normal at normalized s in [0, 1].
 */
function sampleSpiralPoint(s, baseAngle, radialScale, windBoost, wavePhase) {
  const rOut = R_OUT * radialScale;
  const rIn = R_IN * radialScale;
  const span = rOut - rIn;

  // Convex inward pull: generous optical footprint near rim, tighter curl near core
  const safeS = Math.max(s, 1e-4);
  const rFrac = 1 - Math.pow(s, RADIAL_POWER);
  const drFrac = -RADIAL_POWER * Math.pow(safeS, RADIAL_POWER - 1);

  // Subtle organic liquid undulation along the channel
  const waveAmp = 0.13 * Math.sin(s * Math.PI);
  const waveArg = s * Math.PI * 2 - wavePhase;
  const wave = waveAmp * Math.sin(waveArg);
  const dWave =
    0.13 * Math.PI * Math.cos(s * Math.PI) * Math.sin(waveArg) +
    waveAmp * Math.PI * 2 * Math.cos(waveArg);

  const r = rIn + span * rFrac + wave;
  const dr = span * drFrac + dWave;

  const wind = TOTAL_WIND * windBoost;
  const theta = baseAngle + wind * (0.72 * s + 0.28 * s * s);
  const dTheta = wind * (0.72 + 0.56 * s);

  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  const x = SWIRL_CENTER + r * cosT;
  const y = SWIRL_CENTER + r * sinT;

  const dx = dr * cosT - r * dTheta * sinT;
  const dy = dr * sinT + r * dTheta * cosT;
  const mag = Math.hypot(dx, dy) || 1;

  return {
    x,
    y,
    nx: -dy / mag,
    ny: dx / mag,
  };
}

/**
 * Build a filled calligraphic tapered SVG path string for one vortex ribbon.
 */
function buildRibbonPath(
  sTail,
  sHead,
  baseAngle,
  maxHalfWidth,
  radialScale,
  windBoost,
  wavePhase,
) {
  const span = sHead - sTail;
  if (span < 0.025) return "";

  const lenFactor = Math.pow(clamp(span / RIBBON_SPAN, 0, 1), 0.52);
  const count = U_STOPS.length;
  const leftX = new Array(count);
  const leftY = new Array(count);
  const rightX = new Array(count);
  const rightY = new Array(count);

  for (let i = 0; i < count; i += 1) {
    const u = U_STOPS[i];
    const s = sTail + span * u;
    const pt = sampleSpiralPoint(
      s,
      baseAngle,
      radialScale,
      windBoost,
      wavePhase,
    );

    // Slightly slimmer near the core so inner curls stay razor-clean at 13-16px
    const radFactor = 0.68 + 0.36 * (1 - s);
    const hw = maxHalfWidth * taperProfile(u) * lenFactor * radFactor;

    leftX[i] = pt.x + pt.nx * hw;
    leftY[i] = pt.y + pt.ny * hw;
    rightX[i] = pt.x - pt.nx * hw;
    rightY[i] = pt.y - pt.ny * hw;
  }

  let d = `M ${formatCoord(leftX[0])} ${formatCoord(leftY[0])}`;
  for (let i = 1; i < count; i += 1) {
    d += ` L ${formatCoord(leftX[i])} ${formatCoord(leftY[i])}`;
  }
  for (let i = count - 2; i >= 1; i -= 1) {
    d += ` L ${formatCoord(rightX[i])} ${formatCoord(rightY[i])}`;
  }
  d += " Z";
  return d;
}

/**
 * Compute one complete animation frame for the listening swirl.
 *
 * @param {object} [params]
 * @param {number} [params.flow=0.22]   Continuous inward flow phase
 * @param {number} [params.drift=-0.35] Gentle vortex channel precession (radians)
 * @param {number} [params.mic=0]       Smoothed microphone level in [0, 1]
 * @returns {{
 *   ribbons: Array<{ d: string, opacity: number }>,
 *   core: { r: number, opacity: number }
 * }}
 */
export function computeListeningSwirlFrame({
  flow = 0.22,
  drift = -0.35,
  mic = 0,
} = {}) {
  const level = clamp(Number.isFinite(mic) ? mic : 0, 0, 1);
  // Keep outer points comfortably inside [0, 24] even at peak mic reactivity
  const radialScale = 0.97 + 0.015 * Math.sin(drift * 2.2) + level * 0.02;
  const windBoost = 1 + level * 0.07;
  const maxHalfWidth = BASE_HALF_WIDTH * (1 + level * 0.18);
  const wavePhase = flow * Math.PI * 2;

  const ribbons = [];
  for (let pair = 0; pair < SWIRL_PAIR_COUNT; pair += 1) {
    const rawPhase = flow + pair / SWIRL_PAIR_COUNT;
    const phase = ((rawPhase % 1) + 1) % 1;

    const headPos = phase * (1 + RIBBON_SPAN);
    const tailPos = headPos - RIBBON_SPAN;
    const sHead = clamp(headPos, 0, 1);
    const sTail = clamp(tailPos, 0, 1);

    const fadeIn = smoothstep(0.0, 0.13, phase);
    const fadeOut = 1 - smoothstep(0.78, 1.0, phase);
    const opacity = clamp((0.95 + level * 0.05) * fadeIn * fadeOut, 0, 1);

    for (let side = 0; side < 2; side += 1) {
      const baseAngle =
        drift + (pair * Math.PI) / SWIRL_PAIR_COUNT + side * Math.PI;
      const d =
        opacity > 0.01
          ? buildRibbonPath(
              sTail,
              sHead,
              baseAngle,
              maxHalfWidth,
              radialScale,
              windBoost,
              wavePhase,
            )
          : "";
      ribbons.push({ d, opacity });
    }
  }

  // Soft core dot pulses gently in sync with each pair's inward arrival
  const arrivalPulse = Math.sin(flow * Math.PI * 2 * SWIRL_PAIR_COUNT - 0.55);
  const coreR = clamp(1.3 + 0.18 * arrivalPulse + level * 0.52, 1.0, 2.1);
  const coreOpacity = clamp(0.86 + 0.1 * arrivalPulse + level * 0.14, 0.5, 1);

  return {
    ribbons,
    core: {
      r: coreR,
      opacity: coreOpacity,
    },
  };
}

/**
 * Balanced static swirl frame for initial render and prefers-reduced-motion.
 * Chosen at flow = 0.24 so both outer and inner ribbon pairs are cleanly visible.
 */
export const STATIC_LISTENING_SWIRL_FRAME = computeListeningSwirlFrame({
  flow: 0.24,
  drift: -0.35,
  mic: 0,
});
