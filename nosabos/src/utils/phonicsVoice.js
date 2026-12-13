// src/utils/phonicsVoice.js
//
// Pure voice-orchestration helpers for Phonics (components/AlphabetBootcamp.jsx).
// The voice is the communicator: it relays what the card shows and presses
// the card's buttons the way the learner's hands would. The app is the tutor —
// its audio is the pronunciation model and its judge grades every attempt.
//
// Screen → voice map:
// - card front: the sound, its note + tip, a speaker, and Practice (flips it)
// - card back: "Say this word:", the word (sound highlighted), its meaning, a
//   speaker, Record → grading → ✓ Correct / ✖ Try again → Next
// - deck done: "collection complete" + New round / Next level
// - level picker: the CEFR levels the learner has unlocked

import { normalizeSpokenCefrLevel } from "./handsFreeVoice.js";

export const PHONICS_CARD_ADAPTER_ID = "phonics-active-card";
export const PHONICS_DECK_ADAPTER_ID = "phonics-deck";
// The active card sits above the deck-level screen it lives on.
const CARD_PRIORITY = 50;
const DECK_PRIORITY = 48;
const PAUSE_TOOL = "pause_or_end_voice_mode";

const DEFAULT_LABELS = Object.freeze({
  practice: "Practice",
  next: "Next",
  record: "Record",
  tryAgain: "Try again",
  back: "Back",
  sayThisWord: "Say this word:",
  correct: "Correct!",
  complete: "This collection is complete.",
  newRound: "New round",
  nextLevel: "Next level",
  generateDeckError: "Couldn't generate a new deck. Please try again.",
  loadError: "We couldn't load the alphabet. Please try again.",
});

const labelsWith = (labels = {}) => ({ ...DEFAULT_LABELS, ...labels });

/** "✓ Correct! +2 XP." / "✖ Try again" — the dock's feedback line, voiced. */
export function phonicsResultRelay({ correct = false, xp = 0, labels = {} } = {}) {
  const l = labelsWith(labels);
  if (correct) return `${l.correct}${xp > 0 ? ` +${xp} XP.` : ""}`;
  return l.tryAgain;
}

/**
 * The card's voice state: which face shows, and on the practice face where
 * the attempt is. "checking" covers both the speech capture and the judge.
 */
export function phonicsCardStage({
  isFlipped = false,
  loadingWord = false,
  checking = false,
  screenMicListening = false,
  showResult = false,
  isCorrect = false,
} = {}) {
  if (!isFlipped) return "front";
  if (loadingWord) return "loading_word";
  if (checking) return "checking";
  if (screenMicListening) return "listening";
  if (showResult) return isCorrect ? "correct" : "incorrect";
  return "unanswered";
}

/**
 * `useHandsFreeVoiceAdapter` config (minus handlers) for the active deck card.
 *
 * The item key changes with the face, so flipping the card is a screen change
 * the voice hosts (a voice Practice press is handed over in the same reply; a
 * hand flip cuts speech and is hosted as the tap).
 */
