import { createVillageScene } from "./villageScene.js";
import { levelById } from "./mictlanLevels.js";
import { getVillageDescentCopy } from "./villageDescentCopy.js";
import { getVillageBoneCopy } from "./villageBoneCopy.js";
import { xochitl } from "./xochitl.js";
import { xolotl } from "./xolotl.js";

export { paintCodexIcon as paintPortrait } from "./villageIcons.js";

// The links page's trailer: the game's own scene, played by a director.
// Every few seconds the page turns onto another place and the dog does
// something there. Nothing is staged art: the knock-backs, the wind, the
// jaguar's spring and the pickups are the game's own; the director only
// steers him, like a player would.
//
// A shot is a place, where the dog starts, what the story has him carrying,
// when its set piece goes off (`clash`: the split mountains slam shut that
// many seconds in), and beats run in order until the shot's time is up:
//   { go: speed, to: x }        trot (1) or walk (~0.4) to x
//   { go: speed, until: "knock" } keep going until a trial knocks him back
//   { go: speed, for: s }       keep going for s seconds
//   { rest: s }                 stand still for s seconds
//   { say: key }                talk to the person here; their line shows
const SHOTS = [
  {
    // Home with a note from below: Xochitl reads her grandmother's lullaby.
    place: "village", x: 468, length: 5.5,
    stages: { apochcalolca: "carrying" },
    beats: [{ go: 1, to: xochitl.x - 34 }, { say: "lullaby" }],
  },
  {
    // The mountain of knives: running past the watching stone gets him
    // thrown back down the slope, twice, so he walks.
    place: "iztepetl", x: 150, length: 4.5,
    beats: [
      { go: 1, until: "knock" }, { rest: 0.3 }, { go: 1, until: "knock" }, { rest: 0.5 }, { go: 0.4, for: 9 },
    ],
  },
  {
    // The obsidian wind blows him back between its standing stones.
    place: "itzehecayan", x: 292, length: 4,
    beats: [{ go: 0.45, for: 9 }],
  },
  {
    // Itzcuintlan, by the black river: the mountains clash, a bone for
    // Xolotl, and his lesson's sentence taken apart. The rumble starts as the
    // page finishes turning.
    place: "mictlan", x: 420, length: 5.5,
    bone: true, clash: 2.3,
    beats: [{ go: 1, to: xolotl.x - 36 }, { say: "bone" }],
  },
  {
    // The jaguars hear a racing heart: one springs, and he goes on slowly.
    place: "teocoyocualoyan", x: 176, length: 4.5,
    beats: [{ go: 1, until: "knock" }, { rest: 0.6 }, { go: 0.35, for: 9 }],
  },
];

// How long a toast (a word caught) stays up, in seconds.
const TOAST_TIME = 1.5;

