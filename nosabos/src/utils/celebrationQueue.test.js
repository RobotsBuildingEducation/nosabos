import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import parser from "@babel/parser";

// Run App.jsx's real celebration queues against a pretend screen and clock.
const source = readFileSync(new URL("../App.jsx", import.meta.url), "utf8");
const callbacks = new Map();
let grammarLevelEffect = "";
(function collect(node) {
  if (!node || typeof node !== "object") return;
  if (node.type === "VariableDeclarator" && node.init?.callee?.name === "useCallback") {
    const [callback] = node.init.arguments;
    callbacks.set(node.id.name, source.slice(callback.start, callback.end));
  }
  if (node.type === "CallExpression" && node.callee.name === "useEffect") {
    const text = source.slice(node.arguments[0].start, node.arguments[0].end);
    if (text.includes("setFinishedGrammarLevel(null)")) grammarLevelEffect = text;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === "loc") continue;
    if (Array.isArray(value)) value.forEach(collect);
    else if (value?.type) collect(value);
  }
})(parser.parse(source, { sourceType: "module", plugins: ["jsx"] }).program);

// A modal is chosen first and only drawn RENDER_MS later, as on a slow phone.
const RENDER_MS = 200;
const CLOSE_AFTER_MS = 500;

function createScreen() {
  let now = 0, timers = [], nextId = 1;
  const setTimer = (run, ms = 0) => { timers.push({ id: nextId, at: now + ms, run }); return nextId++; };
  const ref = (current) => ({ current });
  const open = new Set(), chosen = new Set(), shown = [], overlaps = [];
  const scope = {
    setTimeout: setTimer,
    clearTimeout: (id) => { timers = timers.filter((timer) => timer.id !== id); },
    Date: { now: () => now }, document: {}, window: {},
    useModalStore: { getState: () => ({}) },
    hasVisibleChakraModalSurface: () => open.size > 0,
    isTutorCompletionSequencePending: () => false,
    lessonCompletionSequenceActiveRef: ref(false),
    pendingLessonCompletionRef: ref(null),
    pendingTutorialBitcoinModalRef: ref(false),
    pendingDailyGoalCelebrationRef: ref(null),
    deferDailyGoalCelebrationRef: ref(false),
    pendingPlateCelebrationRef: ref(null),
    plateCelebrationFlushTimerRef: ref(null),
    plateCelebrationBlockersRef: ref({}),
    companionUnlockQueueRef: ref([]),
    companionUnlockFlushTimerRef: ref(null),
    companionUnlockModal: null,
    isRepairStepOpeningRef: ref(false),
    setCompletedProficiencyData() {},
    isCompanionUnlockCelebrated: () => false,
    markCompanionUnlockCelebrated() {},
    playSound() {},
  };
  let finishedGrammarLevel = null;
  const render = () => { scope.plateCelebrationBlockersRef.current = {
    finishedGrammarLevel, showProficiencyCompletionModal: open.has("level"),
    celebrateOpen: open.has("daily goal"), plateCelebrationOpen: open.has("task"), companionUnlockModalOpen: open.has("companion"),
  }; };
  const choose = (name) => {
    chosen.add(name);
    if (chosen.size > 1) overlaps.push([...chosen].join(" + "));
    setTimer(() => {
      shown.push(name); open.add(name); render();
      setTimer(() => { open.delete(name); chosen.delete(name); render(); }, CLOSE_AFTER_MS);
    }, RENDER_MS);
  };
  scope.openDailyGoalCelebration = () => choose("daily goal");
  scope.setPlateCelebration = () => choose("task");
  scope.setCompanionUnlockModal = () => choose("companion");
  scope.setShowProficiencyCompletionModal = () => choose("level");
  scope.setFinishedGrammarLevel = (level) => { finishedGrammarLevel = level; };
  const names = ["openPendingDailyGoalCelebration", "isCelebrationBusy", "flushCompanionUnlockWhenQuiet", "flushPlateCelebrationWhenQuiet", "isGrammarCardHeld"]
    .filter((name) => callbacks.has(name));
  const queues = Function(...Object.keys(scope),
    `${names.map((name) => `const ${name} = ${callbacks.get(name)};`).join("\n")}
    const showGrammarLevel = (finishedGrammarLevel) => (${grammarLevelEffect})();
    return { ${names.join(", ")}, showGrammarLevel };`,
  )(...Object.values(scope));
  return {
    ...scope, shown, overlaps, at: setTimer,
    dailyGoal() { scope.pendingDailyGoalCelebrationRef.current = {}; },
    task(options = {}) { scope.pendingPlateCelebrationRef.current = { type: "course", ...options }; queues.flushPlateCelebrationWhenQuiet(); },
    grammarLevel() { finishedGrammarLevel = { level: "A1" }; render(); queues.showGrammarLevel(finishedGrammarLevel); },
    openDailyGoal() { scope.plateCelebrationBlockersRef.current.celebrateOpen = true; choose("daily goal"); },
    isGrammarCardHeld: () => queues.isGrammarCardHeld(),
    companion() { scope.companionUnlockQueueRef.current.push({ type: "alien", expectsModal: true }); queues.flushCompanionUnlockWhenQuiet(); },
    run(ms = 30_000) {
      for (const end = now + ms; ;) {
        timers.sort((a, b) => a.at - b.at || a.id - b.id);
        if (!timers.length || timers[0].at > end) { now = end; return; }
        const timer = timers.shift();
        now = timer.at;
        timer.run();
      }
    },
  };
}

