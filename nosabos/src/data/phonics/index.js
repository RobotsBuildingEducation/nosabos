import enCoverage from './en.coverage.js';
import esCoverage from './es.coverage.js';
import ptCoverage from './pt.coverage.js';
import itCoverage from './it.coverage.js';
import frCoverage from './fr.coverage.js';
import deCoverage from './de.coverage.js';
import jaCoverage from './ja.coverage.js';
import hiCoverage from './hi.coverage.js';
import arCoverage from './ar.coverage.js';
import zhCoverage from './zh.coverage.js';
import ruCoverage from './ru.coverage.js';
import nlCoverage from './nl.coverage.js';
import elCoverage from './el.coverage.js';
import plCoverage from './pl.coverage.js';
import gaCoverage from './ga.coverage.js';
import nahCoverage from './nah.coverage.js';
import yuaCoverage from './yua.coverage.js';
import en from './en.js';
import es from './es.js';
import pt from './pt.js';
import it from './it.js';
import fr from './fr.js';
import de from './de.js';
import ja from './ja.js';
import hi from './hi.js';
import ar from './ar.js';
import zh from './zh.js';
import ru from './ru.js';
import nl from './nl.js';
import el from './el.js';
import pl from './pl.js';
import ga from './ga.js';
import nah from './nah.js';
import yua from './yua.js';
import {
  PHONICS_CONTROLS,
  PHONICS_LEVELS,
  PHONICS_SUPPORTS,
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
  PHONICS_TARGET_NAMES,
  PHONICS_VERSION,
  initialPhonicsLevel,
  partitionPhonicsProgress,
};

export const PHONICS_CURRICULUM = Object.freeze({ en, es, pt, it, fr, de, ja, hi, ar, zh, ru, nl, el, pl, ga, nah, yua });
export const PHONICS_COVERAGE = Object.freeze({ en: enCoverage, es: esCoverage, pt: ptCoverage, it: itCoverage, fr: frCoverage, de: deCoverage, ja: jaCoverage, hi: hiCoverage, ar: arCoverage, zh: zhCoverage, ru: ruCoverage, nl: nlCoverage, el: elCoverage, pl: plCoverage, ga: gaCoverage, nah: nahCoverage, yua: yuaCoverage });
export const PHONICS_TARGETS = Object.freeze(Object.keys(PHONICS_CURRICULUM));

// This only selects explicit fields. It does not translate, compose guidance,
// invent practice words, or fall back to a different support/target language.
export function getAuthoredPhonicsDeck(target, support, level) {
  return buildAuthoredPhonicsDeck(PHONICS_CURRICULUM[target], PHONICS_COVERAGE[target], target, support, level);
}

export function getAuthoredPhonicsFocusCards(focus) {
  return buildAuthoredPhonicsFocusCards(getAuthoredPhonicsDeck, focus);
}
