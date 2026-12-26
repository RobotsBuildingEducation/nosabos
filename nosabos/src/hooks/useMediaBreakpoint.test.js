import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  BREAKPOINT_QUERIES,
  getMediaQueryStore,
  getTierStore,
  resolveResponsiveValue,
  __resetMediaBreakpointStoresForTests,
} from "./useMediaBreakpoint.js";

function createMockMatchMedia(initialWidth) {
  let width = initialWidth;
  const mediaLists = new Map();

  function evaluate(query) {
    const emMatch = query.match(/min-width:\s*([\d.]+)em/);
    if (emMatch) return width >= Number(emMatch[1]) * 16;
    const pxMatch = query.match(/min-width:\s*([\d.]+)px/);
    if (pxMatch) return width >= Number(pxMatch[1]);
    return false;
  }

  function matchMedia(query) {
    if (!mediaLists.has(query)) {
      const listeners = new Set();
      const mql = {
        media: query,
        get matches() {
          return evaluate(query);
        },
        addEventListener(type, fn) {
          if (type === "change") listeners.add(fn);
        },
        removeEventListener(type, fn) {
          if (type === "change") listeners.delete(fn);
        },
        _listeners: listeners,
        _lastMatches: evaluate(query),
      };
      mediaLists.set(query, mql);
    }
    return mediaLists.get(query);
  }

  function setWidth(nextWidth) {
    width = nextWidth;
    for (const mql of mediaLists.values()) {
      const next = mql.matches;
      if (next !== mql._lastMatches) {
        mql._lastMatches = next;
        mql._listeners.forEach((fn) => fn({ matches: next, media: mql.media }));
      }
    }
  }

  return { matchMedia, setWidth, mediaLists };
}

test("resolveResponsiveValue matches Chakra cascade semantics", () => {
  const map = { base: 90, sm: 110, md: 140, lg: 180 };
  assert.equal(resolveResponsiveValue(map, "base", 0), 90);
  assert.equal(resolveResponsiveValue(map, "sm", 0), 110);
  assert.equal(resolveResponsiveValue(map, "md", 0), 140);
  assert.equal(resolveResponsiveValue(map, "lg", 0), 180);
  assert.equal(resolveResponsiveValue(map, "xl", 0), 180);
  assert.equal(resolveResponsiveValue(map, "2xl", 0), 180);

  const twoStep = { base: "112px", md: "132px" };
  assert.equal(resolveResponsiveValue(twoStep, "sm", ""), "112px");
  assert.equal(resolveResponsiveValue(twoStep, "md", ""), "132px");
  assert.equal(resolveResponsiveValue(twoStep, "xl", ""), "132px");
});

test("media query stores share one listener and ignore unrelated xl/2xl crossings", () => {
  __resetMediaBreakpointStoresForTests();
  const mock = createMockMatchMedia(1280);
  const originalWindow = globalThis.window;
  globalThis.window = { matchMedia: mock.matchMedia };

  try {
    const mdStore = getMediaQueryStore(BREAKPOINT_QUERIES.md, false);
    const tierStore = getTierStore(["sm", "md", "lg"]);

    let mdNotifications = 0;
    let tierNotifications = 0;
    const unsubMdA = mdStore.subscribe(() => { mdNotifications += 1; });
    const unsubMdB = mdStore.subscribe(() => { mdNotifications += 1; });
    const unsubTier = tierStore.subscribe(() => { tierNotifications += 1; });

    assert.equal(mdStore.getSnapshot(), true);
    assert.equal(tierStore.getSnapshot(), "lg");
    assert.equal(resolveResponsiveValue({ base: 90, sm: 110, md: 140, lg: 180 }, tierStore.getSnapshot(), 90), 180);

    // Multiple subscribers share ONE underlying MediaQueryList listener
    assert.equal(mock.mediaLists.get(BREAKPOINT_QUERIES.md)._listeners.size, 1);
    // Unreferenced xl / 2xl queries are never created
    assert.equal(mock.mediaLists.has(BREAKPOINT_QUERIES.xl), false);
    assert.equal(mock.mediaLists.has(BREAKPOINT_QUERIES["2xl"]), false);

    // Crossing xl (1280 -> 1200 -> 1300 -> 1200) triggers ZERO notifications
    mock.setWidth(1200);
    mock.setWidth(1300);
    mock.setWidth(1200);
    assert.equal(mdNotifications, 0);
    assert.equal(tierNotifications, 0);
    assert.equal(mdStore.getSnapshot(), true);
    assert.equal(tierStore.getSnapshot(), "lg");

    // Crossing md down to mobile (375px) notifies cleanly and updates snapshots
    mock.setWidth(375);
    assert.equal(mdStore.getSnapshot(), false);
    assert.equal(tierStore.getSnapshot(), "base");
    assert.equal(mdNotifications, 2); // unsubMdA + unsubMdB
    assert.equal(tierNotifications, 1);

    // Crossing back to desktop (1024px) restores lg / desktop
    mock.setWidth(1024);
    assert.equal(mdStore.getSnapshot(), true);
    assert.equal(tierStore.getSnapshot(), "lg");
    assert.equal(mdNotifications, 4);
    assert.equal(tierNotifications, 2);

    // Unsubscribing cleans up underlying matchMedia listeners
    unsubMdA();
    unsubMdB();
    unsubTier();
    assert.equal(mock.mediaLists.get(BREAKPOINT_QUERIES.md)._listeners.size, 0);
    assert.equal(mock.mediaLists.get(BREAKPOINT_QUERIES.sm)._listeners.size, 0);
    assert.equal(mock.mediaLists.get(BREAKPOINT_QUERIES.lg)._listeners.size, 0);
  } finally {
    __resetMediaBreakpointStoresForTests();
    if (originalWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = originalWindow;
    }
  }
});

test("no Chakra useBreakpointValue calls remain in keep-alive surfaces", () => {
  const files = [
    "../App.jsx",
    "../components/SkillTree.jsx",
    "../components/Tutor.jsx",
    "../components/Conversations.jsx",
    "../components/HelpChatFab.jsx",
    "../components/IdentityDrawer.jsx",
    "../components/TutorialStepper.jsx",
  ];
  for (const rel of files) {
    const content = fs.readFileSync(new URL(rel, import.meta.url), "utf8");
    assert.equal(
      content.includes("useBreakpointValue"),
      false,
      `${rel} should not use Chakra useBreakpointValue`,
    );
  }
});
