// How each paper pet carries itself: where the whole cut-out goes while the
// drawings change its limbs. Distances are in drawing units (a pet is about 400
// tall), `y` is up, `turn` swings it like a door and `lean` tips it over.
const TAU = Math.PI * 2;
const beatUp = (t) => Math.abs(Math.sin(t * TAU * 2));
const ease = (k) => k * k * (3 - 2 * k);
const clamp = (k) => Math.max(0, Math.min(1, k));
const snap = (t, a, b) => ease(clamp(Math.min(t - a, b - t) / 0.045));

// Four beats to a jig, two a second.
export const JIG_SECONDS = 2;
// `t` runs from 0 to 1 over the jig. The limbs are in RPGGame/paper/pets.js.
export const JIGS = {
  dog: (t) => ({ y: beatUp(t) * 16, turn: Math.sin(t * TAU * 2) * 0.36, lean: Math.sin(t * TAU * 2) * 0.045 }),
  alien: (t) => ({ y: beatUp(t) * (t < 0.5 ? 10 : 30), x: Math.sin(t * TAU * 2) * -12, turn: Math.sin(t * TAU * 2) * -0.34 }),
  ghost: (t) => {
    const spin = clamp((t - 0.5) / 0.46);
    return { x: t < 0.5 ? Math.sin(t * TAU * 2) * 30 : 0, y: 34 + beatUp(t) * 12 + Math.sin(spin * Math.PI) * 26, lean: t < 0.5 ? Math.sin(t * TAU * 2) * 0.13 : 0, turn: t < 0.5 ? Math.sin(t * TAU * 2) * 0.2 : 0 };
  },
  robot: (t) => ({ x: (snap(t, 0.77, 0.98) * Math.sin(t * TAU * 8)) * 9, turn: (snap(t, 0.02, 0.23) - snap(t, 0.27, 0.48)) * 0.4 }),
  slime: (t) => {
    const u = (t * 2) % 1, air = clamp((u - 0.15) / 0.68), side = t < 0.5 ? 1 : -1;
    return { x: side * (ease(air) - 0.5) * 78, y: Math.sin(air * Math.PI) * 78, lean: side * Math.sin(u * TAU) * 0.05, turn: side * (0.5 - ease(air)) * 0.4 };
  },
  axolotl: (t) => ({ y: beatUp(t) * 12, x: Math.sin(t * TAU * 2) * 8, turn: Math.sin(t * TAU * 2) * -0.34 }),
};

// Standing about, by mood. `s` is in seconds.
export function idle(type, mood, s) {
  const floats = type === "ghost", low = mood === "unhappy" || mood === "unhealthy";
  const y = !floats ? 0 : mood === "dead" ? 26 : (low ? 14 : 30) + Math.sin(s * (low ? 1.2 : 1.9)) * (low ? 5 : 11);
  if (mood === "dead") return { y };
  if (mood === "stressed") return { y, x: Math.sin(s * 34) * 4.5, turn: Math.sin(s * 1.3) * 0.08 };
  if (low) return { y, turn: Math.sin(s * 0.7) * 0.12, lean: mood === "unhealthy" ? Math.sin(s * 1.1) * 0.04 : Math.sin(s * 0.6) * 0.015 };
  // Feeling good, it skips twice every few seconds
  const skip = mood === "happy" && !floats ? (s % 3.4) / 0.42 : 9, hop = skip < 2 ? Math.sin((skip % 1) * Math.PI) * 24 : 0;
  return { y: y + hop, x: floats ? Math.sin(s * 0.95) * 9 : 0, turn: Math.sin(s * 1.25) * (mood === "happy" ? 0.26 : 0.18), lean: floats ? Math.sin(s * 0.95) * 0.04 : 0 };
}
