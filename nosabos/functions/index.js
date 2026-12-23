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

// ===== Runtime config =====
//   firebase functions:config:set openai.key="sk-xxxxxxxx"
//   firebase deploy --only functions
const OPENAI_API_KEY =
  process.env.OPENAI_API_KEY ||
  (functions.params.projectId && functions.config().openai?.key) ||
  "";

if (!OPENAI_API_KEY) {
  functions.logger.warn(
    "OPENAI_API_KEY not set. Use 'firebase functions:config:set openai.key=\"...\"' or env var.",
  );
}

// ==== Tunables ====
const REGION = "us-central1";
const PATREON_CLIENT_SECRET = defineSecret("PATREON_CLIENT_SECRET");
const PATREON_TOKEN_ENCRYPTION_KEY = defineSecret(
  "PATREON_TOKEN_ENCRYPTION_KEY",
);
const PATREON_WEBHOOK_SECRET = defineSecret("PATREON_WEBHOOK_SECRET");
const GEMINI_API_KEY = defineSecret("GEMINI_API_KEY");
const PASS_ISSUER_NSEC = defineSecret("PASS_ISSUER_NSEC");
const PASS_HASH_SALT = defineSecret("PASS_HASH_SALT");
const ALLOWED_GEMINI_LIVE_MODELS = new Set([
  "gemini-3.8-live",
  "gemini-3.8-live-extended-thinking",
  "gemini-3.1-flash-live-preview",
  "gemini-4-live",
]);
const GEMINI_LIVE_AUTH_TOKENS_URL =
  "https://generativelanguage.googleapis.com/v1alpha/auth_tokens";
const GEMINI_LIVE_CONSTRAINED_WS_URL =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained";
const CORS_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:3000",
  process.env.DEPLOYED_URL,
  process.env.NEW_DEPLOYED_URL,
];

// Only permit the models you actually use with /proxyResponses
const ALLOWED_RESPONSE_MODELS = new Set([
  "gpt-6-luna",
  "gpt-5.6-luna",
  "gpt-5-nano",
]);
const DEFAULT_REALTIME_MODEL = "gpt-realtime-2.1-mini";

// Enable after the web client is deployed with App Check initialized.
const REQUIRE_APPCHECK = process.env.REQUIRE_APPCHECK === "true";

// ===== Small CORS helper =====
function applyCors(req, res) {
  const origin = req.headers.origin;
  if (origin && CORS_ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Firebase-AppCheck",
  );
  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return true;
  }
  return false;
}

// ===== App Check for onRequest endpoints =====
async function verifyAppCheck(req, res) {
  if (!REQUIRE_APPCHECK) return true;

  const token = req.header("X-Firebase-AppCheck");
  if (!token) {
    res.status(401).json({ error: "Missing App Check token." });
    return false;
  }

  try {
    await admin.appCheck().verifyToken(token);
    return true;
  } catch (error) {
    functions.logger.warn("Invalid App Check token", error?.message || error);
    res.status(401).json({ error: "Invalid App Check token." });
    return false;
  }
}

// ===== Helpers =====
function validateApiKey() {
  if (!OPENAI_API_KEY) {
    return { error: "Missing or invalid OPENAI_API_KEY" };
  }
  return null;
}

function badRequest(msg) {
  throw new functions.https.HttpsError("invalid-argument", msg);
}
function authzHeader() {
  return { Authorization: `Bearer ${OPENAI_API_KEY}` };
}

