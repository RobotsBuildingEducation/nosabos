import { scoreSrsUrgency } from "./focusFlow.js";

export function suggestedGrammarRating({ correct, revealed, hints }, progress = {}) {
  if (!correct || revealed) return "again";
  if (hints) return "hard";
  return progress.collected ? "easy" : "good";
}

// Goal and repair cards earn the same small amount in every mode.
export const GRAMMAR_FOCUS_XP = 2;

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
  const positions = new Map();
  const rounds = [];
  for (const card of cards) {
    const index = positions.get(card.patternId) ?? 0;
    (rounds[index] ??= []).push(card);
    positions.set(card.patternId, index + 1);
  }
  return rounds.flat();
}

export function grammarQueues(cards, snapshots, progress, level, now = Date.now()) {
  const practiced = practicedPatterns(progress);
  const groups = { due: [], learning: [], weak: [], new: [], scheduled: [], locked: [] };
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
