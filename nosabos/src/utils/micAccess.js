// src/utils/micAccess.js
// One place that understands why the microphone failed and where the learner
// has to go to fix it. Every mic request runs through requestMicrophone (or
// calls reportMicAccessFailure itself); MicAccessHelpHost then shows one
// modal with steps for the learner's own browser and device.
//
// Why this exists: an installed web app on Android borrows the mic permission
// of the browser it was installed from, so "Settings → Apps → Piyali" has no
// microphone switch. Without these steps, learners can't find the setting.
import { create } from "zustand";

export const MIC_ISSUE = Object.freeze({
  BLOCKED: "blocked",
  NOT_FOUND: "notFound",
  BUSY: "busy",
  UNSUPPORTED: "unsupported",
  // The mic opened but only sends digital silence: a phone's privacy switch
  // (Android "Microphone access"), a muted headset, or the wrong input.
  SILENT: "silent",
});

const BLOCKED_NAMES = new Set([
  "NotAllowedError",
  "PermissionDeniedError",
  "SecurityError",
]);
const NOT_FOUND_NAMES = new Set([
  "NotFoundError",
  "DevicesNotFoundError",
  "OverconstrainedError",
  "ConstraintNotSatisfiedError",
]);
const BUSY_NAMES = new Set(["NotReadableError", "TrackStartError", "AbortError"]);
const UNSUPPORTED_NAMES = new Set(["NotSupportedError"]);
const SILENT_NAMES = new Set(["SilentMicError"]);
// Web Speech API (SpeechRecognition) error strings and our own codes.
const BLOCKED_CODES = new Set(["mic-denied", "not-allowed"]);

// Returns a MIC_ISSUE kind, or null when the error isn't about mic access.
export function classifyMicError(error) {
  if (!error) return null;
  const name = error.micErrorName || error.name || "";
  if (BLOCKED_NAMES.has(name)) return MIC_ISSUE.BLOCKED;
  if (NOT_FOUND_NAMES.has(name)) return MIC_ISSUE.NOT_FOUND;
  if (BUSY_NAMES.has(name)) return MIC_ISSUE.BUSY;
  if (UNSUPPORTED_NAMES.has(name)) return MIC_ISSUE.UNSUPPORTED;
  if (SILENT_NAMES.has(name)) return MIC_ISSUE.SILENT;
  const code = typeof error === "string" ? error : error.code || error.error;
  if (BLOCKED_CODES.has(code)) return MIC_ISSUE.BLOCKED;
  if (code === "audio-capture") return MIC_ISSUE.NOT_FOUND;
  return null;
}

const BROWSER_NAMES = Object.freeze({
  samsung: "Samsung Internet",
  chrome: "Chrome",
  edge: "Edge",
  firefox: "Firefox",
  safari: "Safari",
  opera: "Opera",
  brave: "Brave",
  duckduckgo: "DuckDuckGo",
  vivaldi: "Vivaldi",
  yandex: "Yandex Browser",
  uc: "UC Browser",
  miui: "Mi Browser",
  huawei: "Huawei Browser",
  // In-app browsers: the mic belongs to the host app.
  instagram: "Instagram",
  threads: "Threads",
  facebook: "Facebook",
  messenger: "Messenger",
  tiktok: "TikTok",
  snapchat: "Snapchat",
  line: "LINE",
  wechat: "WeChat",
  x: "X",
  linkedin: "LinkedIn",
  pinterest: "Pinterest",
  discord: "Discord",
  telegram: "Telegram",
  kakaotalk: "KakaoTalk",
  naver: "NAVER",
  google: "Google",
});

const IN_APP_BROWSERS = new Set([
  "instagram",
  "threads",
  "facebook",
  "messenger",
  "tiktok",
  "snapchat",
  "line",
  "wechat",
  "x",
  "linkedin",
  "pinterest",
  "discord",
  "telegram",
  "kakaotalk",
  "naver",
  "google",
]);

