import assert from "node:assert/strict";
import test from "node:test";
import { LEVELS, levelById } from "./mictlanLevels.js";
import { abueloArms, xochitlArm, xochitlArms } from "./villageArms.js";
import { getVillageDescentCopy } from "./villageDescentCopy.js";
import { createDialogueMotion, dialoguePose } from "./villageDialogueMotion.js";
import { getVillageNoteCopy } from "./villageNoteCopy.js";
import {
  abueloGreeting, abueloRepeat, abueloThanks, deliveryLines, greeting, repeatGreeting,
  xochitlNoteLines, xochitlThanksLines,
} from "./villageVoice.js";

const moods = (lines) => lines.map((line) => line.mood);

test("the dog gets a listening reaction, and only first hellos get a wave", () => {
  assert.deepEqual(moods(greeting), ["listen", "hello"]);
  assert.deepEqual(moods(abueloGreeting), ["hello", "listen", "hungry"]);
  assert.deepEqual(moods(abueloThanks), ["grateful", "remember"]);
  assert.deepEqual(moods(repeatGreeting), ["welcome"]);
  assert.deepEqual(moods(abueloRepeat), ["grateful"]);
  assert.equal(dialoguePose("hello", 0.5).wave, 1);
  assert.equal(dialoguePose("hello", 2).wave, 0);
  assert.equal(dialoguePose("welcome").wave, 0);
  assert.equal(dialoguePose("hungry").belly, 1);
  assert.equal(dialoguePose("grateful").heart, 1);
  assert.ok(dialoguePose("remember").gaze < 0);
});

test("letter reactions follow the story across languages and changes of speaker", () => {
  const english = getVillageDescentCopy("en");
  for (const language of ["en", "es", "pt", "it", "fr", "de", "ja", "hi", "ar", "zh"]) {
    const note = getVillageNoteCopy(language);
    assert.deepEqual(moods(xochitlNoteLines(note.xochitl, language)), ["worry", "sad"]);
    assert.deepEqual(moods(xochitlThanksLines([note.thanks], language)), ["grateful"]);
    const words = getVillageDescentCopy(language);
    for (const level of LEVELS) {
      const lines = deliveryLines(level, words, language);
      assert.deepEqual(moods(lines), moods(deliveryLines(level, english, "en")));
      for (const { mood, portrait, hold } of lines) {
        assert.ok(mood);
        const pose = dialoguePose(mood);
        assert.equal(pose.wave, 0);
        if (hold || portrait === "huitzilin") assert.equal(pose.letter, 1);
      }
      if (level.recipient === "abuelo") {
        assert.ok(lines.at(-2).practice);
        assert.equal(lines.at(-1).mood, "promise");
      }
    }
  }
  const lullaby = deliveryLines(levelById.apochcalolca, english, "en");
  assert.equal(lullaby.find((line) => line.text.startsWith("Xikochi,")).mood, "lullaby");
  const jaguar = deliveryLines(levelById.teocoyocualoyan, english, "en");
  assert.equal(jaguar.find((line) => line.text === "Nimoyolkokowa.").mood, "readSad");
});

test("a quick advance blends from the current gesture, closing returns to rest", () => {
  const motion = createDialogueMotion();
  const rest = dialoguePose(null);
  assert.deepEqual(motion("hello", 100), rest);
  const raising = motion("hello", 100.2);
  assert.ok(raising.wave > 0 && raising.wave < 1);
  assert.deepEqual(motion("listen", 100.2), raising);
  assert.deepEqual(motion("listen", 101), dialoguePose("listen"));
  motion(null, 101.1);
  assert.deepEqual(motion(null, 102), rest);
  motion("hello", 105);
  assert.equal(motion("hello", 105.5).wave, 1);
});

test("held lines settle and reduced motion shows a distinct still pose immediately", () => {
  const motion = createDialogueMotion();
  motion("grateful", 10);
  assert.ok(motion("grateful", 10.5).tilt > motion("grateful", 12).tilt);
  assert.deepEqual(motion("grateful", 13), motion("grateful", 600));
  for (const mood of ["hello", "listen", "sad", "hungry", "read", "lullaby", null]) {
    assert.deepEqual(motion(mood, 600, true), dialoguePose(mood));
    assert.deepEqual(motion(mood, 660, true), dialoguePose(mood));
  }
});

const distance = ([x, y], [a, b]) => Math.hypot(x - a, y - b);

test("Xochitl folds her arm from the letter to her heart without sweeping down or stretching", () => {
  const motion = createDialogueMotion();
  const shoulder = [0, 0];
  motion("read", 0);
  motion("read", 1);
  let previous;
  for (let frame = 0; frame < 60; frame++) {
    const pose = motion(frame < 18 ? "grateful" : "sad", 1 + frame / 60);
    const { elbow, wrist } = xochitlArm(shoulder, pose, motion.trail);
    assert.ok(distance(shoulder, elbow) <= 6.401);
    assert.ok(distance(elbow, wrist) <= 6.201);
    assert.ok(wrist[1] < 4, "hand stays above the waist");
    if (previous) assert.ok(distance(previous, wrist) < 2);
    previous = wrist;
  }
});