function normalizeRealtimeModel(model) {
  const value = Array.isArray(model) ? model[0] : model;
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed || /[/?#\s]/.test(trimmed)) return DEFAULT_REALTIME_MODEL;
  return trimmed;
}

function buildRealtimeSessionConfig(model) {
  return {
    type: "realtime",
    model: normalizeRealtimeModel(model),
  };
}

// ======================================================
// 1) Realtime SDP Exchange Proxy
//    Frontend posts SDP offer here instead of OpenAI.
//    Returns the SDP answer (Content-Type: application/sdp)
// ------------------------------------------------------
exports.exchangeRealtimeSDP = onRequest(
  {
    region: REGION,
    // Cloudflare serves new clients; keep this endpoint for older app versions
    // without reserving an idle Firebase instance.
    minInstances: 0,
    maxInstances: 5,
    concurrency: 80,
    cors: false, // manual CORS
    timeoutSeconds: 45,
    memory: "256MiB",
  },
  async (req, res) => {
    if (applyCors(req, res)) return;
    if (req.method !== "POST")
      return res.status(405).send("Method Not Allowed");
    if (!(await verifyAppCheck(req, res))) return;

    // Accept raw SDP (Content-Type: application/sdp) or JSON { sdp, model }
    const contentType = (req.headers["content-type"] || "").toLowerCase();

    let offerSDP = "";
    let model = normalizeRealtimeModel(req.query?.model);
    let sessionConfig = null;
    if (contentType.includes("application/sdp")) {
      offerSDP = req.rawBody?.toString("utf8") || "";
    } else {
      const body = req.body || {};
      offerSDP = (body.sdp || "").toString();
      if (typeof body.model === "string" && body.model.trim()) {
        model = normalizeRealtimeModel(body.model);
      }
      if (body.session && typeof body.session === "object") {
        sessionConfig = {
          ...body.session,
          type: body.session.type || "realtime",
          model: normalizeRealtimeModel(body.session.model || model),
        };
      }
    }
    if (!offerSDP) badRequest("Missing SDP offer.");

    const formData = new FormData();
    formData.set("sdp", offerSDP);
    formData.set(
      "session",
      JSON.stringify(sessionConfig || buildRealtimeSessionConfig(model)),
    );

    let upstream;
    try {
      upstream = await fetch("https://api.openai.com/v1/realtime/calls", {
        method: "POST",
        headers: authzHeader(),
        body: formData,
      });
    } catch (e) {
      functions.logger.error(
        "Realtime upstream fetch failed:",
        e?.message || e,
      );
      throw new functions.https.HttpsError(
        "internal",
        "Realtime upstream error.",
      );
    }

    const answerSDP = await upstream.text();
    if (!upstream.ok) {
      functions.logger.error(
        "Realtime upstream non-OK:",
        upstream.status,
        answerSDP,
      );
      return res.status(502).send(answerSDP || "Upstream error.");
    }

    res.setHeader("Content-Type", "application/sdp");
    return res.status(200).send(answerSDP);
  },
);

// ======================================================
// 2) Responses API Proxy
//    For translate/judge/next-goal requests.
// ------------------------------------------------------
exports.proxyResponses = onRequest(
  {
    region: REGION,
    maxInstances: 20,
    concurrency: 80,
    cors: false,
    timeoutSeconds: 60,
    memory: "256MiB",
  },
  async (req, res) => {
    if (applyCors(req, res)) return;
    if (req.method !== "POST")
      return res.status(405).send("Method Not Allowed");
    if (!(await verifyAppCheck(req, res))) return;

    const body = req.body || {};
    const model = (body.model || "").toString();
    if (!model) badRequest("Missing 'model' in request body.");
    if (!ALLOWED_RESPONSE_MODELS.has(model)) {
      badRequest(
        `Model '${model}' not allowed. Allowed: ${Array.from(
          ALLOWED_RESPONSE_MODELS,
        ).join(", ")}`,
      );
    }

    // Luna requests may select a supported reasoning effort; other allowed
    // models keep the proxy's minimal default.
    const requestedEffort = body.reasoning?.effort;
    body.reasoning = {
      effort: model.includes("luna") && ["none", "low", "medium", "high"].includes(requestedEffort)
        ? requestedEffort
        : "minimal",
    };
    body.text = { ...(body.text || {}), verbosity: "low" };

    let upstream;
    try {
      upstream = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          ...authzHeader(),
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
      });
    } catch (e) {
      functions.logger.error(
        "Responses upstream fetch failed:",
        e?.message || e,
      );
      throw new functions.https.HttpsError(
        "internal",
        "Responses upstream error.",
      );
    }

    const ct = upstream.headers.get("content-type") || "application/json";
    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader("Content-Type", ct);
    return res.send(text);
  },
);

exports.proxyTTS = onRequest(
  {
    region: REGION,

    maxInstances: 20,
    concurrency: 80,
    cors: false,
    timeoutSeconds: 60,
    memory: "512MiB",
  },
  async (req, res) => {
    if (applyCors(req, res)) return;
    if (req.method !== "POST")
      return res.status(405).send("Method Not Allowed");
    if (!(await verifyAppCheck(req, res))) return;

    // Validate API key
    const keyError = validateApiKey();
    if (keyError) {
      functions.logger.error("API key validation failed");
      return res.status(500).json(keyError);
    }

    functions.logger.warn(
      "Legacy REST TTS proxy is disabled; use Realtime TTS instead.",
    );
    return res.status(410).json({
      error: "Legacy TTS path removed",
      details: "Use realtime GPT playback instead of /proxyTTS.",
    });
  },
);

