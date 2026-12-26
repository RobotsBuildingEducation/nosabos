import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { parse } from "@babel/parser";

const source = fs.readFileSync(
  new URL("./InactiveFreezeBoundary.jsx", import.meta.url),
  "utf8",
);

function loadComparator() {
  const ast = parse(source, { sourceType: "module" });
  const exportDecl = ast.program.body.find(
    (node) =>
      node.type === "ExportNamedDeclaration" &&
      node.declaration?.id?.name === "areFreezeBoundaryPropsEqual",
  );
  assert.ok(exportDecl, "areFreezeBoundaryPropsEqual export should exist");
  const fnSrc = source.slice(
    exportDecl.declaration.start,
    exportDecl.declaration.end,
  );
  return new Function(`${fnSrc}; return areFreezeBoundaryPropsEqual;`)();
}

test("areFreezeBoundaryPropsEqual freezes inactive subtrees and unfreezes on activation", () => {
  const areEqual = loadComparator();
  const childA = { type: "div", props: { xp: 10 } };
  const childB = { type: "div", props: { xp: 15 } };

  // Hidden -> hidden: ignore fresh children/props completely
  assert.equal(
    areEqual({ isActive: false, children: childA }, { isActive: false, children: childB }),
    true,
  );

  // Hidden -> visible: MUST re-render immediately with fresh state
  assert.equal(
    areEqual({ isActive: false, children: childA }, { isActive: true, children: childA }),
    false,
  );
  assert.equal(
    areEqual({ isActive: false, children: childA }, { isActive: true, children: childB }),
    false,
  );

  // Visible -> hidden: MUST run once so inactive cleanup effects execute
  assert.equal(
    areEqual({ isActive: true, children: childA }, { isActive: false, children: childA }),
    false,
  );

  // Visible -> visible: normal React identity check
  assert.equal(
    areEqual({ isActive: true, children: childA }, { isActive: true, children: childA }),
    true,
  );
  assert.equal(
    areEqual({ isActive: true, children: childA }, { isActive: true, children: childB }),
    false,
  );
});

test("keep-alive surfaces avoid whole-user subscriptions and gate hidden work", () => {
  const skillTree = fs.readFileSync(new URL("./SkillTree.jsx", import.meta.url), "utf8");
  const flashcards = fs.readFileSync(new URL("./FlashcardSkillTree.jsx", import.meta.url), "utf8");
  const conversations = fs.readFileSync(new URL("./Conversations.jsx", import.meta.url), "utf8");
  const tutor = fs.readFileSync(new URL("./Tutor.jsx", import.meta.url), "utf8");
  const dailyPlate = fs.readFileSync(new URL("./DailyPlateHome.jsx", import.meta.url), "utf8");
  const heatmap = fs.readFileSync(new URL("./PlateActivityHeatmap.jsx", import.meta.url), "utf8");
  const app = fs.readFileSync(new URL("../App.jsx", import.meta.url), "utf8");

  // App wraps hidden SkillTree in InactiveFreezeBoundary
  assert.ok(app.includes("<InactiveFreezeBoundary"));
  // SkillTree wraps keep-alive surfaces in InactiveFreezeBoundary
  assert.ok(skillTree.includes("<InactiveFreezeBoundary"));
  // Keep-alive tabs no longer subscribe to whole `(s) => s.user`
  assert.equal(flashcards.includes("useUserStore((s) => s.user)"), false);
  assert.equal(conversations.includes("useUserStore((s) => s.user)"), false);
  assert.equal(tutor.includes("useUserStore((s) => s.user)"), false);
  // DailyPlateHome lazy-mounts PlateActivityHeatmap and both are memoized
  assert.ok(dailyPlate.includes("hasOpenedActivity"));
  assert.ok(dailyPlate.includes("memo(DailyPlateHome)"));
  assert.ok(heatmap.includes("memo(PlateActivityHeatmap)"));
});
