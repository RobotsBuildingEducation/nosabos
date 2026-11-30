# Hands-Free ("Voice-Only") Mode — Product & Architecture Plan

## Vision & Mental Model

Enable learners to experience Nosabos in two equally first-class modalities:

- **Tactile UX (existing default):** Tap, drag, type, and read on screen.
- **AFK / Voice-Only UX (new):** One tap to start, then run an entire study session eyes-free and hands-free (while cooking, walking, commuting, or resting eyes) hosted by a live AI voice tutor — while the visual UI stays 100% synchronized in real time as a reactive mirror.

Crucially, Voice-Only Mode is **not** a screen reader that mechanically reads buttons aloud. Every exercise is **hosted like a live tutor / audio game** (chunked for audio working memory, automated submit/advance, interruptible for explanations or slower repetition), while still honoring the user's ability to glance down or tap any control at any time without breaking sync.

### Architectural Principle: Voice-as-Conductor, Screens-as-State-Machines

Today, live voice lives inside [Tutor.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/Tutor.jsx), while [App.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/App.jsx) coordinates Today's Focus (`plateSessionActive`, `navigateToPlateCourse`, `FocusFlowBar`, `FocusTransitionOverlay`) and each mode manages its own buttons and submission handlers.

In Voice-Only Mode, we lift the live voice session **above** individual mode screens into a persistent **`VoiceSessionConductor`** backed by the existing Gemini Live bridge ([geminiLiveBridge.js](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/utils/geminiLiveBridge.js)), which already supports `tools`, `toolCall` / `toolCallCancellation`, input/output transcriptions, VAD, echo cancellation, and rolling session resets.

```text
┌──────────────────────────────────────────────────────────────────────┐
│                      VoiceSessionConductor                           │
│  • Owns persistent Gemini Live session + AudioContext + WakeLock     │
│  • Receives compact state snapshots from active screen               │
│  • Dispatches structured tool calls back into active screen / App    │
│  • Manages single-audio-owner discipline & rolling session resets    │
└───────────────────────────────▲──────────────────────────────────────┘
                                │ registers VoiceAdapter
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
 DailyPlateHome /        FlashcardPractice /     Skill-Tree Lessons /
 FocusTransitionOverlay  Tutor / Conversations   Delight Variants / Phonics
 (UI mirrors state & accepts hybrid taps at any time)
```

---

## Activation & Entry UX

### Entry Point: `DailyPlateHome` Toggle
Place a lightweight **"Voice-only mode"** checkbox/toggle directly alongside the primary **`Start tasks` / `Continue practice`** CTA in [DailyPlateHome.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/DailyPlateHome.jsx):

- **Single User Gesture Unlock:** Checking **Voice-only mode** and tapping **Start tasks** acts as the required browser/iOS user gesture to:
  1. Unlock and warm up `AudioContext` + microphone permissions.
  2. Request Screen Wake Lock (`navigator.wakeLock.request("screen")`) so mobile devices don't sleep mid-session.
  3. Open the `VoiceSessionConductor` Live session.
- **Persistent Session Indicator:** While Voice-Only Mode is active, [FocusFlowBar.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/FocusFlowBar.jsx) shows a compact live voice status pill (Listening / Speaking / Paused + quick tap-to-pause or switch back to tactile mode).
- **Graceful Fallback:** If mic permission is denied, offline, or the Live connection fails to open, show a concise non-blocking notice and let the user continue Today's Focus in standard tactile mode seamlessly.

---

# Phase 1: Daily Focus Starter Flow

**Goal:** Deliver a complete, genuinely enjoyable, end-to-end hands-free Today's Focus session — from tapping `Start tasks` on `DailyPlateHome` through every course elected onto the Daily Plate (`review`, `learn`, `speak`, `conversation`, `phonics`, `repair`, `goal`), including transitions (`FocusTransitionOverlay`) and the daily completion finale.

## 1.1 Core Infrastructure

### A. `VoiceSessionConductor` (New Hook / Store + Controller)
Mounted at the `App.jsx` level so it survives `pathMode` and `viewMode` transitions without dropping audio or asking the user to tap again.

