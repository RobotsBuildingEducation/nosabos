import assert from "node:assert/strict";
import test from "node:test";
import { createJaguarMotion, JAGUAR_LAND } from "./jaguarMotion.js";
import { createTrial } from "./levelTrials.js";
import { levelById } from "./mictlanLevels.js";

const level = levelById.teocoyocualoyan;
const { jaguars } = level.trial;
const ground = 284;

test("a quiet approach wakes the branch jaguar, a racing heart pulls its paws up", () => {
  const spot = jaguars.find(cat => cat.perch === "branch");
  const draw = createJaguarMotion(spot, 37, ground);
  const asleep = draw(0, 100, 0);
  assert.equal(asleep.rest, 1);
  assert.equal(asleep.dangle, 1);
  let watch, tense;
  for (let i = 1; i <= 60; i++) watch = draw(i / 60, spot.x - 15, 0);
  assert.ok(watch.alert > 0.95 && watch.rest < 0.05);
  assert.equal(watch.snarl, 0);
  for (let i = 61; i <= 120; i++) tense = draw(i / 60, spot.x - 15, 0.99);
  assert.ok(tense.snarl > 0.3 && tense.load > 0.6);
  assert.equal(tense.dangle, 0);
  assert.equal(tense.perched, true);
});

test("a turn passes through a frontal stance and holds when time is paused", () => {
  const spot = jaguars[0];
  const draw = createJaguarMotion(spot, 11, ground);
  assert.equal(draw(0, spot.x - 60, 0).facing, -1);
  let pose;
  for (let i = 1; i <= 30; i++) pose = draw(i / 60, spot.x, 0);
  assert.ok(pose.front > 0.99);
  assert.deepEqual(draw(0.5, spot.x, 0), pose);
  for (let i = 31; i <= 60; i++) pose = draw(i / 60, spot.x + 60, 0);
  assert.equal(pose.facing, 1);
  assert.ok(pose.front < 0.01);
});

for (const [index, spot] of jaguars.entries()) {
  test(spot.perch + " hunter lands at the trigger, turns toward the dog and returns before the trial resets", () => {
    for (const homeward of [true, false]) {
      for (const offset of [-30, 0, 20]) {
        const trial = createTrial(level);
        const draw = createJaguarMotion(spot, 11, ground);
        const x = spot.x + offset;
        let knock;
        for (let i = 1; i <= 60 && !knock; i++) {
          ({ knock } = trial.update(1 / 60, i / 60, { x, velocity: homeward ? -118 : 118, homeward }));
          draw(i / 60, x, trial.view().heart, trial.view().leap, homeward);
        }
        const { leap } = trial.view();
        assert.equal(leap.jaguar, index);
        const at = age => draw(leap.at + age, knock, 0, leap, homeward);
        const stretched = at(0.3);
        assert.ok(stretched.airborne && stretched.leap > 0.95);
        assert.ok(stretched.y < ground);
        assert.ok(at(0.41).tuck > 0.9);
        const landed = at(JAGUAR_LAND);
        assert.equal(landed.x, x);
        assert.equal(landed.y, ground);
        assert.ok(at(0.58).load > 0.9);
        const swipe = at(1.06);
        assert.ok(swipe.swipe > 0.95);
        assert.equal(swipe.facing, Math.sign(knock - x));
        assert.ok(at(1.8).airborne);
        const back = at(2.59);
        assert.ok(back.perched);
        assert.equal(back.x, spot.x);
        assert.equal(back.y, spot.y);
      }
    }
  });
}
