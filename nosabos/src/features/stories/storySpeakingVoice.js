// Pure voice-orchestration helpers for the Speaking story mode
// (SpeakingStoryMode in components/Stories.jsx): each story line is spoken by
// its character and the learner repeats it. The voice is the communicator —
// it relays what the screen shows and presses its controls; the app grades.

const ADAPTER_BASE = { id: "lesson-stories", courseKind: "learn", priority: 45 };

/**
 * Which stage of the Speaking story screen is showing:
 * - "loading": the story is still being written (loading screen, or the next
 *   line hasn't streamed in yet) — not hostable
 * - "error": "couldn't create the story" + Try again
 * - "line": a line is on screen to listen to and repeat
 */
export function speakingStoryStage({
  isLoading = false,
  hasStory = false,
  generationError = false,
  hasLine = false,
} = {}) {
  if (generationError && !hasStory) return "error";
  if (isLoading || !hasStory || !hasLine) return "loading";
  return "line";
}

/**
 * The feedback card under the line, as one sentence the voice relays:
 * "Well done! Score: 92%. +1 XP. Story progress: 40%." / "Almost! <tips>".
 */
export function speakingFeedbackRelay(feedback = null, { progressPercent = null } = {}) {
  if (!feedback) return "";
  const parts = [feedback.label ? `${feedback.label}!` : ""];
  if (feedback.ok) {
    if (typeof feedback.score === "number") parts.push(`Score: ${feedback.score}%.`);
    if (feedback.xp > 0) parts.push(`+${feedback.xp} XP.`);
  } else if (feedback.tips) {
    parts.push(feedback.tips);
  }
  if (typeof progressPercent === "number") parts.push(`Story progress: ${progressPercent}%.`);
  return parts.filter(Boolean).join(" ").replace(/!!+/g, "!");
}

/**
 * The `useHandsFreeVoiceAdapter` config (minus handlers) for every stage of
 * the Speaking story screen.
 */