Responsibilities:
- **Session Lifecycle:** Opens `createGeminiLiveRealtimeBridge` with session-level system instructions (target language, support language, learner CEFR level, companion persona, AFK pacing rules) and the global tool declarations.
- **Active Adapter Registry:** Holds a ref to the currently mounted screen's `VoiceAdapter`. Whenever the active screen or current item changes, the conductor injects a lightweight structured state update into the Live session so the model always knows *what is on screen right now* and *what actions are legal*.
- **Hybrid Sync:** If the user taps a button on screen (e.g., taps Skip or grades a card manually), the adapter notifies the conductor so the tutor smoothly acknowledges/moves to the new item instead of talking about the old one.
- **Audio Ownership & Earcons:**
  - In Voice-Only Mode, **the Live tutor is the single audio owner** for reading prompts — external auto-play TTS in flashcards/questions is suppressed to prevent echo loops where the mic captures app TTS.
  - When a drill specifically requires a pristine pre-recorded/reference clip (e.g., `Listen for the Difference` minimal pairs or `Phonics` reference audio), the conductor **hard-mutes Live mic input** for the duration of the clip, then unmutes immediately after playback ends.
  - Subtle non-verbal **earcons** (reusing `selectSound` + a gentle soft "listening / your turn" chime and course-complete chime) reduce verbal clutter so the tutor doesn't have to say *"your turn"* or *"moving on"* robotically.
