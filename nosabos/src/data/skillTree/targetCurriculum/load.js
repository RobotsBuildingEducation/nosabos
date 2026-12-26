const curriculumLoaders = {
  de: () => import("./de.js"),
  el: () => import("./el.js"),
  en: () => import("./en.js"),
  fr: () => import("./fr.js"),
  ga: () => import("./ga.js"),
  it: () => import("./it.js"),
  ja: () => import("./ja.js"),
  nl: () => import("./nl.js"),
  pl: () => import("./pl.js"),
  pt: () => import("./pt.js"),
  ru: () => import("./ru.js"),
};

// Bounded LRU cache (max 1 active target language) to prevent unbounded heap
// growth when learners switch across many practice languages.
const MAX_CURRICULUM_CACHE_ENTRIES = 1;
const curriculumCache = new Map();

export function getTargetCurriculumCacheStats() {
  return {
    size: curriculumCache.size,
    maxEntries: MAX_CURRICULUM_CACHE_ENTRIES,
  };
}

function setBoundedCurriculum(key, value) {
  if (curriculumCache.has(key)) {
    curriculumCache.delete(key);
  }
  while (curriculumCache.size >= MAX_CURRICULUM_CACHE_ENTRIES) {
    const oldestKey = curriculumCache.keys().next().value;
    curriculumCache.delete(oldestKey);
  }
  curriculumCache.set(key, value);
}

function mergeLessonOverrides(base, overrides = {}) {
  const merged = { ...(base || {}) };
  Object.entries(overrides || {}).forEach(([lessonId, items]) => {
    merged[lessonId] = { ...(merged[lessonId] || {}), ...items };
  });
  return merged;
}

export async function loadTargetCurriculum(targetLang) {
  const languageKey = String(targetLang || "es").toLowerCase();
  const loader = curriculumLoaders[languageKey];
  if (!loader) return undefined;
  if (curriculumCache.has(languageKey)) {
    const cached = curriculumCache.get(languageKey);
    curriculumCache.delete(languageKey);
    curriculumCache.set(languageKey, cached);
    return cached;
  }

  const pending = Promise.all([
    loader(),
    import("./alignmentOverrides.js"),
    import("./repairOverrides.js"),
  ])
    .then(([module, alignmentModule, repairModule]) =>
      mergeLessonOverrides(
        mergeLessonOverrides(
          module.default,
          alignmentModule.ALIGNMENT_TARGET_OVERRIDES[languageKey],
        ),
        repairModule.REPAIR_TARGET_OVERRIDES[languageKey],
      ),
    )
    .catch((error) => {
      curriculumCache.delete(languageKey);
      throw error;
    });
  setBoundedCurriculum(languageKey, pending);
  return pending;
}
