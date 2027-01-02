import { isWeakCardSnapshot, pickNextFlashcardForFocus, scoreSrsUrgency } from "./focusFlow.js";

// An authored exercise ID is authoritative. Generated repair prompts may
// have a different answer, and several exercises can accept the same one.
export function grammarExerciseForMemory(pattern, source = {}) {
  const answer = source.originalAnswer || source.expectedAnswer;
  return pattern.sentences.find(s => s.id === source.sourceContext)
    ?? (answer ? pattern.sentences.find(s => s.answer === answer) : undefined);
}

export function suggestedGrammarRating({ correct, revealed, hints }, progress = {}) {
  if (!correct || revealed) return "again";
  if (hints) return "hard";
  return progress.collected ? "easy" : "good";
}

// Goal and repair cards earn the same small amount in every mode.
export const GRAMMAR_FOCUS_XP = 2;

// A high rating confirms recall. It cannot turn a revealed or incorrect
// answer into a completed exercise.
export function grammarFocusSuccess({ correct, revealed, rating }) {
  return Boolean(correct && !revealed && (rating === "good" || rating === "easy"));
}

// What an answer earns. A hint, or picking one of two, is worth less.
export function grammarXp({ card, correct, revealed, hints }) {
  if (!correct || revealed) return 0;
  return hints || card.kind === "choose" ? 3 : 5;
}

// Collection is permanent. Later mistakes change the schedule, not level credit.
export function grammarCredit(progress, { correct, revealed }) {
  return { collected: progress.collected === true || (correct === true && !revealed) };
}

function practicedPatterns(progress) {
  const practiced = new Set();
  for (const [id, record] of Object.entries(progress)) {
    if (record.reviewCount > 0) practiced.add(record.patternId ?? id.replace(/:\d+$/, ""));
  }
  return practiced;
}

// Interleave the entire level before filtering out reviewed cards. That keeps
// the order stable as each new exercise moves into the review queues.
export function grammarSequence(cards) {
  // Loading other levels for due reviews must not reshuffle this level.
  const levels = new Map();
  for (const card of cards) {
    if (!levels.has(card.level)) levels.set(card.level, []);
    levels.get(card.level).push(card);
  }
  return [...levels.values()].flatMap(sequenceLevel);
}

// "What does this mean?" and "Which one fits?" are different things to do.
const formatOf = (card) => card?.sentence?.instruction ?? card?.sentence?.task ?? card?.kind;

function sequenceLevel(cards) {
  const positions = new Map();
  const rounds = [];
  for (const card of cards) {
    const index = positions.get(card.patternId) ?? 0;
    (rounds[index] ??= []).push(card);
    positions.set(card.patternId, index + 1);
  }
  // Each round visits every pattern once. Rotate formats, reserving enough
  // intervening cards to separate the most common format in the round.
  const sequence = [];
  const lastSeen = new Map();
  for (const round of rounds) {
    const buckets = new Map();
    for (const card of round) {
      const task = formatOf(card);
      if (!buckets.has(task)) buckets.set(task, []);
      buckets.get(task).push(card);
    }
    for (let remaining = round.length; remaining; remaining--) {
      const previous = sequence.at(-1);
      const priority = ([task, bucket]) => {
        if (bucket.length === 1 && bucket[0].patternId === previous?.patternId) return -Infinity;
        const repeat = lastSeen.get(task) === sequence.length - 1;
        // If one format dominates a level, spread its unavoidable pairs
        // throughout the round instead of exhausting other tasks early.
        if (repeat && (bucket.length * 2 <= remaining || formatOf(sequence.at(-2)) === task)) {
          return -sequence.length - 1;
        }
        if (bucket.length * 2 >= remaining) return 2;
        return -(lastSeen.get(task) ?? -1);
      };
      const candidates = [...buckets];
      if (previous) candidates.sort((a, b) => priority(b) - priority(a));
      const [task, bucket] = candidates[0];
      let next = bucket.findIndex(c => c.thread !== previous?.thread);
      if (next < 0) next = bucket.findIndex(c => c.patternId !== previous?.patternId);
      lastSeen.set(task, sequence.length);
      sequence.push(...bucket.splice(Math.max(0, next), 1));
      if (!bucket.length) buckets.delete(task);
    }
  }
  return sequence;
}