export function buildPhonicsCardVoiceConfig({
  cardId = "",
  courseKind = "phonics",
  ready = true,
  stage = "front",
  // Front reached again with the Back button (it was already opened).
  revisit = false,
  // The card already passed in this visit: the front's main button is Next.
  passedBefore = false,
  level = "",
  progress = null,
  sound = "",
  typeLabel = "",
  name = "",
  soundNote = "",
  tip = "",
  // Voice the note + tip only on the first card that shows them.
  showIntro = false,
  practiceWord = "",
  meaning = "",
  highlighted = "",
  stars = 0,
  xpEarned = 0,
  labels = {},
} = {}) {
  const l = labelsWith(labels);
  const face = stage === "front" ? "front" : "practice";
  const base = {
    id: PHONICS_CARD_ADAPTER_ID,
    courseKind,
    priority: CARD_PRIORITY,
    itemKey: `phonics:${cardId}:${practiceWord}:${face}`,
  };
  const progressFields =
    progress && Number(progress.total) > 0
      ? {
          cardsCollected: Number(progress.collected) || 0,
          cardsInLevel: Number(progress.total) || 0,
        }
      : {};
  const common = {
    screen: "phonics",
    ...(level ? { level } : {}),
    ...progressFields,
    sound,
    ...(stars > 0 ? { stars } : {}),
  };

  if (stage === "front") {
    const primary = passedBefore ? l.next : l.practice;
    const intro = showIntro && (soundNote || tip);
    // Later fresh cards leave the repeated note/tip out entirely, so the
    // voice can't read them again on every card.
    const showNotes = Boolean(intro) || revisit || passedBefore;
    const hostingStyle =
      revisit || passedBefore
        ? `The learner is back on the front of the "${sound}" card. Say so in 1 short sentence and wait. next_item presses '${primary}'${
            passedBefore
              ? " (this card already passed: it joins the collection and the next card appears)"
              : " (flips the card to the word to say)"
          }; play_reference_audio presses the card's speaker. Never pronounce sounds or words yourself — the app plays them.`
        : `New phonics card: the sound "${sound}"${typeLabel ? ` (${typeLabel})` : ""}. In 1 short sentence in the support language, say which sound this card practices${
            intro
              ? ", and briefly relay the card's note (soundNote) and tip — they stay the same on the next cards of this level, so voice them only now"
              : ""
          }. Never pronounce sounds or example words yourself — the app plays them. This side has nothing to answer, so in this same turn call next_item: it presses '${l.practice}' and flips the card to the word to say.`;
    return {
      ...base,
      ready,
      hostingStyle,
      snapshot: {
        ...common,
        face: "front",
        ...(typeLabel ? { typeLabel } : {}),
        ...(name ? { name } : {}),
        ...(showNotes && soundNote ? { soundNote } : {}),
        ...(showNotes && tip ? { tip } : {}),
        ...(intro ? { firstCardOfTheseNotes: true } : {}),
        buttons: [primary, ...(passedBefore ? [l.practice] : []), "speaker"],
      },
      allowedTools: ["next_item", "play_reference_audio", PAUSE_TOOL],
    };
  }

  if (stage === "loading_word") {
    return {
      ...base,
      // The practice word is still loading on the flipped card.
      ready: false,
      hostingStyle: "The card's practice word is still loading.",
      snapshot: { ...common, face: "practice", status: "loading_word" },
      allowedTools: [PAUSE_TOOL],
    };
  }

  const result =
    stage === "correct" ? "correct" : stage === "incorrect" ? "incorrect" : "unanswered";
  const wordLine = `'${l.sayThisWord}' ${practiceWord}${meaning ? ` (${meaning})` : ""}`;

  let hostingStyle;
  let tools;
  let buttons;
  if (stage === "checking") {
    hostingStyle =
      "The app is grading the learner's attempt on screen right now. Say at most a word and wait — the result appears on its own.";
    tools = [];
    buttons = [l.back];
  } else if (stage === "listening") {
    hostingStyle =
      "The learner is recording on the screen's own mic right now. Stay quiet; the app grades it and the result appears on its own.";
    tools = [];
    buttons = [l.back];
  } else if (stage === "correct") {
    hostingStyle = `The app graded the attempt correct: the screen shows '✓ ${l.correct}'${
      xpEarned > 0 ? ` and +${xpEarned} XP` : ""
    }. Relay that in 1 short sentence, then ask if they're ready for the next card. When they confirm, call next_item (presses '${l.next}': this card joins the collection and the next card appears). play_reference_audio replays the word.`;
    tools = ["next_item", "play_reference_audio"];
    buttons = [l.next, l.back];
  } else if (stage === "incorrect") {
    hostingStyle = `The app graded the attempt not yet right: the screen shows '✖ ${l.tryAgain}'. The app gives no tips here — never invent pronunciation advice. In 1 short sentence invite another try and offer to play the word again (play_reference_audio). Call submit_answer with exactly what they say next (that presses '${l.tryAgain}' and records again). This card has no skip.`;
    tools = ["submit_answer", "play_reference_audio"];
    buttons = [l.tryAgain, l.back];
  } else {
    hostingStyle = `The card flipped to its practice side: ${wordLine}${
      highlighted ? `, with "${highlighted}" highlighted in the word` : ""
    }. In 1 short sentence in the support language, ask the learner to listen and say the word${
      meaning ? `, and give its meaning` : ""
    } — don't pronounce the word yourself. Then call play_reference_audio so the app says it. When it has played, say 'Your turn' and wait. Call submit_answer with exactly what they said — the app grades it (that is the '${l.record}' button).`;
    tools = ["submit_answer", "play_reference_audio"];
    buttons = [l.record, l.back];
  }

  return {
    ...base,
    ready,
    hostingStyle,
    snapshot: {
      ...common,
      face: "practice",
      prompt: l.sayThisWord,
      practiceWord,
      ...(meaning ? { meaning } : {}),
      ...(highlighted ? { highlighted } : {}),
      result,
      ...(stage === "checking" ? { checking: true } : {}),
      ...(stage === "listening" ? { screenMicListening: true } : {}),
      ...(stage === "correct" && xpEarned > 0 ? { xpEarned } : {}),
      buttons,
    },
    allowedTools: [...tools, PAUSE_TOOL],
  };
}

