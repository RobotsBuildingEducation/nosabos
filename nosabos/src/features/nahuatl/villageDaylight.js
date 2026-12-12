import { blit } from "./pixelArt.js";

// The real world keeps the player's own time: night, dawn, day, and dusk
// (the village's original painting). Each time of day is a baked copy of the
// static layers; between two of them the scene crossfades over an hour or
// so, so a frame costs at most one extra drawImage per layer.
const RAD = Math.PI / 180;
const REFRESH_MS = 20_000;
const ease = (u) => u * u * (3 - 2 * u);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Southern-hemisphere time zones get southern seasons when the browser
// hasn't shared a location.
const SOUTHERN = /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea)|^America\/(Argentina|Sao_Paulo|Santiago|Montevideo|Asuncion|La_Paz|Lima|Bahia|Recife|Fortaleza|Belem|Cuiaba|Campo_Grande)|^Africa\/(Johannesburg|Maputo|Harare|Windhoek|Lusaka|Gaborone|Maseru|Mbabane|Blantyre)|^Indian\/(Mauritius|Reunion|Antananarivo)/;

// Where the sun is reckoned from: the browser's location if it already has
// permission (never asked for here), otherwise the time zone's own meridian
// and a mid latitude on the right side of the equator.
let located = null;
let locating = false;

function guessedPlace(date) {
  const year = date.getFullYear();
  const standardOffset = Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset());
  let zone = "";
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    // No zone name: northern hemisphere.
  }
  return { lat: SOUTHERN.test(zone) ? -30 : 25, lng: -standardOffset / 4 };
}

function locate(onFound) {
  if (located || locating) return;
  locating = true;
  navigator.permissions?.query({ name: "geolocation" }).then((status) => {
    if (status.state !== "granted") return;
    navigator.geolocation.getCurrentPosition((position) => {
      located = { lat: position.coords.latitude, lng: position.coords.longitude };
      onFound();
    }, () => {}, { maximumAge: 6 * 3600_000, timeout: 10_000 });
  }).catch(() => {});
}

// Sunrise and sunset on the local clock, in hours (standard solar formula,
// good to a few minutes).
export function sunHours(date, { lat, lng }) {
  const day = Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 86_400_000);
  const declination = 23.44 * RAD * Math.sin((2 * Math.PI * (284 + day)) / 365);
  const b = (2 * Math.PI * (day - 81)) / 364;
  const equationOfTime = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const cosHour = (Math.sin(-0.83 * RAD) - Math.sin(lat * RAD) * Math.sin(declination)) /
    (Math.cos(lat * RAD) * Math.cos(declination));
  const halfDay = clamp(Math.acos(clamp(cosHour, -1, 1)) / RAD / 15, 3, 9.5);
  const noon = 12 - lng / 15 - date.getTimezoneOffset() / 60 - equationOfTime / 60;
  return { sunrise: noon - halfDay, sunset: noon + halfDay };
}

// ?villageHour=6.5 shows the village at that hour, for checking the looks.
function previewHour() {
  try {
    const hour = parseFloat(new URLSearchParams(window.location.search).get("villageHour"));
    return Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : null;
  } catch {
    return null;
  }
}

// Which two looks are on screen and how far the second has faded in.
export function daylight(date = new Date()) {
  const hour = previewHour() ?? date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  const { sunrise, sunset } = sunHours(date, located || guessedPlace(date));
  const keys = [
    [sunrise - 1, "night"],
    [sunrise + 0.25, "dawn"],
    [sunrise + 1.75, "day"],
    [sunset - 1.5, "day"],
    [sunset + 0.1, "dusk"],
    [sunset + 1.25, "night"],
  ];
  const start = keys[0][0];
  const h = start + ((((hour - start) % 24) + 24) % 24);
  for (let i = 0; i < keys.length; i++) {
    const [t0, from] = keys[i];
    const [t1, to] = keys[i + 1] || [start + 24, keys[0][1]];
    if (h >= t1) continue;
    const mix = from === to ? 0 : ease((h - t0) / (t1 - t0));
    if (mix > 0.995) return { from: to, to, mix: 0 };
    return { from, to, mix: mix < 0.005 ? 0 : mix };
  }
  return { from: "night", to: "night", mix: 0 };
}

// The look, recomputed every 20 s (and as soon as a location arrives).
export function createDaylightClock() {
  let look = null;
  let checked = 0;
  locate(() => {
    checked = 0;
  });
  return () => {
    const now = Date.now();
    if (!look || now - checked > REFRESH_MS) {
      const next = daylight(new Date(now));
      if (!look || next.from !== look.from || next.to !== look.to || Math.abs(next.mix - look.mix) > 0.001) look = next;
      checked = now;
    }
    return look;
  };
}

// Tints for the painted layers. Dusk is the original painting, untouched.
export const GROUND_GRADES = {
  night: [["multiply", "#8b95c9"]],
  dawn: [["multiply", "#f6dcdc"]],
  day: [["screen", "#fff3d6", 0.025]],
  dusk: null,
};
export const MOUNTAIN_GRADES = {
  night: [["multiply", "#7a85ba"]],
  dawn: [["multiply", "#f3d3dc"]],
  day: [["multiply", "#cfdcef"], ["screen", "#a9cdea", 0.17]],
  dusk: null,
};