test("a guided task that also reaches the daily goal shows both, daily goal first", () => {
  const screen = createScreen();
  screen.dailyGoal();
  screen.task();
  screen.run();
  assert.deepEqual(screen.shown, ["daily goal", "task"]);
  assert.deepEqual(screen.overlaps, []);
});

test("a companion unlock waits for every other celebration", () => {
  const screen = createScreen();
  screen.dailyGoal();
  screen.companion();
  screen.task();
  screen.run();
  assert.deepEqual(screen.shown, ["daily goal", "task", "companion"]);
  assert.deepEqual(screen.overlaps, []);

  for (const taskFirst of [true, false]) {
    const other = createScreen();
    if (taskFirst) { other.task(); other.companion(); } else { other.companion(); other.task(); }
    other.run();
    assert.deepEqual(other.shown, ["task", "companion"]);
    assert.deepEqual(other.overlaps, []);
  }
});

test("a task that finishes while a companion is opening waits its turn", () => {
  const screen = createScreen();
  screen.companion();
  // Chosen at 970 ms and drawn at 1170 ms: ask for the task in between.
  screen.at(() => screen.task(), 1000);
  screen.run();
  assert.deepEqual(screen.shown, ["companion", "task"]);
  assert.deepEqual(screen.overlaps, []);
});

test("nothing appears while a finished lesson is still being saved", () => {
  const screen = createScreen();
  screen.lessonCompletionSequenceActiveRef.current = true;
  screen.dailyGoal();
  screen.companion();
  screen.task();
  screen.run(10_000);
  assert.deepEqual(screen.shown, []);
  screen.lessonCompletionSequenceActiveRef.current = false;
  screen.run();
  assert.deepEqual(screen.shown, ["daily goal", "task", "companion"]);
  assert.deepEqual(screen.overlaps, []);
});

test("without a daily goal, a guided task appears right away", () => {
  const screen = createScreen();
  screen.task();
  screen.run(400);
  assert.deepEqual(screen.shown, ["task"]);
});

test("a finished grammar level follows the daily goal and comes before the task", () => {
  const screen = createScreen();
  screen.grammarLevel();
  screen.openDailyGoal();
  screen.task();
  screen.companion();
  screen.run();
  assert.deepEqual(screen.shown, ["daily goal", "level", "task", "companion"]);
  // This screen keeps its own list of open windows, so check App.jsx's too.
  assert.match(source, /plateCelebrationBlockersRef\.current = \{[^}]*\bfinishedGrammarLevel,/);
  assert.deepEqual(screen.overlaps, []);
});

test("the next grammar card waits for every celebration and for the next repair step", () => {
  const screen = createScreen();
  assert.equal(screen.isGrammarCardHeld(), false);
  screen.grammarLevel();
  screen.openDailyGoal();
  screen.task();
  let shownAtRelease = null;
  const watch = () => {
    if (screen.isGrammarCardHeld()) screen.at(watch, 10);
    else shownAtRelease = [...screen.shown];
  };
  watch();
  screen.run();
  assert.deepEqual(shownAtRelease, ["daily goal", "level", "task"], "never released between two windows");
  assert.equal(screen.isGrammarCardHeld(), false);
  screen.isRepairStepOpeningRef.current = true;
  assert.equal(screen.isGrammarCardHeld(), true);
});
