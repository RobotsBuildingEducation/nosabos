// Before the exercise split the preview saved one document per pattern.
// Only transfer sentences actually seen. The old schedule describes the group,
// so start each seen exercise due rather than assigning it the group's mastery.
export function legacyGrammarExercises(record) {
  if (record?.splitIntoExercises || !/^grammar:[a-z]+:[^:]+$/.test(record?.cardId)) return [];
  const correct = new Set(record.correctSentences || []);
  const seen = new Set([...Object.keys(record.seenAt || {}), ...correct]);
  return [...seen]
    .filter(id => typeof id === "string" && id.startsWith(record.cardId + ":") && /:[1-4]$/.test(id)
      && id.split(":").length === 4)
    .map(cardId => ({
      cardId,
      patternId: record.cardId,
      targetLang: record.targetLang,
      cefrLevel: record.cefrLevel,
      collected: correct.has(cardId),
      reviewCount: 1,
      schedulerState: "learning",
      nextReviewAt: new Date(0).toISOString(),
    }));
}

// Reading the source and the destination documents together prevents a second
// device from double-counting the same conversion or overwriting newer reviews.
export async function splitGrammarProgress(tx, source, refFor, updateTotals) {
  const prior = (await tx.get(source)).data();
  const exercises = legacyGrammarExercises(prior);
  if (!exercises.length) return;
  const refs = exercises.map(entry => refFor(entry.cardId));
  const snapshots = await Promise.all(refs.map(ref => tx.get(ref)));
  let delta = prior.collected ? -1 : 0;
  exercises.forEach((entry, index) => {
    const existing = snapshots[index].data();
    if (entry.collected && !existing?.collected) delta++;
    if (!existing) tx.set(refs[index], entry);
    else if (entry.collected && !existing.collected) tx.set(refs[index], { collected: true }, { merge: true });
  });
  updateTotals(prior.cefrLevel, delta);
  tx.set(source, { splitIntoExercises: true }, { merge: true });
}