/**
 * The deck screen behind the active card:
 * - "loading": progress/deck still loading (or a provisional deck that may
 *   still change) — not hostable
 * - "generating": New round is making a fresh deck — not hostable
 * - "deck": a card is up; the card's own adapter hosts it
 * - "complete": every card collected (New round / Next level)
 * - "error": the alphabet couldn't load
 */
export function phonicsDeckStage({
  isInitialized = false,
  provisional = false,
  hasLetters = false,
  deckCount = 0,
  generating = false,
} = {}) {
  if (generating) return "generating";
  if (!isInitialized || provisional) return "loading";
  if (!hasLetters) return "error";
  if (deckCount > 0) return "deck";
  return "complete";
}

export function buildPhonicsDeckVoiceConfig({
  stage = "loading",
  courseKind = "phonics",
  level = "",
  focused = false,
  progress = null,
  canNextLevel = false,
  canNewRound = false,
  deckError = false,
  labels = {},
} = {}) {
  const l = labelsWith(labels);
  const base = {
    id: PHONICS_DECK_ADAPTER_ID,
    courseKind,
    priority: DECK_PRIORITY,
  };
  const progressFields =
    progress && Number(progress.total) > 0
      ? {
          cardsCollected: Number(progress.collected) || 0,
          cardsInLevel: Number(progress.total) || 0,
        }
      : {};

  if (stage === "loading" || stage === "generating" || stage === "deck") {
    return {
      ...base,
      // Never described while loading; when a card is up, the card hosts.
      ready: false,
      itemKey: `phonics-deck:${stage}:${level}`,
      hostingStyle:
        stage === "generating"
          ? "A new round of cards is being made on screen."
          : "The phonics cards are loading on screen.",
      snapshot: {
        screen: "phonics",
        status: stage === "generating" ? "making_new_round" : stage,
      },
      allowedTools: [PAUSE_TOOL],
    };
  }

  if (stage === "error") {
    return {
      ...base,
      itemKey: "phonics-deck:error",
      hostingStyle: `The screen says '${l.loadError}' and has no cards. Tell the learner in 1 short sentence and offer another activity (navigate_app).`,
      snapshot: { screen: "phonics", message: l.loadError },
      allowedTools: [PAUSE_TOOL],
    };
  }

  // complete
  const buttons = [
    ...(canNewRound ? [l.newRound] : []),
    ...(canNextLevel ? [l.nextLevel] : []),
  ];
  const errorLine = deckError
    ? ` The last '${l.newRound}' failed: the screen showed '${l.generateDeckError}' — say so first.`
    : "";
  let hostingStyle;
  if (focused) {
    hostingStyle = `This practice set is done: the screen says '${l.complete}'. Tell the learner in 1 short sentence, then offer to continue (navigate_app 'next_task').`;
  } else if (buttons.length) {
    const choices = [
      canNewRound
        ? `next_item presses '${l.newRound}' (the app makes a fresh deck of new words at ${level || "this level"})`
        : "",
      canNextLevel ? `skip_item presses '${l.nextLevel}'` : "",
    ]
      .filter(Boolean)
      .join("; ");
    hostingStyle = `Every card in ${level || "this level"} is collected: the screen says '${l.complete}' with ${buttons
      .map((b) => `'${b}'`)
      .join(" and ")}.${errorLine} Tell the learner in 1-2 short sentences and ask which they want. ${choices}. Never make up cards while a new round loads — the first new card is hosted when it appears.`;
  } else {
    hostingStyle = `Every card in ${level || "this level"} is collected: the screen says '${l.complete}'. Tell the learner in 1 short sentence and offer another activity (navigate_app).`;
  }
  return {
    ...base,
    itemKey: `phonics-deck:complete:${level}:${deckError ? "error" : "ok"}`,
    hostingStyle,
    snapshot: {
      screen: "phonics",
      status: "collection_complete",
      ...(level ? { level } : {}),
      ...progressFields,
      message: l.complete,
      ...(deckError ? { error: l.generateDeckError } : {}),
      buttons,
    },
    allowedTools: [
      ...(canNewRound && !focused ? ["next_item"] : []),
      ...(canNextLevel && !focused ? ["skip_item"] : []),
      PAUSE_TOOL,
    ],
  };
}

