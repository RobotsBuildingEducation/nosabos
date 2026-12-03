// Pure voice-orchestration helpers for StoryComprehension (radio & conversation modes).
// Maps spoken learner answers to all 5 checkpoint types (choice, true_false,
// reply, select_words, order_words), grades mid-story spoken learner lines, and
// builds the Hands-Free VoiceAdapter descriptor for every stage.

import {
  normalizeVoiceText,
  resolveVoiceChoiceIndex,
  resolveVoiceChoiceIndices,
} from "../../utils/handsFreeVoice.js";

const TRUE_POLARITY_RE =
  /^(?:true|yes|correct|right|yeah|yep|verdadero|cierto|si|vrai|oui|vero|wahr|ja|verdadeiro|sim|はい|本当|正しい|صحيح|نعم|सही|हाँ|对|是的|真的|верно|правда|да)$/i;
const FALSE_POLARITY_RE =
  /^(?:false|no|incorrect|wrong|nope|falso|mentira|faux|non|falsch|nein|いいえ|嘘|間違い|خطأ|لا|गलत|नहीं|错|不对|假的|неверно|ложь|нет)$/i;

function compactText(value = "") {
  return normalizeVoiceText(value).replace(/\s+/g, "");
}

function isUnspacedText(value = "") {
  return /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(String(value || ""));
}

/**
 * Matches a spoken phrase (or explicit ordered `choiceIndices`) onto the
 * shuffled tile indices of an `order_words` comprehension checkpoint while
 * preserving the learner's exact spoken order.
 */
export function resolveStoryOrderWordsIndices(payload = {}, options = []) {
  if (!Array.isArray(options) || options.length === 0) return [];

  const phrase = String(payload.answer || "").trim();
  if (!phrase) {
    const indices = payload.choiceIndices;
    if (!Array.isArray(indices) || indices.length !== options.length) return [];
    const ordered = indices.map(i => typeof i === "string" && i.trim() ? Number(i) : i);
    if (!ordered.every(i => Number.isInteger(i) && i >= 0 && i < options.length)) return [];
    return new Set(ordered).size === options.length ? ordered : [];
  }

  const unspaced = options.some(isUnspacedText);
  const separator = unspaced ? "" : " ";
  const normalize = (value) => {
    const words = normalizeVoiceText(value.replace(/\p{P}+/gu, " "));
    return unspaced ? words.replaceAll(" ", "") : words;
  };
  const tiles = options.map(normalize);
  const spoken = normalize(phrase);
  if (!spoken || tiles.some(tile => !tile)) return [];

  // Checkpoints contain at most eight tiles. Try another matching prefix when
  // overlapping tiles would otherwise leave part of the utterance unmatched.
  function match(remaining, ordered) {
    if (!remaining) return ordered.length === tiles.length ? ordered : null;
    for (const [index, tile] of tiles.entries()) {
      if (ordered.includes(index)) continue;
      if (remaining !== tile && !remaining.startsWith(tile + separator)) continue;
      const rest = remaining.slice(tile.length + separator.length);
      const complete = match(rest, [...ordered, index]);
      if (complete) return complete;
    }
    return null;
  }

  return match(spoken, []) || [];
}

function matchTrueFalsePolarity(rawAnswer, options) {
  const norm = normalizeVoiceText(rawAnswer);
  if (!norm) return -1;
  const wantsTrue = TRUE_POLARITY_RE.test(norm);
  const wantsFalse = !wantsTrue && FALSE_POLARITY_RE.test(norm);
  if (!wantsTrue && !wantsFalse) return -1;
  const matcher = wantsTrue ? TRUE_POLARITY_RE : FALSE_POLARITY_RE;
  return options.findIndex((opt) => matcher.test(normalizeVoiceText(opt)));
}

function scanMentionedOptions(rawAnswer, options) {
  const normAnswer = normalizeVoiceText(rawAnswer);
  if (!normAnswer) return [];
  const padded = ` ${normAnswer} `;
  const compactAns = normAnswer.replace(/\s+/g, "");
  const hits = [];
  options.forEach((opt, idx) => {
    const normOpt = normalizeVoiceText(opt);
    if (!normOpt) return;
    if (isUnspacedText(normOpt)) {
      if (compactAns.includes(compactText(normOpt))) hits.push(idx);
    } else if (padded.includes(` ${normOpt} `)) {
      hits.push(idx);
    }
  });
  return hits;
}

/**
 * Resolves a voice `submit_answer` payload against a StoryComprehension
 * checkpoint (`choice`, `true_false`, `reply`, `select_words`, `order_words`).
 */
