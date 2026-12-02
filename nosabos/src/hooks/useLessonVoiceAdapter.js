// src/hooks/useLessonVoiceAdapter.js
//
// Shared Phase 1 Hands-Free VoiceAdapter for Vocabulary.jsx and GrammarBook.jsx
// covering all core lesson modes: mc, ma, fill, translate, repeat, match
// (lightning round), speak, and flashcard. Yields automatically whenever
// mode === "delight" so DelightQuestionLab registers its own higher-priority
// adapter.

import { useHandsFreeVoiceAdapter } from "./useHandsFreeVoiceStore";
import {
  resolveVoiceChoiceIndex,
  resolveVoiceChoiceIndices,
  resolveVoicePairMatches,
  resolveVoiceTokensFromSentence,
} from "../utils/handsFreeVoice";
import { evaluateAttemptStrict } from "../utils/speechEvaluation";

export function useLessonVoiceAdapter({
  moduleType = "vocabulary",
  mode = "",
  targetLang = "es",
  isFinalQuiz = false,
  lessonTitle = "",
  // Active question state
  loading = false,
  generationFailed = false,
  lastOk = null,
  recentXp = 0,
  xpPending = false,
  retryXp,
  assistantSupportText = "",
  explanationText = "",
  // Mode-specific fields
  fill = {},
  mc = {},
  ma = {},
  match = {},
  translate = {},
  speak = {},
  flashcard = {},
  // Handlers
  handlers = {},
}) {
  const isDelight = mode === "delight";
  const isReady = !isDelight && !loading && !generationFailed && Boolean(mode);

  const hostingStyle = (() => {
    switch (mode) {
      case "mc":
        return "Read the prompt and choices naturally. Accept ANY bilingual, paraphrased, or direct answer (letter, number, meaning, or the phrase itself) and map their intent to choiceIndex in submit_answer.";
      case "ma":
        return "Tell the learner to pick all options that apply and read the options naturally. Map all matching choices they mention (by meaning, phrase, or letter) into choiceIndices in submit_answer.";
      case "fill":
        return "Read the sentence aloud with a natural pause for the blank and ask for the missing word. Call submit_answer with their spoken word (or extract the missing word if they speak the full sentence).";
      case "translate":
        return "Ask the learner to translate the sentence aloud WITHOUT reading the word bank (only share 2-3 bank words if they ask for a hint). Call submit_answer with their full spoken translation.";
      case "repeat":
        return "Read the target phrase aloud clearly and ask the learner to repeat it after you. Call submit_answer with what they said.";
      case "match":
        return "Host conversationally! Read the short list of left items and remaining right options naturally upfront so the learner can rattle off multiple/all matches at once OR go one by one. Map bilingual or paraphrased intent directly to leftIndex and rightIndex using `pairMatches` (array) in submit_answer; the app grades automatically once all pairs are matched.";
      case "speak":
        return "Guide this speaking drill: read the prompt (or model phrase to repeat/translate/complete) and invite the learner to say the target phrase aloud. Call submit_answer with their spoken attempt.";
      case "flashcard":
        return "Ask the learner what the flashcard concept means or how to say it. Call submit_answer with their spoken answer and wait for the grade. Use reveal_answer if they ask to see the answer and next_item when they are ready to move on.";
      default:
        return "Read the current prompt concisely and call submit_answer when the learner responds.";
    }
  })();

  let itemKey = "";
  let snapshot = {
    mode,
    lessonTitle,
    isFinalQuiz,
    result: lastOk === null ? "unanswered" : lastOk ? "correct" : "incorrect",
    xpEarned: recentXp || 0,
    ...(xpPending ? { xpPending: true } : {}),
  };

  if (mode === "fill" && fill.sentence) {
    itemKey = `fill:${fill.sentence}`;
    snapshot = {
      ...snapshot,
      sentence: fill.sentence,
      translation: fill.translation || "",
    };
  } else if (mode === "mc" && mc.sentence && Array.isArray(mc.choices) && mc.choices.length) {
    itemKey = `mc:${mc.sentence}`;
    snapshot = {
      ...snapshot,
      sentence: mc.sentence,
      options: mc.choices.map((c, idx) => ({
        index: idx,
        label: String.fromCharCode(65 + idx),
        text: c,
      })),
    };
  } else if (mode === "ma" && ma.sentence && Array.isArray(ma.choices) && ma.choices.length) {
    itemKey = `ma:${ma.sentence}`;
    snapshot = {
      ...snapshot,
      sentence: ma.sentence,
      options: ma.choices.map((c, idx) => ({
        index: idx,
        label: String.fromCharCode(65 + idx),
        text: c,
      })),
    };
  } else if (mode === "match" && Array.isArray(match.left) && match.left.length) {
    const slots = Array.isArray(match.slots) ? match.slots : [];
    const usedRight = new Set(slots.filter((ri) => ri !== null && ri !== undefined));
    const unmatchedLeft = match.left.filter(
      (_, idx) => slots[idx] === null || slots[idx] === undefined,
    );
    const remainingRight = (match.right || []).filter((_, idx) => !usedRight.has(idx));
    itemKey = `match:${match.stem || ""}:${match.left.join("|")}`;
    snapshot = {
      ...snapshot,
      stem: match.stem || "Match the pairs",
      totalPairs: match.left.length,
      matchedCount: slots.filter((ri) => ri !== null && ri !== undefined).length,
      leftItems: match.left.map((text, index) => ({
        index,
        text,
        matched: slots[index] !== null && slots[index] !== undefined,
      })),
      rightItems: (match.right || []).map((text, index) => ({
        index,
        text,
        used: usedRight.has(index),
      })),
      unmatchedLeft,
      remainingRightOptions: remainingRight,
    };
  } else if ((mode === "translate" || mode === "repeat") && translate.sentence) {
    itemKey = `${mode}:${translate.sentence}`;
    snapshot = {
      ...snapshot,
      sentence: translate.sentence,
      direction: translate.direction || "",
      wordBankForHintOnly: Array.isArray(translate.wordBank)
        ? translate.wordBank.slice(0, 6)
        : [],
    };
  } else if (mode === "speak" && (speak.prompt || speak.target)) {
    itemKey = `speak:${speak.target || speak.prompt}`;
    snapshot = {
      ...snapshot,
      variant: speak.variant || "repeat",
      prompt: speak.prompt || "",
      display: speak.stimulus || "",
      targetPhrase: speak.target || "",
      translation: speak.translation || "",
    };
  } else if (mode === "flashcard" && flashcard.concept) {
    itemKey = `lesson-fc:${flashcard.concept}`;
    snapshot = {
      ...snapshot,
      concept: flashcard.concept,
      answer: flashcard.answer || "",
      example: flashcard.example || "",
    };
  }

  const isStalledOrFailed =
    !isDelight &&
    !loading &&
    (generationFailed || (Boolean(mode) && !itemKey));

  useHandsFreeVoiceAdapter(
    isReady && itemKey
      ? {
          id: `lesson-${moduleType}`,
          courseKind: "learn",
          priority: 40,
          itemKey,
          hostingStyle: xpPending ? "The answer is correct. The XP save is unconfirmed. Use submit_answer to retry saving, or next_item to move on." : hostingStyle,
          snapshot,
          allowedTools: [
            ...(xpPending || (lastOk !== true && !(isFinalQuiz && lastOk === false)) ? ["submit_answer"] : []),
            ...(mode === "flashcard" ? ["reveal_answer"] : []),
            "request_hint",
            "request_explanation",
            "bookmark_current_item",
            ...(lastOk !== null || mode === "flashcard" ? ["next_item"] : []),
            ...(!isFinalQuiz ? ["skip_item"] : []),
            "pause_or_end_voice_mode",
          ],
          handlers: {
            submitAnswer: async (payload = {}) => {
              if (xpPending) return retryXp();
              if (lastOk === true || (isFinalQuiz && lastOk === false)) {
                return { ok: false, error: "This question has already been graded." };
              }
              if (mode === "flashcard") {
                return flashcard.controls?.current?.submit(payload.answer) ??
                  { ok: false, error: "The flashcard is not ready." };
              }

              if (mode === "fill") {
                const answer = String(payload.answer || "").trim();
                if (!answer) return { ok: false, error: "No answer text provided." };
                fill.setAnswer?.(answer);
                return (await handlers.submitFill?.(answer)) || { ok: true };
              }

              if (mode === "mc") {
                const idx = resolveVoiceChoiceIndex(payload, mc.choices || []);
                if (idx === -1) {
                  return {
                    ok: false,
                    error: "Could not match that to one of the choices. Ask the learner to pick A, B, or C.",
                  };
                }
                const chosen = mc.choices[idx];
                mc.setPick?.(chosen);
                return (await handlers.submitMC?.(chosen)) || { ok: true };
              }

              if (mode === "ma") {
                const indices = resolveVoiceChoiceIndices(payload, ma.choices || []);
                if (!indices.length) {
                  return {
                    ok: false,
                    error: "Could not match those choices. Ask which options (A, B, C, D) apply.",
                  };
                }
                ma.setPicks?.(indices);
                return (await handlers.submitMA?.(indices)) || { ok: true };
              }

              if (mode === "translate" || mode === "repeat") {
                const spoken = String(payload.answer || "").trim();
                if (!spoken) return { ok: false, error: "No spoken translation provided." };
                const tokens = resolveVoiceTokensFromSentence(
                  spoken,
                  translate.wordBank || [],
                );
                translate.setSubmittedWords?.(tokens);
                return (await handlers.submitTranslate?.(tokens)) || { ok: true };
              }

              if (mode === "match") {
                const leftItems = match.left || [];
                const rightItems = match.right || [];
                const resolved = resolveVoicePairMatches(
                  payload,
                  leftItems,
                  rightItems,
                  match.slots || [],
                );
                if (!resolved.matchedPairs.length) {
                  return {
                    ok: false,
                    error: `Could not map those pairs. Pass pairMatches with leftIndex (0..${Math.max(0, leftItems.length - 1)}) and rightIndex (0..${Math.max(0, rightItems.length - 1)}).`,
                  };
                }
                match.setSlots?.(resolved.nextSlots);

                if (!resolved.readyToSubmit) {
                  const summary = resolved.matchedPairs
                    .map(({ leftIndex, rightIndex }) => `'${leftItems[leftIndex]}' -> '${rightItems[rightIndex]}'`)
                    .join(", ");
                  return {
                    ok: true,
                    partial: true,
                    message: `Paired ${summary}. Remaining left items: ${resolved.remainingLeftItems.join(", ")}.`,
                  };
                }
                return (await handlers.submitMatch?.(resolved.nextSlots)) || { ok: true };
              }

              if (mode === "speak") {
                const spoken = String(payload.answer || "").trim();
                if (!spoken) return { ok: false, error: "No spoken attempt provided." };
                const evaluation = evaluateAttemptStrict({
                  recognizedText: spoken,
                  confidence: 0.9,
                  targetSentence: speak.target || "",
                  lang: targetLang,
                });
                return handlers.handleSpeakEvaluation?.({
                  evaluation,
                  recognizedText: spoken,
                  confidence: 0.9,
                  method: "gemini-live-hands-free",
                }) ?? { ok: false, error: "Speech grading is unavailable." };
              }

              return { ok: false, error: "This mode does not accept submissions." };
            },

            reveal: async () => {
              if (mode === "flashcard") {
                return flashcard.controls?.current?.reveal() ??
                  { ok: false, error: "The flashcard is not ready." };
              }
              return { ok: false, error: "Nothing to reveal on this question." };
            },

            requestHint: async () => {
              const generated = await handlers.askAssistant?.();
              const text = String(generated || assistantSupportText || "").trim();
              return {
                ok: true,
                hint: text,
              };
            },

            requestExplanation: async () => {
              const generated = await handlers.explainAnswer?.();
              const text = String(generated || explanationText || "").trim();
              return {
                ok: true,
                explanation: text,
              };
            },

            bookmarkNote: async () => {
              await handlers.createNote?.();
              return { ok: true, message: "Saved to notebook." };
            },

            nextItem: async () => {
              if (mode === "flashcard") {
                return flashcard.controls?.current?.next() ??
                  { ok: false, error: "The flashcard is not ready." };
              }
              handlers.next?.();
              return { ok: true };
            },

            skipItem: async () => {
              if (isFinalQuiz) {
                return { ok: false, error: "Skipping is disabled during final quizzes." };
              }
              handlers.skip?.();
              return { ok: true };
            },

            recover: async () => {
              await (handlers.retry || handlers.next)?.();
              return { ok: true, recovered: true };
            },
          },
        }
      : isStalledOrFailed
        ? {
            id: `lesson-${moduleType}`,
            courseKind: "learn",
            priority: 40,
            itemKey: `recovery:${moduleType}:${mode || "empty"}:${generationFailed ? "failed" : "blank"}`,
            hostingStyle:
              "The lesson screen failed to load a question (it looks blank or errored). NEVER tell the learner 'just a moment' — immediately call next_item to generate a fresh question right now, or offer to switch modes with navigate_app if it keeps failing.",
            snapshot: {
              screenStatus: generationFailed ? "generation_failed" : "blank_or_stalled",
              mode: mode || "unknown",
              lessonTitle,
              isFinalQuiz,
              message: generationFailed
                ? "The question failed to generate on screen."
                : "The screen finished loading without a visible question.",
            },
            allowedTools: [
              "next_item",
              ...(!isFinalQuiz ? ["skip_item"] : []),
              "pause_or_end_voice_mode",
            ],
            handlers: {
              recover: async () => {
                await (handlers.retry || handlers.next)?.();
                return { ok: true, recovered: true };
              },
              nextItem: async () => {
                await (handlers.retry || handlers.next)?.();
                return { ok: true, recovered: true };
              },
              skipItem: async () => {
                if (isFinalQuiz) {
                  await handlers.retry?.();
                  return { ok: true, recovered: true };
                }
                await (handlers.retry || handlers.skip)?.();
                return { ok: true, recovered: true };
              },
            },
          }
        : null,
  );
}

export default useLessonVoiceAdapter;