/**
 * Voice "go to A2" while Phonics is on screen: the level picker's tap. Pure —
 * returns what to do; the screen applies it.
 */
export function resolvePhonicsLevelBrowse({
  level = "",
  levels = [],
  activeLevel = "",
  unlockedLevel = "",
  masterUnlocked = false,
  focused = false,
} = {}) {
  const normalized =
    normalizeSpokenCefrLevel(level) || (levels.includes(level) ? level : "");
  if (!normalized || !levels.includes(normalized)) {
    return { ok: false, error: `Which level? Phonics has: ${levels.join(", ")}.` };
  }
  if (focused) {
    return {
      ok: false,
      error: "This practice set has no level picker. Finish it first, then open Phonics again to pick a level.",
    };
  }
  const maxIdx = masterUnlocked ? levels.length - 1 : levels.indexOf(unlockedLevel);
  if (levels.indexOf(normalized) > maxIdx) {
    const highest = levels[Math.max(0, maxIdx)];
    return {
      ok: false,
      locked: true,
      level: normalized,
      place: "phonics",
      error: `${normalized} phonics is still locked. You've unlocked up to ${highest}. Collect every ${highest} card to unlock the next level.`,
    };
  }
  if (normalized === activeLevel) {
    return {
      ok: true,
      unchanged: true,
      level: normalized,
      place: "phonics",
      message: `Phonics is already showing ${normalized}.`,
    };
  }
  return { ok: true, level: normalized, place: "phonics" };
}

// The mounted Phonics screen registers how to switch its level, so the
// app-wide control_app('browse_level') reaches it.
let phonicsLevelBrowser = null;

export function registerPhonicsLevelBrowser(fn) {
  phonicsLevelBrowser = typeof fn === "function" ? fn : null;
  return () => {
    if (phonicsLevelBrowser === fn) phonicsLevelBrowser = null;
  };
}

const OTHER_PLACE_RE = /lesson|path|skill|flash|tutor/i;
const PHONICS_PLACE_RE = /phonic|alphabet|alfabet|fon[eé]tic|sound|letter/i;

/**
 * control_app('browse_level') entry for Phonics. Returns null when the request
 * isn't for Phonics (another place was named, or Phonics isn't on screen), so
 * the caller falls through to the skill-tree levels.
 */
export function browsePhonicsLevelByVoice({ level = "", mode = "" } = {}) {
  const modeText = String(mode || "");
  const namesPhonics = PHONICS_PLACE_RE.test(modeText);
  if (!namesPhonics && (OTHER_PLACE_RE.test(modeText) || !phonicsLevelBrowser)) {
    return null;
  }
  if (!phonicsLevelBrowser) {
    return {
      ok: false,
      error: "Phonics isn't open right now. Open it first (navigate_app 'phonics'), then switch its level.",
    };
  }
  return phonicsLevelBrowser(level);
}
