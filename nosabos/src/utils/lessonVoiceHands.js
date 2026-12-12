// src/utils/lessonVoiceHands.js
//
// "Hands" for the hands-free voice orchestrator in lesson questions: when the
// learner answers by voice, the screen must move exactly as if they had used
// their hands — the tile leaves the bank and lands in the slot, the pair snaps
// into place. These pure helpers compute that next visual state for each
// layout so the voice path and the drag/tap path render the same thing.

// Pause between placing the answer and pressing Submit, so the learner sees
// the "hand" land before the grade appears (as a person would).
export const VOICE_HAND_BEAT_MS = 320;

export function voiceHandBeat(ms = VOICE_HAND_BEAT_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const isIndex = (value) => Number.isInteger(value) && value >= 0;

/**
 * Multiple choice, drag layout: the chosen tile moves from the bank into the
 * single answer slot; whatever was in the slot goes back to the bank.
 */
export function placeMcChoice({ choiceIdx, slotIndex = null, bankOrder = [] }) {
  const bank = (Array.isArray(bankOrder) ? bankOrder : []).filter(
    (idx) => idx !== choiceIdx,
  );
  if (isIndex(slotIndex) && slotIndex !== choiceIdx) bank.push(slotIndex);
  return { slotIndex: choiceIdx, bankOrder: bank };
}

/**
 * Multiple answer, drag layout: the chosen tiles fill the blanks in order;
 * every tile not placed (including ones previously in a slot) is in the bank.
 */
export function placeMaChoices({
  indices = [],
  slotCount = 0,
  slots = [],
  bankOrder = [],
}) {
  const count = Math.max(0, slotCount || (Array.isArray(slots) ? slots.length : 0));
  const picked = [...new Set((indices || []).filter(isIndex))].slice(0, count);
  const nextSlots = Array.from({ length: count }, (_, i) =>
    i < picked.length ? picked[i] : null,
  );
  const used = new Set(picked);
  const known = [
    ...(Array.isArray(bankOrder) ? bankOrder : []),
    ...(Array.isArray(slots) ? slots : []).filter(isIndex),
  ];
  const nextBank = [...new Set(known)].filter((idx) => !used.has(idx));
  return { slots: nextSlots, bankOrder: nextBank };
}

/**
 * Match: keep the bank in sync with the slots — tiles now in a slot leave the
 * bank, tiles freed from a slot return to it (bank order otherwise kept).
 */
export function syncMatchBank({ nextSlots = [], bank = [], rightCount = 0 }) {
  const used = new Set((nextSlots || []).filter(isIndex));
  const kept = (Array.isArray(bank) ? bank : []).filter((ri) => !used.has(ri));
  const present = new Set(kept);
  for (let ri = 0; ri < rightCount; ri += 1) {
    if (!used.has(ri) && !present.has(ri)) kept.push(ri);
  }
  return kept;
}
