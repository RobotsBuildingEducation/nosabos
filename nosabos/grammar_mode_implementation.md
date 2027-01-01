# Grammar mode: implementation plan

Started 2026-12-31. Spanish is written: 234 patterns and 936 sentences across seven levels, with names, reasons, hints and meanings written by hand in all ten app languages.

**It is on for learners.** Every language with a deck has Grammar, on the live site too: Spanish and the eleven languages below. `hasGrammarDeck` in `src/data/grammar/constants.js` decides it, and the menu, daily focus, goals, repairs and voice all follow it. To hide a language again, take it out there.

## Decks for the other targets

English, Brazilian Portuguese, Italian, French, German, Dutch, Japanese, Russian, Greek, Polish and Irish each have 992 draft exercises across 104 patterns. Each exercise has its own review schedule. The original 56 patterns supply 224 exercises and 48 sentence-building patterns supply 768 more. All ten support languages have hints, explanations and sentence meanings. Same-language practice omits the meaning. No native speaker has reviewed the examples, distractors, translations or level assignments yet. Nahuatl and Yucatec Maya await community-authored material, following the target curriculum policy.

Preview Japanese with Arabic support at `/tests/browser/grammar-cards.html?target=ja&lang=ar&level=Pre-A1&card=here`. Run `node --test src/data/grammar/*.test.js` to check the decks.

- [orderSyllabus.js](src/data/grammar/orderSyllabus.js) maps the sentence-building patterns to levels. [Each language](src/data/grammar/order/) supplies 16 aligned terms or clauses per list. Slashes delimit the three movable units in a frame. The loader preserves the original spaces and punctuation in the answer.
- [parallel.js](src/data/grammar/parallel.js) maps situations to threads and default rules. [Each language file](src/data/grammar/parallel/) supplies its own sentences and can override rules. Spanish in that directory supplies meanings only. Spanish practice still uses the original Spanish deck.
- A tilde inserts a word from a list. The first word is the swap prompt and the next four are the answers. A list keyed by card slug can supply a different case or inflection. For examples with different subjects or stems, supply an array of four marked sentences.
- Use `[cue>form]` for a transformation, `[right/wrong]` for a choice and `[connector]` to join ideas. A plain frame supplies a sample response. The learner sees a situation from `conversation.js`. Keep slugs and example order stable across languages because saved progress and translations depend on them.

## Not checked yet

- A native Spanish speaker checks the deck. The other nine app languages have not been checked by native speakers either.
- A round with a real microphone.
- A signed-in round, to see progress saved and brought back.

To try it, run `npm run dev:ui` and open Grammar in the app. For a page with temporary progress, open `/tests/browser/grammar-cards.html` on that server. Add `?level=A1&lang=ar&theme=dark` for another level, app language or theme, `&card=present-ar&sentence=3` to open one card, and `&focus` for the daily exercise.

| What | Where |
|---|---|
| The patterns and sentences | `src/data/grammar/es/{level}.js`, written with the helpers in `cards.js` |
| Names, reasons and meanings | `src/data/grammar/es/text/{level}.{app language}.js` |
| First hints | `src/data/grammar/es/text/hints.{app language}.js` |
| Labels on the screens | `src/data/grammar/copy.js` |
| Checking answers | `src/utils/grammarGrading.js` |
| Order, collecting and XP | `src/utils/grammarReview.js` |

## Start here if you are building this

**Grammar has its own screens, decks and saved progress.** `GrammarDeck.jsx` and `GrammarPractice.jsx` share the reusable parts listed below with Vocabulary. Keep grammar logic out of `FlashcardSkillTree.jsx` and `FlashcardPractice.jsx`. Vocabulary keeps the existing appearance and behavior of Cards.

Only these things differ:

| | Flashcards | Grammar |
|---|---|---|
| Cards | One shared list of words for every language | A written deck per language |
| Front of the card | A word to translate | A sentence to change, join or choose |
| Help | Shows the answer | Optional coaching and a separate reveal control |
| Checking | AI checks the meaning | Saved answers first, then AI checks the pattern |
| Collected | When the review schedule marks it done | After a correct answer without revealing the solution |
| Daily number | Four to six | Always three |

