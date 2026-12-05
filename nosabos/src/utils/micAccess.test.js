import test from "node:test";
import assert from "node:assert/strict";

import {
  MIC_ISSUE,
  classifyMicError,
  detectMicEnvironment,
  getMicFixNote,
  getMicFixSteps,
  getMicSilentSteps,
  getReportedMicIssue,
  isSilentPcm,
  reportMicAccessFailure,
  clearMicAccessIssue,
  useMicAccessStore,
} from "./micAccess.js";
import {
  MIC_ACCESS_COPY_LANGUAGES,
  getMicAccessCopy,
  getMicAccessInlineText,
} from "./micAccessCopy.js";
import { SUPPORT_LANGUAGE_CODES } from "../constants/supportLanguages.js";

const UA = {
  samsung:
    "Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36",
  androidChrome:
    "Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  androidInstagram:
    "Mozilla/5.0 (Linux; Android 14; SM-S928B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 350.0.0.0 Android",
  androidWebView:
    "Mozilla/5.0 (Linux; Android 14; SM-S928B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36",
  iphoneSafari:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  iphoneChrome:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1",
  ipadSafari:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  macChrome:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  windowsEdge:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  // Vanadium (GrapheneOS) and other Chromium forks send Chrome's frozen UA.
  androidReduced:
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  iphoneWebView:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
  iphoneWeChat:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.50(0x1800322d) NetType/WIFI Language/en",
  androidDuckDuckGo:
    "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile DuckDuckGo/5 Safari/537.36",
  chromebook:
    "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

test("classifies getUserMedia and speech errors", () => {
  assert.equal(classifyMicError({ name: "NotAllowedError" }), MIC_ISSUE.BLOCKED);
  assert.equal(classifyMicError({ name: "SecurityError" }), MIC_ISSUE.BLOCKED);
  assert.equal(classifyMicError({ name: "NotFoundError" }), MIC_ISSUE.NOT_FOUND);
  assert.equal(classifyMicError({ name: "NotReadableError" }), MIC_ISSUE.BUSY);
  assert.equal(classifyMicError({ name: "NotSupportedError" }), MIC_ISSUE.UNSUPPORTED);
  assert.equal(classifyMicError({ name: "SilentMicError" }), MIC_ISSUE.SILENT);
  assert.equal(classifyMicError({ code: "not-allowed" }), MIC_ISSUE.BLOCKED);
  assert.equal(classifyMicError({ code: "mic-denied", micErrorName: "NotFoundError" }), MIC_ISSUE.NOT_FOUND);
  // Speech service off (e.g. Siri/Dictation) is not a mic permission problem.
  assert.equal(classifyMicError({ code: "service-not-allowed" }), null);
  assert.equal(classifyMicError(new Error("network down")), null);
  assert.equal(classifyMicError(null), null);
});

test("detects the Galaxy installed-app case that started this", () => {
  const env = detectMicEnvironment({ userAgent: UA.samsung, installed: true });
  assert.deepEqual(env, {
    os: "android",
    browser: "samsung",
    browserName: "Samsung Internet",
    inApp: false,
    installed: true,
  });
  assert.deepEqual(getMicFixSteps(env), [
    { key: "androidSamsungSite" },
    { key: "androidAppSettings", app: "Samsung Internet" },
    { key: "androidMicSwitch" },
  ]);
  assert.deepEqual(getMicFixNote(env), { key: "installedNote", app: "Samsung Internet" });
});

test("site already allowed means only the device step is left", () => {
  const env = detectMicEnvironment({ userAgent: UA.androidChrome });
  assert.deepEqual(getMicFixSteps(env, "granted"), [
    { key: "androidAppSettings", app: "Chrome" },
    { key: "androidMicSwitch" },
  ]);
  assert.deepEqual(getMicFixSteps(env, "denied")[0], { key: "androidChromeSite" });
});

test("in-app browsers point at the host app's permission", () => {
  const env = detectMicEnvironment({ userAgent: UA.androidInstagram, installed: true });
  assert.equal(env.browser, "instagram");
  assert.equal(env.inApp, true);
  assert.equal(env.installed, false);
  assert.deepEqual(getMicFixSteps(env), [
    { key: "androidAppSettings", app: "Instagram" },
    { key: "openInBrowser" },
    { key: "androidMicSwitch" },
  ]);
  assert.deepEqual(getMicFixNote(env), { key: "inAppNote", app: "Instagram" });

  const webView = detectMicEnvironment({ userAgent: UA.androidWebView });
  assert.equal(webView.browser, null);
  assert.equal(webView.inApp, true);
});

test("iOS and desktop pick their own settings paths", () => {
  assert.deepEqual(
    getMicFixSteps(detectMicEnvironment({ userAgent: UA.iphoneSafari })),
    [{ key: "iosSafariSite" }, { key: "iosSafariSettings" }, { key: "iosOtherBrowserHint" }],
  );
  assert.deepEqual(
    getMicFixSteps(detectMicEnvironment({ userAgent: UA.iphoneChrome })),
    [{ key: "iosAppSettings", app: "Chrome" }],
  );
  const ipad = detectMicEnvironment({ userAgent: UA.ipadSafari, maxTouchPoints: 5 });
  assert.equal(ipad.os, "ios");
  assert.deepEqual(
    getMicFixSteps(detectMicEnvironment({ userAgent: UA.macChrome })),
    [{ key: "desktopChromiumSite" }, { key: "macSystem", app: "Chrome" }],
  );
  const edge = detectMicEnvironment({ userAgent: UA.windowsEdge });
  assert.equal(edge.browser, "edge");
  assert.deepEqual(getMicFixSteps(edge), [
    { key: "desktopChromiumSite" },
    { key: "windowsSystem" },
  ]);
});

test("Chromium forks that hide behind Chrome's user agent get neutral steps", () => {
  // Vanadium on GrapheneOS: Chrome's UA, but no "Google Chrome" brand.
  const vanadium = detectMicEnvironment({
    userAgent: UA.androidReduced,
    brands: ["Chromium", "Not_A Brand"],
    installed: true,
  });
  assert.equal(vanadium.browser, "chromium");
  assert.equal(vanadium.browserName, null);
  assert.deepEqual(getMicFixSteps(vanadium), [
    { key: "androidChromiumSite" },
    { key: "androidAppSettingsAny" },
    { key: "androidMicSwitch" },
  ]);
  assert.deepEqual(getMicFixNote(vanadium), { key: "installedNoteUnknown" });

  // Real Chrome says so in its brands; no brands at all trusts the UA.
  const chrome = { userAgent: UA.androidChrome };
  assert.equal(detectMicEnvironment({ ...chrome, brands: ["Google Chrome", "Chromium"] }).browser, "chrome");
  assert.equal(detectMicEnvironment(chrome).browser, "chrome");
  assert.equal(detectMicEnvironment({ ...chrome, isBrave: true }).browserName, "Brave");
  assert.equal(detectMicEnvironment({ ...chrome, brands: ["Brave", "Chromium"] }).browser, "brave");

  const ddg = detectMicEnvironment({ userAgent: UA.androidDuckDuckGo });
  assert.equal(ddg.browserName, "DuckDuckGo");
  assert.equal(ddg.inApp, false);
  assert.deepEqual(getMicFixSteps(ddg)[0], { key: "androidBrowserSite", app: "DuckDuckGo" });
});

test("unknown in-app web views and iOS home-screen apps", () => {
  const webView = detectMicEnvironment({ userAgent: UA.iphoneWebView });
  assert.equal(webView.inApp, true);
  assert.deepEqual(getMicFixSteps(webView), [
    { key: "inAppSettingsAny" },
    { key: "openInBrowser" },
  ]);
  assert.deepEqual(getMicFixNote(webView), { key: "inAppNoteUnknown" });

  const homeScreen = detectMicEnvironment({ userAgent: UA.iphoneWebView, installed: true });
  assert.equal(homeScreen.inApp, false);
  assert.deepEqual(getMicFixSteps(homeScreen), [{ key: "iosSafariSettings" }]);
  assert.deepEqual(getMicFixNote(homeScreen), { key: "installedNote", app: "Safari" });

  const weChat = detectMicEnvironment({ userAgent: UA.iphoneWeChat });
  assert.equal(weChat.browserName, "WeChat");
  assert.deepEqual(getMicFixSteps(weChat)[0], { key: "iosAppSettings", app: "WeChat" });
});

test("ChromeOS and unnamed Mac browsers", () => {
  const chromebook = detectMicEnvironment({ userAgent: UA.chromebook });
  assert.equal(chromebook.os, "chromeos");
  assert.deepEqual(getMicFixSteps(chromebook), [
    { key: "desktopChromiumSite" },
    { key: "chromeosSystem" },
  ]);
  const macFork = detectMicEnvironment({ userAgent: UA.macChrome, brands: ["Chromium"] });
  assert.deepEqual(getMicFixSteps(macFork), [
    { key: "desktopChromiumSite" },
    { key: "macSystemAny" },
  ]);
});

test("silent mic: steps per platform and exact-zero detection", () => {
  const galaxy = detectMicEnvironment({ userAgent: UA.samsung });
  assert.deepEqual(getMicSilentSteps(galaxy), [
    { key: "androidMicSwitch" },
    { key: "androidMicSwitchSettings" },
  ]);
  assert.deepEqual(getMicSilentSteps(detectMicEnvironment({ userAgent: UA.macChrome })), [
    { key: "micMuted" },
    { key: "pickMic" },
  ]);
  assert.equal(isSilentPcm(new Uint8Array(64), "f32-planar"), true);
  assert.equal(isSilentPcm(new Uint8Array(64).fill(128), "u8"), true);
  // A muted signal can come through as -0.0, which is still silence.
  assert.equal(isSilentPcm(new Uint8Array(new Float32Array([0, -0, 0, -0]).buffer), "f32-planar"), true);
  assert.equal(isSilentPcm(new Uint8Array(new Float32Array([0, 0.0001]).buffer), "f32"), false);
  const noise = new Uint8Array(64);
  noise[17] = 3;
  assert.equal(isSilentPcm(noise, "s16"), false);
  assert.equal(isSilentPcm(new Uint8Array(64), "u8"), false);
});

test("reporting opens the issue and tags the error for screens", () => {
  clearMicAccessIssue();
  const error = { name: "NotAllowedError", message: "Permission denied" };
  assert.equal(reportMicAccessFailure(error), MIC_ISSUE.BLOCKED);
  assert.equal(useMicAccessStore.getState().issue.kind, MIC_ISSUE.BLOCKED);
  assert.equal(getReportedMicIssue(error), MIC_ISSUE.BLOCKED);

  clearMicAccessIssue();
  const unrelated = new Error("Realtime URL is not configured");
  assert.equal(reportMicAccessFailure(unrelated), null);
  assert.equal(useMicAccessStore.getState().issue, null);
  assert.equal(getReportedMicIssue(unrelated), null);
});

test("mic-access copy covers every support language, kind and step", () => {
  const en = getMicAccessCopy("en");
  for (const lang of SUPPORT_LANGUAGE_CODES) {
    assert.ok(MIC_ACCESS_COPY_LANGUAGES.includes(lang), `missing ${lang}`);
    const copy = getMicAccessCopy(lang);
    for (const group of ["title", "body", "inline", "steps"]) {
      for (const key of Object.keys(en[group])) {
        assert.ok(copy[group][key]?.trim(), `${lang}.${group}.${key}`);
      }
    }
    for (const key of ["installedNote", "installedNoteUnknown", "inAppNote", "inAppNoteUnknown", "checkAgain", "allow", "checking", "close", "fixed", "stillBlocked", "stillSilent"]) {
      assert.ok(copy[key]?.trim(), `${lang}.${key}`);
    }
    // Placeholders must survive translation.
    for (const [key, text] of Object.entries(en.steps)) {
      for (const placeholder of text.match(/\{\w+\}/g) || []) {
        assert.ok(copy.steps[key].includes(placeholder), `${lang}.steps.${key} ${placeholder}`);
      }
    }
  }
  assert.equal(getMicAccessInlineText("blocked", "es-MX"), "Tu micrófono está bloqueado.");
  assert.equal(getMicAccessInlineText(null, "es"), null);
});
