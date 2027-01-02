import { useEffect, useState } from "react";
import { Button } from "@chakra-ui/react";
import { collection, doc, increment, onSnapshot, query, runTransaction, where } from "firebase/firestore";
import { database } from "../firebaseResources/firebaseResources";
import { loadGrammarCatalog } from "../data/grammar/loader";
import { legacyGrammarExercises, splitGrammarProgress } from "../utils/grammarMigration";
import { COURSE_PROGRESS_COLLECTION, toCourseLevelKey } from "../utils/courseProgress";
import { GRAMMAR_COUNTS } from "../data/grammar/constants";
import { grammarCopy } from "../data/grammar/copy";
import { captureCompanionMemory, completeRepairFocus, noteRepairMiss } from "../utils/companionMemory";
import {
  currentGoalFocus,
  recordGoalAttempt,
  recordLearningEvidence,
  recordGradedOutcome,
} from "../utils/learningIntelligence";
import { getFocusedGrammarDeck, practiceArtifactKey, savePracticeOutcome } from "../utils/focusedPracticeDecks";
import { GRAMMAR_FOCUS_XP, grammarFocusSuccess } from "../utils/grammarReview";
import { signalGrammar, signalGrammarExercise } from "../utils/grammarMemoryBridge";
import useRepairFocusStore, { currentRepairFocus } from "../hooks/useRepairFocusStore";
import useGoalFocusStore from "../hooks/useGoalFocusStore";
import { goalCopy } from "../utils/learningGoalCopy";
import { repairCopy } from "../utils/companionMemoryCopy";
import { awardXp } from "../utils/utils";
import GrammarDeck from "./GrammarDeck";

function saveGrammarMemory(npub, lang, card, expectedAnswer, userAnswer = "", assisted = false) {
  void captureCompanionMemory({
    npub,
    targetLang: card.language,
    supportLang: lang,
    sourceMode: "grammar",
    sourceContext: card.id,
    concept: card.name,
    skillTag: card.label,
    userAnswer,
    expectedAnswer,
    cefrLevel: card.level,
    gradedOutcome: false,
    assisted,
  }).catch((error) => console.warn("Grammar memory", error));
}

function recordAttempt(npub, lang, result, focus = null) {
  const { card, sentence, correct, revealed, hints } = result;
  // On a "what does this mean?" card the answer is in the app's language, so
  // it is kept next to the sentence it was given for.
  const read = (meaning) => sentence.answer + " = " + meaning;
  const answer = sentence?.optionsInAppLanguage && result.answer ? read(result.answer) : result.answer;
  const targetLang = card.language;
  const concept = card.name;
  const skillTag = card.label;
  const repeated = focus?.plan?.grammarCardId === card.id;
  const supported = hints || repeated;
  const support = card.kind === "choose"
    ? (supported ? "modeled" : "prompted")
    : (supported ? "lightly supported" : "independent");
  if (focus?.blueprint) {
    // Evidence is per submission. Only completing the deck advances the goal.
    void recordLearningEvidence({
      npub, targetLang, kind: "goal",
      event: {
        id: "grammar:" + result.evidenceId,
        goalId: focus.blueprint.goalId,
        target: concept, skillTag, mode: "grammar", domain: "grammar",
        success: correct && !revealed,
        support: revealed ? "modeled" : support,
        observation: answer || "",
        expectedAnswer: result.accepted || result.correction || result.exampleAnswer || sentence?.answer || "",
      },
    }).catch(error => console.warn("Grammar goal evidence", error));
  }
  if (result.repeatMiss) return;
  if (!revealed) {
    void Promise.resolve(result.worth).then(worth => recordGradedOutcome({
      worth,
      npub,
      targetLang,
      ...(focus && {
        id: practiceArtifactKey(focus, "grammar") + ":" + card.id,
        focusDayKey: focus.blueprint?.dayKey || focus.plan?.dayKey,
      }),
      success: correct,
      questionLevel: card.level,
      mode: "grammar",
      skillTag,
      support,
      concept,
    })).catch((error) => console.warn("Grammar score", error));
  }
  if (focus?.plan && !correct) {
    // The rule stays open through its first note, and comes back tomorrow.
    void noteRepairMiss({ npub, targetLang, memoryIds: [focus.plan.items?.[0]?.memoryId] })
      .catch((error) => console.warn("Grammar repair miss", error));
  }
  // Focused decks own their own outcome history and never reschedule cards.
  if (focus) return;
  if (!correct) {
    saveGrammarMemory(npub, lang, card, result.correction || result.exampleAnswer
      || (sentence.optionsInAppLanguage ? read(sentence.correct) : sentence.answer), answer);
    if (!revealed && card.buildsOn.length) {
      const prerequisite = card.buildsOn[0].replace(
        "grammar:" + targetLang + ":",
        "grammar:" + targetLang + "-",
      );
      void signalGrammar(npub, targetLang, prerequisite, "slip").catch((error) =>
        console.warn("Grammar prerequisite", error),
      );
    }
  }
}

