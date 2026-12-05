// src/utils/srsMemoryBridge.js
//
// Runtime bridge connecting Companion Memory ↔ Flashcard SRS (FSRS) and
// exporting Elo-appropriate struggling SRS words for Conversations & Phonics.
import { doc, runTransaction } from "firebase/firestore";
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

function flashcardUserFor(npub) {
  const user = useUserStore.getState?.()?.user;
  return (user?.local_npub || user?.id) === npub ? user : {};
}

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

function patchLocalFlashcardProgress(npub, langKey, cardId, record) {
  const store = useUserStore.getState?.();
  const currentUser = store?.user;
  if ((currentUser?.local_npub || currentUser?.id) !== npub || !store?.patchUser) return;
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

// The store only hydrates visited flashcard levels. Resolve the seed/nudge
// decision against the card document, including on Firestore transaction retries.
async function commitMemorySignal(npub, langKey, plan, outcome, now) {
  const { cardId } = plan;
  const ref = doc(database, "users", npub, "languageFlashcards", `${langKey}_${cardId}`);
  const result = await runTransaction(database, async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists() && plan.action === "seed_memory_card") {
      tx.set(ref, plan.initialRecord);
      return { action: "seed_memory_card", record: plan.initialRecord };
    }
    const prior = snapshot.data() || plan.existingProgress || {};
    const updated = applyImplicitSrsSignal(prior, { outcome, now });
    if (!updated) return null;
    const record = {
      ...(plan.card?.cefrLevel ? { cefrLevel: plan.card.cefrLevel } : {}),
      ...(plan.card?.isMemoryCard || plan.card?.isRepair ? { card: plan.card } : {}),
      ...updated,
      targetLang: langKey,
      cardId,
    };
    tx.set(ref, record, { merge: true });
    return { action: outcome === "slip" ? "nudge_existing" : "reinforced", record };
  });
  if (!result) return { action: "skip", reason: "no_signal_patch" };
  patchLocalFlashcardProgress(npub, langKey, cardId, result.record);
  return { action: result.action, cardId };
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
  const currentUser = flashcardUserFor(cleanNpub);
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

  return commitMemorySignal(cleanNpub, langKey, plan, "slip", now);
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
  const currentUser = flashcardUserFor(cleanNpub);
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
  if (!match) return { action: "skip", reason: "no_started_card" };
  return commitMemorySignal(cleanNpub, langKey, match, "reinforce", now);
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
