import test from "node:test";
import assert from "node:assert/strict";
import { createLessonAward, createLessonSubmission } from "./lessonSubmission.js";

test("one exercise credits a correct answer once across overlapping and repeated submissions", async () => {
  const submit = createLessonSubmission();
  let finish;
  let awards = 0;
  const grade = async () => {
    await new Promise((resolve) => { finish = resolve; });
    awards += 1;
    return { ok: true, correct: true, xpEarned: 5 };
  };
  const first = submit(grade);
  assert.equal((await submit(grade)).ok, false);
  finish();
  assert.equal((await first).xpEarned, 5);
  assert.equal((await submit(grade)).ok, false);
  assert.equal(awards, 1);
});

test("a miss, partial answer, or grading failure leaves the question open", async () => {
  const submit = createLessonSubmission();
  const correct = () => ({ correct: true });
  await submit(() => ({ correct: false }));
  await submit(() => ({ partial: true }));
  await assert.rejects(submit(() => { throw new Error("Unavailable"); }), /Unavailable/);
  assert.equal((await submit(correct)).correct, true);
  assert.equal((await createLessonSubmission()(correct)).correct, true);
});

test("a final quiz counts only the first graded answer, even when it is wrong", async () => {
  const submit = createLessonSubmission({ lockOnIncorrect: true });
  const history = [];
  const grade = (correct) => {
    history.push(correct);
    return { ok: true, correct };
  };
  await submit(() => undefined); // A grader outage leaves the question open.
  assert.equal((await submit(grade, false)).correct, false);
  assert.equal((await submit(grade, true)).ok, false);
  assert.deepEqual(history, [false]);
});

test("retrying an unconfirmed award reuses the judged answer and original receipt", async () => {
  const award = createLessonAward();
  const ids = [];
  let release;
  const submit = createLessonSubmission();
  let grades = 0;
  const grade = () => {
    grades++;
    return award.save(async (id) => {
      ids.push(id);
      if (ids.length === 1) throw new Error("Connection lost after commit");
      await new Promise(resolve => { release = resolve; });
      return { amount: 0, duplicate: true, previousLessonCredit: 6 };
    });
  };
  const first = await submit(grade);
  assert.equal(first.correct, true);
  assert.equal(first.xpPending, true);
  assert.equal(first.xpEarned, 0);
  assert.equal((await submit(grade)).ok, false);
  const retry = award.retry();
  assert.equal((await award.retry()).ok, false);
  release();
  const confirmation = await retry;
  assert.equal(confirmation.xpEarned, 0);
  assert.equal(confirmation.alreadyCredited, true);
  assert.deepEqual(award.getResult(), { xpEarned: 6 });
  assert.equal((await award.retry()).ok, false);
  assert.equal(grades, 1);
  assert.equal(ids.length, 2);
  assert.equal(ids[0], ids[1]);
});
