# Language Architecture Approach — Plug-and-Play Refactor Plan

> **Purpose:** Complete, phased engineering blueprint to refactor Piyali's **Support / App UI Languages** and **Target / Practice Languages** from organically scattered maps (~139 files for support languages, ~49 files for target languages) into a clean, lazy-loaded, plug-and-play architecture.
>
> **Designed for `/goal` execution:** Every phase is independently shippable, preserves runtime behavior and Firestore schema compatibility, includes exact file targets, defines concrete contracts, and ends with hard verification gates.

---

## 1. Executive Summary & End-State Vision

### Current Pain Points
1. **Support / App UI Languages (10 active: `en`, `es`, `pt`, `it`, `fr`, `de`, `ja`, `hi`, `ar`, `zh`):**
   - Split across **two incompatible core stores**: `src/utils/translations/*.jsx` (`en`, `es`, `fr`, `it`, `ja`) vs. `src/utils/translation*Static.js` (`ar`, `de`, `hi`, `pt`, `zh`).
   - **16 bespoke `*Localizer.js` scripts** across `src/data/skillTree/` (8 files + `portugueseTextMap.js`) and `src/data/flashcards/` (7 files + `portugueseConceptMap.js`), eagerly imported and chained together even though only 1 support language is active at runtime.
   - **~30+ disconnected `*Copy.js` / `*I18n.js` registries** (`dailyPlateCopy.js`, `activityMenuCopy.js`, 9 Delight Question `*I18n.js` files, 5 `subscription*Copy.js` files, 3 `achievements/*copy.js` files, `storyCopy.js`, `publicCopy/`, etc.) plus ad-hoc shims like `src/utils/germanCopy.js`.
   - **~30 React components** with inline `{ en: ..., es: ..., ... }` objects.
   - **139 total files** must be inspected to add an 11th support language.

2. **Target / Practice Languages (14 practice-enabled + 2 selector-hidden alpha + 3 support-only):**
   - Good central registry in `src/constants/languages.js`, but **49 files** still duplicate or switch on target language codes (e.g., `TTS_LANG_TAG` in `src/utils/tts.js`, `BCP47_TO_WHISPER` in `src/hooks/useSpeechPractice.js`, `SUPPORTED_TARGET_LANGS` in `src/data/skillTree/index.js`, `src/data/phonics/constants.js`, `src/data/phonics/loader.js`, `src/data/phonics/names.js`, `src/data/*Alphabet.js`, `src/utils/geminiLiveVoices.js`, `src/components/VoicePreferenceField.jsx`, `src/utils/speechEvaluation.js`, `src/utils/delightQuestionVariants.js`, etc.).
   - Missing a single automated contract test, allowing silent fallback to English/Spanish when a map is forgotten.

### End-State Plug-and-Play Architecture

#### A. Support / App UI Languages → `src/locales/<lang>/`
```text
src/locales/
  registry.js                  # Canonical list, metadata, lazy namespace loader, React hook
  localizePayload.js           # ONE generic localizer engine for skillTree & flashcards
  en/
    manifest.js                # Locale metadata: code, locale, dir, sortLocale, timezones, browserPriority
    app.js                     # Core UI dictionary (replaces translations/en.jsx + translation*Static.js)
    public.js                  # Landing, Links, Companion, Ethos, Atlas copy
    features.js                # Namespaced feature copy (dailyPlate, subscription, achievements, stories, tutor, etc.)
    delight.js                 # All 9 Delight Question i18n namespaces
    skillTree.json             # Pure key -> translation dictionary for skillTree localization
    flashcards.json            # Pure key -> translation dictionary for flashcard concept localization
  es/ ...
  pt/ ...
  ...
```
**Adding a new support language becomes:**
1. Run `node scripts/scaffoldLanguage.mjs --support <code/>` (copies `src/locales/en/` template).
2. Translate the JSON/data files inside `src/locales/<code/>/`.
3. Register `<code/>` in `src/constants/supportLanguages.js` + `src/locales/registry.js` + `src/constants/languages.js`.
4. Run `npm test` — `localeCompleteness.test.js` verifies 100% key coverage across every namespace.

