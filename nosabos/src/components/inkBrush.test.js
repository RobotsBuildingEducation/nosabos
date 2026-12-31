import assert from "node:assert/strict";
import test from "node:test";
import { around, inkStroke, straight } from "./inkBrush.js";

const numbers = (d) => d.match(/-?\d+(\.\d+)?/g).map(Number);
const xs = (d) => numbers(d).filter((_, i) => i % 2 === 0);

test("every stroke is a clean closed shape, at any length", () => {
  for (let seed = 1; seed < 40; seed += 1) {
    for (const length of [2, 11, 37.3, 90, 135.1]) {
      for (const along of [straight(7), around(50, 50, 43, Math.PI), around(22, 22, 19.4, 2.2, -0.9)]) {
        const d = inkStroke({ along, length, width: 8.5, seed });
        assert.doesNotMatch(d, /NaN|Infinity|undefined|e-/);
        assert.equal(d.match(/M/g).length, d.match(/Z/g).length);
      }
    }
  }
});

test("the ink ends exactly where the progress does", () => {
  for (const length of [20, 47.2, 90, 130]) {
    for (const seed of [5, 19, 32]) {
      const reach = Math.max(...xs(inkStroke({ along: straight(7), length, width: 8.5, seed })));
      assert.ok(Math.abs(reach - length) < 0.01, `${reach} instead of ${length}`);
    }
  }
});

test("a stroke looks the same every time, and nothing means no ink", () => {
  const brush = { along: straight(7), length: 60, width: 8, seed: 4 };
  assert.equal(inkStroke(brush), inkStroke(brush));
  assert.notEqual(inkStroke(brush), inkStroke({ ...brush, seed: 5 }));
  assert.equal(inkStroke({ ...brush, length: 0 }), "");
});
