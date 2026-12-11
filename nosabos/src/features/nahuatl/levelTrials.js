// The trial between the dog and Huitzilin's memory on each level of Mictlan.
// Trials never hurt him: at worst they push him back the way he came, out
// of the trial (a clue, for the end). Which way is back is which way he's
// going (`heading`, the way he faces): going east, a knock sends him back
// west to where the trial starts and the wind blows west against him; going
// west (as on the walk back with the note in his mouth), a knock sends him
// back east to its far side and the wind blows east.
// Each update answers with:
//   knock: x to slide him back to; drift: px/s the wind pushes him;
//   events: "hint" (the first time he's pushed back), "word" (a word caught),
//   "ready" (the memory has appeared).
// On the jaguars' level the dog's heart is the trial: running makes it race,
// walking calms it and standing still calms it faster. If it races while
// he's among them, the nearest jaguar springs.
// view() is what the level's painter draws from.

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const KNOCK_BACK = 18;

// One cycle of calm, a warning, then the danger itself: where we are in it.
function cycle(t, { period, warn, closed = 0, gust = 0, volley = 0 }) {
  const danger = closed || gust || volley;
  const calm = period - warn - danger;
  const p = ((t % period) + period) % period;
  if (p < calm) return { phase: "calm", amount: 0, warn: 0 };
  if (p < calm + warn) return { phase: "warn", amount: 0, warn: (p - calm) / warn };
  const u = (p - calm - warn) / danger;
  // Danger rises fast, holds, and eases off at the end.
  const amount = Math.min(1, u * 5, (1 - u) * 5);
  return { phase: "danger", amount, warn: 1, u };
}

export function createTrial(level) {
  const spec = level.trial;
  let hinted = false;
  let caught = new Set();
  let ready = spec.kind !== "words" && spec.kind !== "answer";
  let state = { phase: "calm", amount: 0, warn: 0 };
  let watchX = null;
  let pounce = 0;
  let heart = 0;
  let leap = null;
  let clock = 0;
  let distance = Infinity;
  let homeward = false;
  let heading = 1;

  const inZone = (x) => x > spec.from && x < spec.to;
  function knock(x, events) {
    if (!hinted) {
      hinted = true;
      events.push("hint");
    }
    return { knock: heading > 0 ? spec.from - KNOCK_BACK : spec.to + KNOCK_BACK, events };
  }

  return {
    kind: spec.kind,
    // The memory can be picked up (words caught, question answered).
    ready: () => ready,
    setAnswered() {
      ready = true;
    },
    // He already has the note (coming back into a level with it): what was
    // needed to find it stays done, so words aren't caught twice.
    setCarried() {
      ready = true;
      if (spec.kind === "words") caught = new Set(spec.words.map((_, i) => i));
    },
    caughtCount: () => caught.size,
    update(dt, t, { x, velocity, heading: way = 0, homeward: back = false }) {
      clock = t;
      homeward = Boolean(back);
      // Which way he's going: the way he faces, else the way he's moving,
      // else the way he last went.
      if (way) heading = Math.sign(way);
      else if (Math.abs(velocity) > 1) heading = Math.sign(velocity);
      const events = [];
      const speed = Math.abs(velocity);
      switch (spec.kind) {
        case "clash": {
          state = cycle(t, spec);
          if (state.phase === "danger" && state.amount > 0.55 && inZone(x)) return knock(x, events);
          break;
        }
        case "freeze": {
          state = cycle(t, spec);
          if (state.phase === "danger" && state.amount > 0.3 && inZone(x) && speed > 8) return knock(x, events);
          break;
        }
        case "slow": {
          watchX = watchX === null ? x : watchX + (x - watchX) * (1 - Math.exp(-3 * dt));
          pounce = Math.max(0, pounce - dt * 1.6);
          if (inZone(x) && speed > spec.max) {
            pounce = 1;
            return knock(x, events);
          }
          break;
        }
        case "stalk": {
          watchX = watchX === null ? x : watchX + (x - watchX) * (1 - Math.exp(-3 * dt));
          // The jaguar that sprang goes back to its perch.
          if (leap && t - leap.at > 2.6) leap = null;
          const among = x > spec.from - 30 && x < spec.to + 30;
          if (!among) heart = Math.max(0, heart - dt * 0.8);
          else if (speed > spec.calm) heart = Math.min(1, heart + dt * spec.rise * (0.4 + (speed - spec.calm) / 60));
          else heart = Math.max(0, heart - dt * (speed < 4 ? 0.6 : 0.12));
          if (heart >= 1 && inZone(x) && !leap) {
            let jaguar = 0;
            spec.jaguars.forEach((cat, i) => {
              if (Math.abs(cat.x - x) < Math.abs(spec.jaguars[jaguar].x - x)) jaguar = i;
            });
            leap = { at: t, jaguar, x };
            heart = 0.35;
            return knock(x, events);
          }
          break;
        }
        case "wind": {
          state = cycle(t, { period: spec.period, warn: spec.warn, gust: spec.gust });
          if (state.phase === "danger" && inZone(x)) {
            // The lee of a standing stone is on its downwind side: west of
            // it going east (the wind blows west), east of it going west.
            const sheltered = spec.stones.some((stone) => (heading > 0
              ? x > stone - 24 && x < stone - 2
              : x > stone + 2 && x < stone + 24));
            if (!sheltered) {
              if (!hinted && state.amount > 0.8) {
                hinted = true;
                events.push("hint");
              }
              return { drift: -heading * spec.push * state.amount, events };
            }
          }
          break;
        }
        case "words": {
          for (const [i, word] of spec.words.entries()) {
            if (caught.has(i)) continue;
            const wx = word.x + Math.sin(t * 0.8 + i * 1.7) * 26;
            if (Math.abs(wx - x) < 10) {
              caught = new Set([...caught, i]);
              events.push({ type: "word", index: i, word: word.word, count: caught.size, total: spec.words.length });
              if (caught.size === spec.words.length) {
                ready = true;
                events.push("ready");
              }
            }
          }
          break;
        }
        case "fog":
          distance = Math.abs(x - spec.noteX);
          break;
        default:
          break;
      }
      return { events };
    },
    view() {
      return {
        kind: spec.kind, spec, state, clock, caught, ready, watchX, pounce, distance, heart, leap, homeward, heading,
      };
    },
  };
}

// Where each catchable word floats now (the painter and the trial agree).
export function wordX(word, i, t) {
  return word.x + Math.sin(t * 0.8 + i * 1.7) * 26;
}

export { clamp };
