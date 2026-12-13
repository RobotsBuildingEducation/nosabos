// src/utils/translation.jsx
// Lazy per-locale translation registry: only English (`en`) is bundled eagerly;
// every other support language loads its own chunk on demand (and is preloaded
// in main.jsx alongside App.jsx before first render).

import enTranslations from "./translations/en.jsx";

const LOCALE_LOADERS = {
  es: () => import("./translations/es.jsx"),
  it: () => import("./translations/it.jsx"),
  fr: () => import("./translations/fr.jsx"),
  de: () => import("./translations/de.jsx"),
  ja: () => import("./translations/ja.jsx"),
  ar: () => import("./translations/ar.jsx"),
  hi: () => import("./translations/hi.jsx"),
  pt: () => import("./translations/pt.jsx"),
  zh: () => import("./translations/zh.jsx"),
};

const SUPPORTED_LOCALES = new Set(["en", ...Object.keys(LOCALE_LOADERS)]);
const extraOverridesByLang = {};
const localeRegistry = {
  en: { ...enTranslations },
};
const loadedLocales = new Set(["en"]);
const pendingLocaleLoads = new Map();
const listeners = new Set();
let translationRevision = 0;

function emitTranslationChange() {
  translationRevision += 1;
  listeners.forEach((listener) => {
    try {
      listener(translationRevision);
    } catch {
      /* Listener errors must not break locale registration. */
    }
  });
}

function normalizeLocaleKey(lang) {
  if (typeof lang !== "string") return "en";
  const normalized = lang.trim().toLowerCase().split("-")[0];
  return SUPPORTED_LOCALES.has(normalized) ? normalized : "en";
}

export function getTranslationRevision() {
  return translationRevision;
}

export function subscribeTranslations(listener) {
  if (typeof listener !== "function") return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isTranslationsLoaded(lang) {
  return loadedLocales.has(normalizeLocaleKey(lang));
}

export function registerLocaleOverrides(overridesByLang) {
  if (!overridesByLang || typeof overridesByLang !== "object") return;
  let changed = false;
  for (const [lang, dict] of Object.entries(overridesByLang)) {
    if (!dict || typeof dict !== "object") continue;
    extraOverridesByLang[lang] = {
      ...(extraOverridesByLang[lang] || {}),
      ...dict,
    };
    if (localeRegistry[lang]) {
      localeRegistry[lang] = {
        ...localeRegistry[lang],
        ...dict,
      };
      changed = true;
    }
  }
  if (changed) emitTranslationChange();
}

export function ensureTranslationsLoaded(lang) {
  const key = normalizeLocaleKey(lang);
  if (loadedLocales.has(key)) {
    return Promise.resolve(localeRegistry[key]);
  }
  const loader = LOCALE_LOADERS[key];
  if (!loader) {
    return Promise.resolve(localeRegistry.en);
  }
  if (!pendingLocaleLoads.has(key)) {
    const promise = loader()
      .then((mod) => {
        const dict = mod?.default || {};
        localeRegistry[key] = {
          ...localeRegistry.en,
          ...dict,
          ...(extraOverridesByLang[key] || {}),
        };
        loadedLocales.add(key);
        pendingLocaleLoads.delete(key);
        emitTranslationChange();
        return localeRegistry[key];
      })
      .catch((error) => {
        pendingLocaleLoads.delete(key);
        console.warn(`Failed to load UI translations for "${key}":`, error);
        return localeRegistry.en;
      });
    pendingLocaleLoads.set(key, promise);
  }
  return pendingLocaleLoads.get(key);
}

export const translations = new Proxy(localeRegistry, {
  get(target, prop, receiver) {
    if (
      typeof prop === "string" &&
      !(prop in target) &&
      SUPPORTED_LOCALES.has(prop)
    ) {
      return target.en;
    }
    return Reflect.get(target, prop, receiver);
  },
});

// Simple i18n helper for flat keys with {placeholders}
export function t(lang = "en", key, vars = {}) {
  const dict = localeRegistry[lang] || localeRegistry[normalizeLocaleKey(lang)] || localeRegistry.en;
  const raw =
    (dict && dict[key]) ||
    (localeRegistry.en && localeRegistry.en[key]) ||
    key;
  if (typeof raw !== "string") return raw;
  return raw.replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] != null ? String(vars[k]) : `{${k}}`,
  );
}

export default translations;
