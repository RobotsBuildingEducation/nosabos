import test from "node:test";
import assert from "node:assert/strict";
import {
  SoundManager,
  dbToGain,
  durationToSeconds,
  noteToFrequency,
} from "./SoundManager.js";

test("noteToFrequency converts standard musical notes accurately", () => {
  assert.ok(Math.abs(noteToFrequency("A4") - 440) < 0.001);
  assert.ok(Math.abs(noteToFrequency("C4") - 261.6256) < 0.01);
  assert.ok(Math.abs(noteToFrequency("Eb4") - 311.127) < 0.01);
  assert.ok(Math.abs(noteToFrequency("F#4") - 369.994) < 0.01);
  assert.ok(Math.abs(noteToFrequency("Bb3") - 233.082) < 0.01);
  assert.equal(noteToFrequency(523.25), 523.25);
});

test("durationToSeconds and dbToGain match 120 BPM musical timing and dB math", () => {
  assert.equal(durationToSeconds("4n"), 0.5);
  assert.equal(durationToSeconds("8n"), 0.25);
  assert.equal(durationToSeconds("16n"), 0.125);
  assert.equal(durationToSeconds("64n"), 0.03125);
  assert.ok(Math.abs(dbToGain(0) - 1) < 1e-6);
  assert.ok(Math.abs(dbToGain(-20) - 0.1) < 1e-6);
});

test("SoundManager never constructs AudioContext or Worker on instantiation and plays all sounds via native Web Audio", async () => {
  let ctxCount = 0;
  let oscCount = 0;
  let gainCount = 0;

  class FakeAudioParam {
    setValueAtTime() {}
    linearRampToValueAtTime() {}
    exponentialRampToValueAtTime() {}
  }

  class FakeAudioContext {
    constructor() {
      ctxCount++;
      this.state = "suspended";
      this.currentTime = 1.0;
      this.destination = {};
    }
    async resume() {
      this.state = "running";
    }
    createGain() {
      gainCount++;
      return {
        gain: new FakeAudioParam(),
        connect() {},
        disconnect() {},
      };
    }
    createOscillator() {
      oscCount++;
      return {
        type: "sine",
        frequency: new FakeAudioParam(),
        connect() {},
        disconnect() {},
        start() {},
        stop() {},
        onended: null,
      };
    }
  }

  const prevWindow = globalThis.window;
  globalThis.window = { AudioContext: FakeAudioContext };

  try {
    const sm = new SoundManager();
    // Instantiating SoundManager (as preloadAudio does) must NOT create AudioContext
    assert.equal(ctxCount, 0);
    assert.equal(sm.isReady(), false);

    // Calling play before init does nothing and creates no AudioContext
    sm.play("click");
    assert.equal(ctxCount, 0);
    assert.equal(oscCount, 0);

    // Initializing lazily creates one AudioContext
    await sm.init();
    assert.equal(ctxCount, 1);
    assert.equal(sm.isReady(), true);

    // Every registered sound schedules oscillators cleanly without throwing
    for (const name of Object.keys(sm.sounds)) {
      const beforeOsc = oscCount;
      sm.play(name);
      assert.ok(oscCount > beforeOsc, `Expected sound "${name}" to schedule at least one oscillator`);
    }

    // Helper playback methods work
    const beforeHelpers = oscCount;
    sm.playHover(0.5);
    sm.playBrushSize(3, 10);
    sm.playSliderTick(50, 0, 100);
    sm.playColorSwitch(2, 10);
    assert.ok(oscCount > beforeHelpers);

    // Disabling sound suppresses playback
    sm.setEnabled(false);
    const beforeDisabled = oscCount;
    sm.play("click");
    sm.playSliderTick(50, 0, 100);
    assert.equal(oscCount, beforeDisabled);
    assert.ok(gainCount >= oscCount);
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});