export function grammarQueues(cards, snapshots, progress, level, now = Date.now()) {
  const groups = { due: [], learning: [], weak: [], new: [], scheduled: [], locked: [] };
  // The deck can mount before the first progress snapshot. Only an actual
  // empty snapshot ({}) means the learner has no review history.
  if (progress == null) return groups;
  const practiced = practicedPatterns(progress);
  for (const card of grammarSequence(cards)) {
    const snapshot = snapshots.get(card.id);
    if (snapshot.isDue) groups.due.push(card);
    else if (snapshot.reviewState === "learning") groups.learning.push(card);
    else if (snapshot.reviewState === "new") {
      if (level !== card.level) continue;
      // Those are always on the same level, so nobody placed higher is sent back.
      const unlocked = card.buildsOn.every((id) => practiced.has(id));
      groups[unlocked && !groups.new.length ? "new" : "locked"].push(card);
    } else if (snapshot.isLeech || (snapshot.lapseCount && snapshot.consecutiveCorrect < 2)) {
      groups.weak.push(card);
    } else groups.scheduled.push(card);
  }
  groups.due.sort(
    (a, b) => scoreSrsUrgency(snapshots.get(b.id), now) - scoreSrsUrgency(snapshots.get(a.id), now),
  );
  groups.scheduled.sort(
    (a, b) => snapshots.get(a.id).nextReviewDate - snapshots.get(b.id).nextReviewDate,
  );
  return groups;
}

// The browser can display locked tiles. Only pass playable exercises to
// the shared picker, including its final fallback when a session runs long.
export function pickGrammarForFocus(queues, snapshots, focus, session, nowMs) {
  if (focus && !focus.entries?.length) return null;
  const scheduled = [...queues.weak, ...queues.scheduled];
  const eligible = [...queues.due, ...queues.learning, ...queues.new, ...scheduled];
  const pick = pickNextFlashcardForFocus({
    activePracticeFocus: focus,
    repairDeck: focus?.entries?.map(entry => entry.card),
    isRepairCardAnswered: card => focus.outcomes[card.id]?.success,
    dueCards: queues.due,
    learningCards: queues.learning,
    newCards: queues.new,
    weakCards: scheduled.filter(card => isWeakCardSnapshot(snapshots.get(card.id))),
    scheduledCards: scheduled,
    deckData: eligible,
    reviewSnapshotMap: snapshots,
    getCardStatus: card => queues.new.includes(card) ? "active" : snapshots.get(card.id)?.reviewState,
    excludeCardId: session.last,
    sessionReviewedIds: session.reviewed,
    sessionWeakReviewedCount: session.weak,
    nowMs,
  });
  if (pick) return pick;
  // The last unfinished exercise must remain playable even after a miss.
  const only = focus
    ? focus.entries.find(entry => !focus.outcomes[entry.id]?.success)?.card
    : eligible[0];
  return only ? { card: only, practiceStatus: "active" } : null;
}

// Placement unlocks earlier levels for browsing. Vocabulary, lessons and Tutor
// have their own ceilings and never enter the calculation.
export function grammarLevels({ levels, totals, completed, placement, selected, unlockAll }) {
  const status = {};
  for (const level of levels) {
    const total = totals?.[level] || 0;
    const count = unlockAll ? total : completed(level) || 0;
    status[level] = {
      completed: count,
      total,
      isComplete: total > 0 && count >= total,
      percent: total ? Math.min(100, (count * 100) / total) : 0,
    };
  }
  let index = Math.max(0, levels.indexOf(placement));
  while (index < levels.length - 1 && status[levels[index]].isComplete) index++;
  const current = levels[index];
  const unlocked = levels.slice(0, index + 1);
  const level = unlocked.includes(selected) ? selected : current;
  return { current, level, status, unlocked, percent: status[level].percent };
}
