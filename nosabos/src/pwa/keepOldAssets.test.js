import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  KEEP_DAYS,
  KEEP_MAX_BUILDS,
  KEEP_MIN_BUILDS,
  keepOldAssets,
  selectBuildsToKeep,
} from "../../scripts/keepOldAssets.mjs";

const DAY = 24 * 60 * 60 * 1000;

function createSite() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "keep-assets-"));
  const distDir = path.join(root, "dist");
  const archiveDir = path.join(root, "archive");
  return {
    // Like `vite build`: empties dist, then writes one version.
    build(buildId, files) {
      fs.rmSync(distDir, { recursive: true, force: true });
      fs.mkdirSync(path.join(distDir, "assets"), { recursive: true });
      fs.writeFileSync(path.join(distDir, "version.json"), JSON.stringify({ buildId }));
      for (const file of files) fs.writeFileSync(path.join(distDir, "assets", file), `${file} content`);
    },
    deploy: (now) => keepOldAssets({ distDir, archiveDir, now }),
    online: () => fs.readdirSync(path.join(distDir, "assets")).sort(),
    read: (file) => fs.readFileSync(path.join(distDir, "assets", file), "utf8"),
    remove: () => fs.rmSync(root, { recursive: true, force: true }),
  };
}

test("files from earlier deploys stay online next to the new ones", () => {
  const site = createSite();
  try {
    site.build("a", ["Tutor-a.js", "Tutor-a.js.map", "shared.js"]);
    assert.equal(site.deploy(0).added, 0);
    site.build("b", ["Tutor-b.js", "shared.js"]);
    assert.equal(site.deploy(DAY).added, 1);
    site.build("c", ["Tutor-c.js", "shared.js"]);
    assert.equal(site.deploy(2 * DAY).added, 2);

    assert.deepEqual(site.online(), ["Tutor-a.js", "Tutor-b.js", "Tutor-c.js", "shared.js"]);
    assert.equal(site.read("Tutor-a.js"), "Tutor-a.js content");
  } finally {
    site.remove();
  }
});

test("deploying the same build twice doesn't make its older files permanent", () => {
  const site = createSite();
  try {
    site.build("old", ["old.js"]);
    site.deploy(0);
    for (let n = 1; n <= KEEP_MIN_BUILDS; n += 1) {
      site.build(`new-${n}`, [`new-${n}.js`]);
      site.deploy(n);
      site.deploy(n);
    }
    site.build("later", ["later.js"]);
    site.deploy((KEEP_DAYS + 1) * DAY);

    assert.equal(site.online().includes("old.js"), false);
    assert.equal(site.online().includes(`new-${KEEP_MIN_BUILDS}.js`), true);
  } finally {
    site.remove();
  }
});

test("recent builds are kept within the limits", () => {
  const now = 100 * DAY;
  const many = Array.from({ length: 60 }, (_, n) => ({ buildId: `${n}`, savedAt: now - n }));
  assert.equal(selectBuildsToKeep(many, now).length, KEEP_MAX_BUILDS);

  const stale = Array.from({ length: 10 }, (_, n) => ({ buildId: `${n}`, savedAt: n }));
  assert.deepEqual(
    selectBuildsToKeep(stale, now).map((build) => build.buildId),
    ["9", "8", "7", "6", "5"],
  );
});
