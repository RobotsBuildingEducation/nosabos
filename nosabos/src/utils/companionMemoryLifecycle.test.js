import { Buffer } from "node:buffer";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as eloModel from "./performanceEloModel.js";
import * as intelModel from "./learningIntelligenceModel.js";
import { questDayDocumentId, shiftDayKey } from "./userDataSchema.js";

const getLocalDayKey = (value = new Date()) => {
  const d = value instanceof Date ? value : new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

let localUser = {};
let remoteDoc = null;
let goalFocus = null;
let srsCalls = [];
let evidenceCalls = [];

const userStore = {
  getState: () => ({
    user: localUser,
    patchUser: (patch) => {
      localUser = { ...localUser, ...patch };
    },
  }),
};

globalThis.__companionMemTest = {
  eloModel,
  intelModel,
  questDayDocumentId,
  shiftDayKey,
  getLocalDayKey,
  userStore,
  getRemoteDoc: () => remoteDoc,
  getGoalFocus: () => goalFocus,
  recordSrsSlip: async (args) => {
    srsCalls.push(args);
    return { action: "seed_memory_card" };
  },
  recordSrsReinforce: async () => ({ action: "reinforced" }),
  lockIns: [],
  recordEvidence: async (args) => {
    evidenceCalls.push(args);
    return {};
  },
};

const imports = {
  "./learningIntelligence": `
    const currentGoalFocus = () => globalThis.__companionMemTest.getGoalFocus();
    const recordGradedOutcome = async () => null;
    const recordLearningEvidence = (args) => globalThis.__companionMemTest.recordEvidence(args);
    const repairSummaryFor = () => ({});
    const consolidateRepairGuidance = async () => null;
  `,
  "./learningIntelligenceModel": `
    const { activeGoalFor, compactSummary, getDueVerificationPatterns, verificationDelayDaysForSupport } = globalThis.__companionMemTest.intelModel;
  `,
  "firebase/firestore": `
    const doc = (...args) => args;
    const getDoc = async () => {
      const data = globalThis.__companionMemTest.getRemoteDoc();
      return data ? { exists: () => true, data: () => data } : { exists: () => false, data: () => ({}) };
    };
    const setDoc = async () => {};
    const deleteDoc = async () => {};
  `,
  "../firebaseResources/firebaseResources": "const database = {};",
  "../hooks/useUserStore": "const useUserStore = globalThis.__companionMemTest.userStore;",
  "../hooks/useNotesStore": "const useNotesStore = { getState: () => ({ triggerDoneAnimation: () => {}, triggerLockInCelebration: (payload) => globalThis.__companionMemTest.lockIns.push(payload) }) };",
  "../hooks/useRepairFocusStore": "const useRepairFocusStore = { getState: () => ({}) }; const currentRepairFocus = () => null;",
  "./flashcardReview": "const { getLocalDayKey } = globalThis.__companionMemTest;",
  "./srsMemoryBridge": `
    const syncCompanionSlipToSrs = (args) => globalThis.__companionMemTest.recordSrsSlip(args);
    const syncCompanionReinforceToSrs = (args) => globalThis.__companionMemTest.recordSrsReinforce(args);
  `,
  "./dailyPlate": `
    const normalizePlateLang = (l) => String(l || "es").trim().toLowerCase();
    const recordPlateActivity = async () => {};
  `,
  "./companionMemoryCopy": `
    const buildQuestBubble = () => ({ short: "hi", long: "hi" });
    const companionMemorySummary = (_l, c) => "Saved: " + c;
    const memoryStatusLabel = (_l, s) => s;
    const REPAIR_COPY = { title: { en: "Repair" }, intro: { en: "Intro" } };
  `,
  "./llm": `
    const callResponses = async () => JSON.stringify({
      did: "Used wrong past form",
      fix: "fui",
      tip: "Ir uses fui in preterite",
      tag: "grammar:preterite-ir",
    });
  `,
  "./cefrUtils": "const normalizeCEFRLevel = (v, fb = 'Pre-A1') => String(v || fb).toUpperCase();",
  "./performanceEloModel": `
    const { generationPerformanceContextFor, normalizeSkillTag, performanceContextFor } = globalThis.__companionMemTest.eloModel;
  `,
  "./userDataSchema": `
    const { questDayDocumentId, shiftDayKey } = globalThis.__companionMemTest;
  `,
  "../constants/languages": `
    const DEFAULT_SUPPORT_LANGUAGE = "en";
    const getLanguagePromptName = (c) => c;
    const normalizeSupportLanguage = (c, fb = "en") => String(c || fb).toLowerCase();
  `,
};

let source = await readFile(new URL("./companionMemory.js", import.meta.url), "utf8");
source = source.replace(/import\s+[\s\S]*?from\s+"([^"]+)";/g, (_match, specifier) => {
  assert.ok(imports[specifier], `Missing test stub for specifier: ${specifier}`);
  return imports[specifier];
});
const mem = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

