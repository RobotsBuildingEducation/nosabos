# Voice Change Plan: Switch TTS to Gemini Live + Character Voices

## Goals
1. **Replace OpenAI Realtime mini (`gpt-realtime-2.1-mini` WebRTC) in `src/utils/tts.js` with Gemini Live (`gemini-4-live`, falling back to `gemini-3.1-flash-live-preview` / `gemini-3.8-live`)** over ephemeral-token WebSockets (`/gemini-live-token`).
2. **Use the learner's chosen Tutor voice** (`progress.tutorVoiceByLang` for Gemini 4 Live library voices, with `progress.tutorVoice` as the classic fallback) for all standard TTS buttons across the app — replacing the hardcoded OpenAI `"ash"` default.
3. **Assign dedicated Gemini 4 Live voices to the RPG & Story characters:**
   - **Sheilfer** (`hamster`) → Spanish male voice
   - **Yoruichi** (`purple-girl`) → Japanese female voice (`ja-jp-storyteller-3`)
   - **Jiraiya** (`frog`) → Japanese male voice
   - **Neko** (`cat`) → Portuguese female voice
   - **Yachiru** (`yachiru`) → Japanese female voice (`ja-jp-assistant-8`)
4. **Remove idle background connection pre-warming** (`realtimeTTSConnection.js`) so idle tabs do not hold open Gemini Live concurrent-session slots or compete with live Tutor / Conversations calls.
5. **Preserve instant multi-layer caching** (in-memory → IndexedDB → Cloudflare Edge/R2 `/audio/`), using clean 24 kHz PCM → WAV capture instead of WebRTC `MediaRecorder` + jitter-buffer drain hacks.

---

## 1. Voice Mapping

### A. Official Character Voices (RPG + Stories)
`es-419-commercial-1`, `ja-jp-assistant-11`, `pt-br-assistant-1`, and `ja-jp-assistant-8` already exist in `PRACTICE_LANGUAGE_VOICES` / `LIBRARY_VOICE_BY_KEY` in `src/utils/geminiLiveVoices.js`. `ja-jp-storyteller-3` (Yoruichi) will be registered alongside `XOCHITL_GEMINI_LIVE_VOICE` / `HUITZILIN_GEMINI_LIVE_VOICE` in `LIBRARY_VOICE_BY_KEY` so `isGeminiLiveLibraryVoice()` and `normalizeGeminiLiveVoice()` pass it through on Gemini 4 Live:

| Character | Internal ID | Role | Gemini 4 Live Voice | Label / Locale | Classic Fallback (3.1 / 3.8) |
|---|---|---|---|---|---|
| **Sheilfer** | `hamster` | Radio host / narrator | `es-419-commercial-1` | Alonso (`es-419`, male) | `Enceladus` |
| **Yoruichi** | `purple-girl` | Spirited martial artist | `ja-jp-storyteller-3` | Yoruichi (`ja-jp`, female) | `Vindemiatrix` |
| **Jiraiya** | `frog` | Wise elder / toad sage | `ja-jp-assistant-11` | Ichiro (`ja-jp`, male) | `Charon` |
| **Neko** | `cat` | Witty feline companion | `pt-br-assistant-1` | Iracema (`pt-br`, female) | `Zephyr` |
| **Yachiru** | `yachiru` | Bubbly companion | `ja-jp-assistant-8` | Hinata (`ja-jp`, female) | `Zephyr` |

