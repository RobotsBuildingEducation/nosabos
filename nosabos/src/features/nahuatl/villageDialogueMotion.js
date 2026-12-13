import { blendXochitlTurn } from "./villageArms.js";

// Xochitl and Weyitatah share the timing of a line, but each rig places its
// own hands. Lean is in game pixels, tilt in radians, the rest are weights.
const rest = {
  lean: 0, tilt: 0, smile: 0, brow: 0, gaze: 0, close: 0,
  wave: 0, swing: 0, reach: 0, heart: 0, cheek: 0, belly: 0, letter: 0,
};

const poses = {
  listen: { lean: 1.6, tilt: 0.14, brow: 0.65, gaze: 0.6 },
  hello: { tilt: -0.07, smile: 1, brow: 0.5 },
  welcome: { lean: 1, smile: 0.85, reach: 0.85, gaze: 0.5 },
  surprise: { lean: -1, tilt: -0.14, brow: 1, heart: 0.75 },
  worry: { lean: 0.6, tilt: 0.1, smile: -0.65, brow: 0.85, heart: 1 },
  sad: { lean: 1, tilt: 0.29, smile: -1, brow: 0.65, gaze: 1, cheek: 1 },
  hungry: { lean: 2.2, tilt: 0.16, gaze: 0.8, belly: 1 },
  grateful: { lean: 0.7, smile: 0.8, heart: 1, gaze: 0.4 },
  remember: { lean: -0.8, tilt: -0.24, gaze: -1, smile: -0.35, heart: 0.85 },
  tender: { lean: 1.1, tilt: 0.12, smile: 0.25, brow: 0.5, heart: 1 },
  promise: { lean: -0.5, tilt: -0.05, smile: 0.3, heart: 1 },
  // Keep hold of the page through the changes of speaker.
  hearLetter: { tilt: 0.12, gaze: 0.6, letter: 1 },
  hearTranslation: { lean: 1, tilt: 0.02, brow: 0.5, letter: 1 },
  read: { lean: 1.2, tilt: 0.31, gaze: 1, letter: 1 },
  readSad: { lean: 1.6, tilt: 0.37, gaze: 1, smile: -1, brow: 0.65, letter: 1 },
  lullaby: { tilt: 0.08, smile: 0.5, letter: 1 },
};

function ease(start, end, time) {
  const u = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

// Portraits and reduced motion use a single representative instant. A held
// subtitle can last indefinitely, so the wave and nod finish on their own.
export function dialoguePose(mood, age = 0.55) {
  if (!mood) return rest;
  const pose = { ...rest, ...(poses[mood] || poses.listen) };
  if (mood === "hello") {
    pose.wave = 1 - ease(1.05, 1.55, age);
    pose.swing = pose.wave * Math.sin(age * 10);
    pose.close = pose.wave;
  }
  if (mood === "lullaby") {
    pose.lean = Math.sin(age * 1.8) * 0.9;
    pose.close = 1 - ease(0.8, 1.3, age);
  }
  if (["welcome", "grateful", "hungry", "promise"].includes(mood)) {
    const nod = ease(0.18, 0.52, age) * (1 - ease(0.52, 1, age));
    pose.tilt += 0.21 * nod;
    pose.close = nod;
  }
  return pose;
}

// How far the forearm and hand run behind the shoulder, in seconds.
const FOLLOW = 0.09;

function blendPose(from, to, amount) {
  if (amount === 0) return from;
  const pose = { turn: blendXochitlTurn(from, to, amount) };
  for (const key in rest) pose[key] = from[key] + (to[key] - from[key]) * amount;
  return pose;
}

// Each scene owns its transition. Start from the last frame actually drawn
// so tapping through a line or closing mid-gesture never snaps an arm back.
// The returned function also carries `trail`: the same motion a beat late,
// for the forearm and hand to follow through on.
export function createDialogueMotion() {
  let current = null;
  let since = 0;
  let from = rest;
  let fromTrail = rest;
  let pose = rest;
  let trail = rest;
  const motion = (mood, time, still) => {
    if (current !== mood) {
      current = mood;
      since = time;
      from = pose;
      fromTrail = trail;
    }
    const age = time - since;
    const target = dialoguePose(mood, still ? undefined : age);
    const duration = from.letter !== target.letter ? 0.55 : 0.4;
    pose = still || age >= duration ? target : blendPose(from, target, ease(0, duration, age));
    const late = age - FOLLOW;
    if (still || late >= duration) trail = dialoguePose(mood, still ? undefined : late);
    else if (late <= 0) trail = fromTrail;
    else trail = blendPose(fromTrail, dialoguePose(mood, late), ease(0, duration, late));
    motion.trail = trail;
    return pose;
  };
  motion.trail = trail;
  return motion;
}