test("Xochitl's hand follows the arm without a jump or a wrist flip between gestures", () => {
  const moods = ["listen", "hello", "welcome", "surprise", "worry", "sad", "grateful", "remember", "tender", "read", "lullaby", null];
  const motion = createDialogueMotion();
  const shoulder = [0, 0];
  let frame = 0;
  let previous;
  for (const from of moods) {
    for (const to of moods) {
      for (const mood of [from, to]) {
        for (let i = 0; i < 40; i++) {
          const time = frame++ / 60;
          const pose = motion(mood, time);
          const { elbow, wrist, handLength, handAngle } = xochitlArm(shoulder, pose, motion.trail, time);
          assert.ok(distance(shoulder, elbow) > 3.2, `${from} → ${to}: upper arm`);
          assert.ok(distance(elbow, wrist) > 3.2, `${from} → ${to}: forearm`);
          assert.ok(handLength >= 0.6);
          const forearm = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]);
          assert.ok(Math.cos(handAngle - forearm) > 0.94, `${from} → ${to}: wrist alignment`);
          if (previous) {
            assert.ok(distance(previous.wrist, wrist) < 1.8, `${from} → ${to}: travel in one frame`);
            assert.ok(Math.cos(handAngle - previous.handAngle) > 0.94, `${from} → ${to}: turn in one frame`);
          }
          previous = { wrist, handAngle };
        }
      }
    }
  }
  const lagging = createDialogueMotion();
  lagging("listen", 0);
  lagging("hello", 1);
  const pose = lagging("hello", 1.06);
  assert.ok(pose.wave > lagging.trail.wave, "the shoulder leads the wave");
  lagging("grateful", 3);
  assert.deepEqual(lagging("grateful", 9), lagging.trail, "and the hand settles with it");
});

test("at rest both free arms hang close to the side with a soft bend", () => {
  const pose = dialoguePose(null);
  const { near: girl } = xochitlArms((x, y) => [x, y], 0, pose);
  const { free } = abueloArms((x, y) => [x, y], 0, pose);
  for (const { shoulder, elbow, wrist } of [girl, free]) {
    assert.ok(Math.abs(elbow[0] - shoulder[0]) < 3.5);
    assert.ok(Math.abs(wrist[0] - elbow[0]) < 1);
    assert.ok(shoulder[1] < elbow[1] && elbow[1] < wrist[1]);
  }
});

test("Xochitl gestures from the near shoulder while the far arm stays at the edge of the blouse", () => {
  for (const mood of [null, "listen", "hello", "welcome", "grateful", "sad", "read"]) {
    const pose = dialoguePose(mood);
    const up = (x, y) => [x + pose.lean * Math.min(1, (-27 - y) / 11), y];
    const { near, far } = xochitlArms(up, pose.lean, pose);
    assert.ok(near.shoulder[0] < 0 && far.shoulder[0] > 0);
    assert.ok(far.wrist[0] > 5.5 && far.wrist[0] < 7, "the skirt partially covers the far hand");
    if (!mood || mood === "listen") {
      assert.ok(near.wrist[0] > -5.8 && near.wrist[0] < -3, "the near wrist overlaps the sash");
    }
    if (mood === "hello") assert.ok(near.wrist[0] < near.shoulder[0]);
    if (mood === "read" || mood === "welcome") assert.ok(near.wrist[0] > 3);
    if (mood === "sad") assert.ok(near.wrist[1] < -39 && near.wrist[0] > 0);
  }
});

test("Weyitatah keeps a relaxed wrist and a fixed grip as he leans, nods and reads", () => {
  const motion = createDialogueMotion();
  let frame = 0;
  for (const mood of ["hello", "listen", "hungry", "grateful", "remember", "hearLetter", "read", "promise", null]) {
    for (let i = 0; i < 60; i++) {
      const t = frame++ / 60;
      const pose = motion(mood, t);
      const sway = Math.sin(t * 0.5) * 0.3;
      const up = (x, y) => {
        const above = Math.max(0, Math.min(1, (-29 - y) / 12));
        return [x + (pose.lean + sway + 1.1) * above, y - Math.sin(t * 1.7) * 0.3 * above];
      };
      const { free, holding } = abueloArms(up, sway, pose, motion.trail);
      const [collar] = up(1, -38.8);
      assert.ok(free.shoulder[0] < collar - 3 && holding.shoulder[0] > collar + 3);
      const [shirtEdge] = up(6.65, holding.elbow[1]);
      assert.ok(holding.elbow[0] > shirtEdge, "his forearm clears the shirt to reach the stick");
      if (!mood && i > 30) {
        assert.ok(holding.elbow[0] - shirtEdge < 1.24, "his shirt covers part of the supporting elbow at rest");
      }
      assert.ok(free.elbow[0] < collar, "the free elbow stays on its own side");
      const [dx, dy] = free.wrist.map((v, j) => v - free.elbow[j]);
      const direction = Math.atan2(dy, dx);
      assert.ok(Math.cos(free.handAngle - direction) > 0.94);
      for (const { shoulder, elbow, wrist } of [holding, free]) {
        assert.ok(Math.abs(distance(shoulder, elbow) - 7.5) < 0.001);
        assert.ok(Math.abs(distance(elbow, wrist) - 6.6) < 0.001);
      }
      const { top, foot, grip, wrist } = holding;
      assert.ok(Math.abs(distance(top, grip) + distance(grip, foot) - 39.8) < 0.001);
      assert.ok(distance(wrist, grip) < 1.6);
    }
  }
});
