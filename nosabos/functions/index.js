/* functions/index.js */

// Firebase Functions v2 (Node 20, global fetch available)
const functions = require("firebase-functions/v2");
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const {
  createPatreonHandler,
  getPatreonConfig,
} = require("./patreon");
const { createPassesHandler, getPassesConfig } = require("./passes");

// Initialize Admin SDK once
try {
  admin.app();
} catch {
  admin.initializeApp();
}

// ==== Tunables ====
const REGION = "us-central1";
const PATREON_CLIENT_SECRET = defineSecret("PATREON_CLIENT_SECRET");
const PATREON_TOKEN_ENCRYPTION_KEY = defineSecret(
  "PATREON_TOKEN_ENCRYPTION_KEY",
);
const PATREON_WEBHOOK_SECRET = defineSecret("PATREON_WEBHOOK_SECRET");
const PASS_ISSUER_NSEC = defineSecret("PASS_ISSUER_NSEC");
const PASS_HASH_SALT = defineSecret("PASS_HASH_SALT");

exports.patreonAuth = onRequest(
  {
    region: REGION,
    timeoutSeconds: 30,
    memory: "256MiB",
    secrets: [
      PATREON_CLIENT_SECRET,
      PATREON_TOKEN_ENCRYPTION_KEY,
      PATREON_WEBHOOK_SECRET,
    ],
  },
  createPatreonHandler({
    db: admin.firestore(),
    logger: functions.logger,
    getConfig: () =>
      getPatreonConfig({
        ...process.env,
        PATREON_CLIENT_SECRET:
          PATREON_CLIENT_SECRET.value() || process.env.PATREON_CLIENT_SECRET,
        PATREON_TOKEN_ENCRYPTION_KEY:
          PATREON_TOKEN_ENCRYPTION_KEY.value() ||
          process.env.PATREON_TOKEN_ENCRYPTION_KEY,
        PATREON_WEBHOOK_SECRET:
          PATREON_WEBHOOK_SECRET.value() ||
          process.env.PATREON_WEBHOOK_SECRET,
      }),
  }),
);

// ======================================================
// Guest Passes & referral rewards (/api/passes/**)
//    See INVITE_INCENTIVES_PLAN.md and passes.env.example.
// ------------------------------------------------------
exports.invitePasses = onRequest(
  {
    region: REGION,
    timeoutSeconds: 30,
    memory: "256MiB",
    secrets: [PASS_ISSUER_NSEC, PASS_HASH_SALT],
  },
  createPassesHandler({
    db: admin.firestore(),
    logger: functions.logger,
    getConfig: () =>
      getPassesConfig({
        ...process.env,
        PASS_ISSUER_NSEC:
          PASS_ISSUER_NSEC.value() || process.env.PASS_ISSUER_NSEC,
        PASS_HASH_SALT: PASS_HASH_SALT.value() || process.env.PASS_HASH_SALT,
      }),
  }),
);

// ======================================================
// 3) Health check (handy for debugging)
// ------------------------------------------------------
// exports.health = onRequest(
//   { region: REGION, cors: false },
//   async (_req, res) => {
//     res.setHeader("Content-Type", "application/json");
//     res.status(200).send(
//       JSON.stringify({
//         ok: true,
//         projectId: functions.params.projectId || admin.app().options.projectId,
//         time: new Date().toISOString(),
//       })
//     );
//   }
// );