function resetState() {
  localUser = {
    id: "npub-test",
    companionBucketsLoaded: { es: true },
    companionMemory: { es: { notes: [], lastPrunedDayKey: "" } },
  };
  remoteDoc = null;
  goalFocus = null;
  srsCalls = [];
  evidenceCalls = [];
  globalThis.__companionMemTest.lockIns.length = 0;
}

test("session-aware retention keeps slips across skipped days until repaired", async () => {
  resetState();
  const monday = new Date("2026-10-05T14:00:00");
  const thursday = new Date("2026-10-08T14:00:00");
  const threeWeeksLater = new Date("2026-10-26T14:00:00");

  await mem.captureCompanionMemory({
    npub: "npub-test",
    targetLang: "es",
    sourceMode: "grammar",
    concept: "Translate: I went to the store",
    userAnswer: "yo ido",
    expectedAnswer: "fui a la tienda",
    cefrLevel: "A2",
    now: monday,
  });

  // Still reusable on Thursday even though Tuesday & Wednesday were skipped
  const reusableThu = mem.getReusableMemory(localUser, "es", thursday);
  assert.equal(reusableThu.length, 1);
  assert.equal(mem.getPriorSessionNotes(localUser, "es", thursday).length, 1);

  // Expires cleanly after the 14-day retention window
  assert.equal(mem.getReusableMemory(localUser, "es", threeWeeksLater).length, 0);
  await mem.pruneCompanionMemory({ npub: "npub-test", targetLang: "es", now: threeWeeksLater });
  assert.equal(mem.getCompanionNotes(localUser, "es").length, 0);
});

test("rankReusableNotes deduplicates by canonical skillTag and paces verification checks", () => {
  const today = new Date("2026-10-10T12:00:00");
  const ranked = mem.rankReusableNotes(
    [
      {
        id: "n1",
        concept: "Translate: I went home",
        skillTag: "grammar:preterite-ir",
        severity: 2,
        createdAt: 100,
        status: mem.MEMORY_STATUS.captured,
      },
      {
        id: "n2",
        concept: "Say you went to school",
        skillTag: "grammar:preterite-ir",
        severity: 1,
        createdAt: 200,
        status: mem.MEMORY_STATUS.captured,
      },
      {
        id: "v1",
        concept: "ser vs estar location",
        skillTag: "grammar:ser-vs-estar",
        severity: 3,
        createdAt: 50,
        status: mem.MEMORY_STATUS.reinforced,
        verificationCount: 1,
        verifyAfterDayKey: "2026-10-09",
        expiresAfterDayKey: "2026-10-16",
      },
    ],
    3,
    today,
  );
  // Two preterite notes collapse to 1, and fresh unrepaired comes before due verification
  assert.deepEqual(
    ranked.map((n) => n.id),
    ["n1", "v1"],
  );
});

