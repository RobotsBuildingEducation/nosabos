/**
 * SoundManager - Synthesized UI sound effects using native Web Audio API.
 *
 * Replaces Tone.js to avoid eager AudioContext construction, the permanent
 * 20 Hz background Web Worker clock, and ~228 KB of bundle overhead.
 * AudioContext is lazily created only when audio is explicitly initialized
 * or a sound is played.
 */

// Volume Levels (dB)
const VOL = Object.freeze({
  QUIET: -20,
  SOFT: -16,
  NORMAL: -12,
  PROMINENT: -10,
  LOUD: -8,
});

const NOTE_SEMITONES = Object.freeze({
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
});

// Musical durations at 120 BPM (matches Tone.js default Transport BPM)
const DURATION_SECONDS = Object.freeze({
  "1n": 2.0,
  "2n": 1.0,
  "4n": 0.5,
  "8n": 0.25,
  "16n": 0.125,
  "32n": 0.0625,
  "64n": 0.03125,
  "128n": 0.015625,
  "256n": 0.0078125,
});

const MIN_GAIN = 0.0001;

export function dbToGain(db) {
  return Math.pow(10, db / 20);
}

export function noteToFrequency(note) {
  if (typeof note === "number") return note;
  if (typeof note !== "string") return 440;
  const match = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(note.trim());
  if (!match) return 440;
  const letter = match[1].toUpperCase();
  const accidental = match[2];
  const octave = parseInt(match[3], 10);
  let semitone = NOTE_SEMITONES[letter];
  if (accidental === "#") semitone += 1;
  else if (accidental === "b") semitone -= 1;
  const midi = (octave + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function durationToSeconds(duration) {
  if (typeof duration === "number" && Number.isFinite(duration)) {
    return Math.max(0.005, duration);
  }
  return DURATION_SECONDS[duration] ?? 0.0625;
}

class SoundManager {
  initialized = false;
  enabled = true;
  volume = 0.7;
  initPromise = null; // Track ongoing initialization to prevent race conditions
  ctx = null;
  masterGain = null;

  _ensureAudioContext() {
    if (typeof window === "undefined") return null;
    if (this.ctx && this.ctx.state !== "closed") {
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(this.volume, ctx.currentTime);
    masterGain.connect(ctx.destination);
    this.ctx = ctx;
    this.masterGain = masterGain;
    return ctx;
  }

  async init() {
    // If already initialized, return immediately
    if (this.initialized) return;

    // If initialization is in progress, wait for it
    if (this.initPromise) {
      await this.initPromise;
      return;
    }

    // Start initialization and store the promise
    this.initPromise = this._doInit();
    await this.initPromise;
  }

  async _doInit() {
    try {
      const ctx = this._ensureAudioContext();
      if (ctx) {
        // On iOS Safari, AudioContext.resume() invoked outside a synchronous
        // user gesture can return a Promise that never settles until a later
        // gesture unlocks the context. Race with a short timeout so
        // initialization never deadlocks.
        await Promise.race([
          this.ensureContextRunning(),
          new Promise((resolve) => setTimeout(resolve, 400)),
        ]);
        if (this.masterGain) {
          this.masterGain.gain.setValueAtTime(this.volume, ctx.currentTime);
        }
      }
      this.initialized = true;
    } catch (err) {
      console.error("[SoundManager] Failed to initialize:", err);
      this.initPromise = null; // Allow retry on failure
      throw err;
    }
  }

  async ensureContextRunning() {
    try {
      const ctx = this._ensureAudioContext();
      if (!ctx) return false;
      if (ctx.state !== "running") {
        // Race resume calls against a short timeout so iOS Safari never hangs
        // awaiting a suspended AudioContext outside a gesture.
        await Promise.race([
          ctx.resume(),
          new Promise((resolve) => setTimeout(resolve, 250)),
        ]);
      }
      return ctx.state === "running";
    } catch (err) {
      console.warn("[SoundManager] Could not resume audio context:", err);
      return false;
    }
  }

  isReady() {
    return this.initialized;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }

  isEnabled() {
    return this.enabled;
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.initialized && this.masterGain && this.ctx && this.ctx.state !== "closed") {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  getVolume() {
    return this.volume;
  }

  _scheduleTone(config, volumeDb, noteOrNotes, duration, offsetSec = 0, ramp = null) {
    const ctx = this._ensureAudioContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }

    const notes = Array.isArray(noteOrNotes) ? noteOrNotes : [noteOrNotes];
    const startTime = ctx.currentTime + 0.004 + Math.max(0, offsetSec);
    const attack = Math.max(0.001, config.attack ?? 0.005);
    const decay = Math.max(0.001, config.decay ?? 0.08);
    const sustain = Math.max(0, Math.min(1, config.sustain ?? 0));
    const release = Math.max(0.005, config.release ?? 0.05);
    const durSec = durationToSeconds(duration);
    // Slightly divide gain across simultaneous polyphonic voices to prevent clipping
    const voiceScale = notes.length > 1 ? 1 / Math.sqrt(notes.length) : 1;
    const peakGain = Math.max(MIN_GAIN, dbToGain(volumeDb) * voiceScale);

    for (let i = 0; i < notes.length; i++) {
      const freq = noteToFrequency(notes[i]);
      if (!Number.isFinite(freq) || freq <= 0) continue;

      const osc = ctx.createOscillator();
      const envGain = ctx.createGain();
      osc.type = config.type || "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      if (ramp && ramp.to) {
        const targetFreq = noteToFrequency(ramp.to);
        if (Number.isFinite(targetFreq) && targetFreq > 0) {
          osc.frequency.exponentialRampToValueAtTime(
            targetFreq,
            startTime + Math.max(0.005, ramp.duration || 0.08),
          );
        }
      }

      envGain.gain.setValueAtTime(MIN_GAIN, startTime);
      const attackEnd = startTime + attack;
      envGain.gain.linearRampToValueAtTime(peakGain, attackEnd);

      let stopAt;
      if (sustain > 0) {
        const sustainGain = Math.max(MIN_GAIN, peakGain * sustain);
        const decayEnd = attackEnd + decay;
        envGain.gain.exponentialRampToValueAtTime(sustainGain, decayEnd);
        const releaseStart = Math.max(decayEnd, startTime + durSec);
        envGain.gain.setValueAtTime(sustainGain, releaseStart);
        const releaseEnd = releaseStart + release;
        envGain.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
        stopAt = releaseEnd + 0.02;
      } else {
        const endTime = Math.max(attackEnd + decay, startTime + durSec) + release;
        envGain.gain.exponentialRampToValueAtTime(MIN_GAIN, endTime);
        stopAt = endTime + 0.02;
      }

      osc.connect(envGain);
      envGain.connect(this.masterGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          envGain.disconnect();
        } catch {
          // Nodes may already be disconnected.
        }
      };
      osc.start(startTime);
      osc.stop(stopAt);
    }
  }

  play(name) {
    if (!this.initialized || !this.enabled) return;
    const soundFn = this.sounds[name];
    if (soundFn) {
      soundFn();
    }
  }

  /**
   * Play hover sound with pitch based on distance from center
   */
  playHover(normalizedDistance) {
    if (!this.initialized || !this.enabled) return;

    const BASE_NOTE = 72; // C5
    const SEMITONE_RANGE = 12;

    const t = Math.max(0, Math.min(1, normalizedDistance));
    const midiNote = BASE_NOTE + t * SEMITONE_RANGE;
    const frequency = 440 * Math.pow(2, (midiNote - 69) / 12);

    this._scheduleTone(
      { type: "sine", attack: 0.001, decay: 0.03, sustain: 0, release: 0.02 },
      VOL.QUIET - 6,
      frequency,
      "64n",
    );
  }

  /**
   * Play brush size change sound - rising or falling tone
   */
  playBrushSize(size, maxSize) {
    if (!this.initialized || !this.enabled) return;

    const t = (size - 1) / (maxSize - 1);
    const midiNote = 60 + t * 12; // C4 to C5
    const frequency = 440 * Math.pow(2, (midiNote - 69) / 12);

    this._scheduleTone(
      { type: "triangle", attack: 0.005, decay: 0.08, sustain: 0, release: 0.06 },
      VOL.SOFT,
      frequency,
      "32n",
    );
  }

  /**
   * Play slider tick sound with pitch based on value
   * @param {number} value - Current slider value
   * @param {number} min - Minimum slider value
   * @param {number} max - Maximum slider value
   */
  playSliderTick(value, min = 0, max = 100) {
    if (!this.initialized || !this.enabled) return;

    const t = (value - min) / (max - min);
    const midiNote = 60 + t * 12; // C4 to C5
    const frequency = 440 * Math.pow(2, (midiNote - 69) / 12);

    this._scheduleTone(
      { type: "sine", attack: 0.001, decay: 0.06, sustain: 0, release: 0.05 },
      VOL.SOFT,
      frequency,
      "32n",
    );
  }

  /**
   * Play a random chord from the color palette
   */
  playRandomChord() {
    if (!this.initialized || !this.enabled) return;
    const randomIndex = Math.floor(Math.random() * 10);
    this.playColorSwitch(randomIndex, 10);
  }

  /**
   * Play color switch with a unique chord for each color
   * Each color has a chord that matches its emotional vibe
   */
  playColorSwitch(index, total) {
    void total;
    if (!this.initialized || !this.enabled) return;

    const chords = [
      ["C4", "E4", "G4", "B4"], // Cyan - Cmaj7
      ["A3", "C4", "E4", "G4"], // Blue - Am7
      ["E3", "G3", "B3", "D4"], // Teal - Em7
      ["G3", "B3", "D4", "F#4"], // Green - Gmaj7
      ["Bb3", "D4", "F4", "A4"], // Purple - Bbmaj7
      ["D4", "F#4", "A4", "C#5"], // Amber - Dmaj7
      ["F3", "A3", "C4", "E4"], // Pink - Fmaj7
      ["E3", "B3", "E4"], // Red - E5 power
      ["C4", "G4", "D5"], // White - Cadd9 (no 3rd, open)
      ["B3", "D4", "F4", "Ab4"], // Dark - Bdim7
    ];

    const chord = chords[index] || chords[0];
    const cfg = { type: "triangle", attack: 0.01, decay: 0.15, sustain: 0.1, release: 0.3 };

    chord.forEach((note, i) => {
      this._scheduleTone(cfg, VOL.SOFT, note, "8n", i * 0.015);
    });
  }

  // Sound definitions
  sounds = {
    // === BASIC UI SOUNDS ===

    click: () => {
      this._scheduleTone(
        { type: "sine", attack: 0.001, decay: 0.08, sustain: 0, release: 0.06 },
        VOL.NORMAL,
        "G4",
        "32n",
      );
      this._scheduleTone(
        { type: "triangle", attack: 0.001, decay: 0.05, sustain: 0, release: 0.04 },
        VOL.QUIET,
        "D5",
        "64n",
        0.02,
      );
    },

    // Selection sound - gentle pop for UI selections (replaces select.mp3)
    select: () => {
      this._scheduleTone(
        { type: "sine", attack: 0.001, decay: 0.06, sustain: 0, release: 0.04 },
        VOL.SOFT,
        "E5",
        "64n",
      );
    },

    hover: () => {
      this.playHover(0);
    },

    paint: () => {
      const cfg = { type: "triangle", attack: 0.001, decay: 0.06, sustain: 0, release: 0.04 };
      this._scheduleTone(cfg, VOL.SOFT, "E4", "32n", 0);
      this._scheduleTone(cfg, VOL.SOFT, "G4", "32n", 0.04);
    },

    erase: () => {
      this._scheduleTone(
        { type: "sine", attack: 0.01, decay: 0.1, sustain: 0, release: 0.08 },
        VOL.SOFT,
        "E4",
        "16n",
        0,
        { to: "C4", duration: 0.08 },
      );
    },

    pattern: () => {
      const cfg = { type: "sine", attack: 0.001, decay: 0.04, sustain: 0, release: 0.03 };
      ["C5", "E5", "G5", "C6"].forEach((note, i) => {
        this._scheduleTone(cfg, VOL.PROMINENT, note, "64n", i * 0.04);
      });
    },

    clear: () => {
      const cfg = { type: "triangle", attack: 0.01, decay: 0.2, sustain: 0, release: 0.3 };
      this._scheduleTone(cfg, VOL.NORMAL, "G4", "16n", 0);
      this._scheduleTone(cfg, VOL.NORMAL, "E4", "16n", 0.06);
      this._scheduleTone(cfg, VOL.NORMAL, "C4", "16n", 0.12);
    },

    colorSwitch: () => {
      this._scheduleTone(
        { type: "triangle", attack: 0.005, decay: 0.06, sustain: 0, release: 0.05 },
        VOL.SOFT,
        "A4",
        "64n",
      );
    },

    success: () => {
      const cfg = { type: "sine", attack: 0.01, decay: 0.15, sustain: 0, release: 0.2 };
      this._scheduleTone(cfg, VOL.PROMINENT, "C5", "16n", 0);
      this._scheduleTone(cfg, VOL.PROMINENT, "G5", "8n", 0.1);
    },

    intro: () => {
      // Jazz welcome chord - Cmaj9
      const cfg = { type: "triangle", attack: 0.08, decay: 0.4, sustain: 0.3, release: 0.8 };
      this._scheduleTone(cfg, VOL.PROMINENT, "C3", "2n", 0);
      this._scheduleTone(cfg, VOL.PROMINENT, "B3", "2n", 0.05);
      this._scheduleTone(cfg, VOL.PROMINENT, "E4", "2n", 0.1);
      this._scheduleTone(cfg, VOL.PROMINENT, "G4", "2n", 0.15);
      this._scheduleTone(cfg, VOL.PROMINENT, "D5", "2n", 0.2);
    },

    // === APP-SPECIFIC SOUNDS (replacing MP3 files) ===

    // Cute RPG movement step
    rpgStep: () => {
      const cfg = { type: "sine", attack: 0.002, decay: 0.035, sustain: 0, release: 0.05 };
      this._scheduleTone(cfg, VOL.QUIET - 4, "A5", "256n", 0);
      this._scheduleTone(cfg, VOL.QUIET - 4, "E6", "256n", 0.018);
    },

    // Dialogue open cue
    rpgDialogueOpen: () => {
      const cfg = { type: "sine", attack: 0.01, decay: 0.08, sustain: 0.05, release: 0.1 };
      this._scheduleTone(cfg, VOL.SOFT, "D5", "32n", 0);
      this._scheduleTone(cfg, VOL.SOFT, "A5", "32n", 0.04);
      this._scheduleTone(cfg, VOL.SOFT, "D6", "32n", 0.08);
    },

    rpgDialogueSelect: () => {
      this._scheduleTone(
        { type: "sine", attack: 0.001, decay: 0.05, sustain: 0, release: 0.05 },
        VOL.SOFT,
        "F5",
        "64n",
      );
    },

    // Level complete fanfare for RPG mode
    rpgLevelComplete: () => {
      const cfg = { type: "triangle", attack: 0.01, decay: 0.25, sustain: 0.12, release: 0.35 };
      ["C5", "E5", "G5", "C6", "E6"].forEach((note, i) => {
        this._scheduleTone(cfg, VOL.PROMINENT, note, "16n", i * 0.08);
      });
    },

    // Incorrect answer - descending minor tone (replaces click.mp3 for errors)
    incorrect: () => {
      const cfg = { type: "triangle", attack: 0.01, decay: 0.15, sustain: 0, release: 0.2 };
      this._scheduleTone(cfg, VOL.NORMAL, "E4", "16n", 0);
      this._scheduleTone(cfg, VOL.NORMAL, "Eb4", "16n", 0.08);
    },

    // Submit helper request - subtle confirmation (replaces submit.mp3)
    submit: () => {
      this._scheduleTone(
        { type: "sine", attack: 0.005, decay: 0.1, sustain: 0, release: 0.08 },
        VOL.SOFT,
        "A4",
        "32n",
        0,
      );
      this._scheduleTone(
        { type: "sine", attack: 0.005, decay: 0.08, sustain: 0, release: 0.06 },
        VOL.QUIET,
        "E5",
        "64n",
        0.05,
      );
    },

    // Main action submission - satisfying confirmation (replaces submitaction.mp3)
    submitAction: () => {
      const cfg = { type: "sine", attack: 0.005, decay: 0.09, sustain: 0, release: 0.08 };
      this._scheduleTone(cfg, VOL.NORMAL, "C5", "32n", 0);
      this._scheduleTone(cfg, VOL.NORMAL, "E5", "32n", 0.04);
      this._scheduleTone(cfg, VOL.NORMAL, "G5", "32n", 0.08);
    },

    // Lesson start - cute, rounded launch cue for starting a lesson
    lessonStart: () => {
      const bodyCfg = { type: "triangle", attack: 0.012, decay: 0.16, sustain: 0.04, release: 0.18 };
      const leadCfg = { type: "triangle", attack: 0.008, decay: 0.12, sustain: 0.03, release: 0.14 };
      const shimmerCfg = { type: "sine", attack: 0.02, decay: 0.16, sustain: 0.04, release: 0.2 };

      this._scheduleTone(bodyCfg, VOL.QUIET - 1, "C3", "8n", 0);
      this._scheduleTone(bodyCfg, VOL.QUIET - 1, "G3", "8n", 0.1);

      ["C4", "E4", "G4"].forEach((note, i) => {
        this._scheduleTone(leadCfg, VOL.SOFT, note, "16n", i * 0.06);
      });

      this._scheduleTone(shimmerCfg, VOL.QUIET, "G4", "16n", 0.08);
      this._scheduleTone(shimmerCfg, VOL.QUIET, "C5", "8n", 0.16);
    },

    // Next/skip button - forward progression (replaces nextbutton.mp3)
    next: () => {
      const cfg = { type: "triangle", attack: 0.005, decay: 0.08, sustain: 0, release: 0.06 };
      this._scheduleTone(cfg, VOL.SOFT, "G4", "64n", 0);
      this._scheduleTone(cfg, VOL.SOFT, "C5", "64n", 0.04);
    },

    // Correct answer - bright success (replaces delicious.mp3)
    correct: () => {
      const cfg = { type: "sine", attack: 0.01, decay: 0.15, sustain: 0.1, release: 0.25 };
      this._scheduleTone(cfg, VOL.PROMINENT, "E5", "16n", 0);
      this._scheduleTone(cfg, VOL.PROMINENT, "G5", "16n", 0.06);
      this._scheduleTone(cfg, VOL.PROMINENT, "C6", "8n", 0.12);
    },

    // Sparkle celebration - ascending twinkle (replaces sparkle.mp3)
    sparkle: () => {
      const cfg = { type: "sine", attack: 0.001, decay: 0.08, sustain: 0, release: 0.1 };
      ["G5", "C6", "E6", "G6", "C7"].forEach((note, i) => {
        this._scheduleTone(cfg, VOL.NORMAL, note, "64n", i * 0.06);
      });
    },

    // Listening cue - clear "your turn" chime for hands-free Tutor sessions.
    listeningCue: () => {
      const cfg = { type: "triangle", attack: 0.001, decay: 0.06, sustain: 0, release: 0.08 };
      ["C6", "G6", "C7"].forEach((note, i) => {
        this._scheduleTone(cfg, VOL.NORMAL, note, "32n", i * 0.045);
      });
    },

    // Mode switch - subtle transition (replaces modeswitcher.mp3)
    modeSwitch: () => {
      const cfg = { type: "triangle", attack: 0.02, decay: 0.1, sustain: 0.05, release: 0.15 };
      this._scheduleTone(cfg, VOL.SOFT, "C4", "32n", 0);
      this._scheduleTone(cfg, VOL.SOFT, "G4", "32n", 0.03);
    },

    // Daily goal achievement - triumphant fanfare (replaces dailygoal.mp3)
    dailyGoal: () => {
      const cfg = { type: "triangle", attack: 0.02, decay: 0.3, sustain: 0.2, release: 0.5 };
      this._scheduleTone(cfg, VOL.PROMINENT, "C4", "4n", 0);
      this._scheduleTone(cfg, VOL.PROMINENT, "E4", "4n", 0.08);
      this._scheduleTone(cfg, VOL.PROMINENT, "G4", "4n", 0.16);
      this._scheduleTone(cfg, VOL.PROMINENT, "C5", "4n", 0.24);
      this._scheduleTone(cfg, VOL.PROMINENT, "E5", "2n", 0.4);
      this._scheduleTone(cfg, VOL.PROMINENT, "G5", "2n", 0.48);
    },

    // Quest objective complete - soft, bubbly bloop with a warm bass thump.
    questComplete: () => {
      const bubbleCfg = { type: "sine", attack: 0.012, decay: 0.14, sustain: 0, release: 0.2 };
      const bassCfg = { type: "sine", attack: 0.015, decay: 0.25, sustain: 0.08, release: 0.45 };
      this._scheduleTone(bassCfg, VOL.NORMAL, "D2", "8n", 0);
      this._scheduleTone(bassCfg, VOL.NORMAL, "A2", "8n", 0.14);
      this._scheduleTone(bubbleCfg, VOL.PROMINENT, "D4", "16n", 0.02);
      this._scheduleTone(bubbleCfg, VOL.PROMINENT, "F#4", "16n", 0.1);
      this._scheduleTone(bubbleCfg, VOL.PROMINENT, "A4", "16n", 0.18);
      this._scheduleTone(bubbleCfg, VOL.PROMINENT, "D5", "8n", 0.26);
    },

    // Whole daily quest cleared - warm, bassy grand finale.
    questCleared: () => {
      const leadCfg = { type: "sine", attack: 0.01, decay: 0.2, sustain: 0.08, release: 0.28 };
      const bassCfg = { type: "sine", attack: 0.01, decay: 0.18, sustain: 0, release: 0.22 };
      const shimmerCfg = { type: "sine", attack: 0.004, decay: 0.1, sustain: 0, release: 0.15 };
      this._scheduleTone(bassCfg, VOL.PROMINENT, "G2", "8n", 0);
      this._scheduleTone(bassCfg, VOL.PROMINENT, "D2", "8n", 0.14);
      this._scheduleTone(leadCfg, VOL.LOUD, "G3", "16n", 0);
      this._scheduleTone(leadCfg, VOL.LOUD, "B3", "16n", 0.09);
      this._scheduleTone(leadCfg, VOL.LOUD, "D4", "16n", 0.18);
      this._scheduleTone(leadCfg, VOL.LOUD, ["G4", "B4", "D5"], "4n", 0.28);
      ["G5", "B5", "D6"].forEach((note, i) => {
        this._scheduleTone(shimmerCfg, VOL.SOFT, note, "32n", 0.44 + i * 0.06);
      });
    },

    // Lesson completion - cute bubbly celebration with soft toy-like chimes
    lessonComplete: () => {
      const softChimeCfg = { type: "sine", attack: 0.012, decay: 0.16, sustain: 0.04, release: 0.28 };
      const bubblesCfg = { type: "triangle", attack: 0.004, decay: 0.09, sustain: 0, release: 0.16 };
      this._scheduleTone(softChimeCfg, VOL.SOFT, ["E4", "G4"], "16n", 0);
      ["G4", "C5", "D5", "E5", "G5"].forEach((note, i) => {
        this._scheduleTone(bubblesCfg, VOL.NORMAL, note, "32n", 0.04 + i * 0.07);
      });
      this._scheduleTone(bubblesCfg, VOL.NORMAL, "A5", "32n", 0.35);
      this._scheduleTone(softChimeCfg, VOL.SOFT, ["C5", "E5", "G5"], "8n", 0.44);
    },

    // Slider tick sound - for slider interaction feedback
    sliderTick: () => {
      this._scheduleTone(
        { type: "sine", attack: 0.001, decay: 0.03, sustain: 0, release: 0.02 },
        VOL.QUIET,
        "C5",
        "64n",
      );
    },
  };
}

export const soundManager = new SoundManager();
export { SoundManager };
