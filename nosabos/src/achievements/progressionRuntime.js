import { addProgressEvents, ledgerCounters } from "./progressionEvidence.js";
import { ACHIEVEMENTS } from "./catalog.js";
import { localJournal } from "./localJournal.js";

const completionMetrics = new Set(Object.values(ACHIEVEMENTS).flatMap(({ requirement }) => [
  requirement.metric, ...(requirement.metrics || []),
]).filter(Boolean));
export const isCompletionMetric = metric => typeof metric === "string" && completionMetrics.has(metric.split(":")[0]);

// Pure distinct-counter / level-counter metrics never need more stored event
// IDs than their highest achievement target. Derive caps dynamically from the
// catalog so adding a higher tier raises the cap automatically, while
// complete_set / chapter / curriculum metrics remain uncapped.
const counterMetricCaps = (() => {
  const requirementsByMetric = new Map();
  for (const { requirement } of Object.values(ACHIEVEMENTS)) {
    if (!requirement) continue;
    const names = [requirement.metric, ...(requirement.metrics || [])].filter(Boolean);
    for (const name of names) {
      if (!requirementsByMetric.has(name)) requirementsByMetric.set(name, []);
      requirementsByMetric.get(name).push(requirement);
    }
  }
  const caps = new Map();
  for (const [metric, list] of requirementsByMetric) {
    const pureCounter = list.every(
      req => (req.type === "counter" && req.distinct === true) || req.type === "level_counter",
    );
    if (!pureCounter) continue;
    const maxTarget = Math.max(...list.map(req => Number(req.target) || 0));
    if (Number.isSafeInteger(maxTarget) && maxTarget > 0) caps.set(metric, maxTarget);
  }
  return caps;
})();

const keyFor = (npub, source) => `learning_achievement_progress_v4:${npub}:${source}`;
const listeners = new Set(), revisions = new Map();
export function subscribeProgress(listener) { listeners.add(listener); return () => listeners.delete(listener); }
export const progressRevision = (npub, source) => revisions.get(keyFor(npub, source)) || 0;
export const refreshProgressRevision = (npub, source) => changed(npub, source);
function changed(npub, source) {
  const key = keyFor(npub, source);
  revisions.set(key, progressRevision(npub, source) + 1);
  listeners.forEach(listener => listener(npub, source));
}

// Completion IDs are set members, not independently incremented counters.
// Unioning two devices is commutative, idempotent and never loses a completion.
export function mergeProgressLedgers(...ledgers) {
  const merged = {};
  for (const ledger of ledgers) {
    if (!ledger || typeof ledger !== "object" || Array.isArray(ledger)) continue;
    for (const [metric, entries] of Object.entries(ledger)) {
      if (!isCompletionMetric(metric) || !entries || typeof entries !== "object" || Array.isArray(entries)) continue;
      let bucket = Object.hasOwn(merged, metric) ? merged[metric] : null;
      for (const [id, amount] of Object.entries(entries)) {
        if (!id.trim() || !Number.isSafeInteger(amount) || amount <= 0) continue;
        if (!bucket) {
          bucket = {};
          if (metric === "__proto__") Object.defineProperty(merged, metric, { value: bucket, enumerable: true, writable: true, configurable: true });
          else merged[metric] = bucket;
        }
        if (!Object.hasOwn(bucket, id)) {
          if (id === "__proto__") Object.defineProperty(bucket, id, { value: 1, enumerable: true, writable: true, configurable: true });
          else bucket[id] = 1;
        }
      }
    }
  }
  return merged;
}

export function readProgressLedger(npub, source) {
  if (!npub) return {};
  return mergeProgressLedgers(localJournal.read(keyFor(npub, source)));
}
export function mergeStoredProgress(npub, source, remote) {
  const current = readProgressLedger(npub, source);
  const merged = mergeProgressLedgers(current, remote);
  if (JSON.stringify(current) !== JSON.stringify(merged)) {
    void localJournal.write(keyFor(npub, source), merged);
    changed(npub, source);
  }
  return merged;
}
export async function restoreProgressJournal(npub, source) {
  const before = readProgressLedger(npub, source);
  const restored = await localJournal.restore(keyFor(npub, source), mergeProgressLedgers);
  if (JSON.stringify(before) !== JSON.stringify(restored)) changed(npub, source);
  return restored;
}
export function recordProgressEvents(npub, source, events) {
  if (!npub) return {};
  const current = readProgressLedger(npub, source);
  if (!events?.length) return ledgerCounters(current);
  const countsByMetric = new Map(
    Object.entries(current).map(([metric, entries]) => [metric, Object.keys(entries || {}).length]),
  );
  const seenByMetric = new Map(
    Object.entries(current).map(([metric, entries]) => [metric, new Set(Object.keys(entries || {}))]),
  );
  // Retired usage hooks can still fire; never grow achievement history for them,
  // and stop minting new event docs once a pure counter metric has already
  // satisfied its highest catalog milestone.
  const completions = [];
  for (const event of events) {
    const metric = String(event?.metric || "");
    const baseMetric = metric.split(":")[0];
    const id = typeof event?.id === "string" ? event.id.trim() : "";
    if (!id || !completionMetrics.has(baseMetric)) continue;
    const seen = seenByMetric.get(metric) || new Set();
    if (seen.has(id)) continue;
    const cap = counterMetricCaps.get(baseMetric);
    const count = countsByMetric.get(metric) || 0;
    if (cap !== undefined && count >= cap) continue;
    seen.add(id);
    seenByMetric.set(metric, seen);
    countsByMetric.set(metric, count + 1);
    completions.push(event);
  }
  if (!completions.length) return ledgerCounters(current);
  const ledger = mergeStoredProgress(npub, source, addProgressEvents({}, completions));
  return ledgerCounters(ledger);
}
export function progressionSnapshot(npub, source, evidence = {}, events = []) {
  const counters = recordProgressEvents(npub, source, events);
  const levelCounts = { goals: {}, repairs: {} };
  for (const [metric, count] of Object.entries(counters)) {
    const [kind, level] = metric.split(":");
    if (levelCounts[kind] && level) levelCounts[kind][level] = count;
  }
  return { ...evidence, levelCounts, counters: { ...counters, ...evidence.counters } };
}