// Checked in order: in-app tokens first, since their user agents also
// contain Chrome/Safari.
const UA_BROWSERS = [
  ["threads", /Barcelona/],
  ["instagram", /Instagram/i],
  ["messenger", /MessengerForiOS|FBAN\/Messenger|Orca-Android/],
  ["facebook", /FBAN|FBAV|FB_IAB|FBIOS/],
  ["tiktok", /TikTok|musical_ly|BytedanceWebview|ByteLocale/i],
  ["snapchat", /Snapchat/i],
  ["line", /\bLine\//],
  ["wechat", /MicroMessenger/i],
  ["x", /Twitter/i],
  ["linkedin", /LinkedInApp/i],
  ["pinterest", /Pinterest/i],
  ["discord", /Discord/i],
  ["telegram", /Telegram/i],
  ["kakaotalk", /KAKAOTALK/i],
  ["naver", /NAVER\(inapp/i],
  ["google", /\bGSA\//],
  ["samsung", /SamsungBrowser/i],
  ["duckduckgo", /DuckDuckGo\/|\bDdg\//],
  ["edge", /Edg(A|iOS)?\//],
  ["opera", /OPR\/|OPiOS|OPT\/|Opera/],
  ["yandex", /YaBrowser|YaApp/],
  ["vivaldi", /Vivaldi/],
  ["uc", /UCBrowser|UCWEB/],
  ["miui", /MiuiBrowser/],
  ["huawei", /HuaweiBrowser/],
  ["firefox", /Firefox|FxiOS/i],
  ["chrome", /CriOS/],
];

// navigator.userAgentData brands → browser. Chromium forks often copy
// Chrome's user agent (Brave, Vanadium on GrapheneOS, Cromite); the brand
// list is how a Chromium browser says who it really is.
const BRAND_BROWSERS = [
  ["Google Chrome", "chrome"],
  ["Brave", "brave"],
  ["Microsoft Edge", "edge"],
  ["Opera", "opera"],
  ["Opera GX", "opera"],
  ["Samsung Internet", "samsung"],
  ["Vivaldi", "vivaldi"],
  ["Yandex", "yandex"],
  ["DuckDuckGo", "duckduckgo"],
];

function detectOs(ua, maxTouchPoints) {
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  // iPadOS reports itself as a Mac; touch support gives it away.
  if (/Macintosh/i.test(ua) && maxTouchPoints > 1) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/CrOS/.test(ua)) return "chromeos";
  if (/Macintosh|Mac OS X/i.test(ua)) return "mac";
  if (/Windows/i.test(ua)) return "windows";
  if (/Linux/i.test(ua)) return "linux";
  return "other";
}

function detectBrowser(ua, os, brands, isBrave) {
  if (isBrave) return "brave";
  for (const [browser, pattern] of UA_BROWSERS) {
    if (pattern.test(ua)) return browser;
  }
  if (/; wv\)/.test(ua)) return null; // some other app's Android WebView
  if (/Chrome\//.test(ua)) {
    // No brand list (older or non-secure page): trust the user agent.
    if (!brands.length) return "chrome";
    for (const [brand, browser] of BRAND_BROWSERS) {
      if (brands.includes(brand)) return browser;
    }
    return "chromium"; // a Chromium browser that doesn't say which
  }
  if ((os === "ios" || os === "mac") && /Safari\//.test(ua)) return "safari";
  return null;
}

// Pure: pass the pieces in tests; readMicEnvironment() reads the real ones.
export function detectMicEnvironment({
  userAgent = "",
  maxTouchPoints = 0,
  installed = false,
  brands = [],
  isBrave = false,
} = {}) {
  const ua = String(userAgent || "");
  const os = detectOs(ua, Number(maxTouchPoints) || 0);
  const brandList = Array.isArray(brands) ? brands.filter(Boolean).map(String) : [];
  const browser = detectBrowser(ua, os, brandList, Boolean(isBrave));
  // Unknown host apps: an Android WebView, or an iOS web view that isn't
  // Safari (no "Safari/" token) and isn't the home-screen app.
  const unknownWebView =
    !browser && (/; wv\)/.test(ua) || (os === "ios" && !installed));
  const inApp = IN_APP_BROWSERS.has(browser) || unknownWebView;
  return {
    os,
    browser,
    browserName: browser ? BROWSER_NAMES[browser] || null : null,
    inApp,
    installed: Boolean(installed) && !inApp,
  };
}

export function readMicEnvironment() {
  if (typeof navigator === "undefined") return detectMicEnvironment();
  let installed = false;
  try {
    installed =
      navigator.standalone === true ||
      Boolean(globalThis.matchMedia?.("(display-mode: standalone)")?.matches);
  } catch {
    installed = false;
  }
  let brands = [];
  try {
    brands = (navigator.userAgentData?.brands || []).map((entry) => entry?.brand);
  } catch {
    brands = [];
  }
  return detectMicEnvironment({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    installed,
    brands,
    isBrave: Boolean(navigator.brave),
  });
}

const CHROMIUM_DESKTOP = new Set([
  "chrome",
  "chromium",
  "edge",
  "opera",
  "brave",
  "vivaldi",
  "yandex",
]);

function androidSteps({ browser, browserName, inApp }) {
  if (inApp) {
    return {
      deviceStep: browserName
        ? { key: "androidAppSettings", app: browserName }
        : { key: "inAppSettingsAny" },
      extra: [{ key: "openInBrowser" }, { key: "androidMicSwitch" }],
    };
  }
  const siteStep =
    browser === "samsung" ? { key: "androidSamsungSite" }
    : browser === "chrome" ? { key: "androidChromeSite" }
    : browserName ? { key: "androidBrowserSite", app: browserName }
    : browser === "chromium" ? { key: "androidChromiumSite" }
    : { key: "genericSite" };
  return {
    siteStep,
    deviceStep: browserName
      ? { key: "androidAppSettings", app: browserName }
      : { key: "androidAppSettingsAny" },
    // Android 12+ has a phone-wide mic switch that blocks every app.
    extra: [{ key: "androidMicSwitch" }],
  };
}

function iosSteps({ browser, browserName, inApp, installed }) {
  if (inApp) {
    return {
      deviceStep: browserName
        ? { key: "iosAppSettings", app: browserName }
        : { key: "inAppSettingsAny" },
      extra: [{ key: "openInBrowser" }],
    };
  }
  // Safari and home-screen web apps share Safari's microphone setting.
  if (browser === "safari" || !browser) {
    if (installed) return { deviceStep: { key: "iosSafariSettings" } };
    return {
      siteStep: { key: "iosSafariSite" },
      deviceStep: { key: "iosSafariSettings" },
      // Some browsers (Brave) look exactly like Safari from the page.
      extra: [{ key: "iosOtherBrowserHint" }],
    };
  }
  return {
    deviceStep: browserName
      ? { key: "iosAppSettings", app: browserName }
      : { key: "genericDevice" },
  };
}

function desktopSteps({ os, browser, browserName }) {
  const siteStep = CHROMIUM_DESKTOP.has(browser) ? { key: "desktopChromiumSite" }
    : browser === "safari" ? { key: "desktopSafariSite" }
    : browser === "firefox" ? { key: "desktopFirefoxSite" }
    : { key: "genericSite" };
  let deviceStep = { key: "genericDevice" };
  if (os === "mac") {
    deviceStep = browserName ? { key: "macSystem", app: browserName } : { key: "macSystemAny" };
  } else if (os === "windows") {
    deviceStep = { key: "windowsSystem" };
  } else if (os === "chromeos") {
    deviceStep = { key: "chromeosSystem" };
  }
  return { siteStep, deviceStep };
}

// Which fix steps to show for a blocked mic, as copy keys (+ the {app} name
// they mention). permissionState comes from navigator.permissions:
// "granted" means the site is allowed but the device blocks the browser, so
// the site step is dropped.
export function getMicFixSteps(env, permissionState = null) {
  const os = env?.os;
  const plan =
    os === "android" ? androidSteps(env)
    : os === "ios" ? iosSteps(env)
    : desktopSteps(env || {});
  const steps = [];
  if (plan.siteStep && permissionState !== "granted") steps.push(plan.siteStep);
  if (plan.deviceStep) steps.push(plan.deviceStep);
  return [...steps, ...(plan.extra || [])];
}

// Steps for a mic that opens but only sends silence.
export function getMicSilentSteps(env) {
  if (env?.os === "android") {
    return [{ key: "androidMicSwitch" }, { key: "androidMicSwitchSettings" }];
  }
  if (env?.os === "ios") return [{ key: "micMuted" }];
  return [{ key: "micMuted" }, { key: "pickMic" }];
}

// The note under the title explaining whose setting it is.
export function getMicFixNote(env) {
  if (!env) return null;
  if (env.inApp) {
    return env.browserName
      ? { key: "inAppNote", app: env.browserName }
      : { key: "inAppNoteUnknown" };
  }
  if (!env.installed) return null;
  if (env.os === "android") {
    return env.browserName
      ? { key: "installedNote", app: env.browserName }
      : { key: "installedNoteUnknown" };
  }
  if (env.os === "ios") return { key: "installedNote", app: "Safari" };
  return null;
}

export async function queryMicPermission() {
  try {
    const status = await navigator.permissions?.query?.({ name: "microphone" });
    return status || null;
  } catch {
    return null; // Not supported (older Safari/Firefox): steps cover both.
  }
}

export const useMicAccessStore = create(() => ({
  issue: null,
  lang: null,
}));

// After the learner closes a "silent" popup, give them a while before it
// can come back, in case their mic is just unusually quiet.
const SILENT_SNOOZE_MS = 5 * 60 * 1000;
let silentSnoozedUntil = 0;

// Records a mic failure so the help modal opens. Returns the kind, or null
// when the error isn't about mic access (nothing is shown then).
export function reportMicAccessFailure(error) {
  const kind = classifyMicError(error);
  if (!kind) return null;
  // Tag the error so screens can swap a raw "Permission denied" for clear
  // text (getReportedMicIssue) without re-guessing from unrelated errors.
  if (error && typeof error === "object") {
    try {
      error.micAccessKind = kind;
    } catch {
      /* Frozen error objects just skip the tag. */
    }
  }
  useMicAccessStore.setState({ issue: { kind, at: Date.now() } });
  return kind;
}

// The kind reportMicAccessFailure tagged on this error, or null.
export function getReportedMicIssue(error) {
  return (error && typeof error === "object" && error.micAccessKind) || null;
}

export function clearMicAccessIssue() {
  if (useMicAccessStore.getState().issue?.kind === MIC_ISSUE.SILENT) {
    silentSnoozedUntil = Date.now() + SILENT_SNOOZE_MS;
  }
  useMicAccessStore.setState({ issue: null });
}

export function setMicAccessLanguage(lang) {
  if (useMicAccessStore.getState().lang === lang) return;
  useMicAccessStore.setState({ lang: lang || null });
}

// ---------------------------------------------------------------------------
// Silent mic detection. Android's "Microphone access" switch (and a muted
// headset or the wrong input) lets the mic open but feeds it pure digital
// silence, so no error ever fires. A real microphone always picks up some
// noise, so a few seconds of exact zeros means it's switched off somewhere.

const SILENCE_WINDOW_MS = 4000;
const TIMEOUT = Symbol("timeout");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));

// True when every sample in this PCM buffer is exactly zero. Float samples
// are compared as numbers (a muted signal can be -0); unsigned 8-bit audio
// sits at 128 when silent; other integer formats are 0.
export function isSilentPcm(bytes, format = "") {
  const kind = String(format);
  if (kind.startsWith("f32")) {
    const aligned = bytes.byteOffset % 4 === 0 ? bytes : bytes.slice();
    const floats = new Float32Array(aligned.buffer, aligned.byteOffset, Math.floor(aligned.byteLength / 4));
    for (let i = 0; i < floats.length; i += 1) {
      if (floats[i] !== 0) return false;
    }
    return true;
  }
  const zero = kind.startsWith("u8") ? 128 : 0;
  for (let i = 0; i < bytes.length; i += 1) {
    if (bytes[i] !== zero) return false;
  }
  return true;
}

function isSilentAudioData(frame) {
  const options = { planeIndex: 0 };
  const bytes = new Uint8Array(frame.allocationSize(options));
  frame.copyTo(bytes, options);
  return isSilentPcm(bytes, frame.format);
}

// Reads raw frames from a clone of the track (Chromium). No AudioContext,
// so autoplay rules can't make a working mic look silent.
async function sampleWithTrackProcessor(track, windowMs) {
  const Processor = globalThis.MediaStreamTrackProcessor;
  if (typeof Processor !== "function") return undefined;
  let probe = null;
  let reader = null;
  try {
    probe = track.clone();
    reader = new Processor({ track: probe }).readable.getReader();
  } catch {
    probe?.stop();
    return null;
  }
  const timeout = wait(windowMs).then(() => TIMEOUT);
  let sawFrame = false;
  try {
    while (true) {
      const result = await Promise.race([reader.read(), timeout]);
      if (track.readyState === "ended") return null;
      if (result === TIMEOUT) break;
      if (result.done) return null;
      sawFrame = true;
      const frame = result.value;
      try {
        if (!isSilentAudioData(frame)) return false;
      } finally {
        frame.close();
      }
    }
  } catch {
    return null;
  } finally {
    reader.cancel().catch(() => {});
    probe.stop();
  }
  // No frames at all: only call it silent when the browser says the track
  // is muted by the system.
  if (!sawFrame) return track.muted ? true : null;
  return true;
}

// Fallback for browsers without MediaStreamTrackProcessor (Firefox on
// Android). Only trusted when the AudioContext is actually running.
async function sampleWithAnalyser(track, windowMs) {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctx || typeof MediaStream === "undefined") return null;
  let ctx = null;
  try {
    ctx = new Ctx();
    if (ctx.state !== "running") await Promise.race([ctx.resume(), wait(300)]);
    if (ctx.state !== "running") return null;
    const source = ctx.createMediaStreamSource(new MediaStream([track]));
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const deadline = Date.now() + windowMs;
    while (Date.now() < deadline) {
      await wait(250);
      if (track.readyState === "ended" || ctx.state !== "running") return null;
      analyser.getFloatTimeDomainData(samples);
      if (samples.some((value) => value !== 0)) return false;
    }
    return true;
  } catch {
    return null;
  } finally {
    ctx?.close?.().catch?.(() => {});
  }
}

