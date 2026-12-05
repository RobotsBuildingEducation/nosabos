// src/utils/speakingSurfaceVoice.js
//
// What the voice guide says about Tutor and Conversations while their call is
// off (the guide has the mic). The guide describes the screen and waits: it
// never starts a call the learner didn't ask for. During the call the
// speaking partner has the mic, so the screen is not hosted.

const NAMES = { tutor: "Tutor", conversations: "Conversations" };

/**
 * stage: "live" (connecting/running/closing), "ready" (call off, Start on
 * screen), "paused" (Resume on screen), "lessons" (Tutor lessons list open),
 * "preview" (a Tutor lesson's preview open).
 */
export function buildSpeakingSurfaceVoiceConfig({
  surface = "tutor",
  stage = "ready",
  title = "",
  level = "",
} = {}) {
  const name = NAMES[surface] || "Speaking practice";
  const base = { id: `${surface}-speaking-surface`, courseKind: "speak", priority: 45 };
  if (stage === "live") {
    return {
      ...base,
      ready: false,
      itemKey: `${surface}:live`,
      hostingStyle: `The ${name} call is running; the speaking partner has the mic.`,
      snapshot: { screen: surface, status: "in_call" },
      allowedTools: [],
    };
  }
  if (stage === "lessons") {
    return {
      ...base,
      itemKey: `${surface}:lessons:${level}`,
      hostingStyle: `The Tutor lessons list is open${level ? ` on level ${level}` : ""}. Say so in 1 short sentence and tell the learner they can say a lesson's number or name to see it, another level, or close. Then wait.`,
      snapshot: { screen: "tutor_lessons", ...(level ? { level } : {}) },
      allowedTools: [],
    };
  }
  if (stage === "preview") {
    return {
      ...base,
      itemKey: `${surface}:preview:${title}`,
      hostingStyle: `A Tutor lesson preview is open${title ? `: '${title}'` : ""}. Say so in 1 short sentence and that they can say start to begin it, or go back. Then wait; never start it yourself.`,
      snapshot: { screen: "tutor_lesson_preview", ...(title ? { lesson: title } : {}) },
      allowedTools: [],
    };
  }
  const paused = stage === "paused";
  return {
    ...base,
    itemKey: `${surface}:${paused ? "paused" : "ready"}:${title}`,
    hostingStyle: paused
      ? `The ${name} call is paused${title ? ` (lesson '${title}')` : ""}. Say so in 1 short sentence and that they can say resume when ready. Then wait. next_item presses Resume, only when they ask.`
      : `${name} is open and the call is off${title ? `; the lesson is '${title}'` : ""}. Say so in 1 short sentence and that they can say start when they're ready. Then wait; never start the call yourself. next_item presses Start, only when they ask.`,
    snapshot: {
      screen: surface,
      status: paused ? "paused" : "call_off",
      ...(title ? { lesson: title } : {}),
      buttons: [paused ? "Resume" : "Start"],
    },
    allowedTools: ["next_item"],
  };
}