test("2-stage spaced verification schedules a cold check after first repair and retires after second", async () => {
  resetState();
  const day1 = new Date("2026-10-01T12:00:00");
  const day2 = new Date("2026-10-02T12:00:00");
  const day3 = new Date("2026-10-03T12:00:00");
  const day5 = new Date("2026-10-05T12:00:00");
  const day6 = new Date("2026-10-06T12:00:00");

  const saved = await mem.captureCompanionMemory({
    npub: "npub-test",
    targetLang: "es",
    sourceMode: "vocabulary",
    concept: "the bill",
    userAnswer: "el papel",
    expectedAnswer: "la cuenta",
    cefrLevel: "A1",
    now: day1,
  });

  // Day 2: first repair reinforces it and schedules a cold check 3 days later (Oct 5)
  await mem.markMemoryReinforced({
    npub: "npub-test",
    targetLang: "es",
    memoryIds: [saved.id],
    now: day2,
  });
  const afterFirst = mem.getCompanionNotes(localUser, "es")[0];
  assert.equal(afterFirst.verificationCount, 1);
  assert.equal(afterFirst.verifyAfterDayKey, "2026-10-05");

  // Day 3: not yet due for verification
  assert.equal(mem.getReusableMemory(localUser, "es", day3).length, 0);

  // Day 5: now due for cold retention check
  const due = mem.getReusableMemory(localUser, "es", day5);
  assert.equal(due.length, 1);
  assert.equal(mem.isNoteDueForVerification(due[0], "2026-10-05"), true);

  // Day 5: passes second verification -> retires on Day 6 prune
  await mem.markMemoryReinforced({
    npub: "npub-test",
    targetLang: "es",
    memoryIds: [saved.id],
    now: day5,
  });
  assert.equal(mem.getCompanionNotes(localUser, "es")[0].verificationCount, 2);
  await mem.pruneCompanionMemory({ npub: "npub-test", targetLang: "es", now: day6 });
  assert.equal(mem.getCompanionNotes(localUser, "es").length, 0);
});

test("goal-session slips still flow into FSRS SRS bridge tagged with goalId", async () => {
  resetState();
  goalFocus = {
    npub: "npub-test",
    targetLang: "es",
    blueprint: { goalId: "goal-grandma", mode: "tutor" },
  };
  const result = await mem.captureCompanionMemory({
    npub: "npub-test",
    targetLang: "es",
    sourceMode: "tutor",
    concept: "her childhood",
    userAnswer: "su niño",
    expectedAnswer: "su niñez",
    cefrLevel: "A2",
    now: new Date("2026-10-05T12:00:00"),
  });
  assert.equal(result, null);
  assert.equal(evidenceCalls.length, 1);
  assert.equal(evidenceCalls[0].kind, "goal");
  assert.equal(srsCalls.length, 1);
  assert.equal(srsCalls[0].goalId, "goal-grandma");
  assert.equal(srsCalls[0].expectedAnswer, "su niñez");
});

test("a failed follow-up check reopens the note instead of verifying it", async () => {
  resetState();
  const saved = await mem.captureCompanionMemory({
    npub: "npub-test", targetLang: "es", sourceMode: "vocabulary",
    concept: "the bill", userAnswer: "el papel", expectedAnswer: "la cuenta",
    cefrLevel: "A1", now: new Date("2026-10-01T12:00:00"),
  });
  await mem.markMemoryReinforced({ npub: "npub-test", targetLang: "es", memoryIds: [saved.id], now: new Date("2026-10-02T12:00:00") });
  await mem.markMemoryReinforced({ npub: "npub-test", targetLang: "es", memoryIds: [saved.id], success: false, now: new Date("2026-10-05T12:00:00") });
  const note = mem.getCompanionNotes(localUser, "es")[0];
  assert.equal(note.status, mem.MEMORY_STATUS.captured);
  assert.equal(note.verificationCount, 0);
  assert.equal(note.verifyAfterDayKey, null);
  assert.equal(note.severity, 2);
  assert.ok(note.expiresAfterDayKey >= "2026-10-19");
  assert.equal(globalThis.__companionMemTest.lockIns.length, 0);
  // It comes back tomorrow as a fresh repair.
  assert.equal(mem.getReusableMemory(localUser, "es", new Date("2026-10-06T12:00:00")).length, 1);
  const stats = mem.getMemoryWeeklyStats(localUser, "es", new Date("2026-10-05T12:00:00"));
  assert.deepEqual(stats, { repaired: 1, lockedIn: 0, reopened: 1 });
});

