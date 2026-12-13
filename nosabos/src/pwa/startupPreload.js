import { buildLoadingProgressPlans } from "./loadingProgressPlan.js";
import {
  INITIAL_LANGUAGE_CONFIG,
  resolveInitialLanguage,
} from "../utils/initialLanguage.js";

const PRELOAD_ROUTE_KEYS = ["landing", "app", "links"];

export function resolveStartupPreloadKey(pathname = "/", authenticated = false) {
  const normalized = String(pathname || "/").replace(/\/+$/, "") || "/";
  if (normalized === "/links") return "links";
  if (
    normalized === "/" ||
    normalized === "/onboarding" ||
    normalized.startsWith("/onboarding/") ||
    normalized === "/subscribe"
  ) {
    return authenticated ? "app" : "landing";
  }
  return null;
}

const LOCALE_CHUNK_PATTERN = /\/src\/utils\/translations\/([a-z]{2})\.jsx$/;

// UI translation chunks per support language (English ships with the app).
// The signed-in app waits for the learner's locale before first render, so
// preloading it removes a network round trip for non-English learners.
function buildLocalePreloadMap(bundle, base, alreadyPreloaded) {
  const chunks = Object.values(bundle || {}).filter(
    (item) => item?.type === "chunk",
  );
  const jsFilesFor = (chunk, seen = new Set()) => {
    if (!chunk || seen.has(chunk.fileName)) return seen;
    seen.add(chunk.fileName);
    for (const dependency of chunk.imports || []) {
      jsFilesFor(bundle[dependency], seen);
    }
    return seen;
  };
  const locales = {};
  for (const chunk of chunks) {
    const match = String(chunk.facadeModuleId || "")
      .replaceAll("\\", "/")
      .match(LOCALE_CHUNK_PATTERN);
    if (!match || match[1] === "en") continue;
    const urls = [...jsFilesFor(chunk)]
      .map((file) => `${base}${file}`)
      .filter((url) => /\.js$/i.test(url) && !alreadyPreloaded.has(url));
    if (urls.length) locales[match[1]] = urls;
  }
  return locales;
}

export function buildStartupPreloadMap(bundle, base = "/") {
  const plans = buildLoadingProgressPlans(bundle, base);
  const shell = new Set(plans.shell || []);
  const map = Object.fromEntries(
    PRELOAD_ROUTE_KEYS.map((key) => [
      key,
      (plans.pages[key]?.resources || []).filter(
        (url) => /\.js$/i.test(url) && !shell.has(url),
      ),
    ]),
  );
  const alreadyPreloaded = new Set([...shell, ...(map.app || [])]);
  const locales = buildLocalePreloadMap(bundle, base, alreadyPreloaded);
  if (Object.keys(locales).length) map.locales = locales;
  return map;
}

export function buildStartupPreloadScript(preloadMap = null) {
  const serializedMap = JSON.stringify(preloadMap).replaceAll("<", "\\u003c");
  return `(()=>{let lang="";let authenticated=false;try{lang=String(localStorage.getItem("appLanguage")||"").trim().toLowerCase().split(/[-_]/)[0];authenticated=Boolean(localStorage.getItem("local_nsec")?.trim());}catch{}if(/^(en|es|pt|it|fr|de|ja|hi|ar|zh)$/.test(lang)){document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";}const map=${serializedMap};if(!map)return;const key=(${resolveStartupPreloadKey.toString()})(location.pathname,authenticated);const urls=[...((key&&map[key])||[])];if(key==="app"&&map.locales){let uiLang="";try{let tz;try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone;}catch{}const nav=typeof navigator!=="undefined"?navigator:null;uiLang=(${resolveInitialLanguage.toString()})(${JSON.stringify(INITIAL_LANGUAGE_CONFIG)},{storedLanguage:localStorage.getItem("appLanguage"),timeZone:tz,browserLanguages:nav?(nav.languages&&nav.languages.length?[...nav.languages]:[nav.language]):[]});}catch{}if(map.locales[uiLang])urls.push(...map.locales[uiLang]);}if(!urls.length)return;const head=document.head;if(!head)return;const existing=new Set([...head.querySelectorAll('link[rel="modulepreload"][href]')].map((l)=>l.getAttribute("href")));for(const url of urls){if(existing.has(url))continue;existing.add(url);const link=document.createElement("link");link.rel="modulepreload";link.href=url;head.appendChild(link);}})();`;
}
