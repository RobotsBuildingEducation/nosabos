import assert from "node:assert/strict";
import test from "node:test";
import { buildSpeakingSurfaceVoiceConfig } from "./speakingSurfaceVoice.js";

test("with the call off, the guide describes Tutor and waits for the learner to say start", () => {
  const ready = buildSpeakingSurfaceVoiceConfig({ surface: "tutor", stage: "ready", title: "Appearance Words" });
  assert.notEqual(ready.ready, false);
  assert.match(ready.hostingStyle, /call is off/);
  assert.match(ready.hostingStyle, /never start the call yourself/);
  assert.deepEqual(ready.allowedTools, ["next_item"]);
  assert.equal(ready.snapshot.lesson, "Appearance Words");

  const paused = buildSpeakingSurfaceVoiceConfig({ surface: "conversations", stage: "paused" });
  assert.match(paused.hostingStyle, /paused/);
  assert.deepEqual(paused.snapshot.buttons, ["Resume"]);
});

test("during the call the screen is not hosted; the lessons list and a preview are", () => {
  assert.equal(buildSpeakingSurfaceVoiceConfig({ surface: "tutor", stage: "live" }).ready, false);
  assert.match(buildSpeakingSurfaceVoiceConfig({ surface: "tutor", stage: "lessons", level: "C1" }).hostingStyle, /lessons list is open on level C1/);
  const preview = buildSpeakingSurfaceVoiceConfig({ surface: "tutor", stage: "preview", title: "Hopes" });
  assert.match(preview.hostingStyle, /'Hopes'/);
  assert.deepEqual(preview.allowedTools, []);
});