export function resolveStoryComprehensionAnswer(
  question,
  payload = {},
  currentSelected = [],
) {
  if (!question || !Array.isArray(question.options) || !question.options.length) {
    return { ok: false, error: "No comprehension question is active right now." };
  }

  const options = question.options;
  const type = question.type;

  if (type === "choice" || type === "true_false" || type === "reply") {
    let idx = resolveVoiceChoiceIndex(payload, options);
    if (idx === -1 && type === "true_false") {
      idx = matchTrueFalsePolarity(payload.answer, options);
    }
    if (idx === -1) {
      return {
        ok: false,
        error:
          "Could not match that to one of the choices. Ask the learner to pick an option (A, B, or C) or repeat their choice.",
      };
    }
    return {
      ok: true,
      readyToSubmit: true,
      selected: [idx],
    };
  }

  if (type === "select_words") {
    const requiredCount = Math.max(
      1,
      Array.isArray(question.answer) && question.answer.length
        ? question.answer.length
        : 2,
    );
    const fromResolver = resolveVoiceChoiceIndices(payload, options);
    const fromScan =
      fromResolver.length < requiredCount && typeof payload.answer === "string"
        ? scanMentionedOptions(payload.answer, options)
        : [];
    const incoming = [...new Set([...fromResolver, ...fromScan])].filter(
      (idx) => Number.isInteger(idx) && idx >= 0 && idx < options.length,
    );

    if (!incoming.length) {
      return {
        ok: false,
        error: `Could not match those words to the options. Ask which ${requiredCount} words they heard.`,
      };
    }

    const base = Array.isArray(currentSelected)
      ? currentSelected.filter(
          (idx) => Number.isInteger(idx) && idx >= 0 && idx < options.length,
        )
      : [];
    const merged = [...new Set([...base, ...incoming])].slice(0, requiredCount);

    if (merged.length < requiredCount) {
      const remainingCount = requiredCount - merged.length;
      const pickedWords = merged.map((i) => `'${options[i]}'`).join(", ");
      const remainingWords = options
        .filter((_, idx) => !merged.includes(idx))
        .join(", ");
      return {
        ok: true,
        partial: true,
        readyToSubmit: false,
        selected: merged,
        message: `Selected ${pickedWords}. Ask for ${remainingCount} more word(s) from: ${remainingWords}.`,
      };
    }

    return {
      ok: true,
      readyToSubmit: true,
      selected: merged,
    };
  }

  if (type === "order_words") {
    const requiredCount =
      Array.isArray(question.answer) && question.answer.length
        ? question.answer.length
        : options.length;
    const ordered = resolveStoryOrderWordsIndices(payload, options);
    if (ordered.length !== requiredCount) {
      return {
        ok: false,
        error:
          "The phrase did not match the available tiles. Ask the learner to repeat the full phrase.",
      };
    }
    return {
      ok: true,
      readyToSubmit: true,
      selected: ordered,
    };
  }

  return { ok: false, error: `Unsupported story question type: ${type}` };
}

/**
 * Evaluates a learner's spoken dialogue line during an interactive story turn
 * without opening a second microphone stream.
 */
export function evaluateStorySpeechTurn(
  currentTurn,
  payload = {},
  {
    targetLang = "es",
    effectiveLang = "en",
    targetName = "",
    copy = {},
    evaluateAttempt = null,
    getReasonTips = null,
  } = {},
) {
  const spoken = String(payload.answer || "").trim();
  if (!spoken) {
    return { ok: false, error: "No spoken line received." };
  }
  if (!currentTurn?.target) {
    return { ok: false, error: "No spoken turn is waiting right now." };
  }
  const evaluation =
    typeof evaluateAttempt === "function"
      ? evaluateAttempt({
          recognizedText: spoken,
          confidence: 0.9,
          targetSentence: currentTurn.target,
          lang: targetLang,
        })
      : (() => {
          const normSpoken = normalizeVoiceText(spoken);
          const normTarget = normalizeVoiceText(currentTurn.target);
          const pass = Boolean(normSpoken && normSpoken === normTarget);
          return {
            pass,
            score: pass ? 1 : 0,
            reasons: pass ? [] : ["mismatch"],
          };
        })();
  const correct = Boolean(evaluation.pass);
  const tips =
    !correct && typeof getReasonTips === "function"
      ? getReasonTips(evaluation.reasons, {
          uiLang: effectiveLang,
          targetLabel: targetName,
        })
      : [];
  const explanation = correct
    ? ""
    : tips.join("\n\n") || copy.speechIncorrect || "";
  return {
    ok: true,
    correct,
    score: evaluation.score,
    explanation,
    lineToSay: currentTurn.target,
  };
}

