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

test("a full log drops old help notes before any mistake", async () => {
  resetState();
  const now = new Date("2026-10-01T12:00:00");
  await miss({ concept: "oldest mistake", expectedAnswer: "el error", now: new Date(now.getTime() - 86400000) });
  for (let i = 0; i < 45; i += 1) {
    await helpWith({ concept: `word ${i}`, expectedAnswer: `palabra ${i}`, now: new Date(now.getTime() + i * 1000) });
  }
  const notes = mem.getCompanionNotes(localUser, "es");
  assert.equal(notes.length, 40);
  assert.ok(notes.some((n) => n.concept === "oldest mistake"));
  assert.ok(notes.some((n) => n.concept === "word 44"));
  assert.ok(!notes.some((n) => n.concept === "word 0"));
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
