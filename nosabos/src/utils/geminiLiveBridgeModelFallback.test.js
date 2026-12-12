import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { parse } from "@babel/parser";

const source = fs.readFileSync(new URL("./geminiLiveBridge.js", import.meta.url), "utf8");
const ast = parse(source, { sourceType: "module" });
function declaration(name, dependencies) {
  const node = ast.program.body.map((item) => item.declaration || item).find((item) => item.id?.name === name);
  return new Function(...Object.keys(dependencies), `${source.slice(node.start, node.end)}; return ${name};`)(...Object.values(dependencies));
}

const PREFERRED = "gemini-3.1-flash-live-preview";
const FIRST_FALLBACK = "gemini-4-live";
const LAST_FALLBACK = "gemini-3.8-live";

function setup(connectForModel) {
  const calls = [];
  const failedAt = new Map();
  const connectLiveSession = declaration("connectLiveSession", {
    GEMINI_LIVE_MODEL: PREFERRED,
    GEMINI_LIVE_FALLBACK_MODELS: [FIRST_FALLBACK, LAST_FALLBACK],
    LIVE_MODEL_SKIP_AFTER_FAILURE_MS: 5 * 60 * 1000,
    liveModelFailedAt: failedAt,
    getEffectiveGeminiLiveModel: (model) => model || PREFERRED,
    tagLiveSessionModel: (session, model) => ({ ...session, nosabosLiveModel: model }),
    connectLiveSessionForModel: async (options) => {
      calls.push(options.model);
      return connectForModel(options.model, options);
    },
    console: { warn() {} },
  });
  return { connectLiveSession, calls, failedAt };
}

test("connects with the preferred model when it works", async () => {
  const { connectLiveSession, calls } = setup(async () => ({ ok: true }));
  const session = await connectLiveSession({});
  assert.equal(session.nosabosLiveModel, PREFERRED);
  assert.deepEqual(calls, [PREFERRED]);
});

test("falls back to Gemini 4 Live first and skips the dead model on the next connect", async () => {
  const { connectLiveSession, calls } = setup(async (model) => {
    if (model === PREFERRED) throw new Error("model retired");
    return { ok: true };
  });
  const first = await connectLiveSession({});
  assert.equal(first.nosabosLiveModel, FIRST_FALLBACK);
  const second = await connectLiveSession({});
  assert.equal(second.nosabosLiveModel, FIRST_FALLBACK);
  assert.deepEqual(calls, [PREFERRED, FIRST_FALLBACK, FIRST_FALLBACK]);
});

test("reaches 3.8 Live when Gemini 4 Live is not allowed yet", async () => {
  const { connectLiveSession, calls, failedAt } = setup(async (model) => {
    if (model === PREFERRED) throw new Error("model retired");
    if (model === FIRST_FALLBACK) throw new Error("Model 'gemini-4-live' not allowed.");
    return { ok: true };
  });
  const session = await connectLiveSession({});
  assert.equal(session.nosabosLiveModel, LAST_FALLBACK);
  assert.deepEqual(calls, [PREFERRED, FIRST_FALLBACK, LAST_FALLBACK]);
  assert.deepEqual([...failedAt.keys()].sort(), [FIRST_FALLBACK, PREFERRED].sort());
});

test("does not mark any model dead when every model fails", async () => {
  const { connectLiveSession, failedAt } = setup(async () => {
    throw new Error("network down");
  });
  await assert.rejects(connectLiveSession({}), /network down/);
  assert.equal(failedAt.size, 0);
});

test("never falls back when fallback is disabled (A/B testing)", async () => {
  const { connectLiveSession, calls } = setup(async () => {
    throw new Error("model retired");
  });
  await assert.rejects(connectLiveSession({ allowModelFallback: false }), /model retired/);
  assert.deepEqual(calls, [PREFERRED]);
});

test("never falls back after the caller cancels", async () => {
  const controller = new AbortController();
  const { connectLiveSession, calls } = setup(async () => {
    controller.abort();
    throw new DOMException("Connection canceled.", "AbortError");
  });
  await assert.rejects(connectLiveSession({ signal: controller.signal }), { name: "AbortError" });
  assert.deepEqual(calls, [PREFERRED]);
});

test("the active model is the first that hasn't just failed", () => {
  const failedAt = new Map();
  const getActiveGeminiLiveModel = declaration("getActiveGeminiLiveModel", {
    GEMINI_LIVE_MODEL: FIRST_FALLBACK,
    GEMINI_LIVE_FALLBACK_MODELS: [PREFERRED, LAST_FALLBACK],
    LIVE_MODEL_SKIP_AFTER_FAILURE_MS: 5 * 60 * 1000,
    liveModelFailedAt: failedAt,
  });
  assert.equal(getActiveGeminiLiveModel(), FIRST_FALLBACK);
  failedAt.set(FIRST_FALLBACK, Date.now());
  assert.equal(getActiveGeminiLiveModel(), PREFERRED);
  failedAt.set(FIRST_FALLBACK, Date.now() - 6 * 60 * 1000);
  assert.equal(getActiveGeminiLiveModel(), FIRST_FALLBACK);
});
