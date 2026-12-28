import assert from "node:assert/strict";
import test from "node:test";
import { isStrayNarration, encodeTTSWav, findTTSStartFrame, findTTSEndFrame, isAudibleSpeech, isTTSTakeTooLong, prepareTTSCacheAudio, prepareTTSRecording } from "./ttsCacheAudio.js";

function buffer(channels, sampleRate = 1000) {
  return { numberOfChannels: channels.length, length: channels[0].length, sampleRate, getChannelData: (index) => channels[index] };
}

test("removes connection silence with a lead-in for quiet consonants, retaining pauses and the last sample", async () => {
  const samples = new Float32Array(7000);
  samples.fill(0.0005, 3900, 4000); // Quiet onset preceding the detection threshold.
  samples.fill(0.3, 4000, 5000);
  samples.fill(0.4, 6000); // Speech after an intentional one-second pause.
  samples[6999] = -0.5;
  const audio = buffer([samples]);
  const start = findTTSStartFrame(audio);
  assert.equal(start, 3880);
  const wav = encodeTTSWav(audio, start);
  assert.equal(wav.type, "audio/wav");
  const data = new DataView(await wav.arrayBuffer());
  assert.equal(data.getUint32(40, true), (7000 - 3880) * 2);
  assert.equal(data.getInt16(44 + (3900 - start) * 2, true), 16, "Quiet first consonant survives");
  assert.equal(data.getInt16(44 + (5500 - start) * 2, true), 0, "Internal pause survives");
  assert.equal(data.getInt16(data.byteLength - 2, true), -16384, "Final sample survives");
});

test("detects speech in either channel and interleaves a valid stereo WAV", async () => {
  const left = new Float32Array(3000);
  const right = new Float32Array(3000);
  right.fill(0.25, 2000);
  left[2999] = -0.25;
  const audio = buffer([left, right]);
  assert.equal(findTTSStartFrame(audio), 1880);
  const bytes = await encodeTTSWav(audio, 1880).arrayBuffer();
  const view = new DataView(bytes);
  assert.equal(new TextDecoder().decode(bytes.slice(0, 4)), "RIFF");
  assert.equal(view.getUint32(4, true), bytes.byteLength - 8);
  assert.equal(view.getUint16(22, true), 2);
  assert.equal(view.getUint32(24, true), 1000);
  assert.equal(view.getUint16(32, true), 4);
  assert.equal(view.getInt16(bytes.byteLength - 4, true), -8192);
  assert.equal(view.getInt16(bytes.byteLength - 2, true), 8192);
});

test("leaves short lead-ins, very quiet recordings, and all-silent recordings intact", () => {
  const samples = new Float32Array(1000);
  assert.equal(findTTSStartFrame(buffer([samples])), 0);
  samples.fill(0.0001);
  assert.equal(findTTSStartFrame(buffer([samples])), 0);
  samples[200] = 0.5;
  assert.equal(findTTSStartFrame(buffer([samples])), 0);
  samples[0] = 0.5;
  assert.equal(findTTSStartFrame(buffer([samples])), 0);
});

test("offline preparation repairs a recording once and preserves playable audio on decoder failures", async (t) => {
  const previous = globalThis.OfflineAudioContext;
  t.after(() => {
    if (previous) globalThis.OfflineAudioContext = previous;
    else delete globalThis.OfflineAudioContext;
  });
  const samples = new Float32Array(3000);
  samples.fill(0.25, 2000);
  globalThis.OfflineAudioContext = class {
    constructor(channels, length, sampleRate) { assert.deepEqual([channels, length, sampleRate], [1, 1, 24000]); }
    async decodeAudioData() { return buffer([samples]); }
  };
  const blob = new Blob(["compressed recording"]);
  const result = await prepareTTSCacheAudio(blob);
  assert.equal(result.prepared, true);
  assert.equal(result.blob.type, "audio/wav");
  globalThis.OfflineAudioContext = class {
    async decodeAudioData() { throw new Error("Unsupported recording format"); }
  };
  assert.deepEqual(await prepareTTSCacheAudio(blob), { blob, prepared: false });
});

test("isAudibleSpeech rejects silence, tiny spikes, and line noise while accepting speech", () => {
  // 1. All zeros
  const silent = buffer([new Float32Array(3000)]);
  assert.equal(isAudibleSpeech(silent), false);

  // 2. Line noise (peak < 0.02)
  const noisy = new Float32Array(3000);
  noisy.fill(0.005);
  assert.equal(isAudibleSpeech(buffer([noisy])), false);

  // 3. Short spike (50ms click at 1000Hz = 50 samples)
  const click = new Float32Array(3000);
  click.fill(0.8, 1000, 1050);
  assert.equal(isAudibleSpeech(buffer([click])), false);

  // 4. Genuine speech (300ms at 0.3)
  const speech = new Float32Array(3000);
  speech.fill(0.3, 1000, 1300);
  assert.equal(isAudibleSpeech(buffer([speech])), true);
});

