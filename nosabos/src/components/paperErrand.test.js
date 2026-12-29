import assert from "node:assert/strict";
import test from "node:test";
import { createErrand } from "./RPGGame/paper/errand.js";
import { QUESTS } from "./RPGGame/paper/maps/quests.js";

const askers = (stage) => [].concat(stage.ask ?? []);

for (const [map, quest] of Object.entries(QUESTS)) {
  test(`the ${map} quest can be played to the end, mistakes and all`, () => {
    for (let run = 0; run < 40; run++) {
      const job = createErrand(quest, quest.spots);
      for (let turn = 0; !job.over; turn++) {
        assert.ok(turn < 40, "it never ends");
        const stage = quest.stages[job.stage];
        const [target] = Object.values(stage.want);
        if (job.next) {
          assert.ok(askers(stage).includes(job.next));
          job.hear(job.next);
          continue;
        }
        // Everything has a real place, and none lies on top of another
        assert.equal(new Set(Object.values(job.lying)).size, Object.keys(job.lying).length);
        for (const spot of Object.values(job.lying)) assert.ok(quest.spots[spot], `${map} has no ${spot}`);
        const swaps = Object.entries(stage.trade ?? {});
        const wrong = Object.keys(job.lying).find((item) => !(item in stage.want) && !swaps.some(([, [takes]]) => takes === item));
        if (wrong && !job.held.length && turn % 2) {
          const spot = job.where(wrong);
          const before = job.stage;
          job.pick(wrong);
          assert.equal(job.offer(target).kind, "wrong");
          assert.equal(job.where(wrong), spot, "it goes back to where it was");
          assert.equal(job.stage, before);
          continue;
        }
        const [person, [takes, gives] = []] = swaps[0] ?? [];
        if (takes && job.lying[takes] && !job.held.length) {
          job.pick(takes);
          assert.equal(job.offer(person).kind, "trade");
          assert.deepEqual([...job.held], [gives]);
          continue;
        }
        const [shop] = Object.keys(stage.shop ?? {});
        if (shop && !job.held.length) {
          assert.ok(job.shop(shop));
          job.pick(Object.keys(stage.want)[0]);
        }
        for (const item of job.missing) if (job.lying[item] && job.held.length < (stage.hold ?? 1)) job.pick(item);
        assert.ok(["part", "stage", "over"].includes(job.offer(stage.want[job.held[0]])?.kind));
      }
    }
  });
}

test("with room for one, picking up another puts the first back", () => {
  const job = createErrand(QUESTS.movingDay, QUESTS.movingDay.spots);
  job.hear("yachiru");
  const spot = job.where("pillow");
  job.pick("pillow");
  assert.equal(job.pick("umbrella").left, "pillow");
  assert.equal(job.where("pillow"), spot);
  assert.deepEqual([...job.held], ["umbrella"]);
});

test("nothing can be handed over before anybody has asked", () => {
  const job = createErrand(QUESTS.clinic, QUESTS.clinic.spots);
  assert.equal(job.offer("jiraiya"), null);
});