exports.generateStory = onRequest(
  {
    region: REGION,
    maxInstances: 10,
    concurrency: 40,
    cors: false,
    timeoutSeconds: 60,
    memory: "512MiB",
  },
  async (req, res) => {
    if (applyCors(req, res)) return;
    if (req.method !== "POST")
      return res.status(405).send("Method Not Allowed");
    if (!(await verifyAppCheck(req, res))) return;

    // Validate API key
    const keyError = validateApiKey();
    if (keyError) {
      functions.logger.error("API key validation failed");
      return res.status(500).json(keyError);
    }

    const body = req.body || {};
    const { userLanguage = "en", level = "beginner", targetLang = "es" } = body;

    // Generate story using OpenAI
    const storyPrompt = `Generate a Spanish story for a ${level} learner. The story should be engaging and educational.

Requirements:
1. Create a story with exactly 4-6 sentences
2. Use simple vocabulary appropriate for ${level} level
3. Make the story engaging and culturally relevant
4. Each sentence should be 8-15 words long for good practice
5. Write each sentence separately, then combine them into a paragraph

IMPORTANT: The sentences array must contain the EXACT same sentences that make up the fullStory paragraph.

Format as JSON with this structure:
{
  "fullStory": {
    "es": "Sentence1. Sentence2. Sentence3. Sentence4.",
    "en": "English translation of the complete story"
  },
  "sentences": [
    {
      "es": "Sentence1.",
      "en": "English translation of sentence 1"
    },
    {
      "es": "Sentence2.", 
      "en": "English translation of sentence 2"
    },
    {
      "es": "Sentence3.",
      "en": "English translation of sentence 3"
    },
    {
      "es": "Sentence4.",
      "en": "English translation of sentence 4"
    }
  ]
}

Generate an engaging Spanish story now:`;

    try {
      const response = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            ...authzHeader(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content:
                  "You are a Spanish language teacher. Generate educational stories with cloze exercises. Always respond with valid JSON only.",
              },
              {
                role: "user",
                content: storyPrompt,
              },
            ],
            temperature: 0.7,
            max_tokens: 1500,
          }),
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        functions.logger.error("OpenAI API error:", response.status, errorText);
        return res.status(response.status).json({
          error: "OpenAI API error",
          details: errorText,
        });
      }

      const data = await response.json();
      const storyContent = data.choices?.[0]?.message?.content;

      if (!storyContent) {
        return res.status(500).json({
          error: "No story content generated",
        });
      }

      // Parse the JSON response
      let storyData;
      try {
        storyData = JSON.parse(storyContent);

        // Validate and fix sentence matching
        if (
          storyData.fullStory &&
          storyData.sentences &&
          storyData.sentences.length > 0
        ) {
          // Extract sentences from fullStory to ensure they match
          const fullStoryText = storyData.fullStory.es;
          const sentencesFromStory = fullStoryText
            .split(/[.!?]+/)
            .filter((s) => s.trim())
            .map((s) => s.trim() + ".");

          // If sentences don't match, reconstruct them from the full story
          if (sentencesFromStory.length === storyData.sentences.length) {
            const reconstructedSentences = [];
            for (let i = 0; i < sentencesFromStory.length; i++) {
              reconstructedSentences.push({
                es: sentencesFromStory[i],
                en:
                  storyData.sentences[i]?.en ||
                  `[Translation needed for: ${sentencesFromStory[i]}]`,
              });
            }
            storyData.sentences = reconstructedSentences;
            functions.logger.info(
              "Reconstructed sentences to match full story",
            );
          }
        }
      } catch (parseError) {
        functions.logger.error("Failed to parse story JSON:", parseError);
        // Fallback story if parsing fails
        storyData = {
          fullStory: {
            es: "Había una vez un pequeño pueblo en México llamado San Miguel. El pueblo tenía una plaza muy bonita donde los niños jugaban todos los días. En la plaza, había una fuente antigua que siempre tenía agua fresca. Los adultos se sentaban alrededor de la fuente para hablar y descansar después del trabajo.",
            en: "Once upon a time, there was a small town in Mexico called San Miguel. The town had a very beautiful square where the children played every day. In the square, there was an old fountain that always had fresh water. The adults sat around the fountain to talk and rest after work.",
          },
          sentences: [
            {
              es: "Había una vez un pequeño pueblo en México llamado San Miguel.",
              en: "Once upon a time, there was a small town in Mexico called San Miguel.",
            },
            {
              es: "El pueblo tenía una plaza muy bonita donde los niños jugaban todos los días.",
              en: "The town had a very beautiful square where the children played every day.",
            },
            {
              es: "En la plaza, había una fuente antigua que siempre tenía agua fresca.",
              en: "In the square, there was an old fountain that always had fresh water.",
            },
            {
              es: "Los adultos se sentaban alrededor de la fuente para hablar y descansar después del trabajo.",
              en: "The adults sat around the fountain to talk and rest after work.",
            },
          ],
        };
      }

      res.setHeader("Content-Type", "application/json");
      return res.status(200).json({
        story: storyData,
        metadata: {
          level,
          targetLang,
          userLanguage,
          generatedAt: new Date().toISOString(),
        },
      });
    } catch (error) {
      functions.logger.error("Story generation error:", error);
      return res.status(500).json({
        error: "Story generation failed",
        details: error.message,
      });
    }
  },
);

