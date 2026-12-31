# Grammar mode: implementation plan

Written 2026-12-31. Nothing here is built yet.

## In short

- **Grammar** becomes its own mode, built like Flashcards: its own deck for each practice language, seven levels, and spaced reviews.
- **Cards** is renamed **Vocabulary**, so the menu says what each mode trains.
- One card is one grammar pattern, practiced with several different sentences.
- Eight threads run through all seven levels, and each level prepares the next.
- Spanish comes first, with 234 patterns. The full list is in [GRAMMAR_CARDS_PLAN.md](GRAMMAR_CARDS_PLAN.md).
- It is a frontend-only change. The database rules already allow the new progress, and no backend code mentions flashcards.

## What we decided

| Topic | Decision |
|---|---|
| Where it lives | Its own mode, not a switch inside Flashcards |
| Names | Cards becomes Vocabulary. The new mode is Grammar. |
| Number of cards | No fixed number. The map decides it. |
| Levels | Every level covers all eight threads. No level is "the past tense level". |
| Daily quest | Left alone at first |
| Progress | Kept separate from vocabulary |

The four card kinds and the hint steps below are proposals that you have seen drawn but not confirmed.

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

### Reviews

Reviews use the same schedule as Flashcards. The suggested rating follows the help used:

| What happened | Suggested rating |
|---|---|
| Right, no hints | Good or Easy |
| Right, with hints | Hard |
| Wrong, or the answer was shown | Again |

A card is **collected** after three different sentences are right without showing the answer. Each review uses a sentence the learner has not just seen.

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
      highlight: "comemos",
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

`FlashcardSkillTree.jsx` and `FlashcardPractice.jsx` are about 1,900 and 2,400 lines, with goals, repairs and the daily quest mixed in. Copying them would create two versions to maintain.

- **Reuse as is:** the review scheduler (`flashcardReview.js`), speech input (`useSpeechPractice`), AI calls (`callResponses`), audio and notes.
- **Move to a shared file:** the card tile, deck section and stat box, so both deck screens look the same.
- **Write new:** the card front, hints, answer side and grading.

### Saving progress

- Each card is saved in a new collection: `users/{id}/languageGrammarCards/{language}_{cardId}`.
- It stores the usual review fields plus which sentences were right.
- Level totals go in the existing `courseProgress` summary under a new `grammar` part.
- Existing accounts have no `grammar` part. Treat that as zero, so no account migration is needed.

Three things to avoid:

- **Do not save into `languageFlashcards`.** Vocabulary counts, achievements and level unlocks all read from it.
- **Do not start card IDs with a level**, such as `a1-`. Vocabulary uses that to count its own cards.
- **Do not record the "review" activity.** That would tick off the daily quest.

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

### Renaming Cards to Vocabulary

- Change `app_mode_cards` and `path_switcher_flashcards` in every app language, plus the fallback list in `App.jsx`.
- Check the daily quest, landing page, achievements and tutorials for the old name.
- Keep the internal name `flashcards`. Changing it would break saved progress and the last-opened mode.

### Voice commands

Outside a lesson, "open grammar" and "open vocabulary" currently start a lesson with that step. The new behavior:

| Where the learner is | "Open grammar" does this |
|---|---|
| In a lesson that has a grammar step | Opens that step, as today |
| Anywhere else | Opens the Grammar mode |
| Practicing a language with no grammar deck | Starts a lesson with that step, as today |

"Open vocabulary" follows the same idea and opens the Vocabulary mode. "Cards" and "flashcards" keep working. The Grammar screen must also tell the voice guide what is on the card, and support hints, answers and next.

## Phases

### 1. Try the feel

- About 12 Spanish A1 cards on the test page only, covering all four kinds
- English explanations only
- Real speaking, typing, hints and grading

**Done when:** you have played it and like it, and we know how well speech catches wrong endings.

### 2. Build the mode, hidden

- The full mode with saved progress, levels, reviews and voice
- Spanish Pre-A1 and A1: 54 cards, in all ten app languages
- Hidden behind a switch

**Done when:** a card can be learned, reviewed and collected, survives a reload, and vocabulary progress and the daily quest have not moved.

### 3. Finish Spanish and release

- The other 180 cards, A2 to C2
- A native speaker checks the deck
- Cards is renamed Vocabulary in the same release

Release only when all seven levels are ready. Otherwise someone placed at B2 would open Grammar and find nothing.

**Done when:** every level has a full deck and the Spanish has been checked.

### 4. Make it follow the learner

- **Harder with practice:** one change, then two, then a question answered in the learner's own words
- **Mistakes lead to the cause:** a miss brings back the earlier card it depends on, using `buildsOn`

### 5. More languages

Each language needs its own map before its cards. Japanese needs particles early, and Russian needs its cases, so the Spanish list cannot simply be translated. Nahuatl and Maya should be written with a speaker of the language.

### 6. Connect the rest of the app

Daily quest, goals, repairs, achievements and "Your skills". Each one changes what existing learners see, so decide them one at a time.

## Checks

**Automatic**

- Every level has cards in all eight threads.
- Every early phrase is taught at a later level.
- Every `buildsOn` points to an earlier card.
- Card and sentence IDs are unique.
- Each highlighted part appears in its answer, and hints never contain the whole answer.
- All ten app languages are filled in.
- Saved answers pass, and known wrong answers fail.
- Grammar practice leaves vocabulary counts, achievements and the daily quest unchanged.

The test command in `package.json` lists the phonics data folder by hand, so `src/data/grammar` must be added there too.

**By hand**

- Phone and desktop, light and dark
- Speaking right and wrong endings
- Arabic explanations next to Spanish sentences, since they run in opposite directions
- A pair without English, such as Italian to Spanish
- Voice commands inside and outside a lesson

## Still open

| Question | My suggestion |
|---|---|
| Are the four card kinds and the hint steps right? | Yes, but decide after playing phase 1 |
| Should sentence meanings be written by hand or translated on tap? | By hand, like the flashcards. It is about 14,000 short translations for Spanish. |
| Lessons teach the subjunctive at C1, but the cards start it at B1. Change the lessons? | Leave the lessons alone for now |
| Who checks the Spanish? | A native speaker, before phase 3 ends |
| Which language comes after Spanish? | The one with the most learners |
