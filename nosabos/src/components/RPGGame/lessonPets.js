import { stroll } from "../paperPet/stage.js";

// The six player companions, in sixteenths of a tile like everything else in
// the lesson world. Feet rest four units above the bottom of the cell.
export const LESSON_PET_CELL = { width: 28, height: 28, footY: 24 };

/**
 * Draw one companion pose into a 28×28 cell; the caller clears and scales.
 * `clock` is a steady clock (one unit per 130 ms), `step` the walk phase in
 * radians and `moving` how much of a walk to show, 0 standing to 1 walking.
 */
export function drawLessonPet(ctx, petType, dir = "down", { clock = 0, step = 0, moving = 0 } = {}) {
  ctx.save();
  ctx.translate(LESSON_PET_CELL.width / 2, LESSON_PET_CELL.footY);
  stroll(ctx, { type: petType, dir, gait: step / (Math.PI * 2), walking: moving > 0.3, clock: clock * 0.13, unit: 0.054 });
  ctx.restore();
}
