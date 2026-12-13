import assert from "node:assert/strict";
import test from "node:test";
import { resolveTutorLessonsVoiceCommand } from "./tutorLessonsVoice.js";

const lessons = [
  { titles: ["Family", "Familia"], status: "completed" },
  { titles: ["More Family", "Más familia"], status: "in_progress" },
  { titles: ["At the market", "En el mercado"], status: "available" },
  { titles: ["Directions"], status: "locked" },
];
const read = (text, options = {}) => resolveTutorLessonsVoiceCommand(text, { lessons, ...options });

test("picking a lesson on the Tutor lessons list by number, ordinal, or name", () => {
  for (const [phrase, index] of [
    ["let me see the second lesson", 1], ["Let me see the second lesson.", 1], ["open lesson three", 2],
    ["show me the market lesson", 2], ["the second one", 1], ["lesson 4", 3], ["more family", 1],
    ["the next lesson", 1], ["let me see the last one", 3], ["muéstrame la segunda lección", 1],
    ["abre la lección tres", 2],
  ]) {
    assert.deepEqual(read(phrase), { action: "preview", index }, phrase);
  }
});

test("starting and leaving from the list or a lesson preview", () => {
  assert.deepEqual(read("start the second lesson"), { action: "start", index: 1 });
  assert.deepEqual(read("empieza la primera lección"), { action: "start", index: 0 });
  assert.deepEqual(read("start it", { previewOpen: true }), { action: "start", index: -1 });
  assert.deepEqual(read("start the lesson", { previewOpen: true }), { action: "start", index: -1 });
  assert.deepEqual(read("go back", { previewOpen: true }), { action: "close_preview" });
  assert.deepEqual(read("close"), { action: "close_list" });
});

test("ordinary speech on the list is not read as a pick", () => {
  for (const phrase of ["I like my family", "let me see", "see you later", "I went to the market", "start the lesson", "my family is big"]) {
    assert.equal(read(phrase), null, phrase);
  }
});

test("fillers before a pick don't hide it", () => {
  assert.deepEqual(read("Actually, let me see the second lesson."), { action: "preview", index: 1 });
  assert.deepEqual(read("Okay so, open lesson three"), { action: "preview", index: 2 });
});

test("switching level, alone or followed by a pick", () => {
  for (const [phrase, level, then] of [
    ["move to C1 and let me see the second lesson", "C1", "let me see the second lesson"],
    ["Move to C1, and let me see the second lesson.", "C1", "let me see the second lesson"],
    ["let me see the second lesson in C1", "C1", "let me see the second lesson"],
    ["switch to B two then start the first lesson", "B2", "start the first lesson"],
    ["go to c one", "C1", ""], ["C1", "C1", ""], ["show me B2", "B2", ""], ["level C2", "C2", ""],
    ["next level", "+1", ""], ["previous level", "-1", ""],
    ["vamos a C1 y muéstrame la segunda lección", "C1", "muestrame la segunda leccion"],
  ]) {
    assert.deepEqual(read(phrase), { action: "level", level, then }, phrase);
  }
  assert.equal(read("I see one dog"), null);
  assert.deepEqual(read("doubt and desire", { lessons: [{ titles: ["Doubt and Desire"], status: "available" }] }), { action: "preview", index: 0 });
});

test("phrases from the 2026-12-03 voice test", () => {
  const preview = { previewOpen: true };
  assert.deepEqual(read("Let's start that lesson.", preview), { action: "start", index: -1 });
  assert.deepEqual(read("Let's start that lesson. Let's start that lesson. Tutor lessons, let's start it.", preview), { action: "start", index: -1 });
  assert.deepEqual(read("let's go", preview), { action: "start", index: -1 });
  assert.deepEqual(read("In Tutor lessons.", preview), { action: "already_open" });
  assert.deepEqual(read("Tutor lessons"), { action: "already_open" });
  assert.deepEqual(read("Okay, go to B1 and then open up the third lesson. Let me see it."), { action: "level", level: "B1", then: "open up the third lesson" });
  assert.deepEqual(read("open up the third lesson. Let me see it."), { action: "preview", index: 2 });
  assert.deepEqual(read("Okay, go to lesson B2."), { action: "level", level: "B2", then: "" });
  assert.equal(read("main lessons"), null, "the main skill tree is still reachable");
});
