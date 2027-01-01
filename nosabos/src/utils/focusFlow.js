// src/utils/focusFlow.js
//
// Pure helpers powering the continuous Today's Focus flow:
// - direct-to-moment flashcard queue selection
// - active course resolution for the persistent Focus Flow rail
// - journey step state computation & localized "Up Next" preview hints

function pickCopy(lang, copy) {
  if (!copy || typeof copy !== "object") return "";
  const normalized =
    typeof lang === "string" && lang.trim()
      ? lang.trim().toLowerCase().split("-")[0]
      : "en";
  return copy[normalized] || copy.en || "";
}

export const FOCUS_FLOW_START_NEXT_COPY = {
  en: "Start {course}",
  es: "Empezar {course}",
  pt: "Começar {course}",
  fr: "Lancer {course}",
  it: "Inizia {course}",
  de: "{course} starten",
  ja: "{course}を始める",
  zh: "开始{course}",
  ru: "Начать: {course}",
  ar: "ابدأ {course}",
  hi: "{course} शुरू करें",
};

export const FOCUS_FLOW_TAP_ORB_HINT = {
  en: "Tap the orb when you’re ready to speak",
  es: "Toca el orbe cuando quieras hablar",
  pt: "Toque na esfera quando quiser falar",
  fr: "Touche l’orbe dès que tu es prêt à parler",
  it: "Tocca la sfera quando vuoi parlare",
  de: "Tippe auf die Kugel, sobald du bereit bist",
  ja: "準備ができたらオーブをタップして話そう",
  zh: "准备好后点击光球开始说",
  ru: "Нажми на сферу, когда будешь готов говорить",
  ar: "اضغط على الكرة عندما تكون مستعداً للتحدث",
  hi: "बोलने के लिए तैयार होने पर ऑर्ब पर टैप करें",
};

export const FOCUS_FLOW_CARDS_READY_HINT = {
  en: "{count} cards queued up",
  es: "{count} tarjetas listas",
  pt: "{count} cartões prontos",
  fr: "{count} cartes prêtes",
  it: "{count} schede pronte",
  de: "{count} Karten bereit",
  ja: "{count}枚のカードが準備完了",
  zh: "已准备好 {count} 张闪卡",
  ru: "Готово карточек: {count}",
  ar: "{count} بطاقات جاهزة",
  hi: "{count} कार्ड तैयार हैं",
};

export const FOCUS_FLOW_CARD_READY_HINT = {
  en: "1 quick card left",
  es: "Queda 1 tarjeta rápida",
  pt: "Falta 1 cartão rápido",
  fr: "Plus qu’1 carte rapide",
  it: "Manca 1 scheda veloce",
  de: "Noch 1 schnelle Karte",
  ja: "あと1枚のカード",
  zh: "还剩 1 张闪卡",
  ru: "Осталась 1 карточка",
  ar: "تبقّت بطاقة واحدة سريعة",
  hi: "1 तेज़ कार्ड बाकी है",
};

export const FOCUS_FLOW_CONVERSATION_HINT = {
  en: "{count} quick turns · Tap the orb to talk",
  es: "{count} turnos cortos · Toca el orbe",
  pt: "{count} turnos rápidos · Toque na esfera",
  fr: "{count} échanges rapides · Touche l’orbe",
  it: "{count} turni brevi · Tocca la sfera",
  de: "{count} kurze Züge · Tippe auf die Kugel",
  ja: "{count}ターン · オーブをタップして会話",
  zh: "{count} 轮轻松对话 · 点击光球开始",
  ru: "{count} реплик · Нажми на сферу",
  ar: "{count} أدوار سريعة · اضغط على الكرة",
  hi: "{count} छोटे टर्न · बात करने के लिए ऑर्ब टैप करें",
};

export const FOCUS_FLOW_PHONICS_HINT = {
  en: "{count} sounds ready to practice",
  es: "{count} sonidos listos para practicar",
  pt: "{count} sons prontos para praticar",
  fr: "{count} sons prêts à pratiquer",
  it: "{count} suoni pronti da praticare",
  de: "{count} Laute bereit zum Üben",
  ja: "{count}個の音を練習しよう",
  zh: "已准备好 {count} 个发音练习",
  ru: "Звуков к практике: {count}",
  ar: "{count} أصوات جاهزة للتدريب",
  hi: "अभ्यास के लिए {count} ध्वनियाँ तैयार हैं",
};