/**
 * The feedback card after a checkpoint, as one sentence the voice relays:
 * the verdict, the right answer when it was missed, the explanation, and the
 * story progress bar — exactly what the card shows.
 */
export function storyQuestionRelay(
  question,
  correct,
  { correctLabel = "Correct", incorrectLabel = "Not quite", progressPercent = null } = {},
) {
  if (!question) return "";
  const rightAnswer = (question.answer || [])
    .map((i) => question.options?.[i])
    .filter(Boolean)
    .join(question.type === "order_words" ? " " : ", ");
  return [
    `${correct ? correctLabel : incorrectLabel}.`,
    !correct && rightAnswer ? `The answer: ${rightAnswer}.` : "",
    question.explanation || "",
    typeof progressPercent === "number" ? `Story progress: ${progressPercent}%.` : "",
  ]
    .filter(Boolean)
    .join(" ")
    .replace(/\.\.+/g, ".");
}

/**
 * Builds the `useHandsFreeVoiceAdapter` config (minus runtime handlers) for
 * StoryComprehension across all stages: still loading, generation failure,
 * listening, spoken dialogue turn, and comprehension checkpoint. The voice
 * relays what the screen shows and presses its buttons; the app grades.
 */
export function buildStoryComprehensionVoiceConfig({
  mode = "conversation",
  episode = null,
  episodeReady = false,
  generationError = false,
  part = 0,
  segment = null,
  question = null,
  displayTitle = "",
  hasPlayed = false,
  playback = "idle",
  awaitingSpeech = false,
  currentTurn = null,
  speechResult = null,
  speechTranslationText = "",
  speechTranslationShown = false,
  translating = false,
  selected = [],
  questionVisible = false,
  result = null,
  canSkip = false,
  audioError = false,
  saveError = false,
  screenMicListening = false,
  progressPercent = null,
  errorMessage = "",
  labels = {},
} = {}) {
  const storyLabel = mode === "radio" ? "radio story" : "conversation story";
  const label = {
    play: "Play",
    replay: "Replay",
    listen: "Listen",
    record: "Record",
    check: "Check",
    next: "Next",
    finish: "Finish",
    retry: "Try again",
    skip: "Skip",
    correct: "Correct",
    incorrect: "Not quite",
    speechIncorrect: "",
    ...labels,
  };
  const skipTools = canSkip ? ["skip_item"] : [];
  const skipNote = canSkip
    ? ` skip_item presses '${label.skip}', which skips this whole story activity.`
    : "";

  if (generationError && !episode) {
    return {
      id: "lesson-stories",
      courseKind: "learn",
      priority: 45,
      itemKey: `story-comp:${mode}:failed`,
      hostingStyle: `The screen says the story couldn't be created and shows a '${label.retry}' button. Tell the learner that in one short sentence and offer to try again (next_item presses '${label.retry}')${canSkip ? " or skip to another activity (skip_item)" : ""}.`,
      snapshot: {
        screenStatus: "generation_failed",
        mode,
        message: errorMessage || "The story episode failed to generate.",
        buttons: [label.retry, ...(canSkip ? [label.skip] : [])],
      },
      allowedTools: ["next_item", ...skipTools, "pause_or_end_voice_mode"],
    };
  }

  if (!episode || !episodeReady || !segment) {
    // Still being written: never described until the learner could use it
    // (a half-streamed episode has no checkpoint yet). The flip to ready
    // prompts exactly once.
    return {
      id: "lesson-stories",
      courseKind: "learn",
      priority: 45,
      ready: false,
      itemKey: `story-comp:${mode}:loading`,
      hostingStyle: `The ${storyLabel} is still being written on screen.`,
      snapshot: { mode, status: "creating_story" },
      allowedTools: [...skipTools, "pause_or_end_voice_mode"],
    };
  }

  const totalParts = Array.isArray(episode.segments) ? episode.segments.length : 1;
  const partNumber = part + 1;
  const isLastPart = partNumber >= totalParts;
  const titleKey = episode.title || displayTitle || mode;
  const isAudioActive = playback === "loading" || playback === "playing";
  const audioErrorSnap = audioError
    ? { audioError: "The story audio couldn't play." }
    : {};

  // Stage 2: Learner's spoken dialogue line inside the story
  if (awaitingSpeech && currentTurn?.target) {
    const passed = speechResult?.correct === true;
    const failed = speechResult?.correct === false;
    const hostingStyle = isAudioActive
      ? "The app is playing the line aloud right now. Stay quiet until it finishes."
      : screenMicListening
        ? "The learner is recording their line on the screen's own mic: stay completely quiet; the app grades it and the result appears on its own."
        : passed
          ? `The learner's line passed — the screen shows '${label.correct}' and the story progress (progressPercent). Celebrate in 1 short sentence, then ask if they're ready to hear the rest of the scene. When they are, call next_item (the '${label.next}' button).`
          : failed
            ? `The line didn't pass: the screen shows '${label.speechIncorrect || label.incorrect}' with tips (feedback) and a '${label.retry}' button. Relay the tips in 1 short sentence, offer to play the line (play_reference_audio), and invite them to say it again — then call submit_answer with exactly what they said.${skipNote}`
            : `It's the learner's turn to speak their character's line — the screen shows 'Your turn' with the line (lineToSay). Tell them it's their turn and read lineToSay once, clearly, in the target language (call play_reference_audio instead if they want to hear the app say it). Then wait and call submit_answer with exactly what they said (the app grades it). If they ask what it means, call reveal_answer (presses the line's Translate button) and read the translation it returns — never translate it yourself.`;
    return {
      id: "lesson-stories",
      courseKind: "learn",
      priority: 45,
      itemKey: `story-comp:${mode}:${titleKey}:p${part}:speech:${currentTurn.target}`,
      hostingStyle,
      snapshot: {
        stage: "speak_turn",
        mode,
        title: displayTitle,
        partNumber,
        totalParts,
        speaker: currentTurn.speaker || "You",
        lineToSay: currentTurn.target,
        result: speechResult === null ? "unanswered" : passed ? "correct" : "incorrect",
        ...(failed && speechResult?.explanation ? { feedback: speechResult.explanation } : {}),
        ...(speechResult && typeof progressPercent === "number" ? { progressPercent } : {}),
        ...(speechTranslationShown && speechTranslationText
          ? { translationOnScreen: speechTranslationText }
          : {}),
        ...(speechTranslationShown && translating ? { translating: true } : {}),
        ...(screenMicListening ? { screenMicListening: true } : {}),
        ...audioErrorSnap,
        buttons: passed
          ? [label.next]
          : failed
            ? [label.retry]
            : [label.record, ...(canSkip ? [label.skip] : [])],
      },
      allowedTools: [
        ...(passed ? [] : ["submit_answer"]),
        "play_reference_audio",
        ...(passed ? [] : ["reveal_answer"]),
        ...(passed ? ["next_item"] : []),
        ...skipTools,
        "pause_or_end_voice_mode",
      ],
    };
  }

  // Stage 3: Comprehension checkpoint question
  if (questionVisible && question) {
    const qType = question.type || "choice";
    const requiredSelections =
      Array.isArray(question.answer) && question.answer.length
        ? question.answer.length
        : 1;
    const graded = result !== null;
    const nextLabel = isLastPart ? label.finish : label.next;
    const askStyle =
      qType === "true_false"
        ? "Read the true/false comprehension statement aloud naturally and ask if it's true or false. Map their answer to choiceIndex in submit_answer."
        : qType === "reply"
          ? "Ask the learner how they would reply in the scene and read the 3 target-language options naturally. Map their spoken choice (by phrase, meaning, or A/B/C) to choiceIndex in submit_answer."
          : qType === "select_words"
            ? `Read the prompt and list the ${question.options?.length || 4} word options clearly, asking which ${requiredSelections} words were in the clip. Map their picks to choiceIndices in submit_answer (the tiles light up as they're picked).`
            : qType === "order_words"
              ? "Ask the learner to say the phrase they heard in order WITHOUT reading the full answer aloud (only share 2-3 scrambled words if they ask for a hint). Pass the full phrase exactly as spoken in answer to submit_answer — the tiles land in the answer box in that order. Use choiceIndices alone only when the learner explicitly selects tiles by position."
              : "Read the comprehension question and its choices naturally. Accept any direct or paraphrased answer (letter, number, or meaning) and map it to choiceIndex in submit_answer.";
    const replayNote =
      qType === "select_words" || qType === "order_words"
        ? ` play_reference_audio presses '${label.listen}' (replays the excerpt).`
        : " play_reference_audio replays the scene if they want to hear it again.";
    const hostingStyle = isAudioActive
      ? "The app is replaying audio right now. Stay quiet until it finishes."
      : graded
        ? `The checkpoint is graded — the feedback card shows '${result ? label.correct : label.incorrect}'${result ? "" : " with the right answer"}, the explanation, and the story progress (progressPercent). Relay it in 1-2 short sentences, then ask if they're ready to ${isLastPart ? "finish the story" : "move on to the next part"}. When they are, call next_item (the '${nextLabel}' button${isLastPart ? ", which completes the story" : ", which plays the next part"}).`
        : `${askStyle}${replayNote}${skipNote}`;

    const answerTiles =
      qType === "order_words"
        ? selected.map((i) => question.options?.[i]).filter(Boolean)
        : [];

    return {
      id: "lesson-stories",
      courseKind: "learn",
      priority: 45,
      itemKey: `story-comp:${mode}:${titleKey}:p${part}:q:${qType}:${question.prompt || ""}`,
      hostingStyle,
      snapshot: {
        stage: "question",
        mode,
        title: displayTitle,
        partNumber,
        totalParts,
        isLastPart,
        questionType: qType,
        prompt: question.prompt || "",
        options:
          qType === "order_words"
            ? undefined
            : (question.options || []).map((text, index) => ({
                index,
                label: String.fromCharCode(65 + index),
                text,
                selected: selected.includes(index),
              })),
        ...(qType === "order_words"
          ? {
              wordBankForHintOnly: (question.options || []).map((text, index) => ({
                index,
                text,
              })),
              ...(answerTiles.length && !graded
                ? { answerBoxOnScreen: answerTiles.join(" ") }
                : {}),
            }
          : {}),
        requiredSelections,
        canReplayAudio: true,
        result: !graded ? "unanswered" : result ? "correct" : "incorrect",
        ...(graded && question.explanation ? { explanation: question.explanation } : {}),
        ...(graded && !result
          ? {
              rightAnswer: (question.answer || [])
                .map((i) => question.options?.[i])
                .filter(Boolean)
                .join(qType === "order_words" ? " " : ", "),
            }
          : {}),
        ...(graded && typeof progressPercent === "number" ? { progressPercent } : {}),
        ...audioErrorSnap,
        ...(saveError ? { saveError: "The story's progress couldn't be saved. Finish tries again." } : {}),
        buttons: graded
          ? [nextLabel]
          : [label.check, ...(qType === "select_words" || qType === "order_words" ? [label.listen] : []), ...(canSkip ? [label.skip] : [])],
      },
      allowedTools: [
        ...(!graded ? ["submit_answer"] : []),
        "play_reference_audio",
        ...(graded ? ["next_item"] : []),
        ...skipTools,
        "pause_or_end_voice_mode",
      ],
    };
  }

  // Stage 1: Listen to the segment audio before the question unlocks
  const hostingStyle = isAudioActive
    ? "The story characters are performing this scene aloud right now. Stay silent until the audio finishes."
    : audioError
      ? `The screen says the story audio couldn't play. Say so in one short sentence and offer to try again (play_reference_audio presses '${label.play}')${canSkip ? " or skip the story (skip_item)" : ""}.`
      : part === 0 && !hasPlayed
        ? `Introduce this ${storyLabel} ("${displayTitle}", part 1 of ${totalParts}) in 1 short sentence in the learner's support language, then call play_reference_audio (the '${label.play}' button) so the characters perform the scene in their own native voices. Do NOT read the dialogue lines yourself unless play_reference_audio fails.`
        : `Part ${partNumber} of ${totalParts}. Say a 2-4 word cue, then call play_reference_audio (the '${label.play}' button) so the characters perform it in their own native voices. Do NOT read the dialogue lines yourself unless play_reference_audio fails.`;
  return {
    id: "lesson-stories",
    courseKind: "learn",
    priority: 45,
    itemKey: `story-comp:${mode}:${titleKey}:p${part}:listen`,
    hostingStyle,
    snapshot: {
      stage: "listen",
      mode,
      title: displayTitle,
      partNumber,
      totalParts,
      hasPlayed,
      playback,
      speakers: [...new Set((segment.turns || []).map((t) => t.speaker).filter(Boolean))],
      ...audioErrorSnap,
      buttons: [
        label.play,
        ...(hasPlayed ? [label.replay] : []),
        ...(canSkip ? [label.skip] : []),
      ],
    },
    allowedTools: [
      "play_reference_audio",
      "next_item",
      ...skipTools,
      "pause_or_end_voice_mode",
    ],
  };
}
