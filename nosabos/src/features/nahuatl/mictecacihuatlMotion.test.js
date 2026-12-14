import assert from "node:assert/strict";
import test from "node:test";
import { formChange } from "./mictecacihuatlMotion.js";

test("the ninth level opens on the flower crown, holds both forms and repeats", () => {
  for (const [seconds, mexica] of [[0, 0], [4, 0], [8, 1], [12, 1], [16, 0], [24, 1]]) {
    const pose = formChange(seconds);
    assert.equal(pose.mexica, mexica);
    assert.equal(pose.reach, 0);
    assert.equal(pose.light, 0);
  }
  assert.deepEqual(formChange(16), formChange(0));
});

test("the soul lights up before the reveal and dies down after it in both directions", () => {
  for (const start of [0, 8]) {
    const before = formChange(start + 5.3);
    const after = formChange(start + 7.6);
    assert.ok(before.light > 0 && before.wave === 0);
    assert.ok(after.light > 0 && after.wave === 1);
    assert.equal(after.mexica, 1 - before.mexica);
    const mid = formChange(start + 6.5);
    assert.ok(mid.reach > 0.99 && mid.light > 0.99);
    assert.ok(mid.mexica > 0 && mid.mexica < 1);
    let previous = before;
    for (let frame = 1; frame <= 69; frame++) {
      const next = formChange(start + 5.3 + frame / 30);
      assert.ok(next.wave >= previous.wave);
      assert.ok(start ? next.mexica <= previous.mexica : next.mexica >= previous.mexica);
      previous = next;
    }
  }
});
