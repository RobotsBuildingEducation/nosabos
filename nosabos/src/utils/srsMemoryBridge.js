// src/utils/srsMemoryBridge.js
//
// Runtime bridge connecting Companion Memory ↔ Flashcard SRS (FSRS) and
// exporting Elo-appropriate struggling SRS words for Conversations & Phonics.
import { doc, setDoc } from "firebase/firestore";
import { database } from "../firebaseResources/firebaseResources";
import useUserStore from "../hooks/useUserStore";
import { loadFlashcardsForLevels } from "../data/flashcards/index.js";
import { applyImplicitSrsSignal } from "./flashcardReview";
import { eloForUser, practiceLevelForElo } from "./performanceEloModel";
import {
  allowedCefrLevelsForEloLevel,
  getEloAppropriateSrsWords,
  matchExistingSrsCard,
  planMemorySlipSrsSync,
  prioritizePhonicsCardsBySrsWords,
} from "./srsMemoryBridgePure";

export {
  allowedCefrLevelsForEloLevel,
  getEloAppropriateSrsWords,
  prioritizePhonicsCardsBySrsWords,
};

function readFlashcardsMapForLang(user, langKey) {
  const progress = user?.progress || {};
  const byLang = progress.languageFlashcards?.[langKey];
  if (byLang && typeof byLang === "object") return byLang;
  if (
    String(progress.targetLang || "es").toLowerCase() === langKey &&
    progress.flashcards &&
    typeof progress.flashcards === "object"
  ) {
    return progress.flashcards;
  }
  return {};
}

function patchLocalFlashcardProgress(langKey, cardId, record) {
  const store = useUserStore.getState?.();
  const currentUser = store?.user;
  if (!currentUser || !store?.patchUser) return;
  const progress = currentUser.progress || {};
  const currentLang = String(progress.targetLang || "es").toLowerCase();
  const existingLangMap = progress.languageFlashcards?.[langKey] || {};
  const nextLangMap = {
    ...existingLangMap,
    [cardId]: {
      ...(existingLangMap[cardId] || {}),
      ...record,
    },
  };
  store.patchUser({
    progress: {
      ...progress,
      ...(currentLang === langKey
        ? {
            flashcards: {
              ...(progress.flashcards || {}),
              [cardId]: {
                ...(progress.flashcards?.[cardId] || {}),
                ...record,
              },
            },
          }
        : {}),
      languageFlashcards: {
        ...(progress.languageFlashcards || {}),
        [langKey]: nextLangMap,
      },
    },
  });
}

/**
 * Responsibly sync a Companion Memory slip (from Tutor, Lessons, Conversations,
 * Phonics) into Flashcard SRS:
 * - Matches existing library/custom cards first and nudges their FSRS stability.
 * - Otherwise seeds a clean, bounded custom memory card (max 2/day, max 25 active)
 *   with completed: false so it joins the SRS queue without inflating achievements.
 */
