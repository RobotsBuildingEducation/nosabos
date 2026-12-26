import { isAchievementAccount } from "./firestoreRecords.js";

// Independent of catalog releases: normal earning continues after this pass.
export const ACHIEVEMENT_BACKFILL_VERSION = 1;

export function createAchievementBackfill({ source, readMarker, writeMarker, scan }) {
  const finished = new Set(), prepared = new Map(), inFlight = new Map();
  return {
    async prepareBackfill(npub) {
      if (!isAchievementAccount(npub) || finished.has(npub)) return null;
      if (prepared.has(npub)) return prepared.get(npub);
      if (!inFlight.has(npub)) {
        const task = (async () => {
          const marker = await readMarker(npub);
          if (marker?.complete === true && marker.version === ACHIEVEMENT_BACKFILL_VERSION) {
            finished.add(npub);
            return null;
          }
          const result = { source, ...(await scan(npub)) };
          prepared.set(npub, result);
          return result;
        })();
        inFlight.set(npub, task);
        void task.finally(() => { if (inFlight.get(npub) === task) inFlight.delete(npub); }).catch(() => {});
      }
      return inFlight.get(npub);
    },
    async completeBackfill(npub) {
      if (!prepared.has(npub) || finished.has(npub)) return;
      // Called only after the imported events and all resulting awards have
      // been acknowledged by Firestore. Failed writes leave the pass pending.
      await writeMarker(npub, { source, version: ACHIEVEMENT_BACKFILL_VERSION,
        complete: true, completedAt: Math.floor(Date.now() / 1000) });
      finished.add(npub);
      prepared.delete(npub);
    },
  };
}

export function createFirestoreAchievementBackfill({ database, doc, getDoc, runTransaction, source, scan }) {
  const refFor = npub => doc(database, "users", npub, "achievementMigrations", `${source}_v${ACHIEVEMENT_BACKFILL_VERSION}`);
  return createAchievementBackfill({ source, scan,
    readMarker: async npub => {
      const snapshot = await getDoc(refFor(npub));
      const data = snapshot.data();
      if (snapshot.metadata?.fromCache && !(data?.complete === true && data.version === ACHIEVEMENT_BACKFILL_VERSION)) {
        throw new Error("Achievement catch-up marker requires a live server connection");
      }
      return data;
    },
    writeMarker: (npub, marker) => runTransaction(database, async transaction => {
      const ref = refFor(npub);
      const current = (await transaction.get(ref)).data();
      if (current?.complete === true && current.version === marker.version) return;
      transaction.set(ref, marker);
    }),
  });
}

function hasMeaningfulEvidence(evidence) {
  if (!evidence || typeof evidence !== "object") return false;
  if (evidence.levels && Object.values(evidence.levels).some(mode => mode && Object.keys(mode).length > 0)) return true;
  if (evidence.sets && Object.keys(evidence.sets).length > 0) return true;
  if (evidence.chapters && (evidence.chapters.completed?.length > 0 || evidence.chapters.reviewed?.length > 0)) return true;
  if (evidence.members && Object.values(evidence.members).some(list => Array.isArray(list) && list.length > 0)) return true;
  if (evidence.levelCounts && Object.values(evidence.levelCounts).some(group => group && Object.values(group).some(v => Number(v) > 0))) return true;
  if (evidence.counters && Object.values(evidence.counters).some(v => Number(v) > 0)) return true;
  if (Number.isFinite(evidence.score) && Number(evidence.gradedCount) > 0) return true;
  return false;
}

export async function applyAchievementBackfill(npub, backfill, { awardProgressionAchievements, awardAchievements }) {
  if (!backfill) return;
  const batchedEvents = [];
  const seenEvents = new Set();
  const evidenceProofs = [];
  for (const proof of backfill.proofs || []) {
    if (!proof) continue;
    for (const event of proof.events || []) {
      if (!event?.metric || typeof event.id !== "string" || !event.id.trim()) continue;
      const dedupeKey = `${event.metric}\0${event.id}`;
      if (seenEvents.has(dedupeKey)) continue;
      seenEvents.add(dedupeKey);
      batchedEvents.push(event);
    }
    if (hasMeaningfulEvidence(proof.evidence)) {
      evidenceProofs.push(proof.evidence);
    }
  }
  if (batchedEvents.length) {
    await awardProgressionAchievements({ npub, source: backfill.source, events: batchedEvents, notify: false });
  }
  for (const evidence of evidenceProofs) {
    await awardProgressionAchievements({ npub, source: backfill.source, evidence, notify: false });
  }
  if (backfill.achievementIds?.length) {
    await awardAchievements({ npub, achievementIds: backfill.achievementIds, notify: false });
  }
}

export async function finishAchievementBackfill(npub, adapter, persist) {
  await persist();
  await adapter.completeBackfill?.(npub);
}
