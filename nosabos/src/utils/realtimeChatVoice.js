// src/utils/realtimeChatVoice.js
//
// Pure voice-orchestration helpers for the lesson Chat module
// (components/RealTimeTest.jsx): a live spoken conversation with an AI
// partner that must reach an on-screen goal.
//
// Two voices share this screen, one at a time:
// - the hands-free voice (the communicator) relays the screen around the
//   call — the goal before it starts, a pause, the goal-complete card — and
//   presses Start / Resume / Next / Skip like the learner's hands;
// - the conversation partner (the app's own live session) owns the mic for
//   the call itself.
// The voice never talks during the call and never invents goal feedback.

const ADAPTER_BASE = Object.freeze({
  id: "lesson-realtime-chat",
  courseKind: "learn",
  priority: 45,
});
const PAUSE_TOOL = "pause_or_end_voice_mode";

const DEFAULT_LABELS = Object.freeze({
  start: "Start",
  resume: "Resume",
  next: "Next",
  skip: "Skip",
  helpMe: "Help me",
});

/**
 * Which part of the Chat screen is up:
 * - "loading": the goal is still being written — not hostable
 * - "live": the call is connecting/running/closing — the partner has the mic
 * - "paused": the call is paused (Resume on screen)
 * - "complete": goal met, call closed (Next on screen)
 * - "error": the call couldn't connect
 * - "intro": the goal with Start (and Skip) — before a call, or after one
 *   ended without meeting the goal
 */
export function realtimeChatStage({
  hasGoal = false,
  generatingGoal = false,
  status = "disconnected",
  isPaused = false,
  goalCompleted = false,
  error = "",
} = {}) {
  if (!hasGoal || generatingGoal) return "loading";
  if (isPaused || status === "paused") return "paused";
  if (status !== "disconnected") return "live";
  if (goalCompleted) return "complete";
  if (error) return "error";
  return "intro";
}

/** "✓ <feedback> +6 XP." — the goal-complete line, voiced. */
export function realtimeChatCompleteRelay({ feedback = "", xp = 0 } = {}) {
  const parts = [String(feedback || "").trim()];
  if (xp > 0) parts.push(`+${xp} XP.`);
  return parts.filter(Boolean).join(" ");
}

/**
 * `useHandsFreeVoiceAdapter` config (minus handlers) for the Chat screen.
 */