#### B. Target / Practice Languages → `src/languages/<code/>`
```text
src/languages/
  registry.js                  # Single source of truth for all practice languages + lazy loaders
  schema.js                    # Runtime/test validator for language manifests
  es/
    manifest.js                # Single config: code, tier, flag, locale, ttsTag, whisperCode, promptLabel,
                               #   fallbackLabel, voiceConfig, speechPolicy, tutorAnchor, communityResources
    alphabet.js                # Replaces src/data/spanishAlphabet.js
    phonics.js                 # Replaces src/data/phonics/es.js + es.coverage.js
    curriculum.js              # Replaces src/data/skillTree/targetCurriculum/es.js (or re-exports)
  fr/ ...
  ...
```
**Adding a new practice language becomes:**
1. Run `node scripts/scaffoldLanguage.mjs --target <code/>`.
2. Fill in `src/languages/<code/>/manifest.js` + content modules (`alphabet.js`, `phonics.js`, `curriculum.js`) and flag icon.
3. Register `<code/>` in `src/languages/registry.js`.
4. Run `npm test` & `npm run audit:curriculum` — `practiceLanguageContract.test.js` verifies every subsystem (TTS, STT/Whisper, skill tree, phonics, alphabet, flashcards, prompts, UI labels) is wired.

---

## 2. Hard Invariants & Safety Rules (Must Never Be Violated)

Any agent executing this plan **MUST** preserve these invariants throughout every phase:

1. **Zero Firestore / User-Data Breaking Changes:**
   - Do not rename stored language codes (`en`, `es`, `pt`, `it`, `fr`, `de`, `ja`, `hi`, `ar`, `zh`, `nl`, `nah`, `ru`, `el`, `pl`, `ga`, `yua`).
   - Preserve `arz -> ar` and `cmn -> zh` normalization.
   - Preserve `selectorHidden: true` behavior for `nah` and `yua` (registered for existing users, hidden in selectors).
