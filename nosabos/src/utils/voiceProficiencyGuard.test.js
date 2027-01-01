import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import parser from "@babel/parser";

// A learner's own level decides their Score and what is unlocked. Voice may
// pick a first level, but never change one that is already set.
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const parse = (source) => parser.parse(source, { sourceType: "module", plugins: ["jsx"] }).program;
function walk(node, visit) {
  if (!node || typeof node !== "object") return;
  if (node.type) visit(node);
  for (const [key, value] of Object.entries(node)) {
    if (key === "loc") continue;
    if (Array.isArray(value)) value.forEach((child) => walk(child, visit));
    else if (value?.type) walk(value, visit);
  }
}

const modal = read("../components/ProficiencyTestModal.jsx");
let adapter = null, startByVoiceSource = "";
walk(parse(modal), (node) => {
  const text = () => modal.slice(node.start, node.end);
  if (node.type === "CallExpression" && node.callee.name === "useHandsFreeVoiceAdapter") adapter = modal.slice(node.arguments[0].start, node.arguments[0].end);
  if (node.type === "VariableDeclarator" && node.id.name === "startByVoice") startByVoiceSource = text();
});

// The level window's real voice adapter, on a given page.
function openLevelWindow({ canStartByVoice, scene, estimate = null }) {
  const started = [];
  const scope = {
    isOpen: true, canStartByVoice, scene, estimate, selectedIds: [], language: "Spanish", levelDetails: null,
    selectionPage: scene === "first_five" ? 0 : 1, options: [{ id: "one" }, { id: "two" }],
    ui: (key) => key, goTo() {}, handleTakeTest() {}, setSelectedIds() {}, playSound() {}, selectSound: "", onClose() {},
    handleStart: async (level) => { started.push(level); },
    tapOnly: canStartByVoice ? "" : " tap only",
  };
  const config = Function(...Object.keys(scope), `const ${startByVoiceSource};\nreturn (${adapter});`)(...Object.values(scope));
  return { config, started };
}

const B1 = { level: "B1", rating: 40 };
const attempts = [
  ["choice", null, (h) => h.submitAnswer({ choiceIndex: 0 }), "Pre-A1"],
  ["choice", null, (h) => h.submitAnswer({ answer: "I'm a beginner" }), "Pre-A1"],
  ["second_five", null, (h) => h.submitAnswer({ answer: "none" }), "Pre-A1"],
  ["second_five", null, (h) => h.nextItem(), "Pre-A1"],
  ["result", B1, (h) => h.submitAnswer({ choiceIndex: 0 }), "B1"],
  ["result", B1, (h) => h.nextItem(), "B1"],
];

test("voice cannot change a level that is already set, from any page of the level window", async () => {
  for (const [scene, estimate, say] of attempts) {
    const { config, started } = openLevelWindow({ canStartByVoice: false, scene, estimate });
    const result = await say(config.handlers);
    assert.equal(result.ok, false, scene);
    assert.match(result.error, /Nothing changed.*tap/, scene);
    assert.deepEqual(started, [], scene);
  }
  const { config } = openLevelWindow({ canStartByVoice: false, scene: "result", estimate: B1 });
  assert.doesNotMatch(config.hostingStyle, /to start at this level/);
});

test("a new learner can still choose a first level by voice", async () => {
  for (const [scene, estimate, say, level] of attempts) {
    const { config, started } = openLevelWindow({ canStartByVoice: true, scene, estimate });
    assert.equal((await say(config.handlers)).ok, true, scene);
    assert.deepEqual(started, [level], scene);
  }
});

test("in App.jsx only the level window can save a proficiency level", () => {
  const app = read("../App.jsx");
  const uses = app.split("\n").filter((line) => line.includes("handleProficiencyStartAtLevel")).map((line) => line.trim());
  assert.deepEqual(uses, [
    "const handleProficiencyStartAtLevel = useCallback(",
    "onStartAtLevel={handleProficiencyStartAtLevel}",
  ]);
  assert.match(app, /canStartByVoice=\{!hasImmersionPlacement\(user, resolvedTargetLang\)\}/);
});
