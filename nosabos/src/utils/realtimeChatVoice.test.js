import test from "node:test";
import assert from "node:assert/strict";
import {
  buildRealtimeChatVoiceConfig,
  realtimeChatCompleteRelay,
  realtimeChatStage,
} from "./realtimeChatVoice.js";

const GOAL = {
  goal: "Order a coffee and ask the price",
  criteria: "Uses a polite request and asks how much it costs",
};

test("stage follows the screen around the call", () => {
  assert.equal(realtimeChatStage({ hasGoal: false }), "loading");
  assert.equal(realtimeChatStage({ hasGoal: true, generatingGoal: true }), "loading");
  assert.equal(realtimeChatStage({ hasGoal: true }), "intro");
  for (const status of ["connecting", "connected", "disconnecting", "pausing"]) {
    assert.equal(realtimeChatStage({ hasGoal: true, status }), "live");
  }
  // Goal met while the partner finishes its line: still the partner's mic.
  assert.equal(realtimeChatStage({ hasGoal: true, status: "connected", goalCompleted: true }), "live");
  assert.equal(realtimeChatStage({ hasGoal: true, goalCompleted: true }), "complete");
  assert.equal(realtimeChatStage({ hasGoal: true, status: "paused", isPaused: true }), "paused");
  assert.equal(realtimeChatStage({ hasGoal: true, error: "SDP exchange failed" }), "error");
});

test("loading and the live call are never hosted by the voice", () => {
  for (const stage of ["loading", "live"]) {
    const config = buildRealtimeChatVoiceConfig({ stage, ...GOAL });
    assert.equal(config.ready, false);
    assert.deepEqual(config.allowedTools, ["pause_or_end_voice_mode"]);
  }
});

test("intro relays the goal, then Start hands the mic to the partner", () => {
  const intro = buildRealtimeChatVoiceConfig({ stage: "intro", ...GOAL, canSkip: true });
  assert.notEqual(intro.ready, false);
  assert.equal(intro.snapshot.goal, GOAL.goal);
  assert.equal(intro.snapshot.criteria, GOAL.criteria);
  assert.deepEqual(intro.snapshot.buttons, ["Start", "Skip"]);
  assert.deepEqual(intro.allowedTools, ["next_item", "skip_item", "pause_or_end_voice_mode"]);
  assert.match(intro.hostingStyle, /next_item — it presses 'Start'/);
  assert.match(intro.hostingStyle, /stay silent/);
  assert.match(intro.hostingStyle, /never make up extra tasks/);
});

test("Help me is offered at foundation levels and its phrase is relayed once shown", () => {
  const offered = buildRealtimeChatVoiceConfig({ stage: "intro", ...GOAL, canHelp: true });
  assert.ok(offered.allowedTools.includes("reveal_answer"));
  assert.ok(offered.snapshot.buttons.includes("Help me"));
  assert.match(offered.hostingStyle, /reveal_answer presses 'Help me'/);

  const shown = buildRealtimeChatVoiceConfig({
    stage: "intro",
    ...GOAL,
    canHelp: true,
    starterPhrase: { target: "Un café, por favor.", support: "A coffee, please." },
  });
  assert.deepEqual(shown.snapshot.starterPhrase, {
    target: "Un café, por favor.",
    meaning: "A coffee, please.",
  });

  const none = buildRealtimeChatVoiceConfig({ stage: "intro", ...GOAL, canHelp: false });
  assert.ok(!none.allowedTools.includes("reveal_answer"));
});

test("a call that ended without the goal comes back as a fresh intro with the last feedback", () => {
  const first = buildRealtimeChatVoiceConfig({ stage: "intro", ...GOAL });
  const again = buildRealtimeChatVoiceConfig({
    stage: "intro",
    ...GOAL,
    hadCall: true,
    feedback: "Try asking how much it costs.",
  });
  assert.notEqual(first.itemKey, again.itemKey);
  assert.equal(again.snapshot.conversationEnded, true);
  assert.equal(again.snapshot.feedback, "Try asking how much it costs.");
  assert.match(again.hostingStyle, /ended before the goal was met/);
});

test("goal complete: relays ✓ feedback + XP and next_item presses Next", () => {
  const done = buildRealtimeChatVoiceConfig({
    stage: "complete",
    ...GOAL,
    feedback: "¡Muy bien! You ordered politely.",
    xpEarned: 6,
  });
  assert.equal(done.snapshot.result, "correct");
  assert.equal(done.snapshot.xpEarned, 6);
  assert.deepEqual(done.snapshot.buttons, ["Next"]);
  assert.deepEqual(done.allowedTools, ["next_item", "pause_or_end_voice_mode"]);
  assert.match(done.hostingStyle, /\+6 XP/);
  assert.equal(
    realtimeChatCompleteRelay({ feedback: "¡Muy bien!", xp: 6 }),
    "¡Muy bien! +6 XP.",
  );
});

test("paused offers Resume; a failed connect offers Start again", () => {
  const paused = buildRealtimeChatVoiceConfig({ stage: "paused", ...GOAL, canSkip: true });
  assert.deepEqual(paused.snapshot.buttons, ["Resume", "Skip"]);
  assert.ok(paused.allowedTools.includes("next_item"));
  assert.match(paused.hostingStyle, /next_item presses 'Resume'/);

  const failed = buildRealtimeChatVoiceConfig({ stage: "error", ...GOAL, errorMessage: "HTTP 500" });
  assert.equal(failed.snapshot.screenStatus, "connection_failed");
  assert.deepEqual(failed.snapshot.buttons, ["Start"]);
  assert.ok(!failed.allowedTools.includes("skip_item"));
});