- **Rolling Session Resets & Cost Control:**
  - [geminiLiveBridge.js](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/utils/geminiLiveBridge.js#L75-L84) already caps audio-context compounding via `SESSION_RESPONSE_LIMIT = 4`.
  - A full hands-free Daily Focus flow may span 25–45 turns. The conductor will perform **silent rolling reconnects at natural boundaries** (between courses on `FocusTransitionOverlay`, or every ~4–6 items inside long courses), re-hydrating the fresh session with a compact ~150-token JSON summary (remaining courses, current item index, recent misses for continuity, current active item).

### B. Standardized `VoiceAdapter` Contract
Because Nosabos's question surfaces already share a uniform interaction lifecycle ([QUESTION_VARIANT_DESIGN.md](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/QUESTION_VARIANT_DESIGN.md): **Prompt → Hint [Assistant Rail] → Submit / Skip → FeedbackRail [Correct/Wrong + Explain + Bookmark + Next]**), every mode registers the same minimal interface:

```ts
type VoiceAdapter = {
  id: string; // e.g. "flashcards", "lesson:mc", "delight:three_clue_mystery"
  courseKind: "home" | "transition" | "review" | "learn" | "speak" | "conversation" | "phonics" | "repair" | "goal";
  hostingStyle: string; // Tells the Live model HOW to host this item aloud
  snapshot: Record<string, unknown>; // Minimal structured data for the current item
  allowedTools: string[]; // Subset of global tools valid right now
  handlers: {
    startFlow?: () => Promise<void> | void;
    submitAnswer?: (payload: { answer?: string; choiceIndex?: number; pairMatch?: { left: string; right: string }; category?: string }) => Promise<ToolResult>;
    reveal?: () => Promise<ToolResult>;
    gradeCard?: (rating: "again" | "hard" | "good" | "easy") => Promise<ToolResult>;
    requestHint?: () => Promise<ToolResult>; // Triggers blue Assistant rail
    requestExplanation?: () => Promise<ToolResult>; // Triggers FeedbackRail explanation
    bookmarkNote?: () => Promise<ToolResult>; // Triggers RiBookmarkLine save
    playReferenceClip?: () => Promise<ToolResult>; // Mutes mic -> plays audio -> unmutes
    skipItem?: () => Promise<ToolResult>;
    nextItem?: () => Promise<ToolResult>;
    advanceCourse?: () => Promise<ToolResult>;
  };
};
```

### C. Global Tool Declarations (Passed to Gemini Live)
Keep the toolset small, predictable, and deterministic — tool responses always return the authoritative app evaluation (`{ correct, xpEarned, feedback, nextSnapshot }`) so **the app remains the source of truth for scoring, XP, SRS scheduling, and progression**:

| Tool Name | Purpose |
|---|---|
| `start_daily_focus` | Starts Today's Focus from `DailyPlateHome` |
| `submit_answer` | Submits spoken answer / option index / pair match / category into the active exercise |
| `reveal_answer` | Flips flashcard or reveals next clue (e.g., `Three-Clue Mystery`) |
| `grade_flashcard` | Records SRS grade (`again`, `good`, `easy`) for current flashcard and advances |
| `request_hint` | Opens/fetches the concise Assistant clue (≤60 words) for the current question |
| `request_explanation` | Triggers the on-demand `FeedbackRail` explanation after a miss (or on request) |
| `bookmark_current_item` | Saves the current phrase/rule to the learner's notebook |
| `play_reference_audio` | Plays native/minimal-pair reference clip with mic gated |
| `next_item` | Advances past `FeedbackRail` to the next question/card |
| `skip_item` | Skips current question (when allowed; disallowed in final quizzes) |
| `advance_to_next_course` | Dismisses `FocusTransitionOverlay` and launches the next Daily Plate course |
| `pause_or_end_voice_mode` | Pauses listening ("pause") or exits Voice-Only Mode cleanly ("stop voice mode") |

---

## 1.2 Universal Voice Verbs (Always Available)

Across every screen in Phase 1, learners can naturally say:
- **"Repeat"** / **"Say that slower"** → Tutor repeats the current prompt cleanly/slower without penalizing progress.
- **"Hint"** / **"Give me a clue"** → Calls `request_hint` (opens blue Assistant rail + speaks clue).
- **"Explain my answer"** / **"Why?"** → Calls `request_explanation` (triggers `FeedbackRail` explanation).
- **"Save that"** / **"Bookmark this"** → Calls `bookmark_current_item`.
- **"Skip"** / **"Next"** → Calls `skip_item` / `next_item`.
- **"Pause"** → Mutes mic & pauses session until user taps resume (or says wake-resume if on soft pause).
- **"Stop voice mode"** → Exits AFK mode and leaves the user on the current visual screen in tactile mode.

---

## 1.3 Mode-by-Mode AFK UX Specification (Phase 1)

### 1. Daily Plate Home & Transitions
- **`DailyPlateHome` ([DailyPlateHome.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/DailyPlateHome.jsx)):**
  - Upon clicking `Start tasks` with Voice-Only Mode checked, the conductor opens and immediately launches the first course (or briefly previews today's lineup: *"Today we have 5 flashcards, a quick lesson on greetings, and a short chat. Starting with flashcards — ready?"*).
- **`FocusTransitionOverlay` ([FocusTransitionOverlay.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/FocusTransitionOverlay.jsx)):**
  - Celebrates the completed course + earned XP aloud (*"Nice — flashcards done, plus 20 XP! Up next is your lesson on Ordering Coffee. Ready to jump in?"*).
  - User says *"ready"* / *"let's go"* → calls `advance_to_next_course()` → auto-navigates without tapping.
  - On the **golden finale** (all Daily Plate courses cleared), celebrates the `DAILY_PLATE_BONUS_XP` bonus and asks whether the user wants to wrap up or keep practicing.

### 2. Flashcards (`review` — [FlashcardPractice.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/FlashcardPractice.jsx))
- **Flow:** Tutor introduces card (*"Card 1 of 5: translate 'el desayuno'"*).
- **Correct attempt:** Tutor confirms concisely, flips card visually (`reveal_answer`), and calls `grade_flashcard("good")` (or `"easy"` if instant/confident) → smoothly presents Card 2.
- **Incorrect / unsure attempt:** Tutor calls `reveal_answer` so the visual card flips, gives the right answer concisely, and asks *"Want a quick breakdown, or ready for the next one?"* → grades `"again"` and advances on user cue.
- **Interruptibility:** User can ask *"use it in a sentence"* or *"why is it feminine?"* before moving on.

### 3. Skill-Tree Lessons (`learn` — [Vocabulary.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/Vocabulary.jsx), [GrammarBook.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/GrammarBook.jsx), [DelightQuestionLab.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/DelightQuestionLab.jsx))

#### Core Lesson Modes
| Mode | Tactile Mechanism | AFK Voice UX Hosting Pattern |
|---|---|---|
| `mc` / `ma` | Tap 1 or multiple option buttons → Submit | Tutor reads stem + short options (`A / B / C` or `1 / 2 / 3`). User can say the letter/number **or** speak the target phrase directly. Auto-selects + submits. |
| `fill` | Type missing word → Submit | Tutor reads sentence with a verbal pause/cue for the blank. User speaks the missing word (or full sentence). Auto-fills + submits. |
| `translate` | Tap word-bank tiles in order → Submit | **Never read the full word bank upfront.** Ask for spoken translation directly (*"How do you say…?"*). Map spoken utterance onto word-bank/evaluator and submit. Only read 2–3 bank words if user asks for a hint. |
| `match` | Tap pairs across 2 columns | **Lightning Round:** Convert grid into 1-by-1 micro-turns (*"4 quick matches — what goes with 'el pan'?"*). Offer 2–3 remaining right-column options only if the learner hesitates. UI visually snaps each matched pair live. |
| `speak` / `repeat` | Hold mic & speak target phrase | Pure call-and-response — tutor models phrase, user repeats, auto-evaluates and advances. |
| `flashcard` | Flip & mark | Same flow as `FlashcardPractice`. |

#### The 9 Delight Question Variants
| Variant | AFK Voice UX Hosting Pattern |
|---|---|
| **1. Sentence Detective** | Tutor reads the buggy sentence clearly at measured pace → *"Which word sounded off, and how would you fix it?"* Accepts 1-step or 2-step answers. |
| **2. Dialogue Fork** | Tutor voices Speaker A in character → offers 2–3 natural responses (or lets user improvise) → user speaks their reply. |
| **3. Sentence Shapeshifter** | Tutor reads base sentence + constraint (*"Put 'Yo como pan' into the past tense"*) → user speaks transformed sentence. |
| **4. Word Neighborhoods** | **Lightning Round:** Announce categories first (*"We're sorting into Kitchen vs. Outdoors"*), then fire one word at a time (*"'la cuchara'?"*). UI drops each chip into its bucket live. |
| **5. Morphology Forge** | Tutor states root + grammatical target (*"Take 'habl-' and give me 'we' in the past"*) → user speaks *"hablamos"*; UI snaps prefix/suffix pieces together. |
| **6. Three-Clue Mystery** | **Radio Trivia:** Deliver Clue 1 → pause for guess. On miss or *"next clue"*, call `reveal_answer` to unlock Clue 2 (then Clue 3), matching dynamic XP (+10 / +7 / +4). |
| **7. Listen for the Difference** | Tutor triggers `play_reference_audio` (mic gated) or speaks minimal pair → *"Did you hear 'pero' or 'perro'?"* |
| **8. Three-Word Challenge** | Tutor reads the 3 anchor words → user speaks an original sentence containing all three → auto-submits to evaluator. |
| **9. Natural or Weird?** | Tutor delivers the expression → *"Natural or weird?"* → if weird, *"How would you fix it?"* |

> **Design Note for Reading/Listening Prompts:** Whenever a lesson item presents a short reading sentence before a question, the tutor reads it aloud and can optionally prompt a quick *"repeat after me"* beat when reinforcing pronunciation or comprehension.

### 4. Tutor (`speak` — [Tutor.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/Tutor.jsx)) & Conversations (`conversation` — [Conversations.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/Conversations.jsx))
- **Zero Re-Tap Handoff:** In tactile mode, `FocusFlowBar` hints *"Tap the orb when you're ready to speak"*. In Voice-Only Mode, **the session is already live**:
  - Either `Tutor.jsx` / `Conversations.jsx` **borrows the active `VoiceSessionConductor` bridge** (swapping system prompt / persona cleanly at the course boundary), **or** the conductor hands off cleanly to `Tutor`'s existing Live bridge with auto-connect enabled (since `AudioContext` + mic are already unlocked from the initial `Start tasks` tap).
  - When `speak` or `conversation` completes its turn/lesson goal and dispatches `plate:courseReward`, control returns seamlessly to `VoiceSessionConductor` on `FocusTransitionOverlay`.

### 5. Phonics (`phonics` — [AlphabetBootcamp.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/AlphabetBootcamp.jsx))
- Call-and-response sound coaching: play reference pronunciation via `play_reference_audio` (mic gated) → explain articulation cue in support language → prompt user to repeat → evaluate and advance through the 3 phonics cards.

### 6. Repair (`repair`) & Goal (`goal`) Courses
- Because `navigateToPlateCourse` in [App.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/App.jsx#L9970-L10087) already routes `repair` and `goal` into `tutor`, `phonics`, `lesson`, or `flashcards`, they **inherit Voice-Only Mode automatically** once those four surfaces implement `VoiceAdapter`, with the conductor announcing the extra context (*"Quick warm-up on a tricky spot from yesterday..."*).

---

## 1.4 Recommended Phase 1 Build Order (Vertical Slices)

Build and field-test incrementally instead of wiring all surfaces at once:

1. **Slice 1A — Vertical Proof of Feel (`DailyPlateHome` → `FlashcardPractice` → `FocusTransitionOverlay`)**
   - Add the **Voice-only mode** checkbox next to `Start tasks` on `DailyPlateHome`.
   - Build `VoiceSessionConductor` + `useVoiceAdapter` + rolling-reset manager on top of `geminiLiveBridge.js`.
   - Implement `VoiceAdapter` for `DailyPlateHome`, `FlashcardPractice`, and `FocusTransitionOverlay`.
   - **Exit criteria:** Can complete a full 5-card flashcard course + ask "explain that" + advance past the transition overlay completely eyes-free.
2. **Slice 1B — Skill-Tree Lessons (`learn`)**
   - Implement `VoiceAdapter` across `Vocabulary.jsx` / `GrammarBook.jsx` core modes (`mc`, `ma`, `fill`, `translate`, `match`, `speak`, `repeat`).
   - Add adapters for all 9 `DelightQuestionLab.jsx` variants using the audio hosting patterns above.
   - Wire universal voice verbs (`hint` → Assistant rail, `explain` → FeedbackRail, `bookmark` → Notebook).
3. **Slice 1C — Live-Voice Course Handoffs (`speak`, `conversation`, `phonics`)**
   - Eliminate the manual "Tap the orb" friction when entering `Tutor`, `Conversations`, or `AlphabetBootcamp` from Voice-Only Focus Flow.
   - Verify end-to-end multi-course Daily Plate completion (`repair`/`goal` → `speak` → `learn` → `review` → `conversation` → `phonics` → golden finale).

---

## 1.5 Phase 1 Testing & Telemetry Checklist (Inputs for Phase 2)

Before expanding app-wide, test Phase 1 in real AFK conditions (walking with earbuds, phone on counter while cooking, Bluetooth car audio) and capture answers to:
- **Latency & Turn-Taking:** How snappy is submit → `FeedbackRail` → next item? Does VAD cut off learners who pause mid-sentence while thinking in a second language? (We may need a configurable "thinking pause" window for beginners.)
- **Bilingual ASR / Grading Accuracy:** Does Gemini Live over-correct learner pronunciation errors when transcribing target-language guesses, or mis-hear short option letters (`A`/`B`/`C`)?
- **Audio Clashes:** Are there any remaining echo/feedback leaks on speakerphone vs. earbuds when playing earcons or reference clips?
- **Rolling-Reset Seam Quality:** Are silent session resets between courses/cards truly invisible to the learner, and what is the measured USD cost per completed Daily Plate (using `geminiLiveBridge.js`'s built-in `recordUsageMetadata` logger)?
- **Cognitive Load:** Which question types felt *better* in voice than tactile, and which ones felt tiring or needed shorter prompts?

---

# Phase 2: App-Wide Integration *(Implemented)*

> **Status:** Implemented across the full app. Learners can enter Voice-Only Mode from any screen via `GlobalVoiceControlBar`, roam hands-free across all modes, check daily progress, review saved notes, and seamlessly transition between Voice-Only Mode (Smart Barge-In) and turn-based native voice rooms (`Tutor`, `Conversations`, `RealTimeTest`, `ProficiencyTest`).

## 2.1 Implemented App-Wide Surfaces
- **Global Voice Control & Entry ([GlobalVoiceControlBar.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/GlobalVoiceControlBar.jsx)):** Persistent floating Voice-Only status bar (automatically defers to `FocusFlowBar` when Today's Focus is active) plus a one-tap `"Voice mode"` quick-start pill on every screen (including standalone `/citizenship`).
- **Global Navigation & Account Tools ([handsFreeVoice.js](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/utils/handsFreeVoice.js), [useHandsFreeVoiceStore.js](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/hooks/useHandsFreeVoiceStore.js), [App.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/App.jsx)):**
  - `navigate_app` (`home`, `start_daily_focus`, `lessons`, `next_lesson`, `flashcards`, `tutor`, `conversations`, `phonics`, `vocabulary`, `grammar`, `reading`, `stories`, `chat`, `game`, `notes`, `proficiency`, `citizenship`, `back`) with multilingual alias resolution via `resolveVoiceDestination`.
  - `get_progress_summary` (today's XP, daily goal, CEFR level, companion name, Focus progress).
  - `list_saved_notes` (reads back recent saved study notes for the active language).
  - Voice-Only Mode persists after ending a Today's Focus plate session so learners can continue roaming hands-free until they explicitly exit.
- **Native Turn-Based Voice Handoffs:**
  - [Tutor.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/Tutor.jsx) & [Conversations.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/Conversations.jsx): Auto-start whenever Voice-Only Mode is active and the tab is visible (`isActive`), regardless of whether inside Today's Focus.
  - [RealTimeTest.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/RealTimeTest.jsx) (Lesson Chat) & [ProficiencyTest.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/ProficiencyTest.jsx): Yield the conductor mic cleanly on mount, auto-start their turn-based voice sessions (`allowBargeIn: false`), and resume the conductor on unmount.
- **RPG Game ([RPGGame/index.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/RPGGame/index.jsx)):** Voice-hosted scenario selection, overworld objective launches, NPC dialogue choices, and spoken quest replies (using the same RPG speech evaluator), with NPC auto-TTS suppressed during Voice-Only Mode so voices never overlap.
- **Skill Tree & Flashcard Browser ([SkillTree.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/SkillTree.jsx), [FlashcardSkillTree.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/FlashcardSkillTree.jsx)):** Hands-free lesson map announcements & lesson launches by confirmation or name, plus due/new flashcard summaries & one-command deck launch.
- **Citizenship Guide ([CitizenshipGuide.jsx](file:///Users/sheilferzepeda/Desktop/nosabos-x/nosabos/nosabos/src/components/CitizenshipGuide.jsx)):** Full voice interview adapter across `intro`, `primer`, `question` (options & freeform), `checkpoint`, and `results`, plus standalone `<GlobalVoiceControlBar />`.

## 2.2 Field-Testing & Tuning Backlog
- [ ] **VAD & Learner Pause Tuning:** Document ideal silence/hold thresholds for A1/A2 learners vs. B1+ learners.
- [ ] **Cost & Rate-Limit Model:** Establish average cost per 10-minute AFK session and how Voice-Only Mode interacts with subscription tiers / usage budgets.
- [ ] **Non-Latin Script Handling:** Document learnings for Japanese, Chinese, Arabic, Russian, and Hindi (e.g., when to lean on phonics/spoken meaning vs. visual character drills).
- [ ] **PWA / Mobile Background & Bluetooth UX:** Findings from iOS Safari, Android Chrome, AirPods/earbuds, and Screen Wake Lock behavior.
- [ ] **Mode-Specific Polish:** Capture any question variants whose audio hosting prompts need tightening based on real transcripts.
