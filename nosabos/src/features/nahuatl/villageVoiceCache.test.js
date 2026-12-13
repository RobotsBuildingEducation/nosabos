import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers";
import { webcrypto } from "node:crypto";
import { readVillageVoiceClip, villageVoiceCacheUrl } from "./villageVoiceCache.js";
import { greeting, repeatGreeting } from "./villageVoice.js";

test("scripted dialogue cache keys follow the chosen voice, model, and exact prompt", async (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  if (!globalThis.crypto) {
    Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, "crypto", previous);
      else delete globalThis.crypto;
    });
  }
  const input = {
    model: "gemini-4-live",
    language: "Nahuatl",
    personality: "Use Nahuatl pronunciation.",
    text: greeting[0].text,
    voice: greeting[0].voice("female"),
  };
  assert.equal(input.text, "Piyalli! Notokaj Itskwintsin");
  assert.equal(greeting[0].say, "Piyali! Notókaj Itskuintsin");
  // The recording is keyed by what's said; the subtitle shows the standard spelling.
  assert.equal(repeatGreeting[0].say || repeatGreeting[0].text, "Piyali, itskuintsin");
  assert.equal(repeatGreeting[0].text, "Piyalli, Itskwintsin");
  const url = await villageVoiceCacheUrl(input);
  assert.match(url, /\/audio\/nahuatl-dialogue-v1-[a-f0-9]{64}$/);
  assert.equal(await villageVoiceCacheUrl({ ...input }), url);
  for (const update of [
    { voice: greeting[0].voice("male") },
    { model: "gemini-3.8-live" },
    { text: input.text + "!" },
    { personality: input.personality + " Speak slowly." },
  ]) {
    assert.notEqual(await villageVoiceCacheUrl({ ...input, ...update }), url);
  }
});

const CLIP_URL = "https://worker.test/audio/nahuatl-dialogue-v1-clip";

function stubFetch(t, respond) {
  const original = globalThis.fetch;
  globalThis.fetch = respond;
  t.after(() => { globalThis.fetch = original; });
}

test("a cached clip still plays when its download outlasts the lookup timeout", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const wav = new Uint8Array(4096);
  let release;
  stubFetch(t, async (_url, { signal }) => new Response(new ReadableStream({
    start(controller) {
      signal.addEventListener("abort", () => controller.error(signal.reason));
      release = () => { controller.enqueue(wav); controller.close(); };
    },
  }), { headers: { "Content-Type": "audio/wav" } }));

  const pending = readVillageVoiceClip(CLIP_URL, new AbortController().signal);
  await new Promise(setImmediate);
  t.mock.timers.tick(10_000);
  release();
  assert.equal((await pending)?.size, wav.byteLength);
});

test("an unresponsive cache falls back to generating the line", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  stubFetch(t, (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  }));

  const pending = readVillageVoiceClip(CLIP_URL, new AbortController().signal);
  t.mock.timers.tick(3500);
  assert.equal(await pending, null);
});
