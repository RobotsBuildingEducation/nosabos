import test from "node:test";
import assert from "node:assert/strict";
import { analyseSpeech, findFinalVowel, takeIsTooLong, trimFinalVowel } from "./villageVoiceTrim.js";

const RATE = 24000;
let seed = 7;
const noise = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 1073741824 - 1;
};
// A buzzing vowel: a pitch with a few harmonics.
const vowel = (seconds, hz = 140, level = 0.4) => Float32Array.from(
  { length: Math.round(seconds * RATE) },
  (_, i) => level * (Math.sin((2 * Math.PI * hz * i) / RATE) + 0.5 * Math.sin((4 * Math.PI * hz * i) / RATE)
    + 0.25 * Math.sin((6 * Math.PI * hz * i) / RATE)) / 1.75,
);
const hiss = (seconds, level = 0.12) => Float32Array.from({ length: Math.round(seconds * RATE) }, () => level * noise());
const silence = (seconds) => new Float32Array(Math.round(seconds * RATE));
const join = (...parts) => {
  const out = new Float32Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
};

test("finds the vowel after the hiss, and cuts before the voice starts", () => {
  // "o-mi" ... "tl" ... "aaa", then silence.
  const clip = join(silence(0.1), vowel(0.35), hiss(0.06), vowel(0.3, 150), silence(0.2));
  const vowelStart = Math.round(0.51 * RATE);
  const found = findFinalVowel(clip, RATE);
  assert.ok(found, "found a final vowel");
  assert.ok(found.cut <= vowelStart + 0.004 * RATE, `cut ${found.cut} is not deep into the vowel (${vowelStart})`);
  assert.ok(found.cut >= vowelStart - 0.02 * RATE, `cut ${found.cut} keeps most of the hiss`);
  assert.ok(found.hissStart <= Math.round(0.47 * RATE), "the hiss starts near where it really does");
});

test("the trimmed clip ends on a fading hiss with no voice in it", () => {
  const clip = join(silence(0.1), vowel(0.35), hiss(0.05), vowel(0.4, 150), silence(0.2));
  const out = trimFinalVowel(clip, RATE);
  assert.ok(out, "trimmed");
  const vowelStart = Math.round(0.5 * RATE);
  assert.ok(out.length < vowelStart + 0.13 * RATE, "the vowel is gone");
  assert.ok(out.length > vowelStart, "the hiss is drawn out past the cut");
  const tail = out.subarray(Math.round(0.49 * RATE));
  const { frames } = analyseSpeech(tail, RATE);
  assert.ok(frames.every((frame) => frame.periodicity < 0.5 || frame.rms < 0.01), "nothing voiced after the cut");
  const last = out.subarray(out.length - Math.round(0.005 * RATE));
  assert.ok(Math.max(...last.map(Math.abs)) < 0.02, "it fades out instead of stopping hard");
});

test("a vowel that trails off breathy, and a breath at the end, are cut away too", () => {
  // Like Gemini's takes: the "a" buzzes, then fades out breathy, then a breath.
  const fading = vowel(0.3, 150).map((v, i, all) => v * (1 - i / all.length) ** 2 + 0.004 * noise());
  const clip = join(silence(0.1), vowel(0.35), silence(0.05), hiss(0.06), vowel(0.08, 150), fading,
    hiss(0.05, 0.03), silence(0.2));
  const vowelStart = Math.round(0.56 * RATE);
  const found = findFinalVowel(clip, RATE);
  assert.ok(found, "found the hiss before the vowel");
  assert.ok(Math.abs(found.cut - vowelStart) <= 0.01 * RATE, `cut ${found.cut / RATE}s at the vowel (${vowelStart / RATE}s)`);
});

test("leaves alone a clip that doesn't end on a vowel after a hiss", () => {
  assert.equal(trimFinalVowel(join(vowel(0.4), silence(0.1)), RATE), null, "all voiced");
  assert.equal(trimFinalVowel(join(vowel(0.4), hiss(0.1), silence(0.1)), RATE), null, "ends on the hiss");
  assert.equal(trimFinalVowel(silence(0.5), RATE), null, "silent");
});

test("takes of every saved line pass the length check", () => {
  // Durations measured from the saved recordings.
  for (const [text, seconds] of [
    ["Piyali! Notoka Itskwintsin", 3.26], ["Piyali! Notoka Itskwintsin", 2.95], ["Piyali!", 1.1],
    ["Piyali, itskuintsin", 1.99], ["Nikkwa ómitla", 1.41], ["Tlasokamati!", 1.47], ["Piyali, Itskuintsin.", 2.6],
    ["¿Tiapismiki?", 1.68], ["Kema, niapismiki.", 3.0], ["Tlasokamati, Itskuintsin.", 2.92],
    ["Nikilnamiki itlaxkal Huitzilin.", 3.99],
  ]) assert.equal(takeIsTooLong(seconds, text), false, text);
});

test("a take that read its instructions aloud is too long", () => {
  // The greeting take that spoke its direction before the line.
  assert.equal(takeIsTooLong(8.58, "Piyali! Notoka Itskuintsin"), true);
});

test("Japanese and Chinese lines get time for their syllables", () => {
  const japanese = "Itskuintzin… おばあちゃんの Huitzilin が、わたしに手紙を残してくれたの。";
  assert.equal(takeIsTooLong(7, japanese), false);
  assert.equal(takeIsTooLong(20, japanese), true);
  assert.equal(takeIsTooLong(4, "我爱你，Shochi。"), false);
});
