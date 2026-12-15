import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, "dist");
const DEFAULT_WEB_APP_ID = "1:323662475274:web:570aa2eb1beaf87810aff3";

function readEnvValue(filePath, key) {
  if (!fs.existsSync(filePath)) return "";
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    if (line.slice(0, eqIndex).trim() !== key) continue;
    return line
      .slice(eqIndex + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
  }
  return "";
}

function resolveAppId() {
  return (
    process.env.FIREBASE_WEB_APP_ID ||
    process.env.VITE_FIREBASE_APP_ID ||
    readEnvValue(path.join(ROOT, ".env.production.local"), "VITE_FIREBASE_APP_ID") ||
    readEnvValue(path.join(ROOT, ".env.production"), "VITE_FIREBASE_APP_ID") ||
    readEnvValue(path.join(ROOT, ".env.local"), "VITE_FIREBASE_APP_ID") ||
    readEnvValue(path.join(ROOT, ".env"), "VITE_FIREBASE_APP_ID") ||
    DEFAULT_WEB_APP_ID
  );
}

function resolveAppVersion() {
  const versionPath = path.join(DIST_DIR, "version.json");
  if (!fs.existsSync(versionPath)) return "";
  try {
    const parsed = JSON.parse(fs.readFileSync(versionPath, "utf8"));
    return typeof parsed?.buildId === "string" ? parsed.buildId.trim() : "";
  } catch {
    return "";
  }
}

if (!fs.existsSync(DIST_DIR)) {
  console.error("dist/ does not exist. Run `npm run build` first.");
  process.exit(1);
}

const args = process.argv.slice(2);
const keepMaps = args.includes("--no-clean");
const appId = resolveAppId();
const appVersion = resolveAppVersion();

const cliArgs = [
  "crashlytics:sourcemap:upload",
  "--app",
  appId,
];

if (appVersion) {
  cliArgs.push("--app-version", appVersion);
}

if (!keepMaps) {
  cliArgs.push("--clean");
}

cliArgs.push("dist");

console.log(
  `Uploading Crashlytics source maps for app ${appId}` +
    (appVersion ? ` (version ${appVersion})` : "") +
    "...",
);

const result = spawnSync("firebase", cliArgs, {
  cwd: ROOT,
  stdio: "inherit",
});

if (result.error) {
  console.error("Failed to run Firebase CLI:", result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 0);