async function completeFocusIfReady(focus, { entries, outcomes, ownerKey }) {
  if (!entries.every((item) => outcomes[item.id]?.success)) return;
  const evidence = {
    success: true,
    support: "prompted",
    domain: "grammar",
    observation:
      "Practiced grammar in context: " + entries.map((item) => outcomes[item.id].item || item.sentence.answer).join(" "),
  };
  if (focus.blueprint && currentGoalFocus("grammar") === focus) {
    await recordGoalAttempt(focus, { ...evidence, id: ownerKey });
  } else if (!focus.blueprint && currentRepairFocus() === focus) {
    // These exercises practice one rule, so notes about another one stay open.
    const [lead, ...related] = focus.plan.items || [];
    await completeRepairFocus({
      ...evidence,
      practicedIds: [lead, ...related.filter((item) => item.skillTag === lead?.skillTag)]
        .map((item) => item?.memoryId).filter(Boolean),
    });
  }
}

// The component mounts only in Grammar. Keep card documents out of the user
// root and detach the subscription on every account, language or mode change.
export default function GrammarMode({ npub, targetLang, lang, current, onComplete, ...deckProps }) {
  const [progress, setProgress] = useState(null);
  const [artifact, setArtifact] = useState(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const goal = useGoalFocusStore((s) => s.focus);
  const repair = useRepairFocusStore((s) => s.focus);
  const focus =
    (goal && currentGoalFocus("grammar")) ||
    (repair?.surface === "grammar" && currentRepairFocus()) ||
    null;

  useEffect(() => {
    if (!npub) return;
    const ref = collection(database, "users", npub, "languageGrammarCards");
    let active = true;
    let migrating = false;
    const unsubscribe = onSnapshot(
      query(ref, where("targetLang", "==", targetLang)),
      async (snapshot) => {
        if (migrating) return;
        const legacy = snapshot.docs.filter(entry => legacyGrammarExercises(entry.data()).length);
        if (legacy.length) {
          migrating = true;
          try {
            for (const entry of legacy) {
              if (!active) return;
              await runTransaction(database, tx => splitGrammarProgress(
                tx, entry.ref, id => doc(ref, targetLang + "_" + id),
                (level, delta) => tx.set(doc(database, "users", npub, COURSE_PROGRESS_COLLECTION, targetLang), {
                  grammar: { levels: { [toCourseLevelKey(level)]: {
                    completed: increment(delta), total: GRAMMAR_COUNTS[targetLang][level],
                  } } },
                }, { merge: true }),
              ));
            }
            // Reopen the listener to get the committed documents, including any
            // updates received while the old records were being converted.
            if (active) setRetry(n => n + 1);
          } catch {
            if (active) setFailed(true);
          }
          return;
        }
        setProgress(Object.fromEntries(snapshot.docs.map(entry => entry.data())
          .filter(entry => entry.patternId)
          .map(entry => [entry.cardId, entry])));
      },
      () => setFailed(true),
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [npub, targetLang, retry]);

  useEffect(() => {
    if (!focus) return;
    let live = true;
    const curriculum = focus.blueprint?.curriculumCefrLevel;
    const levels = Object.keys(GRAMMAR_COUNTS[targetLang]);
    const ceiling =
      levels.includes(curriculum) && levels.indexOf(curriculum) < levels.indexOf(current)
        ? curriculum
        : current;
    loadGrammarCatalog(targetLang, focus.blueprint ? ceiling : null, lang)
      .then((cards) => getFocusedGrammarDeck(focus, cards))
      .then(async (data) => {
        // Resume if the last answer was saved just before the app closed.
        if (live) await completeFocusIfReady(focus, data);
        if (live) setArtifact({ ...data, focus });
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [focus, targetLang, lang, current, retry]);

  if (failed)
    return (
      <Button
        onClick={() => {
          setFailed(false);
          setRetry((n) => n + 1);
        }}
      >
        {grammarCopy.error[lang]}
      </Button>
    );
  // Until its cards are picked, a focus shows only its title.
  const picked = artifact?.focus === focus ? artifact : null;
  async function finishFocus(result) {
    const success = grammarFocusSuccess(result);
    const updated = await savePracticeOutcome(
      focus,
      "grammar",
      {
        id: result.sentence.id,
        practiceWord: result.accepted || result.correction || result.sentence.answer,
      },
      success,
    );
    if (!updated) throw new Error("Grammar session expired");
    if (success)
      await awardXp(npub, GRAMMAR_FOCUS_XP, targetLang, {
        source: focus.blueprint ? "goalGrammar" : "repairGrammar",
        idempotencyKey: updated.ownerKey + "-" + result.sentence.id,
      });
    const next = { ...artifact, outcomes: updated.outcomes };
    await completeFocusIfReady(focus, next);
    setArtifact(next);
  }

  return (
    <GrammarDeck
      {...deckProps}
      lang={lang}
      targetLang={targetLang}
      progress={progress}
      onComplete={focus ? finishFocus : onComplete}
      onAssistance={focus ? undefined : (card, example) => {
        saveGrammarMemory(npub, lang, card, example, "", true);
        void signalGrammarExercise(npub, card, "slip")
          .catch(error => console.warn("Grammar help review", error));
      }}
      onStruggle={focus ? undefined : (card, expected, answer) => saveGrammarMemory(npub, lang, card, expected, answer)}
      onAttempt={(result) => recordAttempt(npub, lang, result, focus)}
      focus={
        focus && {
          ...picked,
          kind: focus.blueprint ? "goal" : "repair",
          title: focus.blueprint ? goalCopy(lang).title : repairCopy(lang, "title"),
        }
      }
    />
  );
}
