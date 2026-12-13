import {
  PHONICS_CONTROLS,
  PHONICS_LEVELS,
  PHONICS_SUPPORTS,
  PHONICS_TARGETS,
  PHONICS_TARGET_NAMES,
  PHONICS_VERSION,
  buildAuthoredPhonicsDeck,
  buildAuthoredPhonicsFocusCards,
  initialPhonicsLevel,
  partitionPhonicsProgress,
} from './constants.js';

export {
  PHONICS_CONTROLS,
  PHONICS_LEVELS,
  PHONICS_SUPPORTS,
  PHONICS_TARGETS,
  PHONICS_TARGET_NAMES,
  PHONICS_VERSION,
  initialPhonicsLevel,
  partitionPhonicsProgress,
};

const PHONICS_LOADERS = {
  en: () => Promise.all([import('./en.js'), import('./en.coverage.js')]),
  es: () => Promise.all([import('./es.js'), import('./es.coverage.js')]),
  pt: () => Promise.all([import('./pt.js'), import('./pt.coverage.js')]),
  it: () => Promise.all([import('./it.js'), import('./it.coverage.js')]),
  fr: () => Promise.all([import('./fr.js'), import('./fr.coverage.js')]),
  de: () => Promise.all([import('./de.js'), import('./de.coverage.js')]),
  ja: () => Promise.all([import('./ja.js'), import('./ja.coverage.js')]),
  hi: () => Promise.all([import('./hi.js'), import('./hi.coverage.js')]),
  ar: () => Promise.all([import('./ar.js'), import('./ar.coverage.js')]),
  zh: () => Promise.all([import('./zh.js'), import('./zh.coverage.js')]),
  ru: () => Promise.all([import('./ru.js'), import('./ru.coverage.js')]),
  nl: () => Promise.all([import('./nl.js'), import('./nl.coverage.js')]),
  el: () => Promise.all([import('./el.js'), import('./el.coverage.js')]),
  pl: () => Promise.all([import('./pl.js'), import('./pl.coverage.js')]),
  ga: () => Promise.all([import('./ga.js'), import('./ga.coverage.js')]),
  nah: () => Promise.all([import('./nah.js'), import('./nah.coverage.js')]),
  yua: () => Promise.all([import('./yua.js'), import('./yua.coverage.js')]),
};

const loadedPacks = new Map();
const pendingPacks = new Map();

export function isPhonicsLanguageLoaded(target) {
  return loadedPacks.has(target);
}

export function loadPhonicsLanguage(target) {
  if (!target || !PHONICS_LOADERS[target]) return Promise.resolve(null);
  if (loadedPacks.has(target)) return Promise.resolve(loadedPacks.get(target));
  if (!pendingPacks.has(target)) {
    const promise = PHONICS_LOADERS[target]()
      .then(([curriculumMod, coverageMod]) => {
        const pack = {
          curriculum: curriculumMod.default,
          coverage: coverageMod.default,
        };
        loadedPacks.set(target, pack);
        pendingPacks.delete(target);
        return pack;
      })
      .catch((error) => {
        pendingPacks.delete(target);
        throw error;
      });
    pendingPacks.set(target, promise);
  }
  return pendingPacks.get(target);
}

export function getAuthoredPhonicsDeck(target, support, level) {
  const pack = loadedPacks.get(target);
  if (!pack) return [];
  return buildAuthoredPhonicsDeck(pack.curriculum, pack.coverage, target, support, level);
}

export function getAuthoredPhonicsFocusCards(focus) {
  return buildAuthoredPhonicsFocusCards(getAuthoredPhonicsDeck, focus);
}

export async function loadAuthoredPhonicsFocusCards(focus) {
  if (!focus?.targetLang) return [];
  await loadPhonicsLanguage(focus.targetLang);
  return getAuthoredPhonicsFocusCards(focus);
}
