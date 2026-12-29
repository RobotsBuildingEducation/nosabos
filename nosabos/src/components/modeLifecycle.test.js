// Leaving a mode must close it. Hidden modes used to stay mounted, which left
// a call running with a live mic after the learner had moved to another tab.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = (name) =>
  readFileSync(new URL(`./${name}.jsx`, import.meta.url), "utf8");

test("only the open mode is mounted, on every device", () => {
  const skillTree = source("SkillTree");
  for (const [mode, component] of [
    ["flashcards", "FlashcardsMode"],
    ["conversations", "ConversationsMode"],
    ["tutor", "TutorMode"],
  ]) {
    const renders = skillTree.split(`<${component}`).length - 1;
    assert.equal(renders, 1, `${component} is rendered from one place`);
    const before = skillTree.slice(0, skillTree.indexOf(`<${component}`));
    const guard = before.lastIndexOf("{openMode === ");
    assert.ok(
      before.slice(guard).startsWith(`{openMode === "${mode}" && (`),
      `${component} is mounted only while ${mode} is open`,
    );
  }
  assert.doesNotMatch(skillTree, /\?\s*"block"\s*:\s*"none"/, "no mode is hidden with CSS");
});

test("closing Tutor or Conversations hangs up before the voice guide returns", () => {
  for (const name of ["Tutor", "Conversations"]) {
    const screen = source(name);
    assert.match(
      screen,
      /return \(\) => \{[^}]*unmountStopRef\.current = stop\(\);\s*\};\s*\}, \[\]\);/,
      `${name} stops its call on unmount`,
    );
    assert.match(
      screen,
      /async function stopHandsFreeSession\(\) \{\s*if \(unmountStopRef\.current\) return unmountStopRef\.current;/,
      `${name} makes the voice guide wait for that stop`,
    );
  }
});