export function buildSpeakingStoryVoiceConfig({
  stage = "loading",
  title = "",
  errorMessage = "",
  retryLabel = "Try again",
  skipLabel = "Skip",
  canSkip = false,
  lineIndex = 0,
  totalLines = 0,
  moreLinesComing = false,
  isCharacterStory = false,
  character = "",
  line = "",
  isLastLine = false,
  checking = false,
  feedback = null,
  progressPercent = null,
  translationOnScreen = "",
  translating = false,
  sessionXp = 0,
  screenMicListening = false,
  recordLabel = "Record",
  nextLabel = "Next",
} = {}) {
  const skipTools = canSkip ? ["skip_item"] : [];

  if (stage === "loading") {
    return {
      ...ADAPTER_BASE,
      // Never described until the learner could see it; the flip to ready
      // prompts exactly once.
      ready: false,
      itemKey: "story-speak:loading",
      hostingStyle: "The story is still being written on screen.",
      snapshot: { screen: "story_speaking", status: "creating_story" },
      allowedTools: [...skipTools, "pause_or_end_voice_mode"],
    };
  }

  if (stage === "error") {
    return {
      ...ADAPTER_BASE,
      itemKey: "story-speak:error",
      hostingStyle: `The screen says the story couldn't be created and shows a '${retryLabel}' button. Tell the learner that in one short sentence and offer to try again (next_item presses '${retryLabel}')${canSkip ? " or skip to another activity (skip_item)" : ""}.`,
      snapshot: {
        screen: "story_speaking",
        screenStatus: "generation_failed",
        message: errorMessage || "The story couldn't be created.",
        buttons: [retryLabel, ...(canSkip ? [skipLabel] : [])],
      },
      allowedTools: ["next_item", ...skipTools, "pause_or_end_voice_mode"],
    };
  }

  const lineNumber = lineIndex + 1;
  const result = feedback ? (feedback.ok ? "correct" : "incorrect") : "unanswered";
  const passed = result === "correct";
  const speaker = isCharacterStory && character ? character : "the narrator";
  const translateNote =
    " If they ask what the line means, call reveal_answer (presses the line's Translate button) and read the translation it returns — never translate it yourself.";
  const skipNote = canSkip
    ? ` skip_item presses '${skipLabel}', which skips this whole story activity (not just the line).`
    : "";

  let hostingStyle;
  if (checking) {
    hostingStyle =
      "The app is checking the learner's attempt on screen right now. Say at most a couple of words (like 'checking') and wait — the result appears on its own.";
  } else if (passed) {
    hostingStyle = isLastLine
      ? `The last line passed — the feedback card is on screen (feedback, storyProgressPercent). Relay it in 1 short sentence (the score, and the XP if any), then ask if they're ready to finish the story. When they are, call next_item (the '${nextLabel}' button), which ends the story and moves on.`
      : `The line passed — the feedback card is on screen (feedback, storyProgressPercent). Relay it in 1 short sentence (the score, and the XP if any), then ask if they're ready for the next line. When they are, call next_item (the '${nextLabel}' button).`;
  } else if (result === "incorrect") {
    hostingStyle = `The attempt didn't pass: the screen shows '${feedback.label}' with tips (feedback.tips). Relay the tips in 1 short sentence, offer to play the line again (play_reference_audio), and invite them to say it again — then call submit_answer with exactly what they said.${skipNote}`;
  } else if (screenMicListening) {
    hostingStyle =
      "The learner is recording on the screen's own mic right now: stay completely quiet; the app grades it and the result appears on its own.";
  } else if (lineNumber === 1) {
    hostingStyle = `Speaking story: "${title}". In one short sentence in the support language, tell the learner they'll hear each line from ${isCharacterStory ? "the characters" : "the narrator"} and repeat it. Then call play_reference_audio so ${speaker} says line 1 in their own voice — never read lineToRepeat yourself unless play_reference_audio fails. When it has played, say 'Your turn' and wait; call submit_answer with exactly what they said (the app grades it).${translateNote}${skipNote}`;
  } else {
    hostingStyle = `Line ${lineNumber}${totalLines && !moreLinesComing ? ` of ${totalLines}` : ""}. Say a 2-3 word cue (like 'Next line') and call play_reference_audio so ${speaker} says it — never read lineToRepeat yourself unless play_reference_audio fails. Then wait for the learner to repeat it and call submit_answer with exactly what they said.${translateNote}`;
  }

  const buttons = passed
    ? [nextLabel]
    : [recordLabel, ...(canSkip ? [skipLabel] : [])];

  return {
    ...ADAPTER_BASE,
    itemKey: `story-speak:${title}:line-${lineIndex}:${line}`,
    hostingStyle,
    snapshot: {
      screen: "story_speaking",
      title,
      storyKind: isCharacterStory ? "dialogue" : "narration",
      lineNumber,
      ...(totalLines
        ? moreLinesComing
          ? { linesSoFar: totalLines }
          : { totalLines }
        : {}),
      ...(moreLinesComing ? { moreLinesComing: true } : { isLastLine }),
      ...(isCharacterStory && character ? { character } : {}),
      lineToRepeat: line,
      result,
      ...(checking ? { checking: true } : {}),
      ...(feedback
        ? {
            feedback: {
              label: feedback.label || "",
              ...(typeof feedback.score === "number" ? { score: feedback.score } : {}),
              ...(feedback.xp > 0 ? { xp: feedback.xp } : {}),
              ...(feedback.tips ? { tips: feedback.tips } : {}),
            },
          }
        : {}),
      ...(feedback && typeof progressPercent === "number"
        ? { storyProgressPercent: progressPercent }
        : {}),
      ...(translationOnScreen ? { translationOnScreen } : {}),
      ...(translating ? { translating: true } : {}),
      ...(sessionXp > 0 ? { sessionXp } : {}),
      ...(screenMicListening ? { screenMicListening: true } : {}),
      buttons,
    },
    allowedTools: [
      ...(!passed && !checking ? ["submit_answer"] : []),
      "play_reference_audio",
      "reveal_answer",
      ...(passed ? ["next_item"] : []),
      ...skipTools,
      "pause_or_end_voice_mode",
    ],
  };
}
