import assert from "node:assert/strict";
import test from "node:test";
import { createTrial } from "./levelTrials.js";
import { levelById } from "./mictlanLevels.js";

// Runs a trial at x, heading one way, until it pushes him (or a few seconds
// pass): what it answered.
function pushed(id, x, heading, { velocity = 0, homeward = false } = {}) {
  const trial = createTrial(levelById[id]);
  for (let i = 1; i <= 60 * 8; i++) {
    const result = trial.update(1 / 60, i / 60, { x, velocity, heading, homeward });
    if (result.knock !== undefined || result.drift) return { ...result, view: trial.view() };
  }
  return null;
}

const middle = ({ from, to }) => (from + to) / 2;

for (const id of ["tepeme", "iztepetl", "timiminaloyan", "teocoyocualoyan"]) {
  test(`${id}: a knock sends him back against the way he's going, carrying the note or not`, () => {
    const { trial } = levelById[id];
    // The obsidian, the arrows and the jaguars punish speed; the mountains
    // don't care, but he's moving anyway.
    for (const homeward of [false, true]) {
      const east = pushed(id, middle(trial), 1, { velocity: 120, homeward });
      assert.ok(east.knock < trial.from, `${id} going east → back west`);
      const west = pushed(id, middle(trial), -1, { velocity: -120, homeward });
      assert.ok(west.knock > trial.to, `${id} going west → back east`);
    }
  });
}

test("the wind blows against him and its lee turns with it, carrying the note or not", () => {
  const { trial } = levelById.itzehecayan;
  const stone = trial.stones[1];
  for (const homeward of [false, true]) {
    // Out in the open: pushed back against the way he faces.
    assert.ok(pushed("itzehecayan", stone - 60, 1, { homeward }).drift < 0);
    assert.ok(pushed("itzehecayan", stone + 60, -1, { homeward }).drift > 0);
    // Downwind of a stone he shelters; upwind of it he doesn't.
    assert.equal(pushed("itzehecayan", stone - 12, 1, { homeward }), null);
    assert.ok(pushed("itzehecayan", stone + 12, 1, { homeward }).drift < 0);
    assert.equal(pushed("itzehecayan", stone + 12, -1, { homeward }), null);
    assert.ok(pushed("itzehecayan", stone - 12, -1, { homeward }).drift > 0);
  }
});

test("without a heading it goes by the way he's moving, else the way he last went", () => {
  const { trial } = levelById.tepeme;
  assert.ok(pushed("tepeme", middle(trial), 0, { velocity: -80 }).knock > trial.to);
  assert.ok(pushed("tepeme", middle(trial), 0, { velocity: 80 }).knock < trial.from);
  // Standing still from the start: he was going east, into the levels.
  const still = pushed("tepeme", middle(trial), 0);
  assert.ok(still.knock < trial.from);
  assert.equal(still.view.heading, 1);
});