export function buildRealtimeChatVoiceConfig({
  stage = "loading",
  lessonTitle = "",
  goal = "",
  criteria = "",
  // The judge's last line under the goal (✓ teal when met, ! red when not).
  feedback = "",
  xpEarned = 0,
  // A call already happened on this goal (it ended or closed on its own).
  hadCall = false,
  canSkip = false,
  // "Help me" (starter phrase) is offered at foundation levels.
  canHelp = false,
  starterPhrase = null,
  errorMessage = "",
  labels = {},
} = {}) {
  const l = { ...DEFAULT_LABELS, ...labels };
  const skipTools = canSkip ? ["skip_item"] : [];
  const skipNote = canSkip
    ? ` skip_item presses '${l.skip}' (moves on to the next activity).`
    : "";

  if (stage === "loading" || stage === "live") {
    return {
      ...ADAPTER_BASE,
      // Loading: never described before it's visible. Live: the
      // conversation partner owns the mic until the call ends.
      ready: false,
      itemKey: `realtime-chat:${stage}`,
      hostingStyle:
        stage === "live"
          ? "The live conversation is running on screen."
          : "The chat goal is still being written on screen.",
      snapshot: { screen: "lesson_chat", status: stage === "live" ? "in_call" : "loading_goal" },
      allowedTools: [PAUSE_TOOL],
    };
  }

  const goalFields = {
    screen: "lesson_chat",
    ...(lessonTitle ? { lessonTitle } : {}),
    goal,
    ...(criteria ? { criteria } : {}),
  };

  if (stage === "complete") {
    return {
      ...ADAPTER_BASE,
      itemKey: `realtime-chat:complete:${goal}`,
      hostingStyle: `Goal complete: the call closed and the screen shows ✓ ${
        feedback ? `'${feedback}'` : "the goal checked off"
      }${xpEarned > 0 ? ` and +${xpEarned} XP` : ""}. Relay that in 1 short sentence, then ask if they're ready to move on. When they confirm, call next_item (presses '${l.next}': goes to the next activity).`,
      snapshot: {
        ...goalFields,
        result: "correct",
        ...(feedback ? { feedback } : {}),
        ...(xpEarned > 0 ? { xpEarned } : {}),
        buttons: [l.next],
      },
      allowedTools: ["next_item", PAUSE_TOOL],
    };
  }

  if (stage === "paused") {
    return {
      ...ADAPTER_BASE,
      itemKey: `realtime-chat:paused:${goal}`,
      hostingStyle: `The conversation is paused (the screen shows '${l.resume}'). Say so in 1 short sentence and offer to pick it back up. next_item presses '${l.resume}': the conversation partner reconnects and takes the mic — say at most 2-4 words before it (like 'Back to it').${skipNote}`,
      snapshot: {
        ...goalFields,
        status: "paused",
        ...(feedback ? { feedback } : {}),
        buttons: [l.resume, ...(canSkip ? [l.skip] : [])],
      },
      allowedTools: ["next_item", ...skipTools, PAUSE_TOOL],
    };
  }

  if (stage === "error") {
    return {
      ...ADAPTER_BASE,
      itemKey: `realtime-chat:error:${errorMessage}`,
      hostingStyle: `The conversation couldn't connect. Tell the learner in 1 short sentence and offer to try again (next_item presses '${l.start}')${canSkip ? " or move on (skip_item)" : ""}.`,
      snapshot: {
        ...goalFields,
        screenStatus: "connection_failed",
        ...(errorMessage ? { message: errorMessage } : {}),
        buttons: [l.start, ...(canSkip ? [l.skip] : [])],
      },
      allowedTools: ["next_item", ...skipTools, PAUSE_TOOL],
    };
  }

  // intro
  const helpNote =
    canHelp && !starterPhrase
      ? ` If they want help first, reveal_answer presses '${l.helpMe}' and returns a starter phrase to read them.`
      : "";
  const starterNote = starterPhrase
    ? " A starter phrase is showing (starterPhrase): read it if they ask for it again."
    : "";
  const handoff = `When they're ready, call next_item — it presses '${l.start}' and connects their conversation partner, who takes over the mic: say at most 2-4 words before it (like 'Connecting you now') and then stay silent.`;
  const hostingStyle = hadCall
    ? `The conversation ended before the goal was met; the screen shows the goal again with '${l.start}'${
        feedback ? ` and the last feedback ('${feedback}')` : ""
      }. In 1-2 short sentences relay ${feedback ? "that feedback and " : ""}the goal, and offer to try again. ${handoff}${helpNote}${skipNote}`
    : `Chat lesson: a live spoken conversation with an AI partner. The screen shows the goal${
        criteria ? " and what counts (criteria)" : ""
      }. In 1-2 short sentences in the support language, relay the goal${
        criteria ? " and what counts" : ""
      } — never make up extra tasks — then ask if they're ready to start. ${handoff}${helpNote}${skipNote}`;

  return {
    ...ADAPTER_BASE,
    itemKey: `realtime-chat:intro:${goal}:${hadCall ? "again" : "first"}`,
    hostingStyle: hostingStyle + starterNote,
    snapshot: {
      ...goalFields,
      ...(hadCall ? { conversationEnded: true } : {}),
      ...(feedback ? { feedback } : {}),
      ...(starterPhrase
        ? {
            starterPhrase: {
              target: starterPhrase.target || "",
              ...(starterPhrase.support ? { meaning: starterPhrase.support } : {}),
            },
          }
        : {}),
      buttons: [l.start, ...(canSkip ? [l.skip] : []), ...(canHelp ? [l.helpMe] : [])],
    },
    allowedTools: [
      "next_item",
      ...(canHelp ? ["reveal_answer"] : []),
      ...skipTools,
      PAUSE_TOOL,
    ],
  };
}