export const FOCUS_FLOW_LESSON_READY_HINT = {
  en: "Next lesson ready — jump straight in",
  es: "Siguiente lección lista — entra directo",
  pt: "Próxima lição pronta — comece direto",
  fr: "Prochaine leçon prête — lance-toi",
  it: "Prossima lezione pronta — inizia subito",
  de: "Nächste Lektion bereit — direkt loslegen",
  ja: "次のレッスンが準備完了",
  zh: "下一课已准备好，直接开始",
  ru: "Следующий урок готов — начинай",
  ar: "الدرس التالي جاهز — ابدأ مباشرة",
  hi: "अगला पाठ तैयार है — सीधे शुरू करें",
};

export const FOCUS_FLOW_GOAL_HINT = {
  en: "Tailored to your active goal",
  es: "Adaptado a tu meta activa",
  pt: "Feito para a sua meta ativa",
  fr: "Adapté à ton objectif actif",
  it: "Su misura per il tuo obiettivo",
  de: "Auf dein aktives Ziel abgestimmt",
  ja: "あなたの目標に合わせた練習",
  zh: "为你的当前目标量身定制",
  ru: "Подобрано под твою цель",
  ar: "مُصمّم لهدفك الحالي",
  hi: "आपके सक्रिय लक्ष्य के अनुसार",
};

export const FOCUS_FLOW_REPAIR_HINT = {
  en: "Quick warm-up on recent tricky spots",
  es: "Repaso rápido de puntos recientes",
  pt: "Aquecimento rápido nos pontos difíceis",
  fr: "Petit échauffement sur tes points clés",
  it: "Ripasso veloce sui punti recenti",
  de: "Kurzes Aufwärmen für knifflige Stellen",
  ja: "最近のつまずきをサクッと復習",
  zh: "快速巩固最近容易出错的内容",
  ru: "Быстрая разминка по сложным местам",
  ar: "مراجعة سريعة للنقاط الصعبة الأخيرة",
  hi: "हाल के कठिन बिंदुओं का तेज़ अभ्यास",
};

export const FOCUS_FLOW_BACK_HOME_COPY = {
  en: "Today’s Focus",
  es: "Enfoque de hoy",
  pt: "Foco de hoje",
  fr: "Focus du jour",
  it: "Focus di oggi",
  de: "Heutiger Fokus",
  ja: "今日のフォーカス",
  zh: "今日重点",
  ru: "Фокус дня",
  ar: "تركيز اليوم",
  hi: "आज का फ़ोकस",
};

export const FOCUS_FLOW_STEP_COUNTER_COPY = {
  en: "{done} of {total} done",
  es: "{done} de {total} listas",
  pt: "{done} de {total} concluídas",
  fr: "{done} sur {total} terminées",
  it: "{done} di {total} completate",
  de: "{done} von {total} erledigt",
  ja: "{total}個中{done}個完了",
  zh: "已完成 {done}/{total}",
  ru: "Готово {done} из {total}",
  ar: "أنجزت {done} من {total}",
  hi: "{total} में से {done} पूरे",
};

function interpolate(template, params = {}) {
  if (typeof template !== "string") return "";
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    params[key] != null ? String(params[key]) : "",
  );
}

/**
 * Format the single-tap CTA label for advancing to the next course.
 */
export function formatNextCourseCta(appLanguage, courseLabel) {
  if (!courseLabel) return "";
  return interpolate(pickCopy(appLanguage, FOCUS_FLOW_START_NEXT_COPY), {
    course: courseLabel,
  });
}

/**
 * Format the compact step progress badge ("1 of 3 done").
 */
