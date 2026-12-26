/**
 * Single-pass lazy localization helpers for split CEFR skill-tree levels.
 *
 * Replaces running 9 recursive full-tree cloning localizers twice per level
 * load. Uses shared module-level getter descriptors (zero per-object closures)
 * so untouched support languages cost zero CPU & minimal V8 heap until read,
 * while preserving byte-for-byte parity with `withLocalizedSkillTreeText`.
 */

import { translateSkillTreeText as translateSkillTreeTextToItalian } from "./italianLocalizer.js";
import { translateSkillTreeTextToFrench } from "./frenchLocalizer.js";
import { translateSkillTreeTextToHindi } from "./hindiLocalizer.js";
import { translateSkillTreeTextToJapanese } from "./japaneseLocalizer.js";
import {
  shouldReplacePortugueseText,
  translateSkillTreeTextToPortuguese,
} from "./portugueseLocalizer.js";
import { translateSkillTreeTextToArabic } from "./arabicLocalizer.js";
import { translateSkillTreeTextToChinese } from "./chineseLocalizer.js";
import { translateSkillTreeTextToGerman } from "./germanLocalizer.js";
import { getCurriculumRepairSupportText } from "./curriculumRepairSupportText.js";

const ALL_SUPPORT_LANGS = [
  "en",
  "es",
  "pt",
  "it",
  "fr",
  "de",
  "ja",
  "hi",
  "ar",
  "zh",
];

function memoizeOwnProperty(target, key, value) {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    configurable: true,
    writable: true,
  });
  return value;
}

// Shared module-level descriptors (zero closures allocated per text object!).
const SHARED_LOCALE_DESCRIPTORS = {
  pt: {
    enumerable: true,
    configurable: true,
    get() {
      return memoizeOwnProperty(
        this,
        "pt",
        translateSkillTreeTextToPortuguese(this.en, this.es),
      );
    },
  },
  it: {
    enumerable: true,
    configurable: true,
    get() {
      return memoizeOwnProperty(
        this,
        "it",
        translateSkillTreeTextToItalian(this.en),
      );
    },
  },
  de: {
    enumerable: true,
    configurable: true,
    get() {
      return memoizeOwnProperty(
        this,
        "de",
        translateSkillTreeTextToGerman(this.en),
      );
    },
  },
  fr: {
    enumerable: true,
    configurable: true,
    get() {
      return memoizeOwnProperty(
        this,
        "fr",
        translateSkillTreeTextToFrench(this.en),
      );
    },
  },
  ja: {
    enumerable: true,
    configurable: true,
    get() {
      return memoizeOwnProperty(
        this,
        "ja",
        translateSkillTreeTextToJapanese(this.en || this.es),
      );
    },
  },
  hi: {
    enumerable: true,
    configurable: true,
    get() {
      return memoizeOwnProperty(
        this,
        "hi",
        translateSkillTreeTextToHindi(this.en),
      );
    },
  },
  zh: {
    enumerable: true,
    configurable: true,
    get() {
      return memoizeOwnProperty(
        this,
        "zh",
        translateSkillTreeTextToChinese(this.en),
      );
    },
  },
  ar: {
    enumerable: true,
    configurable: true,
    get() {
      return memoizeOwnProperty(
        this,
        "ar",
        translateSkillTreeTextToArabic(this.en),
      );
    },
  },
};

const EAGER_TRANSLATORS = {
  pt: (en, es) => translateSkillTreeTextToPortuguese(en, es),
  it: (en) => translateSkillTreeTextToItalian(en),
  de: (en) => translateSkillTreeTextToGerman(en),
  fr: (en) => translateSkillTreeTextToFrench(en),
  ja: (en, es) => translateSkillTreeTextToJapanese(en || es),
  hi: (en) => translateSkillTreeTextToHindi(en),
  zh: (en) => translateSkillTreeTextToChinese(en),
  ar: (en) => translateSkillTreeTextToArabic(en),
};

const LAZY_LOCALE_KEYS = ["pt", "it", "de", "fr", "ja", "hi", "zh", "ar"];
const LOCALIZED_TEXT_CACHE = new WeakMap();

function hasCompleteAuthoredCopy(value) {
  for (let i = 0; i < ALL_SUPPORT_LANGS.length; i++) {
    const text = value[ALL_SUPPORT_LANGS[i]];
    if (typeof text !== "string" || !text.trim()) return false;
  }
  return true;
}

/**
 * Return a shallow copy of a `{ en, es, ... }` text object with shared
 * zero-closure lazy support-language getters matching
 * `withLocalizedSkillTreeText` byte-for-byte.
 */
