import {
  buildLoadingProgressPlans,
  findBundleChunkBySuffix,
  LOADING_PAGE_COMPONENTS,
} from "./loadingProgressPlan.js";
import {
  INITIAL_LANGUAGE_CONFIG,
  resolveInitialLanguage,
} from "../utils/initialLanguage.js";

// Keep head preloads tightly scoped to the few entry chunks loaded in parallel
// by src/main.jsx's lazyPage(). Dumping the full transitive import graph
// (dozens of secondary chunks + all 10 companion locales) starves index.css and
// index.js on Slow 3G and wastes main-thread CPU on head DOM insertion.
const CRITICAL_ROUTE_MODULES = {
  landing: [LOADING_PAGE_COMPONENTS.landing],
  app: [
    LOADING_PAGE_COMPONENTS.app,
    "/src/firebaseResources/firebaseResources.js",
    "/src/utils/translation.jsx",
  ],
  links: [LOADING_PAGE_COMPONENTS.links],
};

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
// preloading only the single active locale removes a network round trip for
// non-English learners without flooding all locales.
function buildLocalePreloadMap(bundle, base, alreadyPreloaded) {
  const chunks = Object.values(bundle || {}).filter(
    (item) => item?.type === "chunk",
  );
  const locales = {};
  for (const chunk of chunks) {
    const match = String(chunk.facadeModuleId || "")
      .replaceAll("\\", "/")
      .match(LOCALE_CHUNK_PATTERN);
    if (!match || match[1] === "en" || !chunk.fileName) continue;
    const url = `${base}${chunk.fileName}`;
    if (/\.js$/i.test(url) && !alreadyPreloaded.has(url)) {
      locales[match[1]] = [url];
    }
  }
  return locales;
}

export function buildStartupPreloadMap(bundle, base = "/") {
  const plans = buildLoadingProgressPlans(bundle, base);
  const shell = new Set(plans.shell || []);
  const map = Object.fromEntries(
    Object.entries(CRITICAL_ROUTE_MODULES).map(([key, suffixes]) => {
      const urls = [];
      const seen = new Set(shell);
      for (const suffix of suffixes) {
        const chunk = findBundleChunkBySuffix(bundle, suffix);
        if (!chunk?.fileName) continue;
        const url = `${base}${chunk.fileName}`;
        if (!/\.js$/i.test(url) || seen.has(url)) continue;
        seen.add(url);
        urls.push(url);
      }
      return [key, urls];
    }),
  );
  const alreadyPreloaded = new Set([...shell, ...(map.app || [])]);
  const locales = buildLocalePreloadMap(bundle, base, alreadyPreloaded);
  if (Object.keys(locales).length) map.locales = locales;
  return map;
}

export function buildStartupPreloadScript(preloadMap = null) {
  const serializedMap = JSON.stringify(preloadMap).replaceAll("<", "\\u003c");
  return `(()=>{let lang="";let authenticated=false;try{lang=String(localStorage.getItem("appLanguage")||"").trim().toLowerCase().split(/[-_]/)[0];authenticated=Boolean(localStorage.getItem("local_nsec")?.trim());}catch{}if(/^(en|es|pt|it|fr|de|ja|hi|ar|zh)$/.test(lang)){document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";}const map=${serializedMap};if(!map)return;const nav=typeof navigator!=="undefined"?navigator:null;const conn=nav&&nav.connection;if(conn&&(conn.saveData||/^(slow-2g|2g|3g)$/.test(conn.effectiveType||"")))return;try{const navEntry=typeof performance!=="undefined"&&performance.getEntriesByType?performance.getEntriesByType("navigation")[0]:null;if(navEntry&&navEntry.responseStart>=250)return;}catch{}const key=(${resolveStartupPreloadKey.toString()})(location.pathname,authenticated);const urls=[...((key&&map[key])||[])];if(key==="app"&&map.locales){let uiLang=/^(en|es|pt|it|fr|de|ja|hi|ar|zh)$/.test(lang)?lang:"";if(!uiLang){try{let tz;try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone;}catch{}uiLang=(${resolveInitialLanguage.toString()})(${JSON.stringify(INITIAL_LANGUAGE_CONFIG)},{storedLanguage:lang,timeZone:tz,browserLanguages:nav?(nav.languages&&nav.languages.length?[...nav.languages]:[nav.language]):[]});}catch{}}if(map.locales[uiLang])urls.push(...map.locales[uiLang]);}if(!urls.length)return;const head=document.head;if(!head)return;const existing=new Set([...head.querySelectorAll('link[rel="modulepreload"][href]')].map((l)=>l.getAttribute("href")));for(const url of urls){if(existing.has(url))continue;existing.add(url);const link=document.createElement("link");link.rel="modulepreload";link.href=url;link.fetchPriority="low";head.appendChild(link);}})();`;
}
