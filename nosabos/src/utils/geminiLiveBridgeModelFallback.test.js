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
const FALLBACK = "gemini-3.8-live";

function setup(connectForModel) {
  const calls = [];
  const failedAt = new Map();
  const connectLiveSession = declaration("connectLiveSession", {
    GEMINI_LIVE_MODEL: PREFERRED,
    GEMINI_LIVE_FALLBACK_MODEL: FALLBACK,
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

test("falls back to the stable model and skips the dead one on the next connect", async () => {
  const { connectLiveSession, calls } = setup(async (model) => {
    if (model === PREFERRED) throw new Error("model retired");
    return { ok: true };
  });
  const first = await connectLiveSession({});
  assert.equal(first.nosabosLiveModel, FALLBACK);
  const second = await connectLiveSession({});
  assert.equal(second.nosabosLiveModel, FALLBACK);
  assert.deepEqual(calls, [PREFERRED, FALLBACK, FALLBACK]);
});

test("does not mark the preferred model dead when the fallback also fails", async () => {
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
