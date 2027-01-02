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
let repairFocus = null;
let plateCount = 0;
let srsCalls = [];
let evidenceCalls = [];
let gradedCalls = [];
let aiReplies = null; // answers for the assistant check, in order
let aiPrompts = [];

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
  getRepairFocus: () => repairFocus,
  clearRepairFocus: () => { repairFocus = null; },
  countPlate: () => { plateCount += 1; },
  recordSrsSlip: async (args) => {
    srsCalls.push(args);
    return { action: "seed_memory_card" };
  },
  recordSrsReinforce: async () => ({ action: "reinforced" }),
  lockIns: [],
  grammarSignals: [],
  recordGraded: (args) => gradedCalls.push(args),
  nextAiReply: (input) => {
    aiPrompts.push(input);
    return aiReplies?.shift();
  },
  recordEvidence: async (args) => {
    evidenceCalls.push(args);
    return {};
  },
};

const imports = {
  "./grammarMemoryBridge": `
    const canMatchGrammar = (lang, mode) => lang === "es" && ["grammar", "tutor", "lesson", "realtime"].includes(mode);
    const grammarLabels = async () => ["grammar:es-preterite-ir"];
    const signalGrammar = async (...args) => globalThis.__companionMemTest.grammarSignals.push(args);
  `,
  "./learningIntelligence": `
    const currentGoalFocus = () => globalThis.__companionMemTest.getGoalFocus();
    const recordGradedOutcome = async (args) => { globalThis.__companionMemTest.recordGraded(args); return null; };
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
  "../hooks/useRepairFocusStore": "const useRepairFocusStore = { getState: () => ({ clearFocus: globalThis.__companionMemTest.clearRepairFocus }) }; const currentRepairFocus = () => globalThis.__companionMemTest.getRepairFocus();",
  "./flashcardReview": "const { getLocalDayKey } = globalThis.__companionMemTest;",
  "./srsMemoryBridge": `
    const syncCompanionSlipToSrs = (args) => globalThis.__companionMemTest.recordSrsSlip(args);
    const syncCompanionReinforceToSrs = (args) => globalThis.__companionMemTest.recordSrsReinforce(args);
  `,
  "./dailyPlate": `
    const normalizePlateLang = (l) => String(l || "es").trim().toLowerCase();
    const recordPlateActivity = async () => globalThis.__companionMemTest.countPlate();
  `,
  "./companionMemoryCopy": `
    const buildQuestBubble = () => ({ short: "hi", long: "hi" });
    const companionMemorySummary = (_l, c) => "Saved: " + c;
    const memoryStatusLabel = (_l, s) => s;
    const REPAIR_COPY = { title: { en: "Repair" }, intro: { en: "Intro" } };
  `,
  "./llm": `
    const callResponses = async ({ input }) => globalThis.__companionMemTest.nextAiReply(input) ?? JSON.stringify({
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
  repairFocus = null;
  plateCount = 0;
  srsCalls = [];
  evidenceCalls = [];
  gradedCalls = [];
  aiReplies = null;
  aiPrompts = [];
  globalThis.__companionMemTest.lockIns.length = 0;
  globalThis.__companionMemTest.grammarSignals.length = 0;
}

test("session-aware retention keeps slips across skipped days until repaired", async () => {
  resetState();
  const monday = new Date("2026-10-05T14:00:00");
  const thursday = new Date("2026-10-08T14:00:00");
  const nextYear = new Date("2027-10-26T14:00:00");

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

  // Time never removes it, not even for notes saved with the old 14-day limit.
  localUser.companionMemory.es.notes[0].expiresAfterDayKey = "2026-10-19";
  await mem.pruneCompanionMemory({ npub: "npub-test", targetLang: "es", now: nextYear });
  assert.equal(mem.getReusableMemory(localUser, "es", nextYear).length, 1);
  assert.equal(mem.getPriorSessionNotes(localUser, "es", nextYear).length, 1);
});

const pickedIds = (...args) => mem.pickRepairGroups(...args).map((group) => group.notes.map((n) => n.id));

test("mistakes about one rule share a step, and a due check gets its own", () => {
  const today = new Date("2026-10-10T12:00:00");
  const picked = pickedIds(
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
  assert.deepEqual(picked, [["n1", "n2"], ["v1"]]);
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
  assert.equal(note.queuedDayKey, "2026-10-05", "it was just practiced, so it goes to the back of the line");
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
    id: `f${i}`, concept: `fresh ${i}`, skillTag: `grammar:fresh-${i}`,
    severity: 2, createdAt: 100 + i, status: mem.MEMORY_STATUS.captured,
  }));
  const check = {
    id: "v1", concept: "la cuenta", skillTag: "vocab:cuenta", severity: 1,
    createdAt: 1, status: mem.MEMORY_STATUS.reinforced, verificationCount: 1,
    verifyAfterDayKey: "2026-10-09", expiresAfterDayKey: "2026-10-16",
  };
  assert.deepEqual(pickedIds([...fresh, check], 3, today), [["f1"], ["f2"], ["v1"]]);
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

const helpWith = (extra = {}) => mem.captureCompanionMemory({
  npub: "npub-test", targetLang: "es", sourceMode: "vocabulary",
  concept: "the bill", expectedAnswer: "la cuenta", cefrLevel: "A1",
  assisted: true, now: new Date("2026-10-01T12:00:00"), ...extra,
});
const miss = (extra = {}) => helpWith({ assisted: false, userAnswer: "el papel", ...extra });

test("tutor grammar matches nudge only Grammar and direct reviews do not double count", async () => {
  resetState();
  const skillTag = "grammar:es-preterite-ir";
  aiReplies = [JSON.stringify({ tag: skillTag, fix: "fui" })];
  await miss({ sourceMode: "tutor", concept: "I went", expectedAnswer: "fui", userAnswer: "iba" });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(srsCalls.length, 0);
  const signals = globalThis.__companionMemTest.grammarSignals;
  assert.deepEqual(signals.map(args => args.slice(1, 4)), [["es", skillTag, "slip"]]);
  await miss({ sourceMode: "grammar", sourceContext: "grammar:es:preterite-ir",
    skillTag, concept: "We went", expectedAnswer: "fuimos", userAnswer: "vamos" });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(srsCalls.length, 0);
  assert.equal(signals.length, 1);
  aiReplies = [JSON.stringify({ tag: "vocab:pan", fix: "pan" })];
  await miss({ sourceMode: "tutor", concept: "bread", expectedAnswer: "pan" });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(srsCalls.map(call => call.expectedAnswer), ["pan"]);
});

test("looking at the answer saves a weak spot for tomorrow without touching the Score", async () => {
  resetState();
  const saved = await helpWith();
  assert.equal(saved.assisted, true);
  assert.equal(saved.severity, 1);
  assert.equal(gradedCalls.length, 0);
  assert.equal(evidenceCalls[0].event.support, "modeled");
  assert.equal(srsCalls.length, 1);
  const tomorrow = mem.getReusableMemory(localUser, "es", new Date("2026-10-02T12:00:00"));
  assert.deepEqual(tomorrow.map((n) => n.id), [saved.id]);
  const plan = mem.buildRepairPlan({ user: localUser, targetLang: "es", now: new Date("2026-10-02T12:00:00") });
  assert.equal(plan.items[0].expectedAnswer, "la cuenta");

  await miss({ concept: "the table", expectedAnswer: "la mesa" });
  assert.equal(gradedCalls.length, 1, "a real miss still counts");
});

test("help on something already saved today adds nothing", async () => {
  resetState();
  const wrong = await miss();
  await helpWith();
  await helpWith();
  const notes = mem.getCompanionNotes(localUser, "es");
  assert.equal(notes.length, 1);
  assert.equal(notes[0].id, wrong.id);
  assert.equal(notes[0].severity, 1);
  assert.equal(notes[0].assisted, false);
});

test("missing it after seeing the answer turns the note into a real mistake", async () => {
  resetState();
  await helpWith();
  await miss();
  const notes = mem.getCompanionNotes(localUser, "es");
  assert.equal(notes.length, 1);
  assert.equal(notes[0].assisted, false);
  assert.equal(notes[0].severity, 2);
  assert.equal(notes[0].userAnswer, "el papel");
});

test("a full log drops repaired notes, then old help notes, before any waiting mistake", async () => {
  resetState();
  const now = new Date("2026-10-01T12:00:00");
  const saved = (id, more) => ({ id, concept: id, skillTag: `vocab:${id}`, createdDayKey: "2026-09-01", status: "captured", ...more });
  const lookups = Array.from({ length: 196 }, (_, i) => saved(`word ${i}`, { assisted: true }));
  localUser.companionMemory.es.notes = [...lookups,
    saved("repaired", { status: "reinforced", verificationCount: 1, verifyAfterDayKey: "2026-10-04" }),
    saved("oldest mistake", {})];
  const ids = () => mem.getCompanionNotes(localUser, "es").map((n) => n.concept);
  for (const i of [1, 2, 3]) await miss({ concept: `new ${i}`, expectedAnswer: `nuevo ${i}`, now });
  assert.equal(ids().length, 200);
  assert.ok(!ids().includes("repaired"));
  assert.ok(ids().includes("word 195"), "no help note had to leave yet");
  await miss({ concept: "new 4", expectedAnswer: "nuevo 4", now });
  assert.equal(ids().length, 200);
  assert.ok(!ids().includes("word 195"));
  for (const kept of ["oldest mistake", "new 1", "new 4", "word 0"]) assert.ok(ids().includes(kept), kept);
});

const asked = (question, reply, answer, more = {}) => {
  aiReplies = [answer && JSON.stringify({ save: true, kind: "word", did: "You asked for a word", tip: "Say it aloud", ...answer })
    || '{"save":false}'];
  return mem.captureAssistantQuestion({ targetLang: "es", supportLang: "en", question, reply, ...more });
};

test("a question about one word becomes a review note and touches nothing else", async () => {
  resetState();
  const note = await asked("how do I say bread?", "Bread is **pan**.", { prompt: "bread", answer: "pan", tag: "vocab:bread" });
  assert.deepEqual(
    [note.concept, note.expectedAnswer, note.sourceMode, note.assisted, note.errorType, note.recommendedRepairMode, note.skillTag, note.severity],
    ["bread", "pan", "assistant", true, "vocabulary", "flashcards", "vocab:pan", 1],
  );
  assert.equal(mem.getCompanionNotes(localUser, "es").length, 1);
  assert.deepEqual([gradedCalls.length, srsCalls.length, evidenceCalls.length], [0, 0, 0]);

  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const [item] = mem.buildRepairPlan({ user: localUser, targetLang: "es", now: tomorrow }).items;
  assert.deepEqual([item.concept, item.expectedAnswer], ["bread", "pan"]);
  assert.equal(mem.getVoiceMemoryHighlight(localUser, "es", { now: tomorrow }).askedAssistant, true);
});

test("anything unclear, invented or given away is not saved", async () => {
  resetState();
  assert.equal(await asked("how do I change my goal?", "Open settings.", null), null);
  assert.equal(await asked("bread?", "Bread is pan.", { prompt: "bread", answer: "torta" }), null, "answer isn't in the reply");
  assert.equal(await asked("bread?", "Bread is pan.", { prompt: "Pan!", answer: "pan" }), null, "cue is the answer");
  assert.equal(await asked("bread?", "Bread is pan.", { prompt: "", answer: "pan" }), null);
  aiReplies = ["not json"];
  assert.equal(await mem.captureAssistantQuestion({ targetLang: "es", supportLang: "en", question: "bread?", reply: "pan" }), null);
  const checks = aiPrompts.length;
  assert.equal(await asked("translate this: ".padEnd(301, "x"), "pan", { prompt: "bread", answer: "pan" }), null);
  assert.equal(aiPrompts.length, checks, "a long text is never even checked");
  assert.equal(mem.getCompanionNotes(localUser, "es").length, 0);
});

test("follow-ups stay one note, also when they arrive together", async () => {
  resetState();
  const reply = "Use **fui** for a finished trip. For tú it is **fuiste**.";
  aiReplies = [
    { prompt: "I went (yesterday)", answer: "fui" },
    { prompt: "you went (yesterday)", answer: "fuiste" },
  ].map((fields) => JSON.stringify({ save: true, kind: "grammar", tag: "grammar:preterite-ir", ...fields }));
  const ask = (question) => mem.captureAssistantQuestion({ targetLang: "es", supportLang: "en", question, reply });
  const [first, second] = await Promise.all([ask("why fui and not era?"), ask("and for tú?")]);
  assert.equal(first.recommendedRepairMode, "lesson");
  assert.equal(second, null);
  assert.match(aiPrompts[1], /grammar:preterite-ir/, "the second check knows the first note");
  assert.equal(mem.getCompanionNotes(localUser, "es").length, 1);

  resetState();
  assert.equal((await asked("butterfly?", "mariposa", { prompt: "butterfly", answer: "mariposa" })).skillTag, "vocab:mariposa");
  const plural = { prompt: "butterflies", answer: "las mariposas", tag: "vocab:mariposa" };
  assert.equal(await asked("and the plural?", "las mariposas", plural), null, "another form of the same word");
  assert.match(aiPrompts.at(-1), /butterfly = mariposa/);
});

test("three questions a day at most, and the fourth costs no check", async () => {
  resetState();
  for (const [prompt, answer] of [["bread", "pan"], ["water", "agua"], ["milk", "leche"]]) {
    assert.ok(await asked(`${prompt}?`, answer, { prompt, answer }));
  }
  const checks = aiPrompts.length;
  assert.equal(await asked("cheese?", "queso", { prompt: "cheese", answer: "queso" }), null);
  assert.equal(aiPrompts.length, checks);
  const nextDay = new Date(Date.now() + 24 * 60 * 60 * 1000);
  assert.ok(await asked("cheese?", "queso", { prompt: "cheese", answer: "queso" }, { now: nextDay }));
});

test("Undo removes the note for good, but never a real mistake", async () => {
  resetState();
  const apple = { prompt: "apple", answer: "manzana" };
  const note = await asked("apple?", "manzana", apple);
  assert.equal(await mem.removeAssistantNote({ targetLang: "es", noteId: note.id }), true);
  assert.equal(mem.getCompanionNotes(localUser, "es").length, 0);
  assert.equal(await asked("apple again?", "manzana", apple), null, "a follow-up doesn't bring it back");

  const kept = await asked("pear?", "pera", { prompt: "pear", answer: "pera" });
  await mem.captureCompanionMemory({
    npub: "npub-test", targetLang: "es", sourceMode: "flashcard", concept: "pear", userAnswer: "pero", expectedAnswer: "pera",
  });
  assert.equal(await mem.removeAssistantNote({ targetLang: "es", noteId: kept.id }), false);
  assert.equal(mem.getCompanionNotes(localUser, "es")[0].assisted, false);
});

test("a question answered after switching accounts is dropped", async () => {
  resetState();
  aiReplies = [JSON.stringify({ save: true, kind: "word", prompt: "plum", answer: "ciruela" })];
  const pending = mem.captureAssistantQuestion({ targetLang: "es", supportLang: "en", question: "plum?", reply: "ciruela" });
  localUser = { ...localUser, id: "npub-other" };
  assert.equal(await pending, null);
  assert.equal(mem.getCompanionNotes(localUser, "es").length, 0);
});

test("same-day Grammar misses keep the latest exercise and correction together through repair", async () => {
  resetState();
  const pattern = { sourceMode: "grammar", concept: "Origin", skillTag: "grammar:es-origin" };
  const first = { ...pattern, sourceContext: "grammar:es:origin:1", userAnswer: "Estoy de Perú", expectedAnswer: "Soy de Perú" };
  const latest = { ...pattern, sourceContext: "grammar:es:origin:2", userAnswer: "Está de Chile", expectedAnswer: "Es de Chile" };
  aiReplies = [JSON.stringify({ did: "First mistake", fix: first.expectedAnswer, tip: "First tip" }),
    JSON.stringify({ did: "Second mistake", fix: latest.expectedAnswer, tip: "Second tip" })];
  const original = await miss(first);
  await new Promise(resolve => setImmediate(resolve));
  const updated = await miss(latest);
  assert.equal(updated.id, original.id);
  assert.equal(updated.severity, 2);
  assert.equal(updated.correction, latest.expectedAnswer);
  assert.equal(updated.tip, "");
  await new Promise(resolve => setImmediate(resolve));
  const notes = mem.getCompanionNotes(localUser, "es");
  assert.equal(notes.length, 1);
  assert.equal(notes[0].tip, "Second tip");
  const plan = mem.buildRepairPlan({ user: localUser, targetLang: "es", now: new Date("2026-10-02T12:00:00") });
  const { item } = mem.getNextRepairStep(plan);
  assert.equal(item.sourceContext, latest.sourceContext);
  assert.equal(item.userAnswer, latest.userAnswer);
  assert.equal(item.expectedAnswer, latest.expectedAnswer);
});

test("late Grammar feedback cannot overwrite a newer miss", async () => {
  resetState();
  let release;
  aiReplies = [new Promise(resolve => { release = resolve; }), JSON.stringify({ tip: "Latest tip" })];
  const pattern = { sourceMode: "grammar", concept: "Origin", skillTag: "grammar:es-origin" };
  await miss({ ...pattern, sourceContext: "grammar:es:origin:1", expectedAnswer: "Soy de Perú" });
  await new Promise(resolve => setImmediate(resolve));
  await miss({ ...pattern, sourceContext: "grammar:es:origin:2", expectedAnswer: "Es de Chile" });
  await new Promise(resolve => setImmediate(resolve));
  release(JSON.stringify({ fix: "Soy de Perú", tip: "Old tip" }));
  await new Promise(resolve => setImmediate(resolve));
  const [note] = mem.getCompanionNotes(localUser, "es");
  assert.equal(note.correction, "Es de Chile");
  assert.equal(note.tip, "Latest tip");
});

// The repair tests below run "today", because finishing a step uses the clock.
const DAY = 86400000;
const daysAgo = (n) => new Date(Date.now() - n * DAY);
const todayKey = () => getLocalDayKey(new Date());
const allNotes = () => mem.getCompanionNotes(localUser, "es");
const noteFor = (answer) => allNotes().find((n) => n.expectedAnswer === answer);
const openStep = (plan, done = 0) => {
  const step = mem.getNextRepairStep(plan, done);
  repairFocus = { npub: "npub-test", targetLang: "es", supportLang: "en", mode: step.mode,
    stepIndex: step.index, plan: { ...step.plan, dayKey: todayKey() } };
  return step;
};
const planNow = () => mem.buildRepairPlan({ user: localUser, targetLang: "es" });

const wordTags = (...tags) => { aiReplies = tags.map((tag) => JSON.stringify({ tag: `vocab:${tag}`, tip: "tip" })); };

test("the same word missed on three days is one note, and its count grows", async () => {
  resetState();
  wordTags("bill", "bill", "bill");
  // Each time in another exercise, after the AI renamed the note's tag.
  for (const day of [3, 2, 1]) {
    await miss({ concept: `exercise ${day}`, now: daysAgo(day) });
    await new Promise((resolve) => setImmediate(resolve));
  }
  const notes = allNotes();
  assert.equal(notes.length, 1);
  assert.equal(notes[0].misses, 3);
  assert.equal(new Set(evidenceCalls.map((call) => call.event.id)).size, 3, "every miss stays in the history");
  await miss({ sourceMode: "tutor", concept: "went", skillTag: "grammar:preterite", expectedAnswer: "fui", now: daysAgo(3) });
  await miss({ sourceMode: "tutor", concept: "we went", skillTag: "grammar:preterite", expectedAnswer: "fuimos", now: daysAgo(2) });
  assert.equal(allNotes().length, 3, "different examples of one rule stay apart");
});

test("missing a repaired word again cancels its planned check", async () => {
  resetState();
  const saved = await miss({ now: daysAgo(3) });
  await mem.markMemoryReinforced({ npub: "npub-test", targetLang: "es", memoryIds: [saved.id], now: daysAgo(2) });
  await miss({ now: daysAgo(1) });
  const [note] = allNotes();
  assert.equal(allNotes().length, 1);
  assert.deepEqual([note.status, note.verifyAfterDayKey, note.verificationCount], ["captured", null, 0]);
  assert.deepEqual(mem.getReusableMemory(localUser, "es").map((n) => n.id), [saved.id]);
  assert.equal(mem.getMemoryWeeklyStats(localUser, "es").reopened, 1);
});

test("a word missed during repair stays open while the others are repaired", async () => {
  resetState();
  wordTags("bread", "milk", "cheese");
  for (const answer of ["pan", "leche", "queso"]) await miss({ concept: `cue ${answer}`, expectedAnswer: answer, now: daysAgo(1) });
  const plan = planNow();
  assert.equal(plan.items.length, 1, "three words are one step");
  const step = openStep(plan);
  assert.equal(step.mode, "flashcards");
  const deck = await mem.getOrBuildRepairDeck({ focus: repairFocus });
  assert.deepEqual(deck.map((card) => card.concept.es).sort(), ["leche", "pan", "queso"]);

  const milk = deck.find((card) => card.concept.es === "leche");
  await miss({ sourceMode: "flashcard", concept: "milk", expectedAnswer: "leche", repairMemoryId: milk.memoryId, now: new Date() });
  await miss({ sourceMode: "flashcard", concept: "milk", expectedAnswer: "leche", repairMemoryId: milk.memoryId, now: new Date() });
  assert.equal(allNotes().length, 3, "no copy of the note is made");
  // The learner gets it right in the end, so the step is done for today.
  await mem.completeRepairFocus({ success: true, support: "prompted", observation: "done" });
  assert.equal(plateCount, 1);
  assert.deepEqual([noteFor("pan").status, noteFor("queso").status], ["reinforced", "reinforced"]);
  assert.deepEqual([noteFor("leche").status, noteFor("leche").misses, noteFor("leche").assisted], ["captured", 2, false]);
  const tomorrow = mem.getReusableMemory(localUser, "es", new Date(Date.now() + DAY));
  assert.deepEqual(tomorrow.map((n) => n.expectedAnswer), ["leche"]);
  const outcomes = evidenceCalls.filter((call) => call.event.id.startsWith("repair:")).map((call) => call.event.success);
  assert.deepEqual(outcomes.sort(), [false, true, true]);
});

test("a step only clears the notes it really practiced", async () => {
  resetState();
  wordTags("bread", "milk", "cheese");
  for (const answer of ["pan", "leche", "queso"]) await miss({ concept: `cue ${answer}`, expectedAnswer: answer, now: daysAgo(1) });
  openStep(planNow());
  await mem.completeRepairFocus({ success: true, practicedIds: [noteFor("pan").id] });
  assert.deepEqual(["pan", "leche", "queso"].map((answer) => noteFor(answer).status), ["reinforced", "captured", "captured"]);

  // The same rule holds when the app reloaded and only the lesson is left.
  await mem.completeRepairLesson({
    lesson: { id: "repair-es-x-s0", repairTarget: 1, repairItems: [], repairMemoryIds: [noteFor("leche").id, noteFor("queso").id] },
    npub: "npub-test", targetLang: "es", evidence: { success: true, practicedIds: [noteFor("leche").id] },
  });
  assert.deepEqual(["leche", "queso"].map((answer) => noteFor(answer).status), ["reinforced", "captured"]);
});

test("looking at a repair card's answer saves no second note", async () => {
  resetState();
  await miss({ now: daysAgo(1) });
  openStep(planNow());
  assert.equal(await helpWith({ sourceMode: "flashcard", concept: "cue", repairMemoryId: allNotes()[0].id, now: new Date() }), null);
  assert.equal(allNotes().length, 1);
  assert.equal(allNotes()[0].missedRepairDayKey, undefined);
});

const note = (id, skillTag, more = {}) => ({
  id, skillTag, concept: id, expectedAnswer: `answer ${id}`, errorType: skillTag.startsWith("vocab") ? "vocabulary" : "grammar",
  severity: 1, createdAt: 100, createdDayKey: "2026-10-01", status: "captured", ...more,
});

test("real mistakes come before looked-up answers, however new those are", () => {
  const lookups = [1, 2, 3, 4].map((i) => note(`look${i}`, `grammar:look-${i}`, { assisted: true, createdAt: 900 + i }));
  const mistakes = [1, 2, 3].map((i) => note(`miss${i}`, `grammar:miss-${i}`, { createdAt: i }));
  assert.deepEqual(pickedIds([...lookups, ...mistakes]), [["miss1"], ["miss2"], ["miss3"]]);
  assert.deepEqual(pickedIds([...lookups, mistakes[0]]), [["miss1"], ["look1"], ["look2"]]);
});

test("the cause behind the most mistakes goes first and a day stays three short steps", () => {
  const notes = [
    ...[1, 2, 3, 4, 5].map((i) => note(`ser${i}`, "grammar:ser-vs-estar", { createdAt: i })),
    ...[1, 2, 3, 4].map((i) => note(`past${i}`, "grammar:preterite")),
    ...[1, 2, 3].map((i) => note(`food${i}`, `vocab:food-${i}`)),
    note("lonely", "grammar:por-vs-para", { severity: 2, misses: 2 }),
  ];
  localUser = { id: "npub-test", companionMemory: { es: { notes } } };
  const plan = mem.buildRepairPlan({ user: localUser, targetLang: "es", now: new Date("2026-10-02T12:00:00") });
  const steps = mem.getRepairSteps(plan);
  assert.deepEqual(steps.map((step) => step.plan.memoryIds), [["ser1", "ser2", "ser3"], ["past1", "past2", "past3"], ["food1", "food2", "food3"]]);
  assert.ok(steps.every((step) => step.plan.target === 1));
  assert.equal(plan.target, 3);
});

test("the daily plan reads every open note and keeps the AI's groups honest", async () => {
  resetState();
  const notes = [
    note("a", "grammar:ser-location"), note("b", "grammar:estar-mood"), note("c", "grammar:ser-origin"), note("d", "grammar:estar-place"),
    note("w1", "vocab:pan"), note("w2", "vocab:leche"),
    note("big", "grammar:por-vs-para", { severity: 3, misses: 6 }),
    note("peek", "grammar:peek", { assisted: true }),
    note("due", "grammar:due", { status: "reinforced", verificationCount: 1, verifyAfterDayKey: "2026-10-04", expiresAfterDayKey: "2026-10-16" }),
  ];
  localUser.companionMemory.es.notes = notes;
  const item = (memoryId) => ({ memoryId, prompt: `new ${memoryId}`, answer: `right ${memoryId}`, tip: "tip" });
  aiReplies = [JSON.stringify({
    message: { short: "s", long: "l" },
    repair: { groups: [
      { cause: "ser and estar", memoryIds: ["a", "b", "c", "d", "made-up"], mode: "tutor", items: [item("a"), item("b"), item("c"), item("d"), item("made-up")] },
      { cause: "words", memoryIds: ["w1", "w2"], mode: "lesson", items: [item("w1"), item("w2"), item("a")] },
      { cause: "looked up", memoryIds: ["peek"], mode: "lesson", items: [item("peek")] },
    ] },
  })];
  const plan = await mem.runDailyBatch({ npub: "npub-test", targetLang: "es", sourceNotes: notes, targetDayKey: "2026-10-05", now: new Date("2026-10-05T12:00:00") });
  for (const { id } of notes) assert.ok(aiPrompts[0].includes(`"memoryId":"${id}"`), `${id} was read`);
  const steps = mem.getRepairSteps(plan.repair);
  // The AI skipped the biggest cause and the due check; the app puts both back.
  assert.deepEqual(steps.map((step) => step.plan.memoryIds), [["big"], ["a", "b", "c"], ["due"]]);
  assert.deepEqual(steps[1].plan.items.map((entry) => [entry.concept, entry.expectedAnswer]), [["new a", "right a"], ["new b", "right b"], ["new c", "right c"]]);
  assert.equal(steps[1].mode, "tutor");

  // No usable reply: the app's own groups.
  localUser.companionMemory.es.notes = notes;
  aiReplies = ["sorry"];
  const floor = await mem.runDailyBatch({ npub: "npub-test", targetLang: "es", sourceNotes: notes, targetDayKey: "2026-10-05", now: new Date("2026-10-05T12:00:00") });
  assert.deepEqual(mem.getRepairSteps(floor.repair).map((step) => step.plan.memoryIds), [["big"], ["w1", "w2"], ["due"]]);
});

test("several unrelated words get a card set, never a mixed lesson", async () => {
  resetState();
  const notes = [note("w1", "vocab:pan"), note("w2", "vocab:leche")];
  aiReplies = [JSON.stringify({ repair: { groups: [{ mode: "lesson", memoryIds: ["w1", "w2"],
    items: ["w1", "w2"].map((memoryId) => ({ memoryId, prompt: memoryId, answer: memoryId })) }] } })];
  const plan = await mem.runDailyBatch({ npub: "npub-test", targetLang: "es", sourceNotes: notes, targetDayKey: "2026-10-05", now: new Date("2026-10-05T12:00:00") });
  const [step, ...others] = mem.getRepairSteps(plan.repair);
  assert.deepEqual([step.mode, step.plan.memoryIds, others.length], ["flashcards", ["w1", "w2"], 0]);
});

test("nothing leaves the line before it was practiced, and its front moves every day", async () => {
  resetState();
  const start = new Date("2026-03-02T12:00:00");
  const rules = ["ser", "past", "por", "gender", "mood"];
  const practiced = new Set();
  const checked = new Set();
  const everyId = new Set();
  let made = 0;
  for (let day = 0; day < 80; day += 1) {
    const now = new Date(start.getTime() + day * DAY);
    await mem.pruneCompanionMemory({ npub: "npub-test", targetLang: "es", now });
    const waiting = mem.getReusableMemory(localUser, "es", now).filter((n) => n.status !== "reinforced");
    const front = Math.min(...waiting.map((n) => Date.parse(n.queuedDayKey)));
    const steps = mem.getRepairSteps(mem.buildRepairPlan({ user: localUser, targetLang: "es", now }) || { items: [] });
    const ids = steps.flatMap((step) => step.plan.memoryIds);
    assert.ok(steps.length <= 3 && steps.every((step) => step.plan.memoryIds.length <= 3), "a day stays short");
    if (waiting.length) {
      assert.ok(waiting.some((n) => ids.includes(n.id) && Date.parse(n.queuedDayKey) === front), `day ${day}: the longest wait got in`);
    }
    for (const id of ids) (practiced.has(id) ? checked : practiced).add(id);
    if (ids.length) await mem.markMemoryReinforced({ npub: "npub-test", targetLang: "es", memoryIds: ids, now });
    // Thirty heavy days, then the learner makes no more mistakes.
    for (let i = 0; day < 30 && i < 8; i += 1) {
      made += 1;
      const isWord = i < 4;
      const saved = await miss({
        sourceMode: isWord ? "vocabulary" : "grammar",
        concept: `item ${made}`,
        expectedAnswer: isWord ? `w${made}` : `a whole sentence number ${made}`,
        skillTag: isWord ? "" : `grammar:${rules[made % rules.length]}`,
        now: new Date(now.getTime() + i * 1000),
      });
      everyId.add(saved.id);
    }
    const kept = new Set(allNotes().map((n) => n.id));
    for (const id of everyId) assert.ok(kept.has(id) || checked.has(id), `day ${day}: ${id} was erased unpracticed`);
  }
  assert.ok(made > 100);
  for (const id of everyId) assert.ok(practiced.has(id), "every mistake got its turn");
});

test("missing a waiting word again keeps its place in line", async () => {
  resetState();
  await miss({ now: daysAgo(5) });
  await miss({ now: daysAgo(1) });
  assert.equal(allNotes()[0].queuedDayKey, getLocalDayKey(daysAgo(5)));
});

test("a later check waits until it is done", () => {
  localUser = { id: "npub-test", companionMemory: { es: { notes: [
    note("late", "grammar:late", { status: "reinforced", verificationCount: 1, verifyAfterDayKey: "2026-10-04", expiresAfterDayKey: "2026-10-14" }),
  ] } } };
  const plan = mem.buildRepairPlan({ user: localUser, targetLang: "es", now: new Date("2026-12-01T12:00:00") });
  assert.deepEqual([plan.memoryIds, plan.items[0].isVerificationCheck], [["late"], true]);
});

test("the longest wait gets one of the day's places next to the bigger causes", () => {
  const rule = (name, count, day) => Array.from({ length: count }, (_, i) =>
    note(`${name}${i}`, `grammar:${name}`, { queuedDayKey: day, severity: 2 }));
  const old = note("old", "grammar:old", { queuedDayKey: "2026-08-01" });
  const due = note("due", "grammar:due", { status: "reinforced", verificationCount: 1, verifyAfterDayKey: "2026-10-04" });
  const bigger = [...rule("one", 5, "2026-09-09"), ...rule("two", 4, "2026-09-09"), ...rule("three", 3, "2026-09-09")];
  const now = new Date("2026-10-10T12:00:00");
  assert.deepEqual(mem.pickRepairGroups([...bigger, old], 3, now).map((g) => g.key), ["tag:grammar:one", "tag:grammar:two", "tag:grammar:old"]);
  assert.deepEqual(mem.pickRepairGroups([...bigger, old, due], 3, now).map((g) => g.key), ["tag:grammar:one", "tag:grammar:old", "tag:grammar:due"]);
  // Inside one cause, too.
  const mild = note("mild", "grammar:one", { queuedDayKey: "2026-08-01" });
  assert.equal(mem.pickRepairGroups([...bigger, mild], 3, now)[0].notes[2].id, "mild");
});

test("a day with room to spare takes more of the waiting words", () => {
  const words = Array.from({ length: 11 }, (_, i) => note(`w${i}`, `vocab:w${i}`, { createdAt: i }));
  assert.deepEqual(pickedIds(words).map((ids) => ids.slice(0, 3)), [["w0", "w1", "w2"], ["w3", "w4", "w5"], ["w6", "w7", "w8"]]);
});

test("mistakes made after the plan was written still join a day with room", async () => {
  resetState();
  const now = new Date("2026-10-05T12:00:00");
  const planned = [note("a", "grammar:ser")];
  localUser.companionMemory.es.notes = planned;
  const plan = mem.buildRepairPlan({ user: localUser, targetLang: "es", now });
  const topUp = (current) => mem.topUpRepairPlan({ plan: current, user: localUser, targetLang: "es", dayKey: "2026-10-05", now });
  assert.equal(topUp(plan), null, "nothing new is waiting");
  localUser.companionMemory.es.notes = [...planned, note("late", "grammar:por"), note("w1", "vocab:w1"), note("w2", "vocab:w2"), note("x", "grammar:x")];
  const fuller = topUp(plan);
  assert.equal(fuller.items[0].memoryId, "a", "the prepared step stays first");
  assert.equal(fuller.target, 3);
  assert.deepEqual(mem.getRepairSteps(fuller).length, 3);
  assert.equal(new Set(fuller.memoryIds).size, fuller.memoryIds.length);
  assert.equal(topUp(fuller), null, "a full day takes no more");
  assert.equal(topUp(null).target, 3, "a day without a plan gets one");
});

test("the front of the line gets in when the AI passes over it", async () => {
  resetState();
  const day = { targetDayKey: "2026-10-05", now: new Date("2026-10-05T12:00:00") };
  const item = (memoryId) => ({ memoryId, prompt: `new ${memoryId}`, answer: `right ${memoryId}` });
  const reply = (ids) => { aiReplies = [JSON.stringify({ repair: { groups: [{ mode: "tutor", memoryIds: ids, items: ids.map(item) }] } })]; };
  const ser = [1, 2, 3, 4].map((i) => note(`s${i}`, "grammar:ser", { queuedDayKey: "2026-09-20" }));
  const run = async (notes) => {
    localUser.companionMemory.es.notes = notes;
    const plan = await mem.runDailyBatch({ npub: "npub-test", targetLang: "es", sourceNotes: notes, ...day });
    return mem.getRepairSteps(plan.repair);
  };
  const sameCause = note("old", "grammar:ser", { queuedDayKey: "2026-08-01" });
  reply(["s1", "s2", "s3"]);
  const [step] = await run([...ser, sameCause]);
  assert.deepEqual(step.plan.memoryIds, ["s1", "s2", "old"]);
  assert.equal(step.mode, "tutor");
  assert.match(aiPrompts[0], /"memoryId":"old"[^}]*"waitingLongest":true/);

  reply(["s1", "s2", "s3"]);
  const steps = await run([...ser, note("apart", "grammar:apart", { queuedDayKey: "2026-08-01" })]);
  assert.deepEqual(steps.map((s) => s.plan.memoryIds), [["s1", "s2", "s3"], ["apart"]]);
});