export function localizeTextObject(rawText, activeLanguage = "") {
  if (!rawText || typeof rawText !== "object" || Array.isArray(rawText)) {
    return rawText;
  }

  if (!activeLanguage) {
    const cached = LOCALIZED_TEXT_CACHE.get(rawText);
    if (cached) return cached;
  }

  const en = rawText.en;
  const es = rawText.es;
  const repair =
    typeof en === "string" ? getCurriculumRepairSupportText(en) : null;

  if (typeof en !== "string" || typeof es !== "string") {
    const out = repair ? { ...rawText, ...repair } : { ...rawText };
    if (!activeLanguage) LOCALIZED_TEXT_CACHE.set(rawText, out);
    return out;
  }

  // Fast path (~98% of all skill-tree text objects): raw object only has
  // `{ en, es }`, no repair override, and no eager active-locale override.
  if (
    !repair &&
    !activeLanguage &&
    rawText.pt === undefined &&
    rawText.it === undefined &&
    rawText.de === undefined &&
    rawText.fr === undefined &&
    rawText.ja === undefined &&
    rawText.hi === undefined &&
    rawText.zh === undefined &&
    rawText.ar === undefined
  ) {
    const localized = { ...rawText };
    Object.defineProperties(localized, SHARED_LOCALE_DESCRIPTORS);
    LOCALIZED_TEXT_CACHE.set(rawText, localized);
    return localized;
  }

  const localized = { ...rawText };
  const completeAuthored = hasCompleteAuthoredCopy(rawText);

  for (let i = 0; i < LAZY_LOCALE_KEYS.length; i++) {
    const lang = LAZY_LOCALE_KEYS[i];
    if (repair && typeof repair[lang] === "string") {
      localized[lang] = repair[lang];
      continue;
    }
    const needsTranslation =
      lang === "pt"
        ? !completeAuthored && shouldReplacePortugueseText(en, rawText.pt)
        : typeof rawText[lang] !== "string";
    if (!needsTranslation) continue;

    if (activeLanguage === lang) {
      localized[lang] = EAGER_TRANSLATORS[lang](en, es);
    } else {
      Object.defineProperty(localized, lang, SHARED_LOCALE_DESCRIPTORS[lang]);
    }
  }

  if (!activeLanguage) LOCALIZED_TEXT_CACHE.set(rawText, localized);
  return localized;
}

/**
 * Localize a single realtime goal (or goalVariation) object in a single pass
 * without recursive full-tree cloning. Invoked only when `content.realtime` is
 * lazily materialized.
 */
export function localizeRealtimeGoalObject(goal, activeLanguage = "") {
  if (!goal || typeof goal !== "object") return goal;

  const next = { ...goal };

  if (next.tutorialDescription && typeof next.tutorialDescription === "object") {
    next.tutorialDescription = localizeTextObject(
      next.tutorialDescription,
      activeLanguage,
    );
  }

  if (Array.isArray(next.goalVariations)) {
    next.goalVariations = next.goalVariations.map((variation) =>
      localizeRealtimeGoalObject(variation, activeLanguage),
    );
  }

  const sc = next.successCriteria;
  const scPtSource =
    next.successCriteria_pt || next.successCriteria_es || sc || null;
  if (
    typeof scPtSource === "string" &&
    shouldReplacePortugueseText(sc, next.successCriteria_pt)
  ) {
    next.successCriteria_pt = translateSkillTreeTextToPortuguese(
      sc,
      next.successCriteria_es || scPtSource,
    );
  }

  if (typeof sc === "string") {
    if (!next.successCriteria_de) {
      next.successCriteria_de = translateSkillTreeTextToGerman(sc);
    }
    if (typeof next.successCriteria_fr !== "string") {
      const fr = translateSkillTreeTextToFrench(sc);
      if (fr && fr !== sc) next.successCriteria_fr = fr;
    }
    if (!next.successCriteria_ja) {
      next.successCriteria_ja = translateSkillTreeTextToJapanese(sc);
    }
    if (typeof next.successCriteria_hi !== "string") {
      const hi = translateSkillTreeTextToHindi(sc);
      if (hi && hi !== sc) next.successCriteria_hi = hi;
    }
    if (typeof next.successCriteria_zh !== "string") {
      next.successCriteria_zh = translateSkillTreeTextToChinese(sc);
    }
    if (typeof next.successCriteria_ar !== "string") {
      const ar = translateSkillTreeTextToArabic(sc);
      if (ar && ar !== sc) next.successCriteria_ar = ar;
    }
  }

  // Mirror arabicLocalizer's `*_en` + `*_es` -> `*_ar` pass
  for (const [key, child] of Object.entries(next)) {
    if (
      key.endsWith("_en") &&
      typeof child === "string" &&
      typeof next[key.replace(/_en$/, "_es")] === "string"
    ) {
      const nextKey = key.replace(/_en$/, "_ar");
      if (typeof next[nextKey] !== "string") {
        next[nextKey] = translateSkillTreeTextToArabic(child);
      }
    }
  }

  return next;
}

export { memoizeOwnProperty };
