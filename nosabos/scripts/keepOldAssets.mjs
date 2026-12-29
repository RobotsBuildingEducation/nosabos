// Runs before every hosting deploy (firebase.json "predeploy").
//
// A deploy replaces everything on the site, but phones keep opening the version
// they already stored until the learner taps "Update App". That older version
// still downloads some of its files on demand, so they have to stay online.
//
// This remembers the asset files of recent builds in .hosting-assets/ and adds
// them back into dist/assets next to the new ones. File names contain a content
// hash, so old and new files never overwrite each other.
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

export const KEEP_DAYS = 30;
export const KEEP_MAX_BUILDS = 40;
export const KEEP_MIN_BUILDS = 5;

const DAY_MS = 24 * 60 * 60 * 1000;

// Newest first. Always keeps a few builds, even after a long quiet period.
export function selectBuildsToKeep(builds, now = Date.now()) {
  return [...builds]
    .sort((a, b) => b.savedAt - a.savedAt)
    .filter(
      (build, index) =>
        index < KEEP_MIN_BUILDS ||
        (index < KEEP_MAX_BUILDS && now - build.savedAt <= KEEP_DAYS * DAY_MS),
    );
}

function listFiles(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(directory, path.join(entry.parentPath ?? entry.path, entry.name)),
    );
}

function copy(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to, fs.constants.COPYFILE_FICLONE);
}

export function keepOldAssets({ distDir, archiveDir, now = Date.now() }) {
  const distAssets = path.join(distDir, "assets");
  const archiveFiles = path.join(archiveDir, "files");
  const manifestPath = path.join(archiveDir, "builds.json");

  const { buildId } = JSON.parse(
    fs.readFileSync(path.join(distDir, "version.json"), "utf8"),
  );
  if (!buildId) throw new Error("dist/version.json has no buildId");

  const saved = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, "utf8"))
    : [];

  // Deploying the same build again must not record the older files that this
  // script already added to it.
  if (!saved.some((build) => build.buildId === buildId)) {
    const files = listFiles(distAssets).filter((file) => !file.endsWith(".map"));
    for (const file of files) {
      const target = path.join(archiveFiles, file);
      if (!fs.existsSync(target)) copy(path.join(distAssets, file), target);
    }
    saved.push({ buildId, savedAt: now, files });
  }

  const kept = selectBuildsToKeep(saved, now);
  fs.writeFileSync(manifestPath, `${JSON.stringify(kept, null, 1)}\n`);

  const needed = new Set(kept.flatMap((build) => build.files));
  for (const file of listFiles(archiveFiles)) {
    if (!needed.has(file)) fs.rmSync(path.join(archiveFiles, file));
  }

  let added = 0;
  for (const file of needed) {
    const target = path.join(distAssets, file);
    if (fs.existsSync(target)) continue;
    copy(path.join(archiveFiles, file), target);
    added += 1;
  }
  return { buildId, builds: kept.length, added };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  try {
    const result = keepOldAssets({
      distDir: path.join(root, "dist"),
      archiveDir: path.join(root, ".hosting-assets"),
    });
    console.log(
      `Old app files: keeping ${result.builds} recent build(s), added ${result.added} older file(s) to this deploy.`,
    );
  } catch (error) {
    // The app recovers on its own without these files, so never block a deploy.
    console.warn("WARNING: could not keep older app files for this deploy:", error.message);
  }
}
