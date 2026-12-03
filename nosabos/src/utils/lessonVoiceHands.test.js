import test from "node:test";
import assert from "node:assert/strict";
import {
  placeMcChoice,
  placeMaChoices,
  syncMatchBank,
} from "./lessonVoiceHands.js";

test("MC drag: chosen tile moves into the slot and the old one returns to the bank", () => {
  assert.deepEqual(placeMcChoice({ choiceIdx: 2, slotIndex: null, bankOrder: [3, 2, 0, 1] }), {
    slotIndex: 2,
    bankOrder: [3, 0, 1],
  });
  assert.deepEqual(placeMcChoice({ choiceIdx: 0, slotIndex: 2, bankOrder: [3, 0, 1] }), {
    slotIndex: 0,
    bankOrder: [3, 1, 2],
  });
});

test("MA drag: picks fill blanks in order and leave the bank", () => {
  assert.deepEqual(
    placeMaChoices({ indices: [3, 1], slotCount: 2, slots: [null, null], bankOrder: [0, 1, 2, 3] }),
    { slots: [3, 1], bankOrder: [0, 2] },
  );
  // A tile already in a slot but not picked goes back to the bank.
  assert.deepEqual(
    placeMaChoices({ indices: [2], slotCount: 2, slots: [0, null], bankOrder: [1, 2, 3] }),
    { slots: [2, null], bankOrder: [1, 3, 0] },
  );
});

test("Match: tiles placed by voice leave the bank; freed tiles come back", () => {
  assert.deepEqual(syncMatchBank({ nextSlots: [2, null, 0], bank: [1, 2, 0], rightCount: 3 }), [1]);
  assert.deepEqual(syncMatchBank({ nextSlots: [null, null, 0], bank: [1], rightCount: 3 }), [1, 2]);
});
