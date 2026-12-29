import { pen } from "./ink/pen.js";
import { drawAnimal } from "./ink/animals.js";
import { drawPerson } from "./ink/people.js";

// The five people and animals of the lesson world, drawn after the app's own
// stickers. Shapes are authored in sixteenths of a tile with the feet at the
// origin, so they stay the same size whatever resolution the caller picks.
export const LESSON_NPC_IDS = ["hamster", "frog", "purple-girl", "cat", "yachiru"];
export const LESSON_NPC_CELL = { width: 34, height: 44 };
// Feet rest this far above the bottom of the cell.
const FLOOR = 3;

const PEOPLE = { yachiru: "yachiru", "purple-girl": "yoruichi" };
const height = { hamster: 27, frog: 27, "purple-girl": 38.5, cat: 30, yachiru: 36.5 };

// Height of the speech mark above the bottom of the NPC's tile, in tiles.
export function lessonNpcIndicatorLift(npcId) {
  return ((height[npcId] ?? 35) + 11) / 16;
}

// `frame` runs continuously at one unit per 150 ms (per 110 ms on foot).
function motion(frame, mood, wave, talk) {
  const turn = Math.PI * 2;
  const walking = mood === "walk";
  const phase = (frame * turn) / 4;
  const stride = walking ? Math.sin(phase) : 0;
  const blinkAt = Math.min(Math.abs((frame % 29) - 17.5), Math.abs((frame % 67) - 38.5));
  const syllable = Math.abs(Math.sin(frame * 1.25) * Math.cos(frame * 0.47));
  // A slow look around: hold, turn, hold. The whole head follows the eyes.
  const around = Math.sin(frame * 0.09) + Math.sin(frame * 0.041 + 1);
  const glance = mood === "idle" ? Math.max(-1, Math.min(1, around * 1.6)) : 0;
  const breath = Math.sin((frame * turn) / 16);
  return {
    beat: frame,
    walking,
    phase,
    stride,
    wave,
    happy: wave > 0.45,
    swing: Math.sin((frame * turn) / 4.4),
    mouth: Math.max(wave * 0.9, talk * (0.25 + 0.75 * syllable)),
    blink: mood === "idle" || mood === "talk" ? Math.max(0, 1 - blinkAt * 1.5) : 0,
    look: glance * 0.9,
    turn: glance,
    bob: walking ? -Math.abs(stride) * 1.1 : breath * 0.25 - wave * Math.abs(Math.sin(frame * 0.9)) * 0.7,
    nod: talk * Math.sin(frame * 0.8) * 0.35 + breath * 0.12,
    tilt: wave * 0.06 + talk * Math.sin(frame * 0.33) * 0.035 + stride * 0.02,
    lean: wave,
    squash: walking ? 0.05 * Math.cos(phase * 2) : breath * 0.018 + talk * syllable * 0.03,
    // Hair and hems arrive a moment after the body.
    sway: Math.sin((frame * turn) / 13) * 0.6 + (walking ? Math.sin(phase - 0.9) * 0.8 : 0),
    drag: walking ? 0.7 + 0.4 * Math.sin(phase * 2 - 0.8) : 0,
    bounce: walking ? Math.sin(phase * 2 - 0.8) : wave * Math.sin(frame * 1.8 - 0.8) * 0.6,
    twitch: Math.max(0, 1 - Math.abs((frame % 23) - 8) * 1.4),
  };
}

/** Draw one pose. The caller clears the canvas and scales it to the cell. */
export function drawLessonNpc(ctx, npcId, { dir = "down", frame = 0, mood = "idle", wave = Number(mood === "wave"), talk = Number(mood === "talk") } = {}) {
  const mirrored = dir === "right";
  const m = motion(frame, mood, wave, talk);
  ctx.save();
  ctx.translate(LESSON_NPC_CELL.width / 2, LESSON_NPC_CELL.height - FLOOR);
  if (mirrored) ctx.scale(-1, 1);
  const k = pen(ctx, { sun: mirrored ? -1 : 1 });
  const facing = mirrored ? "left" : dir;
  if (PEOPLE[npcId]) drawPerson(k, PEOPLE[npcId], facing, m);
  else drawAnimal(k, npcId, facing, m);
  ctx.restore();
}

// Head and shoulders, filling a square canvas.
export function drawLessonNpcPortrait(ctx, npcId, size, happy = false) {
  const person = Boolean(PEOPLE[npcId]);
  const side = person ? 25.5 : 26;
  const top = LESSON_NPC_CELL.height - FLOOR - height[npcId];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.clip();
  ctx.scale(size / side, size / side);
  ctx.translate(side / 2 - LESSON_NPC_CELL.width / 2, (npcId === "purple-girl" ? 0.4 : 0.8) - top);
  drawLessonNpc(ctx, npcId, { mood: happy ? "wave" : "idle", frame: 1, talk: 0 });
  ctx.restore();
}