export async function syncCompanionSlipToSrs({
  npub,
  targetLang,
  supportLang = "en",
  sourceMode = "",
  concept = "",
  expectedAnswer = "",
  cefrLevel = null,
  goalId = "",
  now = new Date(),
} = {}) {
  const cleanNpub = typeof npub === "string" ? npub.trim() : "";
  if (!cleanNpub || !expectedAnswer) return { action: "skip", reason: "missing_inputs" };

  const langKey = String(targetLang || "es").trim().toLowerCase();
  const currentUser = useUserStore.getState?.()?.user || {};
  const resolvedLevel =
    cefrLevel || practiceLevelForElo(eloForUser(currentUser, langKey)) || "A1";
  const progressMap = readFlashcardsMapForLang(currentUser, langKey);

  let libraryCards = [];
  try {
    const levels = allowedCefrLevelsForEloLevel(resolvedLevel);
    libraryCards = await loadFlashcardsForLevels(levels);
  } catch {
    libraryCards = [];
  }

  const plan = planMemorySlipSrsSync({
    sourceMode,
    concept,
    expectedAnswer,
    targetLang: langKey,
    supportLang,
    cefrLevel: resolvedLevel,
    goalId,
    progressMap,
    libraryCards,
    now,
  });

  if (plan.action === "skip") return plan;

  const docRef = doc(
    database,
    "users",
    cleanNpub,
    "languageFlashcards",
    `${langKey}_${plan.cardId}`,
  );

  if (plan.action === "nudge_existing") {
    const updated = applyImplicitSrsSignal(plan.existingProgress || {}, {
      outcome: "slip",
      now,
    });
    if (!updated) return { action: "skip", reason: "no_signal_patch" };
    const payload = {
      targetLang: langKey,
      cardId: plan.cardId,
      ...(plan.card?.cefrLevel ? { cefrLevel: plan.card.cefrLevel } : {}),
      ...(plan.card?.isMemoryCard || plan.card?.isRepair
        ? { card: plan.card }
        : {}),
      ...updated,
    };
    patchLocalFlashcardProgress(langKey, plan.cardId, payload);
    await setDoc(docRef, payload, { merge: true });
    return { action: "nudge_existing", cardId: plan.cardId };
  }

  if (plan.action === "seed_memory_card") {
    patchLocalFlashcardProgress(langKey, plan.cardId, plan.initialRecord);
    await setDoc(docRef, plan.initialRecord, { merge: true });
    return { action: "seed_memory_card", cardId: plan.cardId };
  }

  return { action: "skip", reason: "unknown_plan" };
}

/**
 * When Companion Memory marks a note reinforced (the learner produced it
 * cleanly), gently nudge any matching started SRS card forward.
 */
export async function syncCompanionReinforceToSrs({
  npub,
  targetLang,
  targetText = "",
  now = new Date(),
} = {}) {
  const cleanNpub = typeof npub === "string" ? npub.trim() : "";
  if (!cleanNpub || !targetText) return { action: "skip" };

  const langKey = String(targetLang || "es").trim().toLowerCase();
  const currentUser = useUserStore.getState?.()?.user || {};
  const resolvedLevel =
    practiceLevelForElo(eloForUser(currentUser, langKey)) || "A1";
  const progressMap = readFlashcardsMapForLang(currentUser, langKey);

  let libraryCards = [];
  try {
    libraryCards = await loadFlashcardsForLevels(
      allowedCefrLevelsForEloLevel(resolvedLevel),
    );
  } catch {
    libraryCards = [];
  }

  const match = matchExistingSrsCard({
    targetText,
    targetLang: langKey,
    progressMap,
    libraryCards,
  });
  if (!match || !match.existingProgress) {
    return { action: "skip", reason: "no_started_card" };
  }

  const updated = applyImplicitSrsSignal(match.existingProgress, {
    outcome: "reinforce",
    now,
  });
  if (!updated) return { action: "skip", reason: "not_started" };

  const docRef = doc(
    database,
    "users",
    cleanNpub,
    "languageFlashcards",
    `${langKey}_${match.cardId}`,
  );
  const payload = {
    targetLang: langKey,
    cardId: match.cardId,
    ...updated,
  };
  patchLocalFlashcardProgress(langKey, match.cardId, payload);
  await setDoc(docRef, payload, { merge: true });
  return { action: "reinforced", cardId: match.cardId };
}

/**
 * Return up to `limit` struggling/due SRS words strictly within the learner's
 * Elo/CEFR band for subtle reinforcement in Conversations and Phonics.
 */
export async function loadEloAppropriateSrsWords({
  user = null,
  targetLang = "es",
  eloLevel = null,
  limit = 3,
} = {}) {
  const currentUser = user || useUserStore.getState?.()?.user || {};
  const langKey = String(targetLang || "es").trim().toLowerCase();
  const resolvedLevel =
    eloLevel || practiceLevelForElo(eloForUser(currentUser, langKey)) || "A1";
  const progressMap = readFlashcardsMapForLang(currentUser, langKey);

  let libraryCards = [];
  try {
    libraryCards = await loadFlashcardsForLevels(
      allowedCefrLevelsForEloLevel(resolvedLevel),
    );
  } catch {
    libraryCards = [];
  }

  return getEloAppropriateSrsWords({
    progressMap,
    libraryCards,
    targetLang: langKey,
    eloLevel: resolvedLevel,
    limit,
  });
}
