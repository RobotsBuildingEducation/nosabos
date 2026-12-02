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

  if (Array.isArray(payload.choiceIndices) && payload.choiceIndices.length) {
    const seen = new Set();
    const ordered = [];
    for (const raw of payload.choiceIndices) {
      const idx = Number(raw);
      if (Number.isInteger(idx) && idx >= 0 && idx < options.length && !seen.has(idx)) {
        seen.add(idx);
        ordered.push(idx);
      }
    }
    if (ordered.length === options.length) {
      return ordered;
    }
  }

  const spoken = normalizeVoiceText(payload.answer || "");
  if (!spoken) return [];

  const tiles = options.map((opt, index) => {
    const norm = normalizeVoiceText(opt);
    return {
      index,
      norm,
      words: norm.split(" ").filter(Boolean),
      compact: norm.replace(/\s+/g, ""),
    };
  });

  // 1) Token-aligned scan for spaced scripts (prevents matching short words
  //    like "la" or "a" inside longer unrelated words).
  const spokenWords = spoken.split(" ").filter(Boolean);
  if (spokenWords.length > 0 && !isUnspacedText(spoken)) {
    const used = new Set();
    const ordered = [];
    let pos = 0;
    while (pos < spokenWords.length && used.size < tiles.length) {
      let bestTile = null;
      for (const tile of tiles) {
        if (used.has(tile.index) || !tile.words.length) continue;
        if (pos + tile.words.length > spokenWords.length) continue;
        let matches = true;
        for (let k = 0; k < tile.words.length; k += 1) {
          if (spokenWords[pos + k] !== tile.words[k]) {
            matches = false;
            break;
          }
        }
        if (matches && (!bestTile || tile.words.length > bestTile.words.length)) {
          bestTile = tile;
        }
      }
      if (bestTile) {
        used.add(bestTile.index);
        ordered.push(bestTile.index);
        pos += bestTile.words.length;
      } else {
        pos += 1;
      }
    }
    if (ordered.length === tiles.length) {
      return ordered;
    }
  }

  // 2) Compact scan for unspaced scripts (Japanese/Chinese) or slight spacing
  //    differences from ASR (e.g., compound words split/joined).
  const compactSpoken = spoken.replace(/\s+/g, "");
  if (compactSpoken) {
    const used = new Set();
    const ordered = [];
    let cursor = 0;
    while (cursor < compactSpoken.length && used.size < tiles.length) {
      let bestTile = null;
      for (const tile of tiles) {
        if (used.has(tile.index) || !tile.compact) continue;
        if (
          compactSpoken.startsWith(tile.compact, cursor) &&
          (!bestTile || tile.compact.length > bestTile.compact.length)
        ) {
          bestTile = tile;
        }
      }
      if (bestTile) {
        used.add(bestTile.index);
        ordered.push(bestTile.index);
        cursor += bestTile.compact.length;
      } else {
        cursor += 1;
      }
    }
    if (ordered.length === tiles.length) {
      return ordered;
    }
  }

  return [];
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
          "Could not match all words in order. Ask the learner to say the full phrase clearly, or pass choiceIndices in order.",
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
 * Builds the `useHandsFreeVoiceAdapter` config (minus runtime handlers) for
 * StoryComprehension across all stages: generation failure, listening, spoken
 * dialogue turn, and comprehension checkpoint.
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
  selected = [],
  questionVisible = false,
  result = null,
  canSkip = false,
} = {}) {
  const storyLabel = mode === "radio" ? "radio story" : "conversation story";

  if (generationError && !episode) {
    return {
      id: "lesson-stories",
      courseKind: "learn",
      priority: 45,
      itemKey: `story-comp:${mode}:failed`,
      hostingStyle:
        "The story failed to load. Briefly let the learner know and immediately call next_item to try generating a fresh story (or skip_item if they prefer).",
      snapshot: {
        screenStatus: "generation_failed",
        mode,
        message: "The story episode failed to generate.",
      },
      allowedTools: [
        "next_item",
        ...(canSkip ? ["skip_item"] : []),
        "pause_or_end_voice_mode",
      ],
    };
  }

  if (!episode || !episodeReady || !segment) {
    return null;
  }

  const totalParts = Array.isArray(episode.segments) ? episode.segments.length : 1;
  const partNumber = part + 1;
  const titleKey = episode.title || displayTitle || mode;

  // Stage 2: Learner's spoken dialogue line inside the story
  if (awaitingSpeech && currentTurn?.target) {
    const passed = speechResult?.correct === true;
    const failed = speechResult?.correct === false;
    return {
      id: "lesson-stories",
      courseKind: "learn",
      priority: 45,
      itemKey: `story-comp:${mode}:${titleKey}:p${part}:speech:${currentTurn.target}`,
      hostingStyle:
        "It's the learner's turn to speak their character's line in this story! Tell them briefly what line to say (share the meaning if helpful, or call play_reference_audio if they want to hear it pronounced first), then wait for them to say it and call submit_answer with what they said. Once it passes, celebrate briefly and call next_item when they're ready to hear the rest of the scene.",
      snapshot: {
        stage: "speak_turn",
        mode,
        title: displayTitle,
        partNumber,
        totalParts,
        speaker: currentTurn.speaker || "You",
        lineToSay: currentTurn.target,
        translation: speechTranslationText || currentTurn.support || "",
        result: speechResult === null ? "unanswered" : passed ? "correct" : "incorrect",
        ...(failed && speechResult?.explanation ? { feedback: speechResult.explanation } : {}),
      },
      allowedTools: [
        ...(passed ? [] : ["submit_answer"]),
        "play_reference_audio",
        ...(passed ? ["next_item"] : []),
        ...(canSkip ? ["skip_item"] : []),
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
    const hostingStyle =
      qType === "true_false"
        ? "Read the true/false comprehension statement aloud naturally and ask if it's true or false. Map their answer to choiceIndex in submit_answer. Offer play_reference_audio if they want to replay the clip."
        : qType === "reply"
          ? "Ask the learner how they would reply in the scene and read the 3 target-language options naturally. Map their spoken choice (by phrase, meaning, or A/B/C) to choiceIndex in submit_answer."
          : qType === "select_words"
            ? `Read the prompt and list the ${question.options?.length || 4} word options clearly, asking which ${requiredSelections} words were in the clip (offer play_reference_audio to replay the excerpt). Map their picks to choiceIndices in submit_answer.`
            : qType === "order_words"
              ? "Ask the learner to say the phrase they heard in order WITHOUT reading the full answer aloud (call play_reference_audio if they want to hear the excerpt again, and only share 2-3 scrambled words if they ask for a hint). Pass their spoken phrase in answer (or tile choiceIndices in order) to submit_answer."
              : "Read the comprehension question and its choices naturally. Accept any direct or paraphrased answer (letter, number, or meaning) and map it to choiceIndex in submit_answer. Offer play_reference_audio if they want to replay the clip.";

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
        isLastPart: partNumber >= totalParts,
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
            }
          : {}),
        requiredSelections,
        canReplayAudio: true,
        result: result === null ? "unanswered" : result ? "correct" : "incorrect",
        ...(result !== null && question.explanation
          ? { explanation: question.explanation }
          : {}),
      },
      allowedTools: [
        ...(result === null ? ["submit_answer"] : []),
        "play_reference_audio",
        ...(result !== null ? ["next_item"] : []),
        ...(canSkip ? ["skip_item"] : []),
        "pause_or_end_voice_mode",
      ],
    };
  }

  // Stage 1: Listen to the segment audio before the question unlocks
  const isAudioActive = playback === "loading" || playback === "playing";
  return {
    id: "lesson-stories",
    courseKind: "learn",
    priority: 45,
    itemKey: `story-comp:${mode}:${titleKey}:p${part}:listen`,
    hostingStyle: isAudioActive
      ? "The story characters are currently performing this scene aloud. Stay silent until the audio finishes."
      : part === 0 && !hasPlayed
        ? `Briefly introduce this ${storyLabel} ("${displayTitle}", part 1 of ${totalParts}) in 1 short sentence in the learner's support language, then IMMEDIATELY call play_reference_audio so the characters perform the scene in their own native voices. Do NOT read the dialogue lines yourself unless play_reference_audio fails.`
        : `Immediately call play_reference_audio so the characters perform part ${partNumber} of ${totalParts} in their own native voices. Do NOT read the dialogue lines yourself unless play_reference_audio fails.`,
    snapshot: {
      stage: "listen",
      mode,
      title: displayTitle,
      partNumber,
      totalParts,
      hasPlayed,
      playback,
      speakers: [...new Set((segment.turns || []).map((t) => t.speaker).filter(Boolean))],
    },
    allowedTools: [
      "play_reference_audio",
      "next_item",
      ...(canSkip ? ["skip_item"] : []),
      "pause_or_end_voice_mode",
    ],
  };
}
