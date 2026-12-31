# Grammar mode: implementation plan

Started 2026-12-31. Nothing here is built yet. We add to this file as we learn and agree on more.

## In short

- **Grammar** becomes its own mode, built like Flashcards: its own deck for each practice language, seven levels, and spaced reviews.
- **Cards** is renamed **Vocabulary**, so the menu says what each mode trains.
- One card is one grammar pattern, practiced with several different sentences.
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

**Proposed, waiting for your yes**

| Topic | Proposal | Section |
|---|---|---|
| Card kinds and hints | Meet, Build, Mix, Choose, with three hint steps | [The card](#the-card) |
| Reviews | One schedule per pattern. A card is collected after three different sentences. | [Reviews](#reviews) |
| Memory and repair | Grammar mistakes bring back the matching card | [Memory and repair](#memory-and-repair) |
| Goals | A goal picks from the written cards. AI never writes new ones. | [Goals](#goals) |
| Daily focus | Grammar is its own task, about three cards | [Daily focus](#daily-focus) |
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
| Spanish cards | 20 | 34 | 42 | 45 | 42 | 32 | 19 | 234 |

### What earns a card

1. The pattern works with lots of different words. A fixed phrase belongs in Vocabulary.
2. You can practice it by changing something in a sentence.
3. Getting it wrong changes the meaning or sounds clearly off.

Some patterns first appear as a ready-made phrase and are taught properly at a later level. Those early phrases are the only exception to rule 1. Spanish has 25 of them.

### How much writing this is

At about six sentences per card, Spanish needs roughly 1,400 sentences. Every card also needs a name, a first hint and a short reason in all ten app languages. This writing is the largest part of the project, much larger than the code.

## The card

### Four kinds

| Kind | What the learner does | Example | How it is checked |
|---|---|---|---|
| Meet | Swaps one word in a ready-made phrase | ¿Me da **un té**, por favor? | Speak or type |
| Build | Changes one thing and fixes what it affects | Yo como → Nosotros **comemos** | Speak or type |
| Mix | Joins two ideas into one sentence | Llego a casa + ceno → **Cuando** llego a casa, ceno | Speak or type |
| Choose | Reads a short scene and picks what fits | **Dormía** or dormí cuando sonó el teléfono | Tap, no AI needed |

### Hints

1. Where to look: "Look at the end of the verb."
2. The same pattern in another sentence.
3. The start of the answer: "com…"

After the third hint, the button shows the full answer.

### The answer side

- The full sentence, with only the changed part highlighted
- One short reason in the learner's app language
- What the app heard or what they typed
- Listen, Explain my answer, Save to notes and the rating buttons, as in Flashcards

### Collecting a card

A card is **collected** after three different sentences are right without showing the answer. Hints are allowed. The review schedule is separate and is described under [Reviews](#reviews).

### Checking answers

Flashcards tells the AI to "ignore minor grammatical errors", which is the opposite of what Grammar needs. Grammar gets its own rules:

1. Compare the answer with the accepted answers saved on the card. A match is right immediately, with no AI call.
2. If it does not match, the AI judges **only the pattern being practiced**. A slip somewhere else is mentioned but does not fail the card.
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
| `src/utils/grammarReview.js` | Picks the next sentence, decides when a card is collected, and calls the existing scheduler |
| `src/components/GrammarDeck.jsx` | The deck screen |
| `src/components/GrammarPractice.jsx` | The card window |
| `tests/browser/grammar-cards.html` and `.jsx` | A test page for trying cards outside the app |

### One card's data

```js
{
  id: "grammar:es:present-er-ir",   // never changes after release
  level: "A1",
  thread: "time",
  kind: "build",
  label: "grammar:es-present-er-ir", // how memory finds this card, 36 characters or fewer
  buildsOn: ["grammar:es:present-ar"],
  name: { en: "-er and -ir verbs now", /* all ten app languages */ },
  hint: { en: "Look at the end of the verb.", /* ... */ },
  why:  { en: "With nosotros, verbs like comer end in -emos.", /* ... */ },
  sentences: [
    {
      id: "comer-nosotros",
      from: "Yo como pan.",
      change: "nosotros",
      answer: "Nosotros comemos pan.",
      alsoRight: ["Comemos pan."],
      highlight: ["comemos"],       // a list, because some languages change two places
      start: "com",
      meaning: { en: "We eat bread.", /* ... */ },
    },
  ],
}
```

The other kinds change only the sentence part:

- **Meet** has a phrase and the word to swap in.
- **Mix** has two short sentences and a joining word.
- **Choose** has a scene, two options and the right one. It also says why the other option is wrong.

A reason can differ between sentences on the same card, so a sentence may carry its own `why`.

### What to share with Flashcards

`FlashcardSkillTree.jsx` and `FlashcardPractice.jsx` are about 1,900 and 2,400 lines, with goals, repairs and the daily focus mixed in. Copying them would create two versions to maintain.

- **Reuse as is:** the review scheduler (`flashcardReview.js`), speech input (`useSpeechPractice`), AI calls (`callResponses`), audio and notes.
- **Move to a shared file:** the card tile, deck section and stat box, so both deck screens look the same.
- **Write new:** the card front, hints, answer side and grading.

### Saving progress

- Each card is saved in a new collection: `users/{id}/languageGrammarCards/{language}_{cardId}`.
- It stores the usual review fields, which sentences were right, the last sentence shown, and whether the card is collected.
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

**For memory, goals and the daily focus (phases 4 and 5)**

| Place | Change |
|---|---|
| `companionMemory.js` | Add `grammar` to `REPAIR_MODES`. Give the labeling step the card labels. Send matching mistakes to Grammar. |
| `srsMemoryBridgePure.js` | Keep Grammar mode answers out of vocabulary cards (needed in phase 2) |
| New `src/utils/grammarMemoryBridge.js` | Finds the matching card and moves its review |
| `learningIntelligenceModel.js` | Add `grammar` to the goal modes, targets and screens, only for languages with a deck |
| `focusedPracticeDecks.js` | Build the small goal and repair decks from written cards |
| `dailyPlate.js` | Add the task, its target and its own daily counter |
| `focusFlow.js` | Know which screen the task is on, and its "up next" text |
| `App.jsx` | Offer the task, open it, and move on when it is done |
| `dailyPlateCopy.js` | The task's name in all ten app languages |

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

Grammar uses the same schedule as Flashcards (`flashcardReview.js`): a few short steps on the first day, then days, weeks and months. Each pattern has one schedule. Sentences do not have their own.

| What happened | Suggested rating |
|---|---|
| Right, no hints | Good. Easy is suggested only once the card is collected. |
| Right, with hints | Hard |
| Wrong, or the answer was shown | Again |

**Learned is not the same as collected.** The schedule marks a card as done after a single Easy and then hides it for about six days. For Grammar, that would mean one sentence. So Grammar saves its own "collected" mark, and level totals count that instead.

**Which sentence comes next**

1. Never the one just shown
2. One the learner has not gotten right yet
3. Otherwise, the one not seen for the longest time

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

- When a weak spot has a matching card, Repair opens that card with three different sentences.
- When it does not, Repair gives a short lesson, as today.

**Watch out:** the path that turns mistakes into vocabulary cards skips Flashcards but not grammar. Grammar answers must be excluded, or one mistake could create a vocabulary card too. This belongs in phase 2, as soon as Grammar starts saving mistakes.

### Goals

**How it works today:** a goal is practiced through Tutor, Phonics, Flashcards and lessons. For Flashcards, the AI writes three new cards.

**For Grammar:** the AI picks two patterns the goal needs from the written cards, at or below the learner's level. For "talk to my partner's grandma", that might be asking politely and talking about the past. It never writes new grammar cards, because a wrong rule is worse than a missing one.

Goals only offer Grammar when the language has a deck.

### Daily focus

**How it works today:** each day picks a few tasks from speaking, a lesson, flashcards, conversation and phonics. Repair and a goal join when there is one. Flashcards asks for four to six cards.

**For Grammar:**

- It is its own task, so grammar and vocabulary each get their turn.
- It asks for about three cards, because each one takes more thought.
- It takes one of the day's spots and does not make the day longer.
- It is never part of a learner's first day.
- It only appears when the language has a deck.

Grammar needs its own daily counter. Sharing the Flashcards counter would let grammar cards finish the vocabulary task.

**Watch out:** finishing the whole daily set also unlocks guest passes, so test that with a Grammar task in the set.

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

## Phases

### 1. Try the feel

- About 12 Spanish A1 cards on the test page only, covering all four kinds
- English explanations only
- Real speaking, typing, hints and grading

**Done when:** you have played it and like it, and we know how well speech catches wrong endings.

### 2. Build the mode, hidden

- The full mode with saved progress, levels, reviews and voice
- Mistakes saved to memory, and answers counted in the Score
- Spanish Pre-A1 and A1: 54 cards, in all ten app languages
- Hidden behind a switch

**Done when:** a card can be learned, reviewed and collected, survives a reload, and vocabulary progress and the daily focus have not moved.

### 3. Finish Spanish and release

- The other 180 cards, A2 to C2
- A native speaker checks the deck
- Cards is renamed Vocabulary in the same release

Release only when all seven levels are ready. Otherwise someone placed at B2 would open Grammar and find nothing.

**Done when:** every level has a full deck and the Spanish has been checked.

### 4. Memory and repair

- Mistakes in other modes bring back the matching card
- Repair opens grammar cards
- A miss can bring back the earlier card it depends on, using `buildsOn`

**Done when:** a grammar mistake in Tutor makes the right card due, and the next day's Repair opens it.

### 5. Goals and daily focus

- Goals pick grammar cards
- Grammar joins the daily tasks

**Done when:** a day with a Grammar task can be finished from start to end, by hand and by voice, and guest passes still unlock.

### 6. More languages

One language at a time, each with its own map. This can start any time after phase 3 and does not have to wait for phases 4 and 5.

### 7. Later

- **Harder with practice:** one change, then two, then a question answered in the learner's own words
- Grammar awards
- Tutor and Conversations bringing up weak patterns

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
- One Easy does not collect a card.
- Every card label is unique, and every label mistakes can receive has a card.
- A grammar mistake never creates a vocabulary card.
- A language with no deck never gets a Grammar task, goal or repair.

The test command in `package.json` lists the phonics data folder by hand, so `src/data/grammar` must be added there too.

**By hand**

- Phone and desktop, light and dark
- Speaking right and wrong endings
- Arabic explanations next to Spanish sentences, since they run in opposite directions
- A pair without English, such as Italian to Spanish
- Voice commands inside and outside a lesson
- A mistake made in Tutor, followed through to the next day's Repair

## Still open

| Question | My suggestion |
|---|---|
| Are the four card kinds and the hint steps right? | Yes, but decide after playing phase 1 |
| Should sentence meanings be written by hand or translated on tap? | By hand, like the flashcards. It is about 14,000 short translations for Spanish. |
| Lessons teach the subjunctive at C1, but the cards start it at B1. Change the lessons? | Leave the lessons alone for now |
| Who checks the Spanish? | A native speaker, before phase 3 ends |
| Which language comes after Spanish? | Portuguese, unless another one has many more learners |
| Should Grammar be its own daily task, or share one with Flashcards? | Its own, so one never replaces the other |
| Should finishing Grammar levels unlock levels in Tutor, as Flashcards does? | Not at first |
