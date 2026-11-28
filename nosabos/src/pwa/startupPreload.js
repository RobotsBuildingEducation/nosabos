import { buildLoadingProgressPlans } from "./loadingProgressPlan.js";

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

export function buildStartupPreloadMap(bundle, base = "/") {
  const plans = buildLoadingProgressPlans(bundle, base);
  const shell = new Set(plans.shell || []);
  return Object.fromEntries(
    PRELOAD_ROUTE_KEYS.map((key) => [
      key,
      (plans.pages[key]?.resources || []).filter(
        (url) => /\.js$/i.test(url) && !shell.has(url),
      ),
    ]),
  );
}

export function buildStartupPreloadScript(preloadMap = null) {
  const serializedMap = JSON.stringify(preloadMap).replaceAll("<", "\\u003c");
  return `(()=>{let lang="";let authenticated=false;try{lang=String(localStorage.getItem("appLanguage")||"").trim().toLowerCase().split(/[-_]/)[0];authenticated=Boolean(localStorage.getItem("local_nsec")?.trim());}catch{}if(/^(en|es|pt|it|fr|de|ja|hi|ar|zh)$/.test(lang)){document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";}const map=${serializedMap};if(!map)return;const key=(${resolveStartupPreloadKey.toString()})(location.pathname,authenticated);const urls=key&&map[key];if(!urls||!urls.length)return;const head=document.head;if(!head)return;const existing=new Set([...head.querySelectorAll('link[rel="modulepreload"][href]')].map((l)=>l.getAttribute("href")));for(const url of urls){if(existing.has(url))continue;existing.add(url);const link=document.createElement("link");link.rel="modulepreload";link.href=url;head.appendChild(link);}})();`;
}
