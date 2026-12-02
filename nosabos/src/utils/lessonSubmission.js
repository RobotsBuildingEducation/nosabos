// One gate per generated exercise. Touch, speech recognition, and the voice
// guide all enter it before grading or awarding progress.
export function createLessonSubmission({ lockOnIncorrect = false } = {}) {
  let grading = false;
  let locked = false;

  return async function submitOnce(grade, ...args) {
    if (locked) return { ok: false, error: "This question has already been graded." };
    if (grading) return { ok: false, error: "This answer is already being graded." };
    grading = true;
    try {
      const result = await grade(...args);
      if (result?.correct === true || (lockOnIncorrect && result?.correct === false)) {
        locked = true;
      }
      return result;
    } finally {
      grading = false;
    }
  };
}

// Retain the judged attempt and its original award parameters while its question is open.
export function createLessonAward() {
  const listeners = new Set();
  let result = { xpEarned: 0 };
  let request;
  let attemptId;
  let saving = false;

  async function retry() {
    if (saving || !request) return { ok: false, error: "No pending reward is available to retry." };
    saving = true;
    if (result.xpPending) {
      result = { ...result, retrying: true };
      for (const notify of listeners) notify();
    }
    let response;
    try {
      const receipt = await request(attemptId);
      if (!Number.isFinite(receipt?.amount)) throw new Error("Missing XP receipt");
      result = { xpEarned: receipt.previousLessonCredit ?? receipt.amount };
      response = {
        ok: true, correct: true, xpEarned: receipt.amount,
        ...(receipt.duplicate && { alreadyCredited: true }),
      };
      request = null;
    } catch {
      result = {
        xpEarned: 0,
        xpPending: true,
        instruction: "Confirm the answer was correct and the XP save is unconfirmed. Offer to retry saving with submit_answer or move on with next_item.",
      };
    } finally {
      saving = false;
      for (const notify of listeners) notify();
    }
    return response || { ok: true, correct: true, ...result };
  }

  return {
    getResult: () => result,
    subscribe(notify) {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    save(makeRequest) {
      if (attemptId) return { ok: false, error: "This reward was already submitted." };
      attemptId = globalThis.crypto.randomUUID();
      request = makeRequest;
      return retry();
    },
    retry,
  };
}
