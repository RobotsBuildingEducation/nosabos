/* global require, module, process, __dirname */

// Puts the Guest Pass keys into Secret Manager for both apps:
//   node functions/setPassSecrets.js
//
// - One new issuer key, shared by both projects, so they accept each other's
//   passes. It signs passes only and is nobody's account.
// - A separate hash salt for each project.
//
// Values are never printed or written to disk. Running it again only fills in
// what is missing: replacing a key would break passes already handed out.

const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");
const { generateSecretKey, getPublicKey, nip19 } = require("nostr-tools");

const PROJECTS = [
  { name: "Piyali", id: "nosabo-30dcb" },
  { name: "Robots Building Education", id: "test-data-895e2" },
];
const ISSUER = "PASS_ISSUER_NSEC";
const SALT = "PASS_HASH_SALT";

function runFirebase(args, input) {
  const result = spawnSync("firebase", [...args, "--non-interactive"], {
    cwd: `${__dirname}/..`,
    input,
    encoding: "utf8",
  });
  if (result.error) throw result.error;
  return {
    ok: result.status === 0,
    stdout: result.stdout || "",
    message: `${result.stdout || ""}${result.stderr || ""}`,
  };
}

function toNpub(nsec) {
  const decoded = nip19.decode(nsec);
  if (decoded.type !== "nsec") throw new Error("not a secret key");
  return nip19.npubEncode(getPublicKey(decoded.data));
}

function setPassSecrets({ firebase = runFirebase, log = console.log } = {}) {
  // Returns "" when the secret does not exist. Any other failure stops here, so
  // a network or sign-in problem is never mistaken for a missing key.
  const read = (project, name) => {
    const result = firebase([
      "functions:secrets:access",
      name,
      "--project",
      project.id,
    ]);
    if (result.ok) return result.stdout.trim();
    if (/\b404\b|not found/i.test(result.message)) return "";
    throw new Error(
      `Could not check ${name} for ${project.name}. Nothing more was changed. ` +
        "Run `firebase login --reauth`, then try again.",
    );
  };
  const save = (project, name, value) => {
    const result = firebase(
      [
        "functions:secrets:set",
        name,
        "--project",
        project.id,
        "--data-file",
        "-",
      ],
      value,
    );
    if (!result.ok) {
      throw new Error(
        `Could not save ${name} for ${project.name}. Run this again to finish.`,
      );
    }
    log(`${project.name}: ${name} saved`);
  };

  // Look at everything first, so a problem is found before anything changes.
  const current = PROJECTS.map((project) => ({
    project,
    issuer: read(project, ISSUER),
    salt: read(project, SALT),
  }));
  const issuers = [
    ...new Set(current.map(({ issuer }) => issuer).filter(Boolean)),
  ];
  if (issuers.length > 1) {
    throw new Error(
      `The two apps have different ${ISSUER} values. Nothing was changed.`,
    );
  }
  const issuer = issuers[0] || nip19.nsecEncode(generateSecretKey());
  const npub = toNpub(issuer);

  for (const { project, issuer: savedIssuer, salt } of current) {
    if (savedIssuer) log(`${project.name}: ${ISSUER} already there`);
    else save(project, ISSUER, issuer);
    if (salt) log(`${project.name}: ${SALT} already there`);
    else save(project, SALT, crypto.randomBytes(32).toString("base64url"));
  }

  log("\nDone. Guest Passes are still off.");
  log("Public key, safe to share:");
  log(`VITE_PASS_ISSUER_NPUB=${npub}`);
  return npub;
}

module.exports = { setPassSecrets };

if (require.main === module) {
  try {
    setPassSecrets();
  } catch (error) {
    console.error(`\n${error.message}`);
    process.exitCode = 1;
  }
}