// ======================================================
// 5) Real-time Story Generation Handler
//    Handles WebRTC data channel messages for story generation
// ------------------------------------------------------
exports.handleRealtimeStory = onRequest(
  {
    region: REGION,
    maxInstances: 10,
    concurrency: 40,
    cors: false,
    timeoutSeconds: 300, // 5 minutes for real-time generation
    memory: "1GiB", // More memory for real-time processing
  },
  async (req, res) => {
    if (applyCors(req, res)) return;
    if (req.method !== "GET") return res.status(405).send("Method Not Allowed");
    if (!(await verifyAppCheck(req, res))) return;

    // Validate API key
    const keyError = validateApiKey();
    if (keyError) {
      functions.logger.error("API key validation failed");
      return res.status(500).json(keyError);
    }

    // Get parameters from query string
    const {
      level = "beginner",
      language = "es",
      userLanguage = "en",
    } = req.query;

    try {
      // Start generating a story using GPT-4o mini
      await generateRealtimeStory(res, level, language, userLanguage);
    } catch (error) {
      functions.logger.error("Real-time story generation error:", error);
      res.status(500).json({
        error: "Real-time story generation failed",
        details: error.message,
      });
    }
  },
);

// Generate story in real-time using streaming
async function generateRealtimeStory(res, level, language, userLanguage) {
  try {
    functions.logger.info(
      `Starting real-time story generation for ${level} level`,
    );

    // Set up Server-Sent Events for real-time streaming
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");

    const storyPrompt = `Generate a Spanish story for a ${level} learner. Create a flowing narrative that tells a complete story.

Requirements:
1. Write in Spanish (${language})
2. Use vocabulary appropriate for ${level} level
3. Create 4-6 sentences that form a complete story
4. Make it engaging and educational
5. Each sentence should be 8-15 words long
6. Include cultural elements when possible

Generate the story sentence by sentence, sending each sentence as it's created. Start with "Había una vez..." or similar story opening.

Format each response as JSON:
{
  "type": "story_text",
  "text": "sentence text here",
  "sentenceNumber": 1
}

When the story is complete, send:
{
  "type": "story_complete",
  "message": "Story generation complete"
}`;

    // Use OpenAI streaming API for real-time generation
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        ...authzHeader(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are a Spanish language teacher creating educational stories. Generate stories sentence by sentence, sending each sentence as JSON. Always respond with valid JSON only.",
          },
          {
            role: "user",
            content: storyPrompt,
          },
        ],
        temperature: 0.8,
        max_tokens: 1000,
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      functions.logger.error(
        "OpenAI streaming error:",
        response.status,
        errorText,
      );
      res.write(
        `data: ${JSON.stringify({
          type: "error",
          message: "Story generation failed",
        })}\n\n`,
      );
      res.end();
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let sentenceCount = 0;
    let currentStory = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") {
              // Send completion message
              res.write(
                `data: ${JSON.stringify({
                  type: "story_complete",
                  message: "Story generation complete",
                })}\n\n`,
              );
              res.end();
              return;
            }

            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;

              if (content) {
                currentStory += content;

                // Check if we have a complete sentence
                if (
                  content.includes(".") ||
                  content.includes("!") ||
                  content.includes("?")
                ) {
                  const sentences = currentStory
                    .split(/[.!?]+/)
                    .filter((s) => s.trim());
                  if (sentences.length > sentenceCount + 1) {
                    const newSentence = sentences[sentenceCount].trim();
                    if (newSentence) {
                      sentenceCount++;
                      res.write(
                        `data: ${JSON.stringify({
                          type: "story_text",
                          text: newSentence + ".",
                          sentenceNumber: sentenceCount,
                        })}\n\n`,
                      );
                    }
                  }
                }
              }
            } catch (parseError) {
              // Skip invalid JSON lines
              continue;
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    // Send any remaining story content
    if (currentStory.trim()) {
      const sentences = currentStory.split(/[.!?]+/).filter((s) => s.trim());
      for (let i = sentenceCount; i < sentences.length; i++) {
        const sentence = sentences[i].trim();
        if (sentence) {
          res.write(
            `data: ${JSON.stringify({
              type: "story_text",
              text: sentence + ".",
              sentenceNumber: i + 1,
            })}\n\n`,
          );
        }
      }
    }

    res.write(
      `data: ${JSON.stringify({
        type: "story_complete",
        message: "Story generation complete",
      })}\n\n`,
    );
    res.end();
  } catch (error) {
    functions.logger.error("Real-time story generation error:", error);
    res.write(
      `data: ${JSON.stringify({ type: "error", message: error.message })}\n\n`,
    );
    res.end();
  }
}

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
// Gemini Live Ephemeral Token Minting (App Check-gated)
//    Keeps GEMINI_API_KEY server-side and returns a single-use,
//    model-locked ephemeral token for direct browser WebSockets.
// ------------------------------------------------------
exports.createGeminiLiveToken = onRequest(
  {
    region: REGION,
    minInstances: 0,
    maxInstances: 10,
    concurrency: 80,
    cors: false,
    timeoutSeconds: 30,
    memory: "256MiB",
    secrets: [GEMINI_API_KEY],
  },
  async (req, res) => {
    if (applyCors(req, res)) return;
    if (req.method !== "POST") {
      return res.status(405).json({ error: "Method Not Allowed" });
    }
    if (!(await verifyAppCheck(req, res))) return;

    const apiKey = (
      GEMINI_API_KEY.value() ||
      process.env.GEMINI_API_KEY ||
      ""
    ).trim();
    if (!apiKey) {
      return res
        .status(503)
        .json({ error: "Gemini Live token service is not configured." });
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};
    const rawModel = typeof body.model === "string" ? body.model.trim() : "";
    const model = (rawModel || "gemini-3.8-live").replace(/^models\//, "");
    if (!ALLOWED_GEMINI_LIVE_MODELS.has(model)) {
      return res.status(400).json({
        error: `Model '${model}' not allowed. Allowed: ${Array.from(
          ALLOWED_GEMINI_LIVE_MODELS,
        ).join(", ")}`,
      });
    }

    const nowMs = Date.now();
    const expireTime = new Date(nowMs + 30 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(nowMs + 2 * 60 * 1000).toISOString();

    let upstream;
    try {
      upstream = await fetch(GEMINI_LIVE_AUTH_TOKENS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          uses: 1,
          expireTime,
          newSessionExpireTime,
          bidiGenerateContentSetup: {
            model: `models/${model}`,
          },
          fieldMask: "model",
        }),
        redirect: "manual",
      });
    } catch (e) {
      functions.logger.error(
        "Gemini Live token upstream fetch failed:",
        e?.message || e,
      );
      return res
        .status(502)
        .json({ error: "Gemini Live token provider is unavailable." });
    }

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => "");
      functions.logger.error(
        "Gemini Live token upstream non-OK:",
        upstream.status,
        errText,
      );
      return res
        .status(upstream.status === 429 ? 429 : 502)
        .json({ error: "Gemini Live provider could not mint a session token." });
    }

    const payload = await upstream.json().catch(() => null);
    const tokenName =
      typeof payload?.name === "string" ? payload.name.trim() : "";
    if (!tokenName || !tokenName.startsWith("auth_tokens/")) {
      return res
        .status(502)
        .json({ error: "Invalid Gemini Live token response." });
    }

    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({
      token: tokenName,
      model,
      expireTime: payload?.expireTime || expireTime,
      newSessionExpireTime:
        payload?.newSessionExpireTime || newSessionExpireTime,
      wsUrl: GEMINI_LIVE_CONSTRAINED_WS_URL,
    });
  },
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
//         appCheckRequired: REQUIRE_APPCHECK,
//         openaiConfigured: Boolean(OPENAI_API_KEY),
//         time: new Date().toISOString(),
//       })
//     );
//   }
// );
