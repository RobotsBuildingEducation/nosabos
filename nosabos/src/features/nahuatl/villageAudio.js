import useSoundSettings from "../../hooks/useSoundSettings";
import { getAssetUrl } from "../../utils/proxyEndpoints";

// The RPG mode's walking theme, at the RPG's own (very low) level.
const MUSIC_VOLUME = 0.02;
const PREF_KEY = "nahuatl-village:music";

// Synth cues from the shared SoundManager, the same ones RPG mode uses.
// They respect the app-wide sound setting.
const CUES = {
  approach: "sparkle", // arriving somewhere the dog can interact with
  visit: "sparkle", // something comes to the dog
  open: "rpgDialogueOpen", // an interaction or panel begins
  select: "rpgDialogueSelect", // a button, a toggle, closing a panel
  levelUp: "rpgLevelComplete", // the XP bar rolls over into a new level
};

export function cue(kind) {
  const name = CUES[kind];
  // Ambient cues (arrivals, visitors) wait until the page has had a tap or
  // key press: before that, audio and haptics are locked anyway.
  const ambient = kind === "approach" || kind === "visit";
  if (ambient && navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  if (name) void useSoundSettings.getState().playSound(name);
}

// Browsers keep audio locked until a tap or key press.
export function unlockSound() {
  void useSoundSettings.getState().warmupAudio();
}

export function musicPreference() {
  try {
    return localStorage.getItem(PREF_KEY) !== "off";
  } catch {
    return true;
  }
}

export function saveMusicPreference(on) {
  try {
    localStorage.setItem(PREF_KEY, on ? "on" : "off");
  } catch {
    // Not remembered; music simply starts on next time.
  }
}

export function createVillageMusic() {
  let audio = null;
  let context = null;
  let routed = false;
  let wanted = false;

  // Shared (CORS) loading lets the track run through a gain node, which is
  // the only volume control iOS honours. If the asset host refuses this
  // origin, fall back to a plain element.
  function build(shared) {
    const element = new Audio();
    if (shared) {
      element.crossOrigin = "anonymous";
      element.addEventListener(
        "error",
        () => {
          if (audio !== element) return;
          audio = build(false);
          if (wanted) void play();
        },
        { once: true },
      );
    }
    element.src = getAssetUrl("audio/awalk.mp3");
    element.loop = true;
    element.preload = "auto";
    element.playsInline = true;
    element.volume = MUSIC_VOLUME;
    return element;
  }

  function route() {
    if (routed || audio.crossOrigin !== "anonymous") return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      context ||= new AudioCtx();
      const source = context.createMediaElementSource(audio);
      const gain = context.createGain();
      gain.gain.value = MUSIC_VOLUME;
      source.connect(gain).connect(context.destination);
      audio.volume = 1;
      routed = true;
    } catch {
      // Element volume still applies.
    }
  }

  // Call from a tap or key press when possible: play() starts synchronously
  // so the gesture still counts.
  function play() {
    wanted = true;
    audio ||= build(true);
    route();
    const started = audio.play();
    context?.resume?.().catch(() => {});
    return started.then(
      () => true,
      () => false,
    );
  }

  return {
    play,
    pause() {
      wanted = false;
      audio?.pause();
    },
    // Tab hidden: stop without forgetting that music is on.
    suspend() {
      audio?.pause();
    },
    resume() {
      if (wanted && audio?.paused) void play();
    },
    get wanted() {
      return wanted;
    },
    destroy() {
      wanted = false;
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }
      context?.close?.().catch(() => {});
    },
  };
}