test("findTTSEndFrame trims trailing silence with lead-out margin", () => {
  // 4000 samples at 1000Hz (4 seconds), speech ends at index 2000 (2.0s)
  const samples = new Float32Array(4000);
  samples.fill(0.3, 500, 2001);
  const end = findTTSEndFrame(buffer([samples], 1000));
  // 2000 + 150ms lead-out (150 frames) = 2150
  assert.equal(end, 2150);

  // When silence at the end is short (< 150ms), keeps entire length
  const shortTail = new Float32Array(2100);
  shortTail.fill(0.3, 500, 2000);
  const endShort = findTTSEndFrame(buffer([shortTail], 1000));
  assert.equal(endShort, 2100);
});

test("prepareTTSCacheAudio detects silent recordings and rejects them", async (t) => {
  const previous = globalThis.OfflineAudioContext;
  t.after(() => {
    if (previous) globalThis.OfflineAudioContext = previous;
    else delete globalThis.OfflineAudioContext;
  });
  const silentSamples = new Float32Array(3000);
  globalThis.OfflineAudioContext = class {
    constructor() {}
    async decodeAudioData() { return buffer([silentSamples]); }
  };
  const silentBlob = new Blob(["silent recording"]);
  const result = await prepareTTSCacheAudio(silentBlob);
  assert.equal(result.prepared, false);
  assert.equal(result.isSilent, true);
  assert.equal(result.blob, null);
});

test("a finished narration becomes a trimmed 24 kHz WAV", async () => {
  const samples = new Float32Array(24000 * 3);
  samples.fill(0.3, 24000, 48000); // One spoken second between two silent ones.
  const wav = prepareTTSRecording(samples, 24000, "Buenos días");
  assert.equal(wav.type, "audio/wav");
  const view = new DataView(await wav.arrayBuffer());
  assert.equal(view.getUint16(22, true), 1);
  assert.equal(view.getUint32(24, true), 24000);
  const seconds = view.getUint32(40, true) / 2 / 24000;
  assert.ok(seconds >= 1 && seconds < 1.6, `${seconds}s kept`);
});

test("silent narrations, empty ones, and ones far longer than their text are not kept", () => {
  assert.equal(prepareTTSRecording(new Float32Array(24000), 24000, "Hola"), null);
  assert.equal(prepareTTSRecording(new Float32Array(0), 24000, "Hola"), null);
  // "Hola" with the instructions read aloud before it.
  assert.equal(prepareTTSRecording(new Float32Array(24000 * 9).fill(0.3), 24000, "Hola"), null);
  // Long silence around a short word is trimmed first, not held against it.
  const padded = new Float32Array(24000 * 20);
  padded.fill(0.3, 24000 * 10, 24000 * 11);
  assert.ok(prepareTTSRecording(padded, 24000, "Hola"));
});

test("slow, natural readings are within the length limit in every kind of script", () => {
  for (const [text, seconds] of [
    ["a", 2.5],
    ["Hola", 3],
    ["El perro corre por el parque con su dueño cada mañana.", 9], // about 6 characters a second
    ["私は毎日学校へ行きます。", 6],
    ["1987", 5],
    ["나는 매일 학교에 갑니다.", 5],
  ]) assert.equal(isTTSTakeTooLong(seconds, text), false, text);
  assert.equal(isTTSTakeTooLong(20, "El perro corre por el parque con su dueño cada mañana."), true);
});

test("a recording that leaves words out isn't kept", () => {
  const speech = (seconds) => new Float32Array(24000 * seconds).fill(0.3);
  assert.equal(prepareTTSRecording(speech(0.8), 24000, "Lee la nota y dime qué dice."), null);
  assert.ok(prepareTTSRecording(speech(1.8), 24000, "Lee la nota y dime qué dice."));
  assert.ok(prepareTTSRecording(speech(0.6), 24000, "Sí."));
});

test("only a voice that has left the line counts as astray", () => {
  // Transcripts Gemini really sent, with the line it was given.
  for (const [said, text] of [
    ["Based on the user's explicit instructions, I will", "¿Dónde está mi bolso?"],
    [" adorable, enérgica y juguetona: Preséntame", "Preséntame a tu familia, por favor."],
    ["¡Buenos días! ¿Qué se te antoja tragar?", "Good morning! What would you like to eat?"],
    ["Based on the user's explicit instructions", "今日は何曜日ですか。"],
  ]) assert.equal(isStrayNarration(said, text), true, said);
  for (const [said, text] of [
    ["", "¿Dónde está mi bolso?"],
    [" el lunes.", "Repite conmigo: el lunes."],
    [" enclave \"mostrador\" means counter.", "The word \"mostrador\" means counter."],
    ["Good morning! What wouldyou like to eat?", "Good morning! What would you like to eat?"],
    ["Hoy es lun", "Hoy es lunes y mañana es martes."],
    ["私のあとに言ってください。月曜日。", "私のあとに言ってください。月曜日。"],
    ["Son las tres y media de la tarde.", "Son las 3:30 de la tarde."],
    ["शुक्रिया! मेरा बैग", "शुक्रिया! मेरा बैग कहाँ है?"],
  ]) assert.equal(isStrayNarration(said, text), false, said);
});
