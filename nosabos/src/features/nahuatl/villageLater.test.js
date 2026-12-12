import assert from "node:assert/strict";
import test from "node:test";
import { LEVELS } from "./mictlanLevels.js";
import { laterText } from "./villageLaterCopy.js";

const monthsOf = ({ years, months }) => years * 12 + months;

test("every note moves the story on, and the last closes the journey at four years", () => {
  const times = LEVELS.map((level) => monthsOf(level.later));
  times.forEach((months, i) => assert.ok(months > (times[i - 1] ?? 0), `${LEVELS[i].id} comes after the one before`));
  assert.deepEqual(LEVELS.at(-1).later, { years: 4, months: 0 });
});

test("the time card reads naturally", () => {
  assert.equal(laterText("en", { months: 3 }), "3 months later…");
  assert.equal(laterText("en", { years: 1, months: 6 }), "1 year & 6 months later…");
  assert.equal(laterText("en", { years: 4 }), "4 years later…");
  assert.equal(laterText("es", { years: 1 }), "1 año después…");
  assert.equal(laterText("ar", { years: 2, months: 6 }), "بعد سنتين و6 أشهر…");
  assert.equal(laterText("xx", { months: 9 }), "9 months later…");
});