- Create a **single dependency-free voice definition** (in `src/utils/geminiLiveVoices.js` or a shared module imported by both `src/utils/tts.js` and `src/features/stories/storyCharacters.js`) so `CHARACTER_VOICES` and `RPG_STORY_CHARACTERS` never drift.
- Keep existing character `personality` strings for RPG dialogue generation and character TTS direction.
- For the `"You"` speaker in Stories (`isUserCharacter(name, user)`), resolve to the learner's chosen tutor voice for the active `targetLang` instead of `user?.progress?.voice || "ash"`.
- For dynamically generated non-cast characters in `src/components/Stories.jsx`, replace the OpenAI `MALE_CHARACTER_VOICES` / `FEMALE_CHARACTER_VOICES` pools with Gemini Live pools (e.g., the target language's male/female Gemini 4 Live voices plus distinct library/classic stand-ins) and set `STORY_NARRATOR_VOICE` to Sheilfer (`es-419-commercial-1`).

### B. Standard TTS Buttons (User's Chosen Tutor Voice)
Used by Vocabulary, GrammarBook, FlashcardPractice, LessonFlashcard, AlphabetBootcamp, History, NotesDrawer, DelightQuestionLab, HelpChatFab, ProficiencyTest, Tutor replay, and Conversations starter:

- Resolve the active voice from `useUserStore.getState().user?.progress` + the requested `langTag` (mapped to base language code, e.g. `es-MX` → `es`) via `resolveGeminiLiveSessionVoices()`:
  - **Primary voice:** `progress.tutorVoiceByLang[lang]` (or that language's default Gemini 4 Live library voice in `PRACTICE_LANGUAGE_VOICES`).
  - **Backup / non-library language voice:** `progress.tutorVoice` normalized via `normalizeClassicGeminiLiveVoice()` (default `Vindemiatrix`) — used automatically for `ar`, `zh`, `hi`, `nah`, `yua`, and whenever `gemini-4-live` falls back to `3.1` / `3.8`.
- **Important caching rule:** Do **not** include the learner's free-text `tutorVoicePersona` in standard TTS prompts or cache keys. Using only the resolved voice + language + standard verbatim narrator instruction keeps Cloudflare R2/Edge cache hit rates high across all learners sharing the 2 voices per language.
- If a caller passes a legacy OpenAI voice name (e.g. `"ash"`, `"alloy"`, `"marin"`), treat it as "no explicit Gemini voice requested" and resolve to the user's Gemini tutor voice for `langTag` so all 13+ existing call sites upgrade cleanly without breaking.

---

## 2. Gemini Live One-Shot TTS Engine

### Why build a dedicated streaming TTS player (vs. calling `createGeminiLiveVoicePreviewPlayer` directly)
`createGeminiLiveVoicePreviewPlayer` in `src/utils/geminiLiveBridge.js` is tailored to voice previews and silent Nahuatl recording:
- It places narration instructions inside the user turn rather than `systemInstruction`.
- It doesn't implement the full `getTTSPlayer()` player contract expected by `storyAudio.js` and lesson screens (`audio`, `ready`, `playbackStarted`, `completion`, `responseComplete`, `finalize`, `done`, `cleanup`, plus `pause()` / `resume()` and `stopAllTTSPlayback()`).

### Player & Transport Design
Add a one-shot streaming Gemini Live TTS path in `src/utils/tts.js` (reusing `connectLiveSession`, `schedulePcmAudio`, `encodeTTSWav`, and `isAudibleSpeech` from `src/utils/geminiLiveBridge.js` / `src/utils/ttsCacheAudio.js`):

1. **Multi-layer cache lookup first (unchanged UX, 0 ms / ~50 ms):**
   - Check in-memory `Map` → IndexedDB (`tts-audio-cache`) → Cloudflare Edge/R2 (`GET /audio/<key>`).
   - On hit, return `createAudioFromBlob(blob, warmAudio)` (standard `HTMLAudioElement`, full native `pause()`/`resume()`).
2. **On cache miss — open a single-turn Gemini Live WebSocket (no pre-warming):**
   - Connect via `connectLiveSession({ voice, classicVoice, includeTranscriptions: false, minimizeThinking: true, systemInstruction, allowModelFallback: true, signal })`.
   - Put strict verbatim narration instructions in `systemInstruction` (with optional character `personality` when narrating a character line), and send only `[NARRATE THIS TEXT EXACTLY]: <text>` in `session.send(..., true)`.
   - Never reuse a session across multiple clicks (prevents turn-by-turn context cost accumulation and holds zero idle concurrent sessions).
3. **Stream live PCM while capturing for cache:**
   - Schedule incoming 24 kHz Int16 PCM chunks immediately onto a shared, gesture-unlocked `AudioContext` (unlocked in `primeTTSAudio()` alongside `ensureTalkAudioSession()` for mobile Safari).
   - Also push raw Float32 samples into `capturedChunks` in parallel.
   - Resolve `ready` and `playbackStarted` on the first scheduled audio chunk so UI spinners flip to "playing" immediately (~0.8–1.5 s cold start).
   - Support `pause()` / `resume()` (needed by `src/features/stories/storyAudio.js`) by routing through a controllable gain/context handle or compatible player wrapper, and wire `cleanup()` into `activeTTSPlayers` so `stopTTSPlayback()` and `stopAllTTSPlayback()` always stop scheduled Web Audio sources and close the socket.
4. **Close immediately + validate before caching:**
   - Close the WebSocket as soon as `turnComplete` arrives (don't keep it open while Web Audio finishes draining the last few hundred ms).
   - Once playout completes naturally (not cancelled/interrupted), encode `capturedChunks` to 24 kHz WAV via `encodeTTSWav` + `prepareTTSCacheAudio` (lead-in/lead-out silence trim + `isAudibleSpeech` check).
   - Add a **duration sanity guard** (reusing `takeIsTooLong()` from `src/features/nahuatl/villageVoiceTrim.js` or a shared helper) so if the model accidentally reads instructions aloud or adds commentary, the bad take is **never** uploaded to R2 or persisted to IndexedDB.
   - Store verified clips in memory, IndexedDB, and `PUT` to Cloudflare Edge/R2.

---

## 3. Caching & Cloudflare Worker Adjustments

### Cache Key Format
- Bump format version from `realtime-v7` to `gemini-live-v1`.
- Include the **actual resolved model + actual resolved voice** in the key:
  - Lookup uses `(getActiveGeminiLiveModel(), targetVoice)` first.
  - If `gemini-4-live` falls back to `gemini-3.8-live` (and `classicVoice`) during generation, save the recording under `(session.nosabosLiveModel, actualVoice)` so fallback audio never pollutes the `gemini-4-live` library voice slot.
- **Guard against the Worker's 512-char audio key limit:** `cloudflare-tts-proxy/src/index.js` rejects keys > 512 chars (`parseAudioKey`). Longer Story/HelpChat lines combined with character `personality` can exceed 512 chars — hash long keys (or use a consistent `gemini-tts-v1-<sha256>` key for R2, matching `villageVoiceCache.js`) so no clip ever silently fails to cache.

### Cloudflare Worker Audio Size Cap (`cloudflare-tts-proxy/src/index.js`)
- Currently `MAX_AUDIO_BYTES = 512 * 1024` (512 KB).
- At 24 kHz, 16-bit mono PCM WAV (48 KB/s), 512 KB caps cached clips at **~10.9 seconds**.
- Raise `MAX_AUDIO_BYTES` to **2 MB** (`2 * 1024 * 1024`, ~43 seconds of 24 kHz WAV) for general `/audio/` uploads so longer story turns, grammar explanations, and help-chat replies cache reliably in R2 instead of hitting HTTP `413`.

---

## 4. Retire Idle Pre-Warming & Rollout Safety

- Remove automatic `warmRealtimeTTS()` calls from module load, `pointerdown`/`touchstart`/`click`, `visibilitychange`, and post-playback in `src/utils/tts.js`, and from `src/components/VoicePreferenceField.jsx`.
- Keep `warmRealtimeTTS` and `setTTSConnectionWarmupEnabled` exported as harmless no-ops during transition so external callers/tests don't break unexpectedly.
- Keep `prefetchTTSAudio()` (R2-only `GET`, \$0 AI cost) and `playCachedTTS()` fully intact, updated to resolve the user's Gemini tutor voice + `gemini-live-v1` cache key.
- *(Optional rollout safeguard)* Gate with `VITE_TTS_PROVIDER` defaulting to `"gemini"` (with `"openai"` escape hatch) until verified on desktop + iOS Safari, then delete `src/utils/realtimeTTSConnection.js` and the OpenAI WebRTC branch from `src/utils/tts.js`.
- Keep `TTS_VOICE_OPTIONS` / `getTTSVoiceOption` exported (or move to `src/utils/openaiTutorVoices.js`) so `src/utils/tutorRealtime.js` continues working if `?tutorRealtime=openai` A/B mode is used.

---

## 5. File-by-File Implementation Checklist

### Phase 1 — Shared Voices & Character Definitions
- [ ] `src/utils/geminiLiveVoices.js`: Register `YORUICHI_GEMINI_LIVE_VOICE = "ja-jp-storyteller-3"` in `LIBRARY_VOICE_BY_KEY`, export character voice constants/definitions (`Sheilfer`, `Yoruichi`, `Jiraiya`, `Neko`, `Yachiru`) with `{ voice, classicVoice, personality }`, and add a helper `resolveGeminiTTSVoice({ voice, characterId, targetLang, progress })`.
- [ ] `src/features/stories/storyCharacters.js`: Update `RPG_STORY_CHARACTERS`, `DEFAULT_STORY_VOICE`, and `getStoryCharacterVoice(name, user, targetLang)` to use the Gemini Live character voices and the user's tutor voice for `"You"`.
- [ ] `src/utils/tts.js`: Point `CHARACTER_VOICES`, `getCharacterVoice()`, and `getCharacterPersonality()` at the shared Gemini Live character definitions.

### Phase 2 — Gemini Live TTS Playback & Caching
- [ ] `src/utils/geminiLiveBridge.js`: Export a clean helper (or extend `connectLiveSession` / `schedulePcmAudio` / `encodeCapturedLiveAudio` exports) for one-shot streaming TTS with `systemInstruction` and immediate socket close on `turnComplete`.
- [ ] `src/utils/tts.js`:
  - Implement `getGeminiLiveTTSPlayer()` matching the full `getTTSPlayer()` return contract (`audio`, `audioUrl`, `ready`, `playbackStarted`, `completion`, `responseComplete`, `finalize`, `done`, `cleanup`).
  - Unlock a shared `AudioContext` inside `primeTTSAudio()` / gesture listeners while keeping `ensureTalkAudioSession()` (`play-and-talk`) for iOS mic compatibility.
  - Update `getCacheKey`, `isCached`, `prefetchTTS`, `prefetchTTSAudio`, `playCachedTTS`, and `getPreferredTTSVoice` to resolve the user's Gemini tutor voice (from `useUserStore` + `langTag`) and use `gemini-live-v1` (with SHA-256 key hashing when needed).
  - Add duration/silence guard before `addToCache()` / R2 `PUT`.
  - Remove background `warmRealtimeTTS()` auto-warming hooks.
- [ ] `cloudflare-tts-proxy/src/index.js`: Increase `MAX_AUDIO_BYTES` from `512 * 1024` to `2 * 1024 * 1024` (keep 512 KB check on `isVillageDialogue` if desired).

### Phase 3 — Call Site Cleanups
- [ ] `src/components/Stories.jsx`: Replace OpenAI `MALE_CHARACTER_VOICES` / `FEMALE_CHARACTER_VOICES` / `STORY_NARRATOR_VOICE` with Gemini Live voices; pass `targetLang` to `getStoryCharacterVoice()`.
- [ ] `src/features/stories/StoryComprehension.jsx`: Pass `targetLang` to `getStoryCharacterVoice(turn.speaker, user, targetLang)`.
- [ ] `src/components/RPGGame/index.jsx`: Pass `targetLang` when falling back to user voice (NPCs with `characterId` automatically pick up Sheilfer / Yoruichi / Jiraiya / Neko / Yachiru).
- [ ] `src/components/VoicePreferenceField.jsx`: Remove `warmRealtimeTTS()` calls.
- [ ] Verify remaining callers (`Vocabulary.jsx`, `GrammarBook.jsx`, `FlashcardPractice.jsx`, `LessonFlashcard.jsx`, `AlphabetBootcamp.jsx`, `History.jsx`, `NotesDrawer.jsx`, `DelightQuestionLab.jsx`, `HelpChatFab.jsx`, `ProficiencyTest.jsx`, `Tutor.jsx`, `Conversations.jsx`, `RealTimeTest.jsx`) work automatically via `getTTSPlayer()`'s default tutor-voice resolution and `langTag`.

### Phase 4 — Tests & Verification
- [ ] Update `src/features/stories/storyCharacters.test.js` for the new Gemini Live character voice IDs and `"You"` tutor-voice resolution.
- [ ] Update `src/utils/tts.test.js` for Gemini Live WebSocket streaming, cache hits/misses, fallback model key isolation, duration/silence cache rejection, character voice resolution, user tutor-voice resolution, and absence of idle pre-warming.
- [ ] Update `cloudflare-tts-proxy/test/worker.test.js` for the updated `MAX_AUDIO_BYTES` limit.
- [ ] Run automated checks:
  - `npm run tts:test`
  - `npm test`
  - `npm run build`
- [ ] Manual QA:
  - **Standard buttons** (Vocab, Flashcards, Grammar, Alphabet, Notes, Help Chat): confirm voice matches chosen Tutor voice in Settings and updates when switching practice language or tutor voice.
  - **Character cast** (RPG + Stories): confirm Sheilfer (Spanish male), Yoruichi (Japanese female), Jiraiya (Japanese male), and Neko (Portuguese female) each speak with their assigned voice and personality.
  - **Stories pause/resume & cancellation:** confirm `storyAudio.js` pause/resume and rapid skip/stop work cleanly on both live streams and cached replays.
  - **Mobile Safari (iOS):** confirm first tap plays audio reliably and does not break mic capture when switching to Tutor / Conversations / speech exercises.
  - **Network tab:** confirm zero OpenAI Realtime requests from TTS, zero idle background WebSockets while browsing, and R2/IndexedDB cache hits on replay.

---

## Open Decisions
1. **Keep a temporary `VITE_TTS_PROVIDER=openai` fallback flag** during rollout, or cut straight over to Gemini Live and delete `realtimeTTSConnection.js` in the same pass?
