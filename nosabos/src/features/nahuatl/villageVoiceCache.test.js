import assert from "node:assert/strict";
import test from "node:test";
import { webcrypto } from "node:crypto";
import { villageVoiceCacheUrl } from "./villageVoiceCache.js";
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
  assert.equal(input.text, "Piyali! Notoka Itskwintsin");
  assert.equal(repeatGreeting[0].text, "Piyali, itskuintsin");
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