// onLine(line | null): the line being said now ({ speaker, portrait, text,
// gloss }), words taken apart like a lesson slide ({ lesson: true, title,
// word: [[role, piece]], meaning, chips: [[role, piece, meaning, joiner]] }),
// a toast like the game's ({ toast: true, text }), or null once it's over.
// targets.npc, if given, is kept over the person here by the scene (as in
// the game), so a line can sit above their head.
export function createVillageReel(canvas, { language = "en", onLine, targets } = {}) {
  const descent = getVillageDescentCopy(language);
  const bone = getVillageBoneCopy(language);
  const lullaby = levelById.apochcalolca.note.indexOf("Xikochi, xikochi, noxochitsin.");
  const lines = {
    lullaby: {
      speaker: xochitl.name, portrait: "xochitl", mood: "lullaby",
      text: levelById.apochcalolca.note[lullaby], gloss: descent.notes.apochcalolca[lullaby],
    },
    // Xolotl's lesson: Nikkwa omitl taken apart, as on its pointer slide
    // (VillageBoneNote.jsx).
    bone: {
      lesson: true,
      title: bone.pointerTitle,
      word: [["prefix", "Ni"], ["object", "k"], ["stem", "kwa"], [null, " "], ["object", "omitl"]],
      meaning: bone.eatBone,
      chips: [
        ["prefix", "ni‑", bone.I], ["object", "‑k‑", bone.it], ["stem", "‑kwa", bone.eat],
        ["object", "omitl", bone.bone, "·"],
      ],
    },
  };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let index = -1;
  let shot = null;
  let clock = 0;
  let beat = 0;
  let beatClock = 0;
  let begun = false;
  let knocked = false;
  let toastLeft = 0;
  // What the scene reported mid-frame, applied at the start of the next one.
  let pending = [];

  function toast(text, time = TOAST_TIME) {
    toastLeft = time;
    onLine?.({ toast: true, text });
  }

  function cut(next, turn) {
    index = next % SHOTS.length;
    shot = SHOTS[index];
    clock = 0;
    beat = 0;
    beatClock = 0;
    begun = false;
    knocked = false;
    toastLeft = 0;
    pending = [];
    onLine?.(null);
    scene.endGreeting();
    scene.setPaused(false);
    scene.steer(0);
    scene.setStory({ stages: shot.stages || {} });
    scene.setCorn({ left: shot.corn || [], carried: false });
    scene.setBone({ onLane: false, carried: Boolean(shot.bone) });
    scene.goTo(shot.place, shot.x, { facing: 1, turn: turn && !reduced.matches });
    if (shot.clash) scene.cue(shot.clash);
  }

  function direct(dt) {
    const step = shot.beats[beat];
    if (!step) {
      scene.steer(0);
      return;
    }
    const first = !begun;
    begun = true;
    beatClock += dt;
    let done = false;
    if (step.say) {
      if (first) {
        scene.steer(0);
        scene.beginGreeting("npc");
        scene.setNpcMood(lines[step.say].mood);
        toastLeft = 0;
        onLine?.(lines[step.say]);
      }
    } else if (step.rest !== undefined) {
      scene.steer(0);
      done = beatClock >= step.rest;
    } else if (step.to !== undefined) {
      const dx = step.to - scene.where().x;
      if (Math.abs(dx) < 3) {
        scene.steer(0);
        done = true;
      } else {
        // Easing off over the last stretch so he stops on his mark.
        scene.steer(Math.sign(dx) * Math.min(step.go, Math.max(0.2, Math.abs(dx) / 60)));
      }
    } else {
      if (first) knocked = false;
      scene.steer(step.go);
      done = step.until === "knock" ? knocked : beatClock >= step.for;
    }
    if (done) {
      beat += 1;
      beatClock = 0;
      begun = false;
    }
  }

  function onFrame(dt) {
    for (const event of pending.splice(0)) {
      if (event.id === "memory") scene.setStory({ stages: { [event.level]: "carrying" } });
      else if (event.id === "centli") scene.setCorn({ left: [], carried: true });
    }
    if (!shot || reduced.matches) return;
    clock += dt;
    if (toastLeft > 0) {
      toastLeft -= dt;
      if (toastLeft <= 0) onLine?.(null);
    }
    if (clock >= shot.length) cut(index + 1, true);
    else direct(dt);
  }

  // The game's own toasts for a word caught and a memory found.
  function onInteract(event) {
    if (event.type === "trial" && event.id === "knock") knocked = true;
    else if (event.type === "trial" && event.id === "word") {
      toast(descent.hints.words.replace("{word}", event.word).replace("{n}", event.count).replace("{total}", event.total));
    } else if (event.type === "pickup") {
      pending.push(event);
      if (event.id === "memory") toast(descent.found, Infinity);
    }
  }

  const scene = createVillageScene(canvas, { demo: true, onFrame, onInteract, targets });
  cut(0, false);

  return {
    start() {
      scene.setFrozen(false);
    },
    stop() {
      scene.setFrozen(true);
    },
    destroy() {
      scene.destroy();
      onLine?.(null);
    },
  };
}
