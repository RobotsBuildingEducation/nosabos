import assert from "node:assert/strict";
import test from "node:test";

import {
  buildConversationResponseCreateEvent,
  buildConversationTurnRules,
} from "./conversationRealtimePolicy.js";

const rules = {
  languageRule: "Respond only in Spanish.",
  level: "A1",
  goal: "LEARNER'S CURRENT GOAL: order a coffee",
  shepherdNote: "GOAL NOT YET MET",
  persona: "Rude and mean",
};

test("each turn repeats the language, the level and the goal, and ends on the personality", () => {
  const text = buildConversationTurnRules(rules);
  assert.match(text, /^Respond only in Spanish/);
  assert.match(text, /\(A1\)/);
  assert.match(text, /order a coffee/);
  assert.match(text, /GOAL NOT YET MET/);
  assert.match(text, /Rude and mean/);
  assert.ok(text.indexOf("Rude and mean") > text.indexOf("GOAL NOT YET MET"));
});

test("a turn without a goal or a personality leaves no blank lines behind", () => {
  const text = buildConversationTurnRules({ languageRule: "Respond only in Spanish." });
  assert.ok(!/\n\s*\n/.test(text));
});

test("the reply request points Gemini at the learner's turn and keeps the notes private", () => {
  const event = buildConversationResponseCreateEvent(rules);
  assert.equal(event.type, "response.create");
  assert.deepEqual(event.response.output_modalities, ["audio"]);
  assert.equal(event.response.metadata.kind, "conversation");
  assert.match(event.response.instructions, /^The learner has just finished speaking/);
  assert.match(event.response.instructions, /never read them aloud/);
  assert.match(event.response.instructions, /Rude and mean/);
});