test("passing the follow-up check locks the note in, celebrates once, and counts it", async () => {
  resetState();
  const saved = await mem.captureCompanionMemory({
    npub: "npub-test", targetLang: "es", sourceMode: "vocabulary",
    concept: "the bill", userAnswer: "el papel", expectedAnswer: "la cuenta",
    cefrLevel: "A1", now: new Date("2026-10-01T12:00:00"),
  });
  await mem.markMemoryReinforced({ npub: "npub-test", targetLang: "es", memoryIds: [saved.id], now: new Date("2026-10-02T12:00:00") });
  await mem.markMemoryReinforced({ npub: "npub-test", targetLang: "es", memoryIds: [saved.id], now: new Date("2026-10-05T12:00:00") });
  const note = mem.getCompanionNotes(localUser, "es")[0];
  assert.equal(mem.isNoteLockedIn(note), true);
  assert.equal(note.lockedInDayKey, "2026-10-05");
  assert.equal(globalThis.__companionMemTest.lockIns.length, 1);
  assert.equal(globalThis.__companionMemTest.lockIns[0].count, 1);
  const stats = mem.getMemoryWeeklyStats(localUser, "es", new Date("2026-10-05T12:00:00"));
  assert.deepEqual(stats, { repaired: 1, lockedIn: 1, reopened: 0 });
  // Older than a week drops out of the recap.
  assert.deepEqual(
    mem.getMemoryWeeklyStats(localUser, "es", new Date("2026-10-20T12:00:00")),
    { repaired: 0, lockedIn: 0, reopened: 0 },
  );
});

test("active learners with many fresh slips still get one due follow-up check", () => {
  const today = new Date("2026-10-10T12:00:00");
  const fresh = [1, 2, 3, 4].map((i) => ({
    id: `f${i}`, concept: `fresh ${i}`, skillTag: `vocab:fresh-${i}`,
    severity: 2, createdAt: 100 + i, status: mem.MEMORY_STATUS.captured,
  }));
  const check = {
    id: "v1", concept: "la cuenta", skillTag: "vocab:cuenta", severity: 1,
    createdAt: 1, status: mem.MEMORY_STATUS.reinforced, verificationCount: 1,
    verifyAfterDayKey: "2026-10-09", expiresAfterDayKey: "2026-10-16",
  };
  const ranked = mem.rankReusableNotes([...fresh, check], 3, today);
  assert.equal(ranked.length, 3);
  assert.equal(ranked.at(-1).id, "v1");
  assert.equal(ranked.filter((n) => n.id.startsWith("f")).length, 2);
});

test("daysUntilVerification counts calendar days to the follow-up check", () => {
  assert.equal(mem.daysUntilVerification({ verifyAfterDayKey: "2026-10-12" }, "2026-10-09"), 3);
  assert.equal(mem.daysUntilVerification({ verifyAfterDayKey: "2026-10-09" }, "2026-10-10"), 0);
  assert.equal(mem.daysUntilVerification({}, "2026-10-10"), null);
});

test("hydrateCompanionBucket preserves and merges weekly recap stats across reloads", async () => {
  resetState();
  remoteDoc = {
    notes: [],
    lastPrunedDayKey: "2026-10-05",
    stats: {
      byDay: {
        "2026-10-03": { repaired: 2 },
        "2026-10-05": { repaired: 1, lockedIn: 1 },
      },
    },
  };
  // Simulate a cold reload where local store has no stats yet.
  localUser = {
    id: "npub-test",
    companionBucketsLoaded: {},
    companionMemory: { es: { notes: [], lastPrunedDayKey: "" } },
  };
  await mem.hydrateCompanionBucket({ npub: "npub-test", targetLang: "es" });
  assert.deepEqual(
    mem.getMemoryWeeklyStats(localUser, "es", new Date("2026-10-05T12:00:00")),
    { repaired: 3, lockedIn: 1, reopened: 0 },
  );

  // Pre-hydration persistBucket must also merge remote stats rather than wiping prior days.
  localUser = {
    id: "npub-test",
    companionBucketsLoaded: {},
    companionMemory: {
      es: {
        notes: [
          {
            id: "n1",
            concept: "the bill",
            createdDayKey: "2026-10-01",
            status: mem.MEMORY_STATUS.captured,
          },
        ],
        lastPrunedDayKey: "",
      },
    },
  };
  await mem.markMemoryReinforced({
    npub: "npub-test",
    targetLang: "es",
    memoryIds: ["n1"],
    now: new Date("2026-10-05T12:00:00"),
  });
  assert.deepEqual(
    mem.getMemoryWeeklyStats(localUser, "es", new Date("2026-10-05T12:00:00")),
    { repaired: 3, lockedIn: 1, reopened: 0 },
  );
});