Before writing code:

1. Read this whole file, then the Spanish list in [GRAMMAR_CARDS_PLAN.md](GRAMMAR_CARDS_PLAN.md).
2. Read `FlashcardSkillTree.jsx`, `FlashcardPractice.jsx` and `persistFlashcardReview` in `App.jsx`. They are the model to follow.
3. Use Phonics as the example for the daily focus and the secret key reminder. It is already wired into both.
4. Follow the [Build order](#build-order).

House rules:

- Every new piece of text needs all ten app languages. A test checks the labels.
- Flat colors only. No gradients, and no colored stripe on the left of cards.
- Leaving a mode closes it completely, with the microphone off.
- Speaking uses the same `useSpeechPractice` hook as Flashcards. Do not open the microphone any other way.
- Do not commit, push or deploy unless asked. Other work is often open in the same folder, so touch only what this needs.

## In short

- **Grammar** becomes its own mode, built like Flashcards: its own deck for each practice language, seven levels, and spaced reviews.
- **Cards** is renamed **Vocabulary**, so the menu says what each mode trains.
- One card is one exercise. Patterns connect related cards for hints, prerequisites and memory.
- Eight threads run through all seven levels, and each level prepares the next.
- Spanish comes first, with 234 patterns. The full list is in [GRAMMAR_CARDS_PLAN.md](GRAMMAR_CARDS_PLAN.md).
- Reviews, memory, repairs, goals and the daily focus all have a plan below.
- It is a frontend-only change. The database rules already allow the new progress, and no backend code reads flashcards or the daily focus.

## Where each part stands

**Agreed**

| Topic | Decision |
|---|---|
| Where it lives | Its own mode, not a switch inside Flashcards |
| Names | Cards becomes Vocabulary. The new mode is Grammar. |
| How it works | Like Flashcards: a deck per language, seven levels, spaced reviews |
| The card | Its own look, answers and hints, different from vocabulary |
| Number of cards | No fixed number. The map decides it. |
| Levels | Every level covers all eight threads. No level is "the past tense level". |
| Daily focus | Grammar is its own task |
| Secret key reminder | Finishing Grammar counts as a first task, even on days when it is not in the daily focus |

**Not confirmed yet. Build these as written unless told otherwise.**

| Topic | Proposal | Section |
|---|---|---|
| Card kinds and hints | Meet, Build, Mix, Choose, with on-demand guidance | [The card](#the-card) |
| Reviews | One schedule per exercise. Correct unrevealed answers collect cards. | [Reviews](#reviews) |
| Memory and repair | Grammar mistakes bring back the matching card | [Memory and repair](#memory-and-repair) |
| Goals | A goal picks from the written cards. AI never writes new ones. | [Goals](#goals) |
| Daily focus size | Three cards, every day | [Daily focus](#daily-focus) |
| Other languages | One map per language, starting with those closest to Spanish | [Other languages](#other-languages) |

## The content

### The eight threads

1. Actions and time
2. People and things
3. Describing and comparing
4. Asking and saying no
5. Wanting, needing, advising
6. Joining ideas
7. Maybe and what if
8. Tone and politeness

The threads are the same for every language. The patterns inside them are not.

| | Pre-A1 | A1 | A2 | B1 | B2 | C1 | C2 | All |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Spanish patterns | 20 | 34 | 42 | 45 | 42 | 32 | 19 | 234 |
| Spanish cards | 80 | 136 | 168 | 180 | 168 | 128 | 76 | 936 |
| Cards per other draft target | 96 | 160 | 192 | 192 | 160 | 112 | 80 | 992 |

### What earns a card

1. The pattern works with lots of different words. A fixed phrase belongs in Vocabulary.
2. You can practice it by changing something in a sentence.
3. Getting it wrong changes the meaning or sounds clearly off.

Some patterns first appear as a ready-made phrase and are taught properly at a later level. Those early phrases are the only exception to rule 1. Spanish has 25 of them.

### How much writing this is

Each Spanish pattern supplies four exercise cards. Each card inherits a localized title, hint and explanation. The sentence has its own translation and accepted answers.

## The card

### Four kinds

| Kind | What the learner does | Example | How it is checked |
|---|---|---|---|
| Meet | Responds to a question or situation in their own words | ¿De dónde eres? | Speak or type |
| Build | Changes one thing and fixes what it affects | Yo como → Nosotros **comemos** | Speak or type |
| Mix | Joins two ideas into one sentence | Llego a casa + ceno → **Cuando** llego a casa, ceno | Speak or type |
| Choose | Reads a short scene and picks what fits | **Dormía** or dormí cuando sonó el teléfono | Tap, no AI needed |

### Guidance

The deck exposes one new exercise at a time. Future cards are gray and locked. Tiles show the thread and task. The regular deck launches from the tile. Focused practice can resume with its own button.

The front shows the instruction and prompt. It withholds the translation, rule and sample answer. The assistant icon opens a reference answer and concrete explanation beneath the visible question. AnimatedEllipsis shows loading. Assistance records an assisted Companion Memory entry and brings the exact exercise’s review forward. It does not submit an answer or open ratings. Subsequent submissions retain the assisted flag and earn no unassisted collection credit or XP. The card omits proficiency labels, position numbers, optional ideas and collection marks.

### The answer side

- The full sentence, with only the changed part highlighted
- Explain my answer combines the rule and grading feedback with the learner’s response on request
- What the app heard or what they typed
- Listen, Explain my answer, Save to notes and the rating buttons, as in Flashcards

### Collecting a card

A card is **collected** when the learner answers correctly without showing the answer. Hints are allowed. The review schedule is separate and is described under [Reviews](#reviews).

### Checking answers

Flashcards tells the AI to "ignore minor grammatical errors", which is the opposite of what Grammar needs. Grammar gets its own rules:

1. Compare the answer with the accepted answers saved on the card. A match is right immediately, with no AI call.
2. For other responses, the AI checks the entire response, including articles and agreement. Open prompts accept different details. A valid alternative is displayed and played back as submitted. A correction should preserve the learner’s meaning.
3. Missing accents are fine unless the accent is the point, as in "hablo" and "habló".
4. If the AI gives no clear verdict, the learner can try again. Nothing is saved as wrong.

**Main risk:** speech recognition can quietly fix or mishear an ending. The card must show what it heard, and offer a retry or typing when that is wrong. Test this early, because it could decide how much Grammar relies on speaking.

## The build

App files are named here by function rather than line number, because `App.jsx` changes often.

### New files

| File | Purpose |
|---|---|
| `src/data/grammar/constants.js` | Threads, card kinds, and card totals per language and level |
| `src/data/grammar/loader.js` | Loads one language and level at a time |
| `src/data/grammar/es/a1.js` and so on | The cards |
| `src/data/grammar/grammar.test.js` | Checks the decks for gaps |
| `src/utils/grammarGrading.js` | Matching saved answers, plus the AI rules |
| `src/utils/grammarReview.js` | Orders exercises and determines collection credit |
| `src/components/GrammarDeck.jsx` | The deck screen |
| `src/components/GrammarPractice.jsx` | The card window |
| `tests/browser/grammar-cards.html` and `.jsx` | A test page for trying cards outside the app |

### Exercise identity

The loader turns each pattern into independently reviewable cards. The card ID is the existing sentence ID, such as `grammar:es:present-er-ir:1`. The parent `patternId` remains `grammar:es:present-er-ir`. Each card has one `sentence`. The short pattern label still connects mistakes in other modes to the deck.

The other kinds change only the sentence part:

- **Meet** asks for an original response. Its saved answer is an example.
- **Mix** has two short sentences and a joining word.
- **Choose** has a scene, two options and the right one. It also says why the other option is wrong.

Build also supports ordering phrase groups to form a sentence.

### What to share with Flashcards

`FlashcardSkillTree.jsx` and `FlashcardPractice.jsx` are about 1,900 and 2,400 lines, with goals, repairs and the daily focus mixed in. Copying them would create two versions to maintain.

- **Reuse as is:** the review scheduler (`flashcardReview.js`), speech input (`useSpeechPractice`), AI calls (`callResponses`), audio and notes.
- **Move to a shared file:** the card tile, deck section and stat box, so both deck screens look the same.
- **Write new:** the card front, hints, answer side and grading.

### Saving progress

- Each card is saved in a new collection: `users/{id}/languageGrammarCards/{language}_{cardId}`.
- It stores the usual review fields, the pattern ID and whether this exercise is collected. The first visit after upgrading converts old preview records once. Seen exercises start due, previously correct sentences retain credit and the old pattern record stays marked as converted.
- Level totals go in the existing `courseProgress` summary under a new `grammar` part.
- Existing accounts have no `grammar` part. Treat that as zero, so no account migration is needed.

Two things to avoid:

- **Do not save into `languageFlashcards`.** Vocabulary counts, achievements and level unlocks all read from it.
- **Do not start card IDs with a level**, such as `a1-`. Vocabulary uses that to count its own cards.

### Wiring the mode in

| Place | Change |
|---|---|
| `PATH_MODES` in `App.jsx` | Add Grammar, shown only for languages with a finished deck. Give it its own icon. |
| `validModes` in `App.jsx` | Add `grammar`. Send the learner home if their new language has no deck. |
| `PATH_MODES` and the mode content in `SkillTree.jsx` | Show `GrammarDeck` |
| Level choices in `SkillTree.jsx` | Today it is "lessons, otherwise flashcards". Give each mode its own level. |
| `isFullNavigationSkillTreeMode` | Add `grammar`, so the full bottom bar stays |
| `courseProgress.js` | Add `grammar` to the mode checks, empty summary, totals and merge. Totals must depend on the language. |
| Progress listener in `App.jsx` | Listen to the grammar collection only while the mode is open |
| Saved level | Add `activeGrammarLevels` per language, and set it when someone picks a level or takes the placement test |
| `useModalStore.js` | Open and close the grammar card window |

Leaving the mode closes it fully, with the microphone off, like every other mode.

A level opens when the learner was placed there or has finished the grammar level before it. This matches Flashcards.

**Saving a finished card**

Write `persistGrammarReview` beside `persistFlashcardReview`, with the same steps: award XP, save the card, update the level total and count it for the day. Leave out the vocabulary achievements call. Repair and goal cards do not touch the normal schedule, as in Flashcards.

**Daily focus and secret key reminder**

Each of these lists names the tasks by hand. Missing one breaks something quietly.

| Place | Add |
|---|---|
| `dailyPlate.js`: `QUEST_CANONICAL_ORDER` | `grammar`, right after `review` |
| `dailyPlate.js`: `DAILY_PLATE_TARGETS` | `grammar: 3` |
| `dailyPlate.js`: `DAILY_PLATE_ACTIVITY_FIELDS` | `grammar: "grammarDailyActivity"` |
| `dailyPlate.js`: `DAILY_PLATE_ALL_ACTIVITY_FIELDS` | `grammarDailyActivity` |
| `dailyPlate.js`: weights in `electDailyQuestCourses` | `grammar` in all three groups, starting at 1 |
| `userDataSchema.js`: `DAILY_ACTIVITY_FIELDS` | `grammarDailyActivity` |
| `dailyQuestState.js`: `QUEST_ACTIVITY_FIELDS` | `grammarDailyActivity` |
| `saveKeyPrompt.js`: `FINISHED_AT` | `grammarDailyActivity: () => 3` |
| `saveKeyPrompt.js`: `isSaveKeyScreen` | `pathMode === "grammar"` |
| `starterPassHistory.js`: `PAST_TASK_TARGETS` | `grammarDailyActivity: 3` |
| `learningIntelligenceModel.js`: `composeQuestKinds` | `grammar` in the allowed list, or the task is silently dropped |
| `focusFlow.js`: `resolveActiveFocusCourse`, `getFocusNextHint` | Grammar's screen and its "up next" text |
| `dailyPlateCopy.js` | Name and description in ten languages |
| `dailyPlateHeadline.js`: `getPlateTaskSummary` | A topic for the headline |
| `App.jsx`: `availableQuestKinds` | `grammar`, only when the language has a deck |
| `App.jsx`: `navigateToPlateCourse` | Open the Grammar mode |
| `App.jsx`: the voice "next task" code | Know that the Grammar mode is the `grammar` task |

Leave `DAILY_PLATE_KINDS` and `DAILY_PLATE_COURSE_ORDER` alone. They are the first day's set.

**Memory, repair and goals**

| Place | Change |
|---|---|
| `companionMemory.js` | Add `grammar` to `REPAIR_MODES`. Give the labeling step the card labels. Send matching mistakes to Grammar. |
| `App.jsx`: the repair mode list and step routing | Open Grammar for a `grammar` step |
| `srsMemoryBridgePure.js` | Keep Grammar mode answers out of vocabulary cards |
| New `src/utils/grammarMemoryBridge.js` | Finds the matching card and moves its review |
| `learningIntelligenceModel.js` | Add `grammar` to `GOAL_MODES`, `GOAL_MODE_TARGETS` (2), `GOAL_SURFACES` and `GOAL_MODE_TO_SKILL`, only offered for languages with a deck |
| `learningIntelligence.js` | Name Grammar in the instructions that choose a goal's modes |
| `focusedPracticeDecks.js` | Build the small goal and repair decks from written cards |

### Renaming Cards to Vocabulary

- Change `app_mode_cards` and `path_switcher_flashcards` in every app language, plus the fallback list in `App.jsx`.
- Check the daily focus, landing page, achievements and tutorials for the old name.
- Keep the internal name `flashcards`. Changing it would break saved progress and the last-opened mode.

### Voice commands

Outside a lesson, "open grammar" and "open vocabulary" currently start a lesson with that step. The new behavior:

| Where the learner is | "Open grammar" does this |
|---|---|
| In a lesson that has a grammar step | Opens that step, as today |
| Anywhere else | Opens the Grammar mode |
| Practicing a language with no grammar deck | Starts a lesson with that step, as today |

"Open vocabulary" follows the same idea and opens the Vocabulary mode. "Cards" and "flashcards" keep working. The Grammar screen must also tell the voice guide what is on the card, and support hints, answers and next.

## Connecting it to the rest of the app

### Reviews

Grammar uses the same schedule as Flashcards (`flashcardReview.js`): a few short steps on the first day, then days, weeks and months. Each sentence has its own schedule.

| What happened | Suggested rating |
|---|---|
| Right, no hints | Good. Easy is suggested only once the card is collected. |
| Right, with hints | Hard |
| Wrong, or the answer was shown | Again |

Collection and scheduling are independent. A revealed answer never earns collection credit. An exercise that was already collected stays collected after a mistake. New exercises are interleaved across patterns.

**Which card comes next**

1. Cards that are due, with the most at risk of being forgotten first
2. Cards still in their first-day steps
3. Weak cards
4. New cards, but only after the cards they build on have been started

### Memory and repair

**How it works today:** a mistake in Tutor, Phonics, Flashcards or a lesson is saved as a weak spot. Conversations saves none. The next day, Repair practices up to three of them, and a few days later the app checks again. Each weak spot gets a label, and grammar ones already look like `grammar:ser-vs-estar`.

**The gap today:** word mistakes can become review cards, but that path is built for words and short phrases and skips grammar rules. A grammar mistake usually gets a short repair lesson, but no card that keeps coming back. Grammar cards fill that gap.

**From Grammar to memory**

- A wrong answer is saved as a weak spot, with the pattern's label and the exact card.
- Being shown the answer counts as "needed help", not as a mistake, as in Flashcards.
- Using a hint saves nothing.

**From other modes to Grammar**

- A grammar mistake in Tutor or a lesson is matched to a card by its label.
- That card becomes due now, using the gentle nudge Flashcards already has (`applyImplicitSrsSignal`).
- Using the pattern correctly later moves the review back a little.
- If no card matches, nothing is created. The mistake is still a weak spot, as today.

For matching to work, every card needs a short fixed label of 36 characters or fewer. The step that labels mistakes must be given the list for that language, so it picks from the list instead of making one up.

**Repair**

- When a weak spot has a matching card, Repair opens three exercises from that pattern, beginning with the missed exercise when known.
- When it does not, Repair gives a short lesson, as today.

**Watch out:** the path that turns mistakes into vocabulary cards skips Flashcards but not grammar. Grammar answers must be excluded, or one mistake could create a vocabulary card too.

### Goals

**How it works today:** a goal is practiced through Tutor, Phonics, Flashcards and lessons. For Flashcards, the AI writes three new cards.

**For Grammar:** the AI picks two patterns the goal needs from the written cards, at or below the learner's level. For "talk to my partner's grandma", that might be asking politely and talking about the past. It never writes new grammar cards, because a wrong rule is worse than a missing one.

Goals only offer Grammar when the language has a deck.

### Daily focus

**How it works today:** each day picks a few tasks from speaking, a lesson, flashcards, conversation and phonics. Repair and a goal join when there is one. Flashcards asks for four to six cards.

**For Grammar:**

- It is its own task, so grammar and vocabulary each get their turn.
- It always asks for three cards, because each one takes more thought. The deck screen shows the same number, in the daily focus or not.
- It takes one of the day's spots and does not make the day longer.
- It is never part of a learner's first day.
- It only appears when the language has a deck.

Grammar needs its own daily counter. Sharing the Flashcards counter would let grammar cards finish the vocabulary task.

**Watch out:** finishing the whole daily set also unlocks guest passes, so test that with a Grammar task in the set.

### Secret key reminder

**How it works today:** after a new learner's first finished task, in any mode, the app asks them to save their secret key. It asks once. It does not matter whether the task was in that day's focus.

**Why Grammar needs care:** Grammar is never in the first day's set, so a new learner who tries it is always doing it on their own. The "task complete" screen only appears for tasks in the day's focus. Without the changes above, finishing Grammar would show nothing, and the reminder would wait until they went back home.

**What should happen:**

1. A new learner opens Grammar on their own and finishes three cards.
2. The third card closes.
3. The reminder opens right there, in Grammar.

It must not open over an open card or while the microphone is listening. An open card already blocks it, because the card is a modal.

On days when Grammar is in the daily focus, the "task complete" screen comes first and the reminder follows it, as in Phonics.

### Score and skills

- Right and wrong answers count toward the Score, under the grammar skill that already exists.
- Answers with hints count for less.
- Choose cards also count for less, because a guess is right half the time.

### Achievements

Vocabulary awards stay as they are. The "full curriculum" award needs Tutor, lessons and flashcards, and adding Grammar to it would make a finished award unfinished. Grammar gets its own awards later.

### Free limit

XP from Grammar counts toward the free limit, like every other mode.

### Tutor and Conversations

Conversations and Phonics already bring back struggling flashcard words. Later, Tutor and Conversations could do the same with weak grammar patterns. This is optional.

## Other languages

Each language goes through the same three steps: its own map, its cards, then a check by a native speaker. The eight threads stay. The patterns change, sometimes a lot:

| Language | What Spanish does not prepare us for |
|---|---|
| Japanese | Verbs do not change with the person, so "yo → nosotros" cards make no sense. Particles and politeness take that place. No spaces between words. |
| Russian, Polish, Greek, German | Nouns, articles or adjectives change with their job in the sentence |
| Irish | The beginning of a word can change |
| German, Dutch | One verb can split into two places in the sentence |
| Nahuatl, Yucatec Maya | One verb can carry who does it and to whom. Written with a speaker, not by AI. |

Three things to build in from the start, even while there is only Spanish:

- The highlighted part can be anywhere in a word, and there can be more than one.
- Each language decides when accents and spelling variants matter. Japanese also needs kana and kanji to count as the same answer.
- Hints never assume the change is at the end of a word.

**Suggested order:** Portuguese, Italian and French first, because their maps can start from the Spanish one. Then English, German and Dutch, then the rest. If you know which languages have the most learners, that should win.

Arabic, Hindi and Chinese are not open for practice yet, so they need explanations but no decks.

## Build order

The code can be built in one run. Each step should work before the next one starts.

1. **Deck format and loader.** Constants, loader, tests, and Spanish Pre-A1 and A1.
2. **Grading and review rules.** Pure code with tests, no screens.
3. **The card.** Build it on the test page first, with all four kinds, hints, speaking and typing.
4. **The mode.** Deck screen, levels, saving, reload, menu entry and voice.
5. **Rename Cards to Vocabulary.**
6. **Daily focus and secret key reminder.** Every row in the table.
7. **Score, memory and repair.** A missed card can also bring back the earlier card it depends on, using `buildsOn`.
8. **Goals.**
9. **The rest of Spanish,** one level at a time, running the deck tests after each.

**Switching a language on:** a language has Grammar as soon as `GRAMMAR_COUNTS` lists its deck. The menu, daily focus, goals, repair and voice all read that. Add it only when all seven levels are written. Otherwise someone placed at B2 would open Grammar and find nothing.

**If the run has to stop early,** stop between steps. Writing 234 cards with explanations in ten languages may take several runs, and the list above keeps unfinished work away from learners.

**Before learners get it:**

- Play it with a real voice, and check how often speech fixes or mishears a wrong ending.
- Have a native speaker check the Spanish.

**After Spanish:** other languages, one at a time. Later still: cards that get harder with practice, Grammar awards, and Tutor and Conversations bringing up weak patterns.

## Checks

**Automatic**

- Every level has cards in all eight threads.
- Every early phrase is taught at a later level.
- Every `buildsOn` points to an earlier card.
- Card and sentence IDs are unique.
- Each highlighted part appears in its answer, and hints never contain the whole answer.
- All ten app languages are filled in.
- Saved answers pass, and known wrong answers fail.
- Grammar practice leaves vocabulary counts and achievements unchanged, and never finishes the Flashcards task.
- An Easy rating alone cannot collect a revealed or incorrect answer.
- Every pattern label is unique, and sibling cards share that label.
- A grammar mistake never creates a vocabulary card.
- A language with no deck never gets a Grammar task, goal or repair.
- Three finished Grammar cards make the secret key reminder due, with Grammar in the daily focus and without it. Two do not.
- The reminder may open on the Grammar screen, and appears only once.
- A Grammar task survives `composeQuestKinds`, counts to three, and finishes.
- The first day's set is unchanged.

The test command in `package.json` lists the phonics data folder by hand, so `src/data/grammar` must be added there too.

**By hand**

- Phone and desktop, light and dark
- Speaking right and wrong endings
- Arabic explanations next to Spanish sentences, since they run in opposite directions
- A pair without English, such as Italian to Spanish
- Voice commands inside and outside a lesson
- A mistake made in Tutor, followed through to the next day's Repair
- A brand-new account that only does Grammar: the reminder opens after the third card closes
- A full daily focus with a Grammar task, by hand and by voice, and guest passes still unlock

## Still open

| Question | My suggestion |
|---|---|
| Are the four card kinds and the hint steps right? | Build them, then change them after playing |
| Should sentence meanings be written by hand or translated on tap? | By hand, like the flashcards. That is about 9,400 short translations for Spanish. |
| Lessons teach the subjunctive at C1, but the cards start it at B1. Change the lessons? | Leave the lessons alone for now |
| Who checks the Spanish? | A native speaker, before learners get it |
| Which language comes after Spanish? | Portuguese, unless another one has many more learners |
| Should finishing Grammar levels unlock levels in Tutor, as Flashcards does? | Not at first |
