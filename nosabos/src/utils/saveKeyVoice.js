// What the hands-free voice knows and may do while the save-your-key window is
// open. The key itself is never passed in here, so the voice can't say it.
export const SAVE_KEY_ADAPTER_ID = "save-key";
// Above the daily goal, which it follows; below a companion unlock.
export const SAVE_KEY_PRIORITY = 126;

const closeToolFor = (nextLabel) =>
  nextLabel ? "advance_to_next_course" : "next_item";

const askToContinue = (nextLabel) =>
  `ask if they're ready to ${nextLabel ? `go on to ${nextLabel}` : "keep learning"}. When they are, call ${closeToolFor(nextLabel)}`;

/** `useHandsFreeVoiceAdapter` config, minus the handlers. */
export function buildSaveKeyVoiceConfig({
  t,
  isCopied = false,
  // Copying failed even on a tap: the window shows the whole key to select.
  isBlocked = false,
  // Goes up when the learner taps Copy, so the voice reacts to it. After a
  // spoken copy it stays put: the voice has already said so.
  copyTaps = 0,
  needsTap = false,
  nextLabel = "",
}) {
  const closeTool = closeToolFor(nextLabel);
  const hosting = isBlocked
    ? `This browser won't let the app copy, so the whole key is now shown on screen. In 1-2 short sentences, ask them to select it there and keep it somewhere safe outside this app. Then ${askToContinue(nextLabel)}.`
    : isCopied
      ? `The learner just copied their key. In 1-2 short sentences, tell them it's copied and to paste it somewhere safe outside this app now, because it can't be recovered for them. Then ${askToContinue(nextLabel)}.`
      : `A short stop between a finished task and what comes next. Lead in lightly (e.g. "One quick thing first"), then in 1-2 short sentences say they now have progress worth keeping, and that their secret key is how they get back to it on any device. Ask if you should copy it for them now. When they say yes or "save it", call bookmark_current_item: here it copies the key. If they'd rather not, don't push: call ${closeTool} right away.`;
  return {
    id: SAVE_KEY_ADAPTER_ID,
    courseKind: "save_key",
    priority: SAVE_KEY_PRIORITY,
    itemKey: `save-key:${copyTaps}`,
    hostingStyle: `${hosting} You are never given the key: if they ask you to read it out, say it's private and only shown on their screen, and offer to copy it. If they ask what it's for or why, answer from whatItsFor. If they ask how to install the app, call reveal_answer: it opens the steps on screen.`,
    snapshot: {
      title: t("title"),
      message: t("body"),
      keyCopied: isCopied,
      copyButton: t("copySecretKey"),
      copyNeedsTheirTap: needsTap && !isCopied,
      warning: t("keepSafe"),
      whatItsFor: saveKeyUses(t),
      whereToFindItLater: t("findAgain"),
      nextTask: nextLabel,
    },
    allowedTools: [
      "bookmark_current_item",
      "request_explanation",
      "reveal_answer",
      closeTool,
      "skip_item",
      "navigate_app",
      "pause_or_end_voice_mode",
    ],
  };
}

const saveKeyUses = (t) =>
  ["device", "platform", "apps"].map(
    (use) => `${t(`${use}Title`)}: ${t(`${use}Body`)}`,
  );

/** What the voice is told after it tried to copy the key. */
export function saveKeyCopyResult({ t, copied, nextLabel = "" }) {
  return copied
    ? {
        ok: true,
        keyCopied: true,
        instruction: `The key is copied. In 1-2 short sentences, tell them so and to paste it somewhere safe outside this app now, because it can't be recovered for them. Then ${askToContinue(nextLabel)}. Stop and wait for their reply first.`,
      }
    : {
        ok: true,
        keyCopied: false,
        needsTheirTap: true,
        instruction: `Nothing is copied yet: this browser only lets a finger copy. In 1 short sentence, ask them to tap the "${t("copySecretKey")}" button on screen, then wait. The app tells you when they have. Don't call bookmark_current_item again. If they'd rather not, call ${closeToolFor(nextLabel)}.`,
      };
}

export function saveKeyExplanation(t) {
  return {
    ok: true,
    explanation: [t("body"), ...saveKeyUses(t), t("keepSafe")].join(" "),
    instruction:
      "Answer in 2 short sentences from `explanation`, in your own words. Then offer to copy the key if it isn't copied yet.",
  };
}

export function saveKeyInstallResult(steps) {
  return {
    ok: true,
    installSteps: steps,
    instruction:
      "The install steps are now open on screen. Say them briefly and in order, then ask if they'd like to go on.",
  };
}

/** Closing without a copy still tells them where the key can be found. */
export function saveKeyCloseResult({ t, isCopied }) {
  return {
    ok: true,
    message: "Closed the secret key window.",
    ...(isCopied ? {} : { relay: t("findAgain") }),
  };
}