// true = only silence, false = real sound, null = couldn't tell (iOS, ended
// early, unsupported). Never changes or stops the stream it's given.
export async function detectSilentMicrophone(stream, { windowMs = SILENCE_WINDOW_MS } = {}) {
  const track = stream?.getAudioTracks?.()[0];
  if (!track || track.readyState !== "live") return null;
  const env = readMicEnvironment();
  // iOS has no silent-switch case, and extra audio work there can disturb
  // the shared audio session.
  if (env.os === "ios") return null;
  const viaProcessor = await sampleWithTrackProcessor(track, windowMs);
  if (viaProcessor !== undefined) return viaProcessor;
  if (env.os !== "android") return null;
  return sampleWithAnalyser(track, windowMs);
}

// Watches a freshly opened mic in the background and opens the help when it
// only hears silence. Fire-and-forget; never throws.
export function watchForSilentMicrophone(stream) {
  return detectSilentMicrophone(stream)
    .then((silent) => {
      const track = stream?.getAudioTracks?.()[0];
      if (silent !== true || track?.readyState !== "live") return silent;
      if (Date.now() < silentSnoozedUntil) return silent;
      if (useMicAccessStore.getState().issue) return silent;
      useMicAccessStore.setState({ issue: { kind: MIC_ISSUE.SILENT, at: Date.now() } });
      return silent;
    })
    .catch(() => null);
}

// Drop-in for navigator.mediaDevices.getUserMedia: same result and the same
// thrown error, but a mic-access failure also opens the help modal, and a
// mic that only sends silence opens it a few seconds later.
export async function requestMicrophone(constraints = { audio: true }) {
  const mediaDevices = typeof navigator !== "undefined" ? navigator.mediaDevices : null;
  if (!mediaDevices?.getUserMedia) {
    const error = new Error("Microphone access is not supported in this browser.");
    error.name = "NotSupportedError";
    reportMicAccessFailure(error);
    throw error;
  }
  let stream;
  try {
    stream = await mediaDevices.getUserMedia(constraints);
  } catch (error) {
    reportMicAccessFailure(error);
    throw error;
  }
  watchForSilentMicrophone(stream);
  return stream;
}