// A tinted copy of a layer; transparent pixels stay transparent.
// One color through a look's grade: the same multiply / screen steps a
// baked layer gets, for things drawn fresh each frame.
const toRgb = (c) => {
  const n = parseInt(c.slice(1, 7), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const toHex = (c) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
export function gradeColor(color, steps) {
  let c = toRgb(color);
  for (const [mode, tint, alpha = 1] of steps || []) {
    const m = toRgb(tint);
    const out = c.map((v, i) => (mode === "multiply" ? (v * m[i]) / 255 : 255 - ((255 - v) * (255 - m[i])) / 255));
    c = c.map((v, i) => v + (out[i] - v) * alpha);
  }
  return toHex(c);
}

// Maps a color to how it looks in the look on screen (mixing the two looks
// it fades across). Cached by `look` identity so callers don't rebuild the
// color map every frame.
const tintCache = new WeakMap();
export function lookTint(look, grades) {
  let byGrades = tintCache.get(look);
  if (!byGrades) {
    byGrades = new WeakMap();
    tintCache.set(look, byGrades);
  }
  let fn = byGrades.get(grades);
  if (!fn) {
    const seen = new Map();
    fn = (color) => {
      if (!seen.has(color)) {
        const a = toRgb(gradeColor(color, grades[look.from]));
        const b = toRgb(gradeColor(color, grades[look.to]));
        seen.set(color, toHex(a.map((v, i) => v + (b[i] - v) * look.mix)));
      }
      return seen.get(color);
    };
    byGrades.set(grades, fn);
  }
  return fn;
}

export function graded(source, steps) {
  if (!steps?.length) return source;
  const copy = document.createElement("canvas");
  copy.width = source.width;
  copy.height = source.height;
  copy.w = source.w;
  copy.h = source.h;
  copy.res = source.res;
  copy.top = source.top;
  const ctx = copy.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0);
  for (const [mode, color, alpha = 1] of steps) {
    ctx.globalCompositeOperation = mode;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, copy.width, copy.height);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(source, 0, 0);
  return copy;
}

// One baked copy of a layer per look, made on first use. Only the two looks
// on screen stay cached.
export function daylightLayers(make) {
  const cache = new Map();
  const get = (phase) => {
    if (!cache.has(phase)) cache.set(phase, make(phase));
    return cache.get(phase);
  };
  return (look) => {
    for (const phase of cache.keys()) if (phase !== look.from && phase !== look.to) cache.delete(phase);
    return [get(look.from), look.mix > 0 ? get(look.to) : null];
  };
}

export function drawDaylit(ctx, layers, look, x, y) {
  const [base, next] = layers(look);
  blit(ctx, base, x, y);
  if (!next) return;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * look.mix;
  blit(ctx, next, x, y);
  ctx.globalAlpha = alpha;
}

// For the smooth places, whose layers are too large to keep a copy per look:
// one grade blended between the two looks on screen (the multiply tints
// mixed, the screen's strength faded), as a single list of steps.
export function blendedGrade(look, grades) {
  const parts = (steps) => {
    const out = { multiply: "#ffffff", screen: "#000000", alpha: 0 };
    for (const [mode, color, alpha = 1] of steps || []) {
      if (mode === "multiply") out.multiply = color;
      if (mode === "screen") Object.assign(out, { screen: color, alpha });
    }
    return out;
  };
  const a = parts(grades[look.from]);
  const b = parts(grades[look.to]);
  const mix = (c0, c1) => toHex(toRgb(c0).map((v, i) => v + (toRgb(c1)[i] - v) * look.mix));
  const steps = [];
  const multiply = mix(a.multiply, b.multiply);
  if (multiply !== "#ffffff") steps.push(["multiply", multiply]);
  const alpha = a.alpha + (b.alpha - a.alpha) * look.mix;
  if (alpha > 0.005) steps.push(["screen", a.alpha && b.alpha ? mix(a.screen, b.screen) : (b.alpha ? b.screen : a.screen), alpha]);
  return steps;
}

// A layer through the look on screen, regraded only when the look has
// moved on (in 2% steps of a crossfade); one copy is kept and reused.
export function gradedLayer(source, grades) {
  let key = null;
  let copy = null;
  return (look) => {
    const next = `${look.from}|${look.to}|${Math.round(look.mix * 50)}`;
    if (next === key) return copy;
    key = next;
    const steps = blendedGrade(look, grades);
    if (!steps.length) return (copy = source);
    if (!copy || copy === source) {
      copy = document.createElement("canvas");
      copy.width = source.width;
      copy.height = source.height;
      Object.assign(copy, { w: source.w, h: source.h, res: source.res, top: source.top, smooth: source.smooth });
    }
    const ctx = copy.getContext("2d");
    ctx.globalCompositeOperation = "copy";
    ctx.globalAlpha = 1;
    ctx.drawImage(source, 0, 0);
    for (const [mode, color, alpha = 1] of steps) {
      ctx.globalCompositeOperation = mode;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, copy.width, copy.height);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    return copy;
  };
}