2. **Performance & Bundle Discipline (Never Regress Cold Boot):**
   - Only `en` (plus the active user's single locale) may ever load on boot. **Never** eagerly bundle all 10 locales or all 16 practice languages into `App.jsx`, `LandingPage.jsx`, `index.js`, `skillTreeLevelBuilder.js`, or `flashcards/common.js`.
   - Public routes (`/` signed out, `/links`) must keep their lightweight public copy chunk and never pull in `app.js`, `skillTree.json`, or `flashcards.json`.
   - `dist/index.html` must stay lean (~10 KB raw / ~3.7 KB gz); `src/pwa/startupPreload.js` must dynamically read supported codes rather than hardcoding a stale regex when new support languages are added.
3. **Incremental Backward-Compatible Re-Exports During Migration:**
   - When migrating a module (e.g., `src/utils/dailyPlateCopy.js` or `src/data/phonics/loader.js`), either update all callers cleanly in the same phase OR keep a thin shim re-export until the final cleanup phase so the app builds and passes tests at the end of **every** phase.
4. **Curriculum Pipeline Compatibility:**
   - Keep `scripts/generateSplitSkillTreeModules.mjs`, `scripts/generateTargetCurriculum.mjs`, and `scripts/auditLessonCurriculum.mjs` working and updated in lockstep with `src/data/skillTree/` changes.
5. **Known Pre-Existing Test Baseline:**
   - Before starting, run `npm test` and record the exact baseline. As of the `codex/perf-fixing` branch, 3 unrelated pre-existing test failures exist on `main` (`src/utils/activityMenuCopy.test.js`, `src/utils/dailyPlateHeadline.test.js`, `src/utils/journeySoundEffects.test.js`). Do not introduce any new test failures; fix `activityMenuCopy.test.js` during Phase 3 if consolidating `activityMenuCopy.js`.
6. **Do Not Touch Unrelated Untracked Workspace Artifacts** (e.g., `output/`).

---

## 3. Execution Phases

Execute phases strictly in order. Commit (or checkpoint) after each phase passes its **Verification Gate**.

---

### Phase 0: Guardrail Contract Tests & Baseline Snapshot (Zero Behavior Change)

**Goal:** Establish automated contract tests and a bundle-size baseline *before* moving a single line of production code.

#### Tasks
1. Record baseline metrics (save in commit message or scratch notes):
   - `npm run build` output: `dist/index.html` size, `App-*.js` gz size, `LandingPage-*.js` gz size, `skillTreeLevelBuilder-*.js` gz size, `flashcard*` gz sizes, PWA precache total.
   - `npm test` pass/fail counts.
2. Create `src/constants/languageContracts.test.js` covering:
   - Every code in `SUPPORT_LANGUAGE_CODES` exists in `LANGUAGE_META`, `LANGUAGE_LOCALES`, `LANGUAGE_FALLBACK_LABELS`, `LANGUAGE_PROMPT_LABELS`, `SORT_LOCALES`, `INITIAL_LANGUAGE_CONFIG`, and `src/utils/translation.jsx`.
   - Every code in `PRACTICE_LANGUAGE_CODES` exists in `LANGUAGE_META`, `LANGUAGE_LOCALES`, `LANGUAGE_FALLBACK_LABELS`, `LANGUAGE_PROMPT_LABELS`, `TTS_LANG_TAG` (`src/utils/tts.js`), `BCP47_TO_WHISPER` (`src/hooks/useSpeechPractice.js`), `src/data/phonics/constants.js`, `src/data/phonics/loader.js`, and `src/data/skillTree/index.js`.
   - `nah` and `yua` remain normalized and supported in `normalizePracticeLanguage` while staying hidden in `getPracticeLanguageOptions()`.
   - Normalization aliases (`arz -> ar`, `cmn -> zh`, `es-MX -> es`, `pt_BR -> pt`) work consistently across both support and practice normalizers.

#### Verification Gate
- `node --test src/constants/languageContracts.test.js` passes 100%.
- `npm run build` passes.

---

### Phase 1: Unify Core Support Translations & Eliminate `translation*Static.js` + `germanCopy.js`

**Goal:** Collapse the two incompatible core translation formats (`src/utils/translations/*.jsx` vs. `src/utils/translation*Static.js`) into one clean `src/locales/<lang>/` core loader, and eliminate the ad-hoc `germanCopy.js` runtime shim.

#### Tasks
1. Create `src/locales/` foundation:
   - `src/locales/registry.js`:
     - Canonical `LOCALE_LOADERS` map keyed by `SUPPORT_LANGUAGE_CODES`.
     - `ensureLocaleNamespaceLoaded(lang, namespace)` (supports `"app"`, `"public"`, `"features"`, `"delight"`, `"skillTree"`, `"flashcards"`).
     - `getLocaleNamespace(lang, namespace)` with synchronous English fallback and revision subscription (`useLocaleNamespace(lang, namespace)` React hook backed by `useSyncExternalStore`).
   - `src/locales/<lang>/manifest.js` for all 10 support languages (`en`, `es`, `pt`, `it`, `fr`, `de`, `ja`, `hi`, `ar`, `zh`):
     - Exports `{ code, locale, sortLocale, dir, timezones, browserPriority, loadingLabel }`.
     - Derive `LANGUAGE_TIMEZONES` / `INITIAL_LANGUAGE_CONFIG` in `src/utils/initialLanguage.js` and `LOADING_LABELS` in `src/components/LoadingEllipsis.jsx` from `src/locales/*/manifest.js` (or a single generated/shared data table in `src/locales/manifests.js` so `vite.config.js` / `startupPreload.js` can read `SUPPORT_LANGUAGE_CODES` directly without hardcoding regexes).
2. Unify all 10 core UI dictionaries into `src/locales/<lang>/app.jsx` (or `.js`/`.json` where no JSX elements exist — inspect whether any keys actually return React elements; if only a handful contain JSX, either convert those to parameterized strings or keep `.jsx` only where needed):
   - Merge `src/utils/translationArStatic.js` + `src/utils/translations/ar.jsx` → `src/locales/ar/app.jsx`
   - Merge `src/utils/translationDeStatic.js` + `src/utils/translations/de.jsx` → `src/locales/de/app.jsx`
   - Merge `src/utils/translationHiStatic.js` + `src/utils/translations/hi.jsx` → `src/locales/hi/app.jsx`
   - Merge `src/utils/translationPtStatic.js` + `src/utils/translations/pt.jsx` → `src/locales/pt/app.jsx`
   - Merge `src/utils/translationZhStatic.js` + `src/utils/translations/zh.jsx` → `src/locales/zh/app.jsx`
   - Move `en.jsx`, `es.jsx`, `fr.jsx`, `it.jsx`, `ja.jsx` → `src/locales/<lang>/app.jsx`
   - Audit `src/utils/germanCopy.js`: fold every German translation entry directly into the corresponding German locale dictionary so no runtime `if (lang === "de") getGermanCopy(...)` branch exists anywhere.
3. Update `src/utils/translation.jsx` to become a thin backward-compatible facade over `src/locales/registry.js` (`translations` Proxy, `ensureTranslationsLoaded`, `subscribeTranslations`, `registerLocaleOverrides`, `getTranslationRevision` keep working identically for every existing component).
4. Delete the 5 legacy `src/utils/translation*Static.js` files, `src/utils/translations/`, and `src/utils/germanCopy.js` once all callers are migrated.
5. Add `src/locales/localeCompleteness.test.js`:
   - Verifies every language in `SUPPORT_LANGUAGE_CODES` loads cleanly and has non-empty strings for all required keys in `app` (allowing explicit allowlist only for intentionally universal keys like brand names `"Piyali"`).

#### Verification Gate
- `node --test src/locales/localeCompleteness.test.js src/constants/languageContracts.test.js src/utils/allowPostsInfo.test.js` passes.
- `npm run build` passes and `App-*.js` / `LandingPage-*.js` gz sizes do **not** increase.
- `npm test` has zero new failures.

---

### Phase 2: Replace the 16 Bespoke `*Localizer.js` Scripts with ONE Generic Engine + Lazy JSON Tables

**Goal:** Eliminate all 16 duplicated localizer scripts (`src/data/skillTree/*Localizer.js` + `src/data/flashcards/*Localizer.js`) and stop eagerly downloading all 8 inactive language localizers when loading Skill Tree or Flashcards.

> **Bonus Performance Win:** Currently `skillTreeLevelBuilder.js` eagerly imports 8 localizers (~380 KB raw) and runs 8 nested passes on every load, and `flashcards/common.js` eagerly imports 6 localizers (~300+ KB raw). Converting these to lazy per-locale JSON tables will significantly shrink both the Skill Tree and Flashcards chunks!

> **Flashcards are done (2026-12-25), a different way.** The eight flashcard localizers and `portugueseConceptMap.js` are deleted, and every card now holds its text in all ten languages. Their output was wrong for much of Chinese, Hindi and Portuguese, so do not restore it or test against it. Only the skill tree half of this phase is left.

#### Tasks
1. Inspect every file in:
   - `src/data/skillTree/*Localizer.js` + `portugueseTextMap.js` + `curriculumRepairSupportText.js`
   - `src/data/flashcards/*Localizer.js` + `portugueseConceptMap.js`
   Identify the exact common operations (typically: `normalizeKey`, exact dictionary lookup, optional template/regex pattern replacements for `"<topic> quiz"` / `"learn ..."` patterns, `applySourceCase` capitalization, and tree traversal).
2. Create `src/locales/localizePayload.js`:
   - Pure, well-tested generic localization helpers:
     - `createTextTranslator(dict, { locale, patterns, fallback })`
     - `localizeSkillTreeUnits(units, lang, dict)` (writes only the requested `lang` key onto `title`, `description`, lesson fields, etc. — or merges `en`/`es` base + active `lang` on demand!)
     - `localizeFlashcardConcept(card, lang, dict)`
   - **Important:** Preserve `"bilingual"` flashcard mode in `src/data/flashcards/common.js` (deterministically selecting among loaded languages or lazy-loading the needed language table).
3. Extract pure data tables into:
   - `src/locales/<lang>/skillTree.json` (for `pt`, `it`, `fr`, `de`, `ja`, `hi`, `ar`, `zh`; plus `en`/`es` overrides if any exist in `curriculumRepairSupportText.js`)
   - `src/locales/<lang>/flashcards.json` (for `pt`, `it`, `fr`, `de`, `ja`, `hi`, `ar`, `zh`)
   - Keep a **byte-for-byte / output-equivalence snapshot test** comparing the old localizer outputs against `localizePayload.js` + JSON tables across all CEFR levels (`Pre-A1`..`C2`) and all 1,050 flashcards BEFORE deleting the old `*Localizer.js` files!
4. Update `src/data/skillTree/index.js` and `src/data/skillTreeLevelBuilder.js` (and `scripts/generateSplitSkillTreeModules.mjs`!):
   - Change `loadLearningPath(targetLang, level, supportLang)` / `loadMultiLevelLearningPath(..., { supportLang })` so it dynamically loads **only** `src/locales/${supportLang}/skillTree.json` (if `supportLang` is not `en`/`es`), and caches by `${targetLang}:${level}:${supportLang}`.
   - Keep `supportLang` optional with safe default so any existing caller or test calling `loadLearningPath(targetLang, level)` still works cleanly.
   - Update `src/data/skillTreeData.js` and `scripts/generateSplitSkillTreeModules.mjs` so `npm run generate:skill-tree-splits` stays in sync.
5. Update `src/data/flashcards/index.js` and `src/data/flashcards/common.js`:
   - Add `ensureFlashcardLocaleLoaded(supportLang)` (called automatically by `loadFlashcardsForLevel` / `loadFlashcardsForLevels` and by `Vocabulary.jsx` / `LessonFlashcard.jsx` when `supportLang` changes).
   - Remove the 6 eager `*Localizer.js` imports from `src/data/flashcards/common.js`.
6. Delete the 16 legacy `*Localizer.js`, `portugueseTextMap.js`, and `portugueseConceptMap.js` files once equivalence tests pass.

#### Verification Gate
- Equivalence test confirms 100% identical localized titles/descriptions/concepts for every CEFR level and flashcard across all 10 support languages.
- `npm run audit:curriculum` passes.
- `npm run build` passes and `skillTreeLevelBuilder-*.js` + `flashcards` chunks are dramatically smaller than Phase 0 baseline.
- `npm test` has zero new failures.

---

### Phase 3: Consolidate Fragmented `*Copy.js`, `*I18n.js`, `publicCopy/`, and Inline Component Copy

**Goal:** Eliminate the ~30 disconnected per-feature copy registries and ~30 inline component language objects so all UI text lives cleanly inside `src/locales/<lang>/`.

#### Target Namespace Layout inside `src/locales/<lang>/`
Group copy into **4 clean lazy-loadable bundles** per locale (avoiding 40 tiny HTTP waterfalls while keeping public pages tiny):
1. `public.js` — everything needed by unauthenticated `/` (`LandingPage`) and `/links` (`LinksPage`):
   - Consolidates `src/features/publicCopy/{landing,links,companion}/*`, `src/translations/linksPage.jsx`, `src/components/landingEthosCopy.js`, `src/components/landingLanguageAtlasCopy.js`, `src/components/landingPageRefreshCopy.js`, `src/components/companionCustomizeCopy.js`, `src/components/PrivacyPolicy.jsx` copy.
   - Preserves `src/features/publicCopy/startup.js` + cache behavior so signed-out landing stays fast (~330 KB gz or less!).
2. `app.js` — core app chrome, navigation, onboarding, modals, settings (from Phase 1), plus inline strings extracted from `App.jsx`, `NotesDrawer.jsx`, `AppUpdateTopBar.jsx`, `TutorialStepper.jsx`, `VoicePreferenceField.jsx`, `ConversationSettingsDrawer.jsx`, `CommunityLanguageResourcesModal.jsx`, `PaperPencilModal`, `ProficiencyTestModal`, `LoadingMiniGame.jsx`, `gameLoadingMessages.js`, `PatreonOAuthDrawerReturn.jsx`.
3. `features.js` — authenticated feature namespaces:
   - `dailyPlate` (`dailyPlateCopy.js`, `dailyPlateHeadline.js`, `DailyPlateHome.jsx`, `PlatePetPanel.jsx`, `PlateScoreJourney.jsx`, `DailyGoalPetPanel.jsx`)
   - `activityMenu` (`activityMenuCopy.js` — also fix the pre-existing Arabic label mismatch if appropriate)
   - `subscription` (`subscriptionKeyReplacementCopy.js`, `subscriptionLegacyMigrationCopy.js`, `subscriptionPatreonFlowCopy.js`, `subscriptionRecoveryCopy.js`, `subscriptionSettingsCopy.js`, `SubscriptionGate.jsx`)
   - `achievements` (`src/achievements/copy.js`, `src/achievements/uiCopy.js`, `src/achievements/progressionCopy.js`)
   - `stories` (`src/features/stories/storyCopy.js`, `storySession.js`)
   - `tutor` (`tutorPathCopy.js`, `tutorTaskFormatCopy.js`, `tutorLevelInfo.js`, `cefrLevelInfo.js`, `companionMemoryCopy.js`, `learningGoalCopy.js`, `voiceJourneyCopy.js`, `immersionCopy.js`, `scoreMilestones.js`)
   - `rpg` (`RPGGame/content/slots.js`, `episodes/itemArt.js`, `episodes/legacyScenario.js`, `episodes/manifests.js`, `scenarios.js`, `worldGen.js`)
   - `citizenship` (`CitizenshipGuide.jsx` — keep lazy with `CitizenshipGuide` chunk!)
4. `delight.js` — all 9 Delight Question namespaces:
   - `dialogueFork`, `listenDifference`, `morphologyForge`, `naturalOrWeird`, `sentenceDetective`, `sentenceShapeshifter`, `threeClueMystery`, `threeWordChallenge`, `wordNeighborhoods`.
   - Keep `src/utils/*I18n.js` as tiny 10-line adapters (or replace callers with a single `getDelightCopy(kind, lang)` helper) that read from `src/locales/<lang>/delight.js` so existing interpolation helpers and `*I18n.test.js` continue passing!

#### Recommended Migration Strategy (Batch by Batch)
Do NOT migrate all 60 files in one massive edit. Execute in 5 small sub-batches, running `npm test` after each:
- **Batch 3A:** `delight.js` (all 9 `*I18n.js` files + tests).
- **Batch 3B:** `public.js` (`publicCopy/`, landing & links copy files + tests).
- **Batch 3C:** `features.js` — Subscription (5 files) + Achievements (3 files) + Stories.
- **Batch 3D:** `features.js` — Daily Plate + Activity Menu + Tutor/Companion/VoiceJourney/Immersion/Goal copy.
- **Batch 3E:** Inline component copy maps (`App.jsx`, `Conversations.jsx`, `GrammarBook.jsx`, `History.jsx`, `Vocabulary.jsx`, `RealTimeTest.jsx`, `ProficiencyTest.jsx`, `RPGGame/*`, `HelpChatFab.jsx`, etc.) + `manual*Agendas.js` support-language labels.

#### Verification Gate
- `localeCompleteness.test.js` covers ALL 4 namespaces (`public`, `app`, `features`, `delight`) plus `skillTree` and `flashcards` for every code in `SUPPORT_LANGUAGE_CODES`.
- `git grep -l '\bzh\s*:' src/` drops from **139 files** down to `< 15` (only `src/locales/zh/*`, `src/constants/languages.js`, `src/data/phonics/zh*`, and target-language curriculum/data files).
- `npm run build` passes and public landing / authenticated app cold JS sizes are equal to or smaller than Phase 0 baseline.
- `npm test` has zero new failures.

---

### Phase 4: Unify Target / Practice Languages into `src/languages/<code/>` Plugin Manifests

**Goal:** Eliminate the 49-file scatter for target/practice languages by putting all per-language configuration and lazy data loaders into a single canonical plugin folder per language (`src/languages/<code/>`).

#### Manifest Contract (`src/languages/<code/>/manifest.js`)
Every registered language exports a single standardized object:
```js
export default {
  code: "es",
  aliases: [],                     // e.g. ["arz"] for ar, ["cmn"] for zh
  tier: "stable",                  // "stable" | "beta" | "alpha"
  supportTier: "stable",           // optional override when used as support language
  practiceEnabled: true,           // false for support-only languages (ar, hi, zh)
  selectorHidden: false,           // true for nah, yua
  dir: "ltr",                      // "ltr" | "rtl"
  locale: "es-MX",                 // BCP-47 locale (used for Intl, document lang, TTS)
  sortLocale: "es",
  fallbackLabel: "Spanish",
  promptLabel: "Spanish (espanol)",
  flagId: "mexicanFlag",           // resolved via flag registry (keeps manifest pure data!)
  speech: {
    ttsLangTag: "es-MX",           // replaces TTS_LANG_TAG in src/utils/tts.js
    whisperCode: "es",             // replaces BCP47_TO_WHISPER in useSpeechPractice.js
    geminiVoiceProfile: "default", // replaces hardcoded checks in geminiLiveVoices.js / VoicePreferenceField.jsx
    evaluationScript: "latin",     // replaces hardcoded script checks in speechEvaluation.js
  },
  ai: {
    tutorAnchor: { /* ... */ },    // replaces per-lang switches in openaiTutorLanguageAnchor.js
    speechPolicy: { /* ... */ },   // replaces per-lang switches in tutorSpeechPolicy.js
    teacherTalkGate: { /* ... */ },// replaces per-lang switches in tutorTeacherTalkLanguageGate.js
    dailyImmersion: { /* ... */ }, // replaces per-lang switches in dailyImmersion.js
    delightVariants: { /* ... */ },// replaces per-lang switches in delightQuestionVariants.js
    languageDetection: { /* ... */ }, // replaces per-lang switches in languageDetection.js
  },
  communityResources: [ /* ... */ ], // replaces src/data/communityLanguageResources.js
  loaders: {
    alphabet: () => import("./alphabet.js"),
    phonics: () => import("./phonics.js"),
    phonicsCoverage: () => import("./phonics.coverage.js"),
    curriculum: () => import("./curriculum.js"),
  },
};
```
> **Important:** Keep `manifest.js` **pure data** (no React/JSX imports — use `flagId` mapped in a UI helper) so Node CLI scripts (`auditLessonCurriculum.mjs`, `generateTargetCurriculum.mjs`, `vite.config.js`, and `node --test`) can import `src/languages/registry.js` directly without needing a browser or JSX loader!

#### Tasks
1. Create `src/languages/schema.js`:
   - `validateLanguageManifest(manifest)` — validates all required fields, valid tiers, valid `speech` keys, and required loaders when `practiceEnabled !== false`.
2. Create `src/languages/registry.js`:
   - Imports all language manifests (`ar`, `de`, `el`, `en`, `es`, `fr`, `ga`, `hi`, `it`, `ja`, `nah`, `nl`, `pl`, `pt`, `ru`, `yua`, `zh`).
   - Exports canonical derived lists & lookup helpers: `ALL_LANGUAGES`, `PRACTICE_LANGUAGE_CODES`, `SUPPORT_LANGUAGE_CODES`, `getLanguageManifest(code)`, `normalizeLanguageCode(code)`, `loadLanguageAlphabet(code)`, `loadLanguagePhonics(code)`, `loadLanguageCurriculum(code)`.
3. Create `src/languages/<code/>/manifest.js` for all 17 languages by migrating metadata from:
   - `src/constants/languages.js`
   - `src/utils/tts.js` (`TTS_LANG_TAG`)
   - `src/hooks/useSpeechPractice.js` (`BCP47_TO_WHISPER`)
   - `src/data/communityLanguageResources.js`
   - `src/utils/geminiLiveVoices.js` & `src/components/VoicePreferenceField.jsx`
   - `src/utils/speechEvaluation.js` & `src/utils/languageDetection.js`
   - `src/utils/openaiTutorLanguageAnchor.js`, `src/utils/tutorSpeechPolicy.js`, `src/utils/tutorTeacherTalkLanguageGate.js`, `src/utils/dailyImmersion.js`, `src/utils/delightQuestionVariants.js`
4. Rewire each subsystem to read from `src/languages/registry.js` instead of maintaining its own hardcoded map:
   - `src/constants/languages.js` → derives `LANGUAGE_META`, `LANGUAGE_LOCALES`, `LANGUAGE_FALLBACK_LABELS`, `LANGUAGE_PROMPT_LABELS`, `RTL_LANGUAGE_CODES`, `SORT_LOCALES` directly from `src/languages/registry.js` (zero breaking API changes for callers!).
   - `src/utils/tts.js` → derives `TTS_LANG_TAG` from `registry.js`.
   - `src/hooks/useSpeechPractice.js` → derives `BCP47_TO_WHISPER` from `registry.js`.
   - `src/data/skillTree/index.js` → derives `SUPPORTED_TARGET_LANGS` and `loadTargetCurriculum` from `registry.js`.
   - `src/data/phonics/constants.js`, `loader.js`, `index.js`, `names.js` → derive supported phonics codes & loaders from `registry.js` (while keeping per-language lazy chunking intact!).
   - `src/components/AlphabetBootcamp.jsx` (and any other `*Alphabet.js` callers) → lazy-load via `loadLanguageAlphabet(code)` instead of hardcoded switch maps.
   - `src/data/communityLanguageResources.js` → derives from `registry.js`.
5. Keep `src/data/*Alphabet.js`, `src/data/phonics/*`, and `src/data/skillTree/targetCurriculum/*` either moved cleanly into `src/languages/<code/>/` (updating `scripts/generateTargetCurriculum.mjs`, `scripts/auditLessonCurriculum.mjs`, and `vite.config.js` `globIgnores` if chunk names change) OR referenced cleanly by each language's `manifest.js` loaders. Moving them into `src/languages/<code/>/` is cleaner long-term; just ensure `vite.config.js` Workbox `globIgnores` still excludes lazy language data chunks so PWA precache doesn't balloon!

#### Verification Gate
- `practiceLanguageContract.test.js` validates every language manifest with `validateLanguageManifest()`, exercises every lazy loader (`alphabet`, `phonics`, `curriculum`), and confirms zero duplicate language maps remain in `tts.js`, `useSpeechPractice.js`, `skillTree/index.js`, or `phonics/constants.js`.
- `npm run audit:curriculum` passes.
- `npm run test:phonics` passes 100%.
- `npm run build` passes and PWA precache stays `<= 4,100 KiB` (check `globIgnores` if chunk paths changed!).
- `npm test` has zero new failures.

---

### Phase 5: Scaffolding CLI, Contract Tests & "Add a Language" Proof Test

**Goal:** Prove that the architecture is genuinely plug-and-play by automating scaffolding and running a real dry-run test.

#### Tasks
1. Create `scripts/scaffoldLanguage.mjs`:
   - `node scripts/scaffoldLanguage.mjs --support <code/> --name "<English Name>" [--rtl]`
     - Generates `src/locales/<code/>/{manifest.js,app.js,public.js,features.js,delight.js,skillTree.json,flashcards.json}` pre-populated from `en` keys with `TODO` markers or copy structure, and prints the exact 2 registration lines + verification commands.
   - `node scripts/scaffoldLanguage.mjs --target <code/> --name "<English Name>" --locale "<xx-YY>" [--tier alpha]`
     - Generates `src/languages/<code/>/{manifest.js,alphabet.js,phonics.js,phonics.coverage.js,curriculum.js}` from the schema template and prints the registration line + verification commands.
2. Strengthen automated CI/test guardrails:
   - `src/locales/localeCompleteness.test.js`:
     - Asserts every code in `SUPPORT_LANGUAGE_CODES` has every key present in `en` across `app`, `public`, `features`, `delight`, `skillTree`, and `flashcards`.
     - Asserts `src/pwa/startupPreload.js` recognizes every code in `SUPPORT_LANGUAGE_CODES`.
     - Asserts no stray legacy `translation*Static.js` or `*Localizer.js` files remain.
   - `src/languages/practiceLanguageContract.test.js`:
     - Asserts every `practiceEnabled` language passes `validateLanguageManifest()`, has valid alphabet + phonics + curriculum + flashcards coverage, and has `language_<code>` and `onboarding_practice_<code>` keys in all support locales.
3. **Live Plug-and-Play Dry-Run Verification (then revert dry-run files):**
   - Temporarily run `scaffoldLanguage.mjs` for a dummy test code (e.g., `ko` for support and/or target), wire the 1-line registry entry, run `npm test` and `npm run build` to verify everything compiles and tests catch/validate cleanly, then delete the temporary `ko` files.
4. Write a concise `docs/ADDING_A_LANGUAGE.md` (<100 lines) with the exact copy-paste checklist for:
   - Adding a new Support / App UI language
   - Adding a new Target / Practice language (alpha → beta → stable)

#### Verification Gate
- `npm run build` passes cleanly; compare bundle sizes against Phase 0 baseline (confirm `App`, `LandingPage`, `skillTreeLevelBuilder`, `flashcards`, `dist/index.html`, and PWA precache are equal or smaller).
- `npm test` passes with zero new failures and all new contract/completeness tests green.
- `npm run audit:curriculum` and `npm run test:phonics` pass 100%.
- `npx eslint` on all touched/created files reports 0 errors.
- `git diff --check` is clean.

---

## 4. Expected Outcomes After Completion

| Metric | Before | Target After Refactor |
| --- | --- | --- |
| Files touched to add a **Support Language** | ~139 files | **1 folder** (`src/locales/<code/>/`) + 2 registry lines |
| Difficulty to add a **Support Language** | **8.5 / 10** | **2 / 10** |
| Files touched to add a **Target Language** | ~49 files | **1 folder** (`src/languages/<code/>/`) + flag + UI labels |
| Difficulty to add a **Target Language** | **6.5 / 10** | **3 / 10** |
| Bespoke `*Localizer.js` scripts | 16 duplicated JS files | **1** generic `localizePayload.js` + pure JSON tables |
| Inactive locale code loaded in Skill Tree & Flashcards | ~680 KB raw eagerly bundled | **0 KB** (lazy-loaded per active locale only) |
| Silent runtime fallback bugs when adding a language | Common (untested maps) | Caught immediately by contract + completeness tests |

---

## 5. Instructions for `/goal` Execution

When running this plan via `/goal`:
1. Start at **Phase 0** and complete **Phases 0 → 5** in sequence without skipping verification gates.
2. After each phase, verify:
   - `npm run build` succeeds
   - `npm test` has zero regressions vs. Phase 0 baseline
   - Cold-load bundle sizes (`dist/index.html`, `LandingPage`, `App`, `skillTreeLevelBuilder`, `flashcards`, PWA precache) did not regress
3. Keep `src/constants/languages.js` and `src/utils/translation.jsx` public exports backward-compatible unless all callers (including tests) are updated in the same phase.
4. Do not modify or delete unrelated untracked files (such as `output/`).
5. At completion, report:
   - Before vs. after file counts (`git grep -l '\bzh\s*:' src/`, target-code scatter)
   - Before vs. after bundle & precache sizes
   - Full test results (`npm test`, `npm run test:phonics`, `npm run audit:curriculum`, `npm run build`)