export function formatFocusStepCounter(appLanguage, done, total) {
  return interpolate(pickCopy(appLanguage, FOCUS_FLOW_STEP_COUNTER_COPY), {
    done: Math.max(0, Number(done) || 0),
    total: Math.max(1, Number(total) || 1),
  });
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const CANONICAL_CEFR_LEVELS = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"];

/**
 * Extract all CEFR levels referenced in a learner's flashcard progress map so
 * Today's Focus can pull overdue, learning, and weak SRS cards across levels
 * (not just whichever level tab happens to be selected).
 */
export function extractProgressCefrLevels(flashcardProgressMap = {}) {
  const found = new Set();
  Object.entries(flashcardProgressMap || {}).forEach(([cardId, progress]) => {
    const rawLevel =
      progress?.cefrLevel ||
      progress?.card?.cefrLevel ||
      inferLevelFromFlashcardId(cardId);
    if (rawLevel && CANONICAL_CEFR_LEVELS.includes(rawLevel)) {
      found.add(rawLevel);
    }
  });
  return CANONICAL_CEFR_LEVELS.filter((lvl) => found.has(lvl));
}

function inferLevelFromFlashcardId(cardId = "") {
  const lower = String(cardId || "").toLowerCase();
  if (lower.startsWith("pre-a1") || lower.startsWith("pre_a1")) return "Pre-A1";
  if (lower.startsWith("a1")) return "A1";
  if (lower.startsWith("a2")) return "A2";
  if (lower.startsWith("b1")) return "B1";
  if (lower.startsWith("b2")) return "B2";
  if (lower.startsWith("c1")) return "C1";
  if (lower.startsWith("c2")) return "C2";
  return null;
}

/**
 * Compute an SRS forgetting-risk / urgency score for a flashcard snapshot.
 * Higher score = higher retention leverage if reviewed right now.
 */
export function scoreSrsUrgency(snapshot = {}, nowMs = Date.now()) {
  if (!snapshot) return -Infinity;
  const schedulerState = snapshot.schedulerState || "new";
  const nextReviewMs =
    snapshot.nextReviewDate instanceof Date
      ? snapshot.nextReviewDate.getTime()
      : snapshot.nextReviewAt
        ? new Date(snapshot.nextReviewAt).getTime()
        : NaN;

  let score = 0;

  // Relearning (recent lapse) & short-term learning steps have highest leverage.
  if (schedulerState === "relearning") score += 1000;
  else if (schedulerState === "learning") score += 500;

  // Overdue ratio (overdue time relative to interval) approximates retrievability drop:
  // a 1-day card that is 2 days overdue is much closer to forgotten than a
  // 30-day card that is 2 days overdue.
  if (Number.isFinite(nextReviewMs)) {
    const deltaMs = nowMs - nextReviewMs;
    const intervalMs = Math.max(
      6 * HOUR_MS,
      (Number(snapshot.intervalDays) || 0) * DAY_MS,
    );
    if (deltaMs >= 0) {
      const overdueRatio = Math.min(20, deltaMs / intervalMs);
      score += 120 + overdueRatio * 45;
    } else {
      // Not due yet — prefer cards approaching due soonest.
      const hoursUntilDue = Math.min(24 * 60, Math.abs(deltaMs) / HOUR_MS);
      score -= hoursUntilDue * 0.25;
    }
  } else if (snapshot.isDue || snapshot.reviewState === "due") {
    score += 120;
  }

  const lapseCount = Math.max(0, Number(snapshot.lapseCount) || 0);
  const easeFactor = Number.isFinite(Number(snapshot.easeFactor))
    ? Number(snapshot.easeFactor)
    : 2.5;
  const fsrsDifficulty = Number(snapshot.fsrsDifficulty);
  const fsrsRetrievability = Number(snapshot.fsrsRetrievability);
  const masteryStage = Number.isFinite(Number(snapshot.masteryStage))
    ? Number(snapshot.masteryStage)
    : 0;
  const consecutiveCorrect = Math.max(
    0,
    Number(snapshot.consecutiveCorrect) || 0,
  );

  // When FSRS memory state is present, factor in real forgetting probability
  // (1 - R) and intrinsic difficulty D directly.
  if (Number.isFinite(fsrsRetrievability) && fsrsRetrievability < 1) {
    score += (1 - fsrsRetrievability) * 140;
  }
  if (Number.isFinite(fsrsDifficulty)) {
    score += Math.max(0, fsrsDifficulty - 4) * 10;
  } else {
    score += Math.max(0, 2.5 - easeFactor) * 45;
  }
  score += lapseCount * 16;
  score += Math.max(0, 6 - masteryStage) * 4;
  score -= Math.min(12, consecutiveCorrect) * 2;

  return score;
}

export function getWeaknessScore(snapshot) {
  return (
    snapshot.lapseCount * 6 +
    (snapshot.reviewState === "due" ? 4 : 0) +
    (6 - snapshot.masteryStage) * 2 -
    snapshot.consecutiveCorrect
  );
}

export function isWeakCardSnapshot(snapshot) {
  if (!snapshot) return false;
  if (snapshot.reviewState !== "scheduled") return false;
  return getWeaknessScore(snapshot) >= 6;
}

function isFragileSrsSnapshot(snapshot) {
  if (!snapshot) return false;
  if (snapshot.reviewState !== "scheduled") return false;
  if (snapshot.isLeech) return true;
  const lapseCount = Math.max(0, Number(snapshot.lapseCount) || 0);
  const easeFactor = Number.isFinite(Number(snapshot.easeFactor))
    ? Number(snapshot.easeFactor)
    : 2.5;
  const fsrsDifficulty = Number(snapshot.fsrsDifficulty);
  const masteryStage = Number.isFinite(Number(snapshot.masteryStage))
    ? Number(snapshot.masteryStage)
    : 0;
  const consecutiveCorrect = Math.max(
    0,
    Number(snapshot.consecutiveCorrect) || 0,
  );
  const weaknessScore =
    lapseCount * 6 + (6 - masteryStage) * 2 - consecutiveCorrect;
  return (
    lapseCount > 0 ||
    easeFactor < 2.3 ||
    (Number.isFinite(fsrsDifficulty) && fsrsDifficulty >= 6.8) ||
    weaknessScore >= 6
  );
}

/**
 * Pick the next highest-leverage flashcard for Today's Focus using the SRS queue.
 *
 * Priority:
 * 1. Unanswered card in active Goal/Repair deck
 * 2. Due Relearning / Due Learning cards (highest SRS urgency first)
 * 3. Due Review cards ranked by forgetting risk (overdue ratio, lapses, ease)
 * 4. Active Learning / Relearning cards (Anki short-term 1m/10m steps)
 * 5. Weak / Fragile SRS cards (reinforced before new cards, interleaving a
 *    new card after 2 weak cards in the same session for healthy momentum)
 * 6. Next unlocked New card
 * 7. Soonest-due / lowest-ease Scheduled card (pre-review fallback)
 */
export function pickNextFlashcardForFocus({
  activePracticeFocus = null,
  repairDeck = [],
  isRepairCardAnswered = () => false,
  dueCards = [],
  learningCards = [],
  newCards = [],
  weakCards = [],
  scheduledCards = [],
  deckData = [],
  reviewSnapshotMap = null,
  getCardStatus = () => "active",
  excludeCardId = null,
  sessionReviewedIds = null,
  sessionWeakReviewedCount = 0,
  nowMs = Date.now(),
} = {}) {
  const reviewedSet =
    sessionReviewedIds instanceof Set
      ? sessionReviewedIds
      : new Set(Array.isArray(sessionReviewedIds) ? sessionReviewedIds : []);
  const notJustAnswered = (card) =>
    Boolean(card?.id) && (!excludeCardId || card.id !== excludeCardId);
  const notReviewedThisSession = (card) =>
    notJustAnswered(card) && !reviewedSet.has(card.id);

  const snapshotOf = (card) => {
    if (!card?.id || !reviewSnapshotMap) return null;
    if (typeof reviewSnapshotMap.get === "function") {
      return reviewSnapshotMap.get(card.id) || null;
    }
    return reviewSnapshotMap[card.id] || null;
  };

  const sortByUrgency = (cards) =>
    [...cards].sort((a, b) => {
      const snapA = snapshotOf(a);
      const snapB = snapshotOf(b);
      if (!snapA && !snapB) return 0;
      const diff = scoreSrsUrgency(snapB, nowMs) - scoreSrsUrgency(snapA, nowMs);
      if (diff !== 0) return diff;
      return String(a.id).localeCompare(String(b.id));
    });

  // 1. Active Goal / Repair focused deck always takes precedence.
  if (activePracticeFocus && Array.isArray(repairDeck) && repairDeck.length > 0) {
    const nextFocused = repairDeck.find(
      (card) => notJustAnswered(card) && !isRepairCardAnswered(card),
    );
    if (nextFocused) {
      return {
        card: nextFocused,
        practiceMode: "learn",
        practiceStatus: "active",
      };
    }
    return null;
  }

  // 2 & 3. Due cards: Relearning/Learning due first, then Review due ranked by
  // SRS forgetting risk. Prefer cards not already answered in this session,
  // allowing an overdue relearning/learning card to resurface if needed.
  const rankedDue = sortByUrgency((dueCards || []).filter(notJustAnswered));
  const dueFresh = rankedDue.find(notReviewedThisSession);
  if (dueFresh) {
    return {
      card: dueFresh,
      practiceMode: "review",
      practiceStatus: "due",
    };
  }
  const dueRelearningRepeat = rankedDue.find((card) => {
    const state = snapshotOf(card)?.schedulerState;
    return state === "relearning" || state === "learning";
  });
  if (dueRelearningRepeat) {
    return {
      card: dueRelearningRepeat,
      practiceMode: "review",
      practiceStatus: "due",
    };
  }

  // 4. Active short-term Learning / Relearning cards (Anki 1m/10m steps):
  // cards started earlier (not yet reviewed in this run) come right after Due.
  const rankedLearning = sortByUrgency(
    (learningCards || []).filter(notJustAnswered),
  );
  const learningFresh = rankedLearning.find(notReviewedThisSession);
  if (learningFresh) {
    return {
      card: learningFresh,
      practiceMode: "review",
      practiceStatus: "learning",
    };
  }

  // Prepare Weak & New candidates for smart reinforcement + interleaving.
  const weakCandidates = sortByUrgency(
    (weakCards && weakCards.length
      ? weakCards
      : (scheduledCards || []).filter((c) => isFragileSrsSnapshot(snapshotOf(c)))
    ).filter(notReviewedThisSession),
  );
  const nextUnlockedNew = (newCards || []).find(
    (card) => notReviewedThisSession(card) && getCardStatus(card) !== "locked",
  );

  // 5. Reinforce Weak / Fragile SRS cards BEFORE marching through brand-new
  // cards; after 2 weak cards in this session, interleave 1 new card so the
  // learner still moves forward smoothly.
  const shouldInterleaveNew =
    Boolean(nextUnlockedNew) &&
    weakCandidates.length > 0 &&
    sessionWeakReviewedCount >= 2 &&
    sessionWeakReviewedCount % 2 === 0;

  if (shouldInterleaveNew) {
    return {
      card: nextUnlockedNew,
      practiceMode: "learn",
      practiceStatus: "active",
    };
  }

  if (weakCandidates.length > 0) {
    return {
      card: weakCandidates[0],
      practiceMode: "review",
      practiceStatus: "weak",
    };
  }

  // 6. In-flight Learning/Relearning card spaced back in after at least 2 other
  // cards in this session (true Anki intra-session retrieval!).
  if (rankedLearning.length > 0 && reviewedSet.size >= 2) {
    return {
      card: rankedLearning[0],
      practiceMode: "review",
      practiceStatus: "learning",
    };
  }

  // 7. Next unlocked New card.
  if (nextUnlockedNew) {
    return {
      card: nextUnlockedNew,
      practiceMode: "learn",
      practiceStatus: "active",
    };
  }

  // 8. Soonest-due / lowest-ease Scheduled card (smart pre-review).
  const rankedScheduled = sortByUrgency(
    (scheduledCards || []).filter(notReviewedThisSession),
  );
  if (rankedScheduled.length > 0) {
    return {
      card: rankedScheduled[0],
      practiceMode: "review",
      practiceStatus: "scheduled",
    };
  }

  // 9. Final fallback: any actionable card in deckData not just answered.
  const fallback =
    (deckData || []).find(
      (card) => notReviewedThisSession(card) && getCardStatus(card) !== "locked",
    ) ||
    (deckData || []).find(
      (card) => notJustAnswered(card) && getCardStatus(card) !== "locked",
    );
  if (fallback) {
    const status = getCardStatus(fallback);
    return {
      card: fallback,
      practiceMode: status === "active" ? "learn" : "review",
      practiceStatus: status || "active",
    };
  }

  return null;
}

/**
 * Build per-course visual state for the Focus Transition journey stepper.
 */
export function buildFocusStepStates(courses = [], completedKind = null, nextKind = null) {
  return (Array.isArray(courses) ? courses : []).map((course) => {
    let visualState = "upcoming";
    if (course.kind === completedKind) {
      visualState = "just_completed";
    } else if (course.done) {
      visualState = "done";
    } else if (course.kind === nextKind) {
      visualState = "next";
    }
    return {
      ...course,
      visualState,
    };
  });
}

/**
 * Determine which Today's Focus course the learner is currently inside
 * for the persistent top FocusFlowBar.
 */
export function resolveActiveFocusCourse({
  courses = [],
  viewMode = "skillTree",
  pathMode = "plate",
  activeLesson = null,
  goalFocus = null,
  repairFocus = null,
  nextCourse = null,
} = {}) {
  const kinds = new Set((courses || []).map((c) => c.kind));
  if (viewMode === "lesson") {
    if (activeLesson?.isGoal && kinds.has("goal")) return "goal";
    if (activeLesson?.isRepair && kinds.has("repair")) return "repair";
    if (kinds.has("learn")) return "learn";
  }
  if (goalFocus && kinds.has("goal")) return "goal";
  if (repairFocus && kinds.has("repair")) return "repair";

  if (pathMode === "tutor" && kinds.has("speak")) return "speak";
  if (pathMode === "conversations" && kinds.has("conversation")) return "conversation";
  if (pathMode === "grammar" && kinds.has("grammar")) return "grammar";
  if (pathMode === "flashcards" && kinds.has("review")) return "review";
  if (pathMode === "alphabet" && kinds.has("phonics")) return "phonics";
  if (pathMode === "path" && kinds.has("learn")) return "learn";

  return nextCourse || null;
}

/**
 * Resolve a concrete micro-hint for the "Up Next" card on the transition overlay.
 */
export function getFocusNextHint({
  kind,
  nextLessonTitle = "",
  snapshot = null,
  appLanguage = "en",
} = {}) {
  if (!kind) return "";
  const course = snapshot?.byKind?.[kind];
  const remaining = Math.max(
    1,
    (Number(course?.target) || 1) - (Number(course?.count) || 0),
  );

  if (kind === "learn") {
    if (nextLessonTitle) return nextLessonTitle;
    return pickCopy(appLanguage, FOCUS_FLOW_LESSON_READY_HINT);
  }
  if (kind === "review" || kind === "grammar") {
    if (remaining === 1) {
      return pickCopy(appLanguage, FOCUS_FLOW_CARD_READY_HINT);
    }
    return interpolate(pickCopy(appLanguage, FOCUS_FLOW_CARDS_READY_HINT), {
      count: remaining,
    });
  }
  if (kind === "speak") {
    return pickCopy(appLanguage, FOCUS_FLOW_TAP_ORB_HINT);
  }
  if (kind === "conversation") {
    return interpolate(pickCopy(appLanguage, FOCUS_FLOW_CONVERSATION_HINT), {
      count: remaining,
    });
  }
  if (kind === "phonics") {
    return interpolate(pickCopy(appLanguage, FOCUS_FLOW_PHONICS_HINT), {
      count: remaining,
    });
  }
  if (kind === "goal") {
    return pickCopy(appLanguage, FOCUS_FLOW_GOAL_HINT);
  }
  if (kind === "repair") {
    return pickCopy(appLanguage, FOCUS_FLOW_REPAIR_HINT);
  }
  return "";
}
