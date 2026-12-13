import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import FeatureErrorBoundary from "../../components/FeatureErrorBoundary.jsx";
import { useLinksLanguage } from "../publicCopy/useLinksLanguage.js";
import { afterPublicPaint } from "../publicStartup/afterPublicPaint.js";
import { usePublicIdentity } from "../publicStartup/usePublicIdentity.jsx";
import { usePublicProfile } from "../publicStartup/usePublicProfile.js";
import VillageGreeting from "./VillageGreeting.jsx";
import VillageToasts from "./VillageToasts.jsx";
import VillageXpBar from "./VillageXpBar.jsx";
import VillageZoneBanner from "./VillageZoneBanner.jsx";
import { villageToast } from "./villageToasts.js";
import { hydrateVillageWallet, sendVillageSat } from "./villageWallet.js";
import {
  awardVillageXp, questReward, restoreVillageXp, saveVillageXp, settleVillageXp,
} from "./villageXp.js";
import { VillageIntroductionNote, VillageQuestNotice } from "./VillageIntroduction.jsx";
import VillageBirdNote from "./VillageBirdNote.jsx";
import VillageChoice from "./VillageChoice.jsx";
import VillageEnding from "./VillageEnding.jsx";
import VillageEndingNote from "./VillageEndingNote.jsx";
import VillageMemoryNote from "./VillageMemoryNote.jsx";
import VillageLater from "./VillageLater.jsx";
import { laterText } from "./villageLaterCopy.js";
import { getPromisePractice } from "./villageCheckCopy.js";
import { getVillageDescentCopy } from "./villageDescentCopy.js";
import {
  ENDING_STAGES, LEVELS, LEVEL_STAGES, MICTECACIHUATL, currentLevel, isLevel, levelById, restoreEnding,
  restoreLevelStages, saveEnding, saveLevelStages,
} from "./mictlanLevels.js";
import VillageBoneNote from "./VillageBoneNote.jsx";
import VillageCornNote from "./VillageCornNote.jsx";
import VillageLetter from "./VillageLetter.jsx";
import VillageLetterNote from "./VillageLetterNote.jsx";
import { getVillageBirdCopy } from "./villageBirdCopy.js";
import { getVillageBoneCopy } from "./villageBoneCopy.js";
import { getVillageCornCopy } from "./villageCornCopy.js";
import { getVillageIntroCopy } from "./villageIntroCopy.js";
import { getVillageNoteCopy, huitzilinNote } from "./villageNoteCopy.js";
import { getVillageGuideCopy } from "./villageGuideCopy.js";
import { guideExit, nextObjective } from "./villageGuide.js";
import { useVillageGuide } from "./useVillageGuide.js";
import VillageGuideBubble, { QuestMark, TapCue } from "./VillageGuideBubble.jsx";
import VillageSettings from "./VillageSettings.jsx";
import { VillageOnboarding, VillageSaveKey, VillageWelcome } from "./VillageAccount.jsx";
import {
  furthestQuest, readStoryProgress, restoreVillageAccount, saveBitcoinRecipient, saveStoryProgress,
  saveVillageAccount,
} from "./villageAccount.js";
import {
  markBitcoinIntroSeen, rememberBitcoinIntro, seenInDocument, useBitcoinIntroSeen,
} from "../../utils/bitcoinIntro.js";
import { getVillageCopy } from "./villageCopy.js";
import {
  BIRD_STAGES, BONE_STAGES, CORN_STAGES, NOTE_STAGES, boneReviewStart, restoreBirdQuest, restoreBoneQuest, restoreCornEars,
  restoreCornQuest, restoreFirstQuest, restoreFirstWalkDone, restoreNoteQuest, saveBirdQuest, saveBoneQuest, saveCornEars,
  saveCornQuest, saveFirstQuest, saveFirstWalkDone, saveNoteQuest,
} from "./villageQuest.js";
import { farmEars } from "./villageQuestProps.js";
import {
  abueloGreeting, abueloRepeat, abueloThanks, createVillageVoice, dogSaysNahuatl, finaleLines, greeting,
  identityAnswer, weyitatahReply, huitzilinRepeat, reunionLines, hummingbirdCall, mictecacihuatlLines, noteReadingLines, repeatGreeting,
  saveVoicePreference, dogTranslationLines, voicePreference, weyitatahLines, xochitlNoteLines, xochitlSays,
  xochitlThanksLines, xolotlEating, xolotlGreeting, xolotlThanks,
} from "./villageVoice.js";
import { abuelo } from "./abuelo.js";
import { huitzilin } from "./huitzilin.js";
import { xochitl } from "./xochitl.js";
import { xolotl } from "./xolotl.js";
import VillageCodex from "./VillageCodex.jsx";
import { VillageSayContext } from "./villageSayContext.js";
import { createVillageMusic, cue, musicPreference, saveMusicPreference, unlockSound } from "./villageAudio.js";
import { bitcoinIcon, scrollIcon, settingsIcon } from "./villageIcons.js";
import { PICKUPS, createVillageScene } from "./villageScene.js";
import { STICK_RADIUS, createTouchStickController } from "./touchStick.js";
import "./NahuatlVillage.css";

// The purse (the app's wallet as a codex page) loads the first time the coin
// is tapped; its transactions are the app's own list.
const VillageWallet = lazy(() => import("./VillageWallet.jsx"));
const NutzapTransactionsDrawer = lazy(() => import("../../components/NutzapTransactionsDrawer.jsx"));

// Sign-in, key and profile messages come up as the game's own toasts.
const PROFILE_OPTIONS = { toast: villageToast };
// Panels with a full backdrop hide the scene, so it stops drawing behind them.
// Dialogue and quest notices sit under the HUD over a live scene.
const COVERING_PANELS = new Set([
  "codex", "settings", "note", "letter", "memoryLetter", "ending", "welcome", "onboarding", "saveKey", "bitcoin",
  "transactions",
]);
const XP_GAIN_MS = 2000;
// TEMPORARY: the testing controls in Settings (quest resets and map
// teleport) and the quest log's Skip are only offered on a dev server (from
// any address, a phone on the network too) or on localhost.
const ON_LOCALHOST = import.meta.env.DEV || (typeof window !== "undefined"
  && ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname));
// The quests in story order, for the quest log's Skip (testing only).
const STORY_CHAIN = ["introduction", "omitl", "centli", "amatl", "huitzilin", ...LEVELS.map((level) => level.id), "ending"];
// The hint a level's trial is explained with. (The words level's own key is
// the count shown for each word caught, so it opens with "crops".)
const hintKey = (trial) => trial.watcher || (trial.kind === "words" ? "crops" : trial.kind);
// The quest steps the first walk coaches: Xochitl, then the portal to Xolotl.
const FIRST_WALK_STEPS = new Set(["introduction:locked", "introduction:active", "omitl:locked"]);
const WALLET_DELAY_MS = 1600;
// Once Huitzilin's note is done, the hummingbird leaves the shawl this long
// after the scene is clear.
const SUMMON_DELAY_MS = 900;
// Visual knob travel stays tucked inside the compact floating ring while
// steering keeps the full STICK_RADIUS analog range.
const VISUAL_KNOB_SCALE = 20 / STICK_RADIUS;

function isTouchLike(event) {
  if (event.pointerType === "touch" || event.pointerType === "pen") return true;
  return event.pointerType === "mouse" && event.button === 0
    && typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
}

// Floating touch steering: dragging anywhere on the stage spawns the analog
// stick right under the player's thumb and fades it out on release. Short taps
// on world targets (whirlpools, NPCs, doors, pickups) pass straight through,
// while dragging from on top of one switches smoothly to walking. (The quest
// helper's bubble over the dog says "drag to move" on the first walk.)
function TouchStick({ onSteer, disabled = false, children }) {
  const stage = useRef(null);
  const stickLayer = useRef(null);
  const base = useRef(null);
  const knob = useRef(null);
  const suppressTimer = useRef(0);
  const controller = useMemo(() => createTouchStickController(), []);

  const hideStick = useCallback(() => {
    base.current?.classList.remove("is-held");
    stickLayer.current?.classList.remove("is-active");
    if (knob.current) knob.current.style.transform = "";
  }, []);

  const showStickAt = useCallback((clientX, clientY) => {
    const rect = stage.current?.getBoundingClientRect();
    if (!rect || !base.current) return;
    base.current.style.left = `${clientX - rect.left}px`;
    base.current.style.top = `${clientY - rect.top}px`;
    base.current.classList.add("is-held");
    stickLayer.current?.classList.add("is-active");
  }, []);

  useEffect(() => {
    if (!disabled) return;
    const { wasDragging } = controller.cancel();
    window.clearTimeout(suppressTimer.current);
    if (wasDragging) {
      hideStick();
      onSteer(0);
    }
  }, [controller, disabled, hideStick, onSteer]);

  useEffect(() => () => {
    window.clearTimeout(suppressTimer.current);
    const { wasDragging } = controller.cancel();
    if (wasDragging) onSteer(0);
  }, [controller, onSteer]);

  function capture(pointerId) {
    try {
      stage.current?.setPointerCapture(pointerId);
    } catch {
      // The pointer may already be gone; moves still arrive while it's down.
    }
  }

  function down(event) {
    if (disabled || !isTouchLike(event)) return;
    window.clearTimeout(suppressTimer.current);
    const onTarget = Boolean(event.target instanceof Element && event.target.closest(".nahuatl-npc"));
    const started = controller.down({ id: event.pointerId, x: event.clientX, y: event.clientY, onTarget });
    if (!started) return;
    if (started.capture) capture(event.pointerId);
    if (started.show) {
      if (knob.current) knob.current.style.transform = "";
      showStickAt(started.originX, started.originY);
    }
  }

  function move(event) {
    const update = controller.move({ id: event.pointerId, x: event.clientX, y: event.clientY });
    if (!update) return;
    if (update.capture) capture(event.pointerId);
    if (update.startedDrag) showStickAt(update.originX, update.originY);
    if (knob.current) {
      knob.current.style.transform = `translate(${update.knobX * VISUAL_KNOB_SCALE}px, ${update.knobY * VISUAL_KNOB_SCALE}px)`;
    }
    onSteer(update.steer);
  }

  function end(event) {
    const ended = controller.up({ id: event.pointerId });
    if (!ended) return;
    if (ended.wasDragging) {
      hideStick();
      onSteer(0);
    }
    if (ended.suppressClick) {
      window.clearTimeout(suppressTimer.current);
      suppressTimer.current = window.setTimeout(() => controller.clearSuppressedClick(), 400);
    }
  }

  function swallowDraggedClick(event) {
    if (!controller.consumeSuppressedClick()) return;
    window.clearTimeout(suppressTimer.current);
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <div className="nahuatl-stage" ref={stage}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onClickCapture={swallowDraggedClick}>
      {children}
      <div className="nahuatl-stick" ref={stickLayer} aria-hidden="true">
        <div className="nahuatl-stick-base" ref={base}>
          <i ref={knob} />
        </div>
      </div>
    </div>
  );
}

function PixelIcon({ paint }) {
  const canvas = useRef(null);
  useEffect(() => {
    paint(canvas.current);
  }, [paint]);
  return <canvas ref={canvas} aria-hidden="true" />;
}

// The dog reads Huitzilin's note to Xochitl in her language, line by line,
// and she thanks him.
function noteTranslationLines(language) {
  const note = getVillageNoteCopy(language);
  return [
    ...dogTranslationLines(note.translation, huitzilinNote, language),
    ...xochitlThanksLines([note.thanks], language),
  ];
}

// The conversation each next step leads to (by the quest helper's key), so
// its lines can be got ready before the player gets there. The note's
// translation follows straight after the note, so it's got ready with it.
// Act 2: what's said when a level's note is delivered (opener, reading,
// answer, and on the ninth, the reveal).
function deliveryLines(level, words, language) {
  const reading = noteReadingLines(level.note, words.notes[level.id], level.readers, language);
  if (level.recipient === "abuelo") {
    const eats = level.id === "itzehecayan";
    const opener = eats
      ? ["¿Huitzilin?", words.gloss.huitzilin, "Surprised and moved to see her handwriting."]
      : ["¿Ok se amatl?", words.gloss.anotherNote, "Quietly moved to see another note in her handwriting."];
    // Pause on the last line of the letter, before he says the answer.
    reading.at(-1).practice = getPromisePractice(level.id, words, language);
    return [
      ...weyitatahLines([opener]),
      ...reading,
      weyitatahReply(level.id, words.gloss),
    ];
  }
  const reveal = level.id === "chicunamictlan"
    ? [
      ...xochitlSays(words.reveal.slice(0, 2), language, "A girl, gently, telling her dog something hard and true."),
      dogSaysNahuatl("¿Na?", words.gloss.me, "A dog, stunned, quietly understanding."),
      ...xochitlSays([words.reveal[2]], language, "A girl, tender, through tears."),
    ]
    : [];
  const opener = words.xochitlOpen?.[level.id] || words.xochitl.open;
  return [
    ...xochitlSays([opener], language),
    ...reading,
    ...xochitlSays([words.xochitl[level.id]], language),
    ...reveal,
  ];
}

function linesAhead(key, language) {
  const [id, stage] = key.split(":");
  if (levelById[id]) {
    const words = getVillageDescentCopy(language);
    if (stage === "carrying") return deliveryLines(levelById[id], words, language);
    if (id === "chicunamictlan") return mictecacihuatlLines([[MICTECACIHUATL.ask, words.gloss.ask]]);
    return [];
  }
  if (key === "ending:active") return finaleLines(getVillageDescentCopy(language).gloss);
  switch (key) {
    case "introduction:locked": return greeting;
    case "omitl:locked": return xolotlGreeting;
    case "omitl:active":
    case "omitl:carrying": return [...xolotlEating, ...xolotlThanks];
    case "centli:locked": return abueloGreeting;
    case "centli:active":
    case "centli:carrying": return abueloThanks;
    case "amatl:locked":
      return [...xochitlNoteLines(getVillageNoteCopy(language).xochitl, language), ...noteTranslationLines(language)];
    case "amatl:active": return noteTranslationLines(language);
    case "huitzilin:locked": return hummingbirdCall;
    case "huitzilin:active":
    case "huitzilin:awake":
    case "huitzilin:open": return reunionLines(getVillageDescentCopy(language).gloss);
    default: return [];
  }
}

// If the wallet panel can't load, the scene comes back instead of a dead end.
function ClosesOnMount({ onClose }) {
  useEffect(() => {
    onClose();
  }, [onClose]);
  return null;
}

export default function NahuatlVillage() {
  const canvas = useRef(null);
  const scene = useRef(null);
  const npcTarget = useRef(null);
  const portalTarget = useRef(null);
  const doorTarget = useRef(null);
  // One tap target for each thing he can pick up (the bone, the ears of
  // corn, her memory, the milpa's words), by name.
  const pickupTargets = useRef(Object.fromEntries(PICKUPS.map(({ name }) => [name, { current: null }])));
  const descentTarget = useRef(null);
  const upTarget = useRef(null);
  const downTarget = useRef(null);
  const dogHintTarget = useRef(null);
  const [place, setPlace] = useState("village");
  const [enteredPlace, setEnteredPlace] = useState(null);
  const [location, setLocation] = useState(1);
  const music = useRef(null);
  const speech = useRef(null);
  const [musicOn, setMusicOn] = useState(musicPreference);
  const [voice, setVoice] = useState(voicePreference);
  const [joined] = useState(restoreVillageAccount);
  const accountRef = useRef(joined);
  // A device that hasn't joined yet opens on the welcome page.
  const startsOnWelcome = useRef(!joined);
  const [panel, setPanel] = useState(() => (joined ? null : "welcome"));
  const panelRef = useRef(panel);
  // While a new account's user document is read, before the welcome moves on.
  const [joining, setJoining] = useState(false);
  const [introduction, setIntroduction] = useState("");
  const [firstQuest, setFirstQuest] = useState(restoreFirstQuest);
  const firstQuestRef = useRef(firstQuest);
  // The first walk's coaching is over once the dog has been through a portal.
  const [firstWalkDone, setFirstWalkDone] = useState(restoreFirstWalkDone);
  const boneSlides = useRef(new Set());
  const recordBoneSlide = useCallback((id) => { boneSlides.current.add(id); }, []);
  const [boneQuest, setBoneQuest] = useState(restoreBoneQuest);
  const boneQuestRef = useRef(boneQuest);
  const [cornQuest, setCornQuest] = useState(restoreCornQuest);
  const cornQuestRef = useRef(cornQuest);
  const [noteQuest, setNoteQuest] = useState(restoreNoteQuest);
  const noteQuestRef = useRef(noteQuest);
  const [birdQuest, setBirdQuest] = useState(restoreBirdQuest);
  const birdQuestRef = useRef(birdQuest);
  // Act 2: each level's stage, the ending's, and whether he has answered
  // Mictecacihuatl (this visit). `delivery` is the level whose note is open.
  const [levels, setLevels] = useState(restoreLevelStages);
  const levelsRef = useRef(levels);
  const [ending, setEnding] = useState(restoreEnding);
  const endingRef = useRef(ending);
  const [answered, setAnswered] = useState(false);
  const [delivery, setDelivery] = useState(null);
  // The note just brought home, whose time card follows its lesson; and the
  // card's words while it's up (the note's number and title, then the time).
  const laterAfter = useRef(null);
  const [later, setLater] = useState(null);
  // The open note offers to translate it for Xochitl (opened beside her).
  const [letterTranslates, setLetterTranslates] = useState(false);
  // The ears of corn already picked up (indices into farmEars).
  const [ears, setEars] = useState(restoreCornEars);
  const earsRef = useRef(ears);
  // The scene reports pickups here; set each render so it sees current state.
  const interactRef = useRef(null);
  // Which quest the open notice or note is about: "introduction", "omitl",
  // "centli", "amatl" or "huitzilin".
  const [questId, setQuestId] = useState("introduction");
  const [dialogue, setDialogue] = useState(null);
  // A lesson opened from inside a quest, and the status line it opens with.
  const [noteFrom, setNoteFrom] = useState(null);
  const locale = useLinksLanguage();
  const baseCopy = getVillageCopy(locale.language);
  const descent = getVillageDescentCopy(locale.language);
  // The levels of Mictlan have their own banners: their Nahuatl names, with
  // subtitles in the support language.
  const copy = useMemo(() => ({
    ...baseCopy,
    ascent: descent.ascent,
    realms: {
      ...baseCopy.realms,
      ...Object.fromEntries(LEVELS.map((level) => [level.id, { name: level.name, subtitle: descent.realms[level.id] }])),
    },
  }), [baseCopy, descent]);
  const quest = getVillageIntroCopy(locale.language);
  const bone = getVillageBoneCopy(locale.language);
  const corn = getVillageCornCopy(locale.language);
  const note = getVillageNoteCopy(locale.language);
  const bird = getVillageBirdCopy(locale.language);
  const guideBase = getVillageGuideCopy(locale.language);
  const guide = useMemo(() => ({ ...guideBase, ...descent.guide }), [descent, guideBase]);
  // Lesson examples play through the same voice player as the quest lines.
  const listen = useMemo(() => ({ getPlayer: () => speech.current, voice, label: copy.listen }), [voice, copy.listen]);
  const identity = usePublicIdentity();

  const closePanel = useCallback(() => {
    scene.current?.setPaused(false);
    setPanel(null);
    setIntroduction("");
    cue("select");
  }, []);

  const [accountNpub, setAccountNpub] = useState(joined?.npub || "");
  const rememberAccount = useCallback((next) => {
    accountRef.current = next;
    setAccountNpub(next?.npub || "");
    saveVillageAccount(next);
  }, []);

  // XP is NahuaStory's own, apart from the main app's (the game is free: it
  // never counts toward the app's subscription). As in the app, every award
  // also sends one sat to the chosen recipient when the wallet has one.
  const [xp, setXp] = useState(() => restoreVillageXp(joined?.npub));
  const [xpGain, setXpGain] = useState(null);
  const [recipient, setRecipient] = useState("");
  const recipientRef = useRef("");

  // A finished quest pays its XP; the stages before it pay nothing.
  const awardStep = useCallback((questKey, stage) => {
    const [[step, amount] = []] = Object.entries(questReward(questKey, stage));
    const npub = accountRef.current?.npub;
    if (!amount || !npub) return;
    const takeBack = () => {
      if (accountRef.current?.npub === npub) setXp((current) => Math.max(0, current - amount));
    };
    setXp((current) => current + amount);
    setXpGain({ id: `${step}:${Date.now()}`, amount });
    awardVillageXp(npub, amount, step).then((result) => {
      // Already paid on another device: the bar settles back.
      if (!result || result.duplicate) {
        takeBack();
        return;
      }
      if (accountRef.current?.npub === npub && Number.isFinite(result.xp)) {
        setXp((current) => Math.max(current, result.xp));
      }
      sendVillageSat(npub, recipientRef.current).catch((error) => console.warn("Could not send a sat", error));
    }, (error) => {
      console.warn("Could not award NahuaStory XP", error);
      takeBack();
    });
  }, []);

  const restoreQuest = useCallback((next) => {
    firstQuestRef.current = next;
    setFirstQuest(next);
    saveFirstQuest(next);
  }, []);

  const updateQuest = useCallback((next) => {
    const previous = firstQuestRef.current;
    restoreQuest(next);
    const npub = accountRef.current?.npub;
    if (npub) saveStoryProgress(npub, { firstQuest: next });
    if (next !== previous && furthestQuest(previous, next) === next) awardStep("introduction", next);
  }, [awardStep, restoreQuest]);

  const restoreBone = useCallback((next) => {
    if (next === "locked") boneSlides.current.clear();
    boneQuestRef.current = next;
    setBoneQuest(next);
    saveBoneQuest(next);
  }, []);

  const updateBoneQuest = useCallback((next) => {
    const previous = boneQuestRef.current;
    restoreBone(next);
    const npub = accountRef.current?.npub;
    if (npub) saveStoryProgress(npub, { boneQuest: next });
    if (next !== previous && furthestQuest(previous, next, BONE_STAGES) === next) awardStep("omitl", next);
  }, [awardStep, restoreBone]);

  const restoreCorn = useCallback((next) => {
    cornQuestRef.current = next;
    setCornQuest(next);
    saveCornQuest(next);
  }, []);

  const updateCornQuest = useCallback((next) => {
    const previous = cornQuestRef.current;
    restoreCorn(next);
    const npub = accountRef.current?.npub;
    if (npub) saveStoryProgress(npub, { cornQuest: next });
    if (next !== previous && furthestQuest(previous, next, CORN_STAGES) === next) awardStep("centli", next);
  }, [awardStep, restoreCorn]);

  const restoreNote = useCallback((next) => {
    noteQuestRef.current = next;
    setNoteQuest(next);
    saveNoteQuest(next);
  }, []);

  const updateNoteQuest = useCallback((next) => {
    const previous = noteQuestRef.current;
    restoreNote(next);
    const npub = accountRef.current?.npub;
    if (npub) saveStoryProgress(npub, { noteQuest: next });
    if (next !== previous && furthestQuest(previous, next, NOTE_STAGES) === next) awardStep("amatl", next);
  }, [awardStep, restoreNote]);

  const restoreBird = useCallback((next) => {
    birdQuestRef.current = next;
    setBirdQuest(next);
    saveBirdQuest(next);
  }, []);

  const updateBirdQuest = useCallback((next) => {
    const previous = birdQuestRef.current;
    restoreBird(next);
    const npub = accountRef.current?.npub;
    if (npub) saveStoryProgress(npub, { birdQuest: next });
    if (next !== previous && furthestQuest(previous, next, BIRD_STAGES) === next) awardStep("huitzilin", next);
  }, [awardStep, restoreBird]);

  const restoreLevels = useCallback((next) => {
    levelsRef.current = next;
    setLevels(next);
    saveLevelStages(next);
  }, []);

  // A level only moves forward; its finished stage pays like a quest.
  const updateLevel = useCallback((id, stage) => {
    const previous = levelsRef.current[id] || "locked";
    if (previous === stage || furthestQuest(previous, stage, LEVEL_STAGES) !== stage) return;
    restoreLevels({ ...levelsRef.current, [id]: stage });
    const npub = accountRef.current?.npub;
    if (npub) saveStoryProgress(npub, { mictlan: { [id]: stage } });
    awardStep(id, stage);
  }, [awardStep, restoreLevels]);

  const restoreEndingStage = useCallback((next) => {
    endingRef.current = next;
    setEnding(next);
    saveEnding(next);
  }, []);

  const updateEnding = useCallback((next) => {
    const previous = endingRef.current;
    if (previous === next || furthestQuest(previous, next, ENDING_STAGES) !== next) return;
    restoreEndingStage(next);
    const npub = accountRef.current?.npub;
    if (npub) saveStoryProgress(npub, { endingQuest: next });
    awardStep("ending", next);
  }, [awardStep, restoreEndingStage]);

  // TEMPORARY, for testing: every quest back to the start, here and on the
  // account (or the account's progress would come back on the next load).
  // XP and its receipts stay, so a replayed quest doesn't pay or send a sat
  // again; the bar shows the gain and settles back.
  const resetQuests = useCallback(() => {
    restoreQuest("locked");
    restoreBone("locked");
    restoreCorn("locked");
    restoreNote("locked");
    restoreBird("locked");
    restoreLevels(Object.fromEntries(LEVELS.map((level) => [level.id, "locked"])));
    restoreEndingStage("locked");
    earsRef.current = [];
    setEars([]);
    saveCornEars([]);
    // The first walk's coaching comes back too.
    saveFirstWalkDone(false);
    setFirstWalkDone(false);
    const npub = accountRef.current?.npub;
    if (npub) {
      saveStoryProgress(npub, {
        firstQuest: "locked", boneQuest: "locked", cornQuest: "locked", noteQuest: "locked", birdQuest: "locked",
        mictlan: Object.fromEntries(LEVELS.map((level) => [level.id, "locked"])), endingQuest: "locked",
        firstWalk: { completed: false },
      });
    }
    closePanel();
  }, [closePanel, restoreBird, restoreBone, restoreCorn, restoreEndingStage, restoreLevels, restoreNote, restoreQuest]);

  // TEMPORARY, for testing parts 4 and 5 without replaying the game: only
  // Huitzilin's note and the hummingbird that follows it go back to the
  // start (here and on the account). Their XP receipts stay, so finishing
  // them again doesn't pay or send a sat.
  const resetNoteQuest = useCallback(() => {
    restoreNote("locked");
    restoreBird("locked");
    restoreLevels(Object.fromEntries(LEVELS.map((level) => [level.id, "locked"])));
    restoreEndingStage("locked");
    const npub = accountRef.current?.npub;
    if (npub) {
      saveStoryProgress(npub, {
        noteQuest: "locked", birdQuest: "locked", mictlan: Object.fromEntries(LEVELS.map((level) => [level.id, "locked"])), endingQuest: "locked",
      });
    }
    closePanel();
  }, [closePanel, restoreBird, restoreEndingStage, restoreLevels, restoreNote]);

  // TEMPORARY, for testing: jump straight to any map from Settings.
  const teleportTo = useCallback((id) => {
    scene.current?.goTo(id);
    closePanel();
  }, [closePanel]);

  // TEMPORARY, for testing: the quest log's Skip finishes a quest and every
  // unfinished one before it in the story (here and on the account). Its XP
  // is settled as for a quest finished before joining: no sat, no flourish.
  const skipQuest = useCallback((id) => {
    const index = STORY_CHAIN.indexOf(id);
    if (index < 0) return;
    const finish = new Set(STORY_CHAIN.slice(0, index + 1));
    const done = (key, current) => (finish.has(key) ? "learned" : current);
    const fields = {
      firstQuest: done("introduction", firstQuestRef.current),
      boneQuest: done("omitl", boneQuestRef.current),
      cornQuest: done("centli", cornQuestRef.current),
      noteQuest: done("amatl", noteQuestRef.current),
      birdQuest: done("huitzilin", birdQuestRef.current),
      mictlan: Object.fromEntries(LEVELS.map((level) => [level.id, done(level.id, levelsRef.current[level.id] || "locked")])),
      endingQuest: done("ending", endingRef.current),
    };
    // The last note home opens the crossing.
    if (fields.mictlan.chicunamictlan === "learned" && fields.endingQuest === "locked") fields.endingQuest = "active";
    restoreQuest(fields.firstQuest);
    restoreBone(fields.boneQuest);
    restoreCorn(fields.cornQuest);
    restoreNote(fields.noteQuest);
    restoreBird(fields.birdQuest);
    restoreLevels(fields.mictlan);
    restoreEndingStage(fields.endingQuest);
    cue("select");
    const npub = accountRef.current?.npub;
    if (!npub) return;
    saveStoryProgress(npub, fields);
    const steps = Object.assign({}, ...[...finish].map((key) => questReward(key, "learned")));
    settleVillageXp(npub, steps).then((total) => {
      if (accountRef.current?.npub === npub) setXp(total);
    }, (error) => console.warn("Could not settle NahuaStory XP", error));
  }, [restoreBird, restoreBone, restoreCorn, restoreEndingStage, restoreLevels, restoreNote, restoreQuest]);

  // Catches this device up with the account: the furthest quest progress on
  // either side wins, and the XP bar and Bitcoin recipient are the account's.
  const syncAccount = useCallback(async (npub) => {
    let saved;
    try {
      saved = await readStoryProgress(npub);
    } catch (error) {
      console.warn("Could not read NahuaStory progress", error);
      return null;
    }
    if (accountRef.current?.npub !== npub) return null;
    const progress = furthestQuest(firstQuestRef.current, saved.story?.firstQuest);
    if (progress !== firstQuestRef.current) restoreQuest(progress);
    const bones = furthestQuest(boneQuestRef.current, saved.story?.boneQuest, BONE_STAGES);
    if (bones !== boneQuestRef.current) restoreBone(bones);
    const cornStage = furthestQuest(cornQuestRef.current, saved.story?.cornQuest, CORN_STAGES);
    if (cornStage !== cornQuestRef.current) restoreCorn(cornStage);
    const noteStage = furthestQuest(noteQuestRef.current, saved.story?.noteQuest, NOTE_STAGES);
    if (noteStage !== noteQuestRef.current) restoreNote(noteStage);
    const birdStage = furthestQuest(birdQuestRef.current, saved.story?.birdQuest, BIRD_STAGES);
    if (birdStage !== birdQuestRef.current) restoreBird(birdStage);
    const savedLevels = saved.story?.mictlan || {};
    const levelStages = Object.fromEntries(LEVELS.map((level) => [
      level.id, furthestQuest(levelsRef.current[level.id] || "locked", savedLevels[level.id], LEVEL_STAGES),
    ]));
    if (LEVELS.some((level) => levelStages[level.id] !== levelsRef.current[level.id])) restoreLevels(levelStages);
    const endingStage = furthestQuest(endingRef.current, saved.story?.endingQuest, ENDING_STAGES);
    if (endingStage !== endingRef.current) restoreEndingStage(endingStage);
    if (saved.story?.firstWalk?.completed === true) {
      saveFirstWalkDone();
      setFirstWalkDone(true);
    }
    setXp(saved.xp);
    // Quests finished before joining (or before the game kept its own XP)
    // are paid now, without a sat or the +XP flourish.
    const receipts = saved.story?.xpReceipts || {};
    const unpaid = Object.fromEntries(Object.entries({
      ...questReward("introduction", progress),
      ...questReward("omitl", bones),
      ...questReward("centli", cornStage),
      ...questReward("amatl", noteStage),
      ...questReward("huitzilin", birdStage),
      ...Object.assign({}, ...LEVELS.map((level) => questReward(level.id, levelStages[level.id]))),
      ...questReward("ending", endingStage),
    }).filter(([step]) => !receipts[step]));
    if (Object.keys(unpaid).length) {
      settleVillageXp(npub, unpaid).then((total) => {
        if (accountRef.current?.npub === npub) setXp(total);
      }, (error) => console.warn("Could not settle NahuaStory XP", error));
    }
    recipientRef.current = saved.identity;
    setRecipient(saved.identity);
    if (seenInDocument({ bitcoinIntro: saved.bitcoinIntro, nahuaStory: saved.story })) rememberBitcoinIntro(npub);
    return { story: saved.story, progress, bones, cornStage, noteStage, birdStage, levelStages, endingStage };
  }, [restoreBird, restoreBone, restoreCorn, restoreEndingStage, restoreLevels, restoreNote, restoreQuest]);

  // Joining (or switching accounts) links this device to the account's user
  // document. Resolves to whether the account has been through NahuaStory's
  // onboarding (false if the document couldn't be read), or null if another
  // account took over meanwhile.
  const joinAccount = useCallback(async (npub, method) => {
    if (accountRef.current?.npub !== npub) {
      boneSlides.current.clear();
      setXp(restoreVillageXp(npub));
      recipientRef.current = "";
      setRecipient("");
    }
    rememberAccount({ npub, method, keyPrompted: method === "signedIn" });
    const synced = await syncAccount(npub);
    if (accountRef.current?.npub !== npub) return null;
    if (!synced) return false;
    const { story, progress, bones, cornStage, noteStage, birdStage, levelStages, endingStage } = synced;
    if (story?.keyPromptedAt && !accountRef.current.keyPrompted) {
      rememberAccount({ ...accountRef.current, keyPrompted: true });
    }
    saveStoryProgress(npub, {
      firstQuest: progress, boneQuest: bones, cornQuest: cornStage, noteQuest: noteStage, birdQuest: birdStage,
      mictlan: levelStages, endingQuest: endingStage,
    });
    return story?.onboarding?.completed === true;
  }, [rememberAccount, syncAccount]);

  const openOnboarding = useCallback(() => {
    scene.current?.setPaused(true);
    setPanel("onboarding");
    cue("open");
  }, []);

  // Creating an account or signing in (from the welcome or from settings)
  // lands here: an account new to NahuaStory gets the onboarding pages.
  const enterAccount = useCallback(async (npub, method) => {
    setJoining(true);
    const onboarded = await joinAccount(npub, method);
    setJoining(false);
    if (onboarded === null) return;
    if (onboarded) closePanel();
    else openOnboarding();
  }, [closePanel, joinAccount, openOnboarding]);

  // Recorded on the account once both pages are read. The key was shown, so
  // the end of the first quest won't show it again.
  const finishOnboarding = useCallback(() => {
    const current = accountRef.current;
    if (current) {
      const now = new Date().toISOString();
      rememberAccount({ ...current, keyPrompted: true });
      saveStoryProgress(current.npub, {
        onboarding: { completed: true, method: current.method, completedAt: now },
        keyPromptedAt: now,
      });
    }
    closePanel();
  }, [closePanel, rememberAccount]);

  // If the purse can't load, the scene comes back without a sound.
  const closeWallet = useCallback(() => {
    scene.current?.setPaused(false);
    setPanel(null);
  }, []);
  // The Bitcoin intro is shown once per account, here or in the language
  // app; its last step opens the coins.
  const purseIntroSeen = useBitcoinIntroSeen(accountNpub);
  const finishPurseIntro = useCallback(() => {
    markBitcoinIntroSeen(accountRef.current?.npub, "nahuaStory");
    cue("select");
  }, []);
  const chooseRecipient = useCallback((npub) => {
    recipientRef.current = npub;
    setRecipient(npub);
    const owner = accountRef.current?.npub;
    if (owner) saveBitcoinRecipient(owner, npub);
  }, []);

  const { generateNostrKeys } = identity;
  // One click: the keys this device holds (or makes now) are the account.
  const createAccount = useCallback(async () => {
    const keys = await generateNostrKeys("");
    const npub = keys?.npub || localStorage.getItem("local_npub");
    if (!npub) throw new Error("No account key was created");
    await enterAccount(npub, "created");
  }, [enterAccount, generateNostrKeys]);

  // Signing in from the welcome page and switching from settings both land here.
  const accountSwitched = useCallback(() => {
    const npub = localStorage.getItem("local_npub");
    if (npub) void enterAccount(npub, "signedIn");
    else closePanel();
  }, [closePanel, enterAccount]);
  const profile = usePublicProfile(identity, locale.translations, accountSwitched, PROFILE_OPTIONS);

  useEffect(() => {
    scene.current = createVillageScene(canvas.current, {
      onLocation: setLocation,
      onPlace: (id) => {
        setPlace(id);
        setEnteredPlace(id);
      },
      onInteract: (event) => interactRef.current?.(event),
      targets: {
        npc: npcTarget.current, portal: portalTarget.current, door: doorTarget.current,
        descent: descentTarget.current, up: upTarget.current, down: downTarget.current,
        dogHint: dogHintTarget.current,
        ...Object.fromEntries(PICKUPS.map(({ name }) => [name, pickupTargets.current[name].current])),
      },
    });
    if (startsOnWelcome.current) scene.current.setPaused(true);
    return () => {
      scene.current.destroy();
      scene.current = null;
    };
  }, []);

  // The bone lies by the kitchen while the quest is on, then rides in the dog's mouth.
  useEffect(() => {
    scene.current?.setBone({ onLane: boneQuest === "active", carried: boneQuest === "carrying" });
  }, [boneQuest]);

  // While Abuelo's quest is on, the ears not yet found lie in his milpa;
  // once all are found, one rides in the dog's mouth.
  useEffect(() => {
    scene.current?.setCorn({
      left: cornQuest === "active" ? farmEars.map((_, i) => i).filter((i) => !ears.includes(i)) : [],
      carried: cornQuest === "carrying",
    });
  }, [cornQuest, ears]);

  // The hummingbird's quest stage decides where it leads (and whether the
  // deeper portal is there).
  useEffect(() => {
    scene.current?.setHummingbird(birdQuest);
  }, [birdQuest]);

  // Act 2's progress decides where the deep portal leads, what's back up
  // top, and whether the memory on the ninth level is there yet.
  useEffect(() => {
    scene.current?.setStory({ stages: levels, ending, answered });
  }, [answered, ending, levels]);

  // Once Huitzilin's note is done, the hummingbird comes off the shawl to
  // the dog whenever he's in the village with nothing open.
  const noteDone = noteQuest === "learned";
  useEffect(() => {
    if (!noteDone || birdQuest !== "locked" || place !== "village" || panel) return undefined;
    const timer = window.setTimeout(() => scene.current?.summonHummingbird(), SUMMON_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [birdQuest, noteDone, panel, place]);

  // Picking up the bone carries it to Xolotl. Picking up an ear: count it,
  // and once all are found, carry them to Abuelo. The hummingbird's news
  // comes here too.
  useEffect(() => {
    interactRef.current = (event) => {
      if (event.type === "guide") {
        followHummingbird(event.id);
        return;
      }
      if (event.type === "level" || event.type === "trial" || (event.type === "pickup" && event.id === "memory")) {
        followDescent(event);
        return;
      }
      if (event.type === "pickup" && event.id === "omitl") {
        if (boneQuestRef.current === "active") {
          updateBoneQuest("carrying");
          cue("interact");
        }
        return;
      }
      if (event.type !== "pickup" || event.id !== "centli" || cornQuestRef.current !== "active") return;
      const next = [...new Set([...earsRef.current, event.index])];
      earsRef.current = next;
      setEars(next);
      saveCornEars(next);
      cue("interact");
      villageToast({ title: `${corn.found} ${next.length} / ${farmEars.length}`, status: "success", duration: 2200 });
      if (next.length >= farmEars.length) updateCornQuest("carrying");
    };
  });

  // A device that already joined catches up with the account on load (and
  // picks the onboarding back up if it was left halfway), then loads the
  // wallet once the scene is up so sats go out with the first award.
  useEffect(() => {
    if (!joined) return undefined;
    void syncAccount(joined.npub).then((synced) => {
      if (synced && synced.story?.onboarding?.completed !== true && !panelRef.current) openOnboarding();
    });
    let timer = 0;
    const cancel = afterPublicPaint(() => {
      timer = window.setTimeout(() => void hydrateVillageWallet(accountRef.current?.npub), WALLET_DELAY_MS);
    });
    return () => {
      cancel();
      window.clearTimeout(timer);
    };
  }, [joined, openOnboarding, syncAccount]);

  useEffect(() => {
    saveVillageXp(accountRef.current?.npub, xp);
  }, [xp]);

  useEffect(() => {
    if (!xpGain) return undefined;
    const timer = window.setTimeout(() => setXpGain(null), XP_GAIN_MS);
    return () => window.clearTimeout(timer);
  }, [xpGain]);

  useEffect(() => {
    panelRef.current = panel;
    scene.current?.setFrozen(COVERING_PANELS.has(panel));
  }, [panel]);

  // The quest helper: what to do next, and an arrow pointing the way.
  const objective = useMemo(() => nextObjective({
    intro: firstQuest, bone: boneQuest, corn: cornQuest, note: noteQuest, bird: birdQuest, ears, levels, ending, answered,
  }), [answered, birdQuest, boneQuest, cornQuest, ears, ending, firstQuest, levels, noteQuest]);
  const firstWalk = !firstWalkDone && FIRST_WALK_STEPS.has(objective?.key);
  // After Xolotl's quest the helper only says the next step for a moment.
  const { bubble: guideBubble, tap: guideTap } = useVillageGuide({
    objective, panel, place, scene, copy, guide, tutorial: firstWalk, brief: boneQuest === "learned",
  });
  // Who wears a quest marker (the step is a word with them), and which way
  // out the helper is pointing to.
  const questHere = Boolean(objective?.talks && objective.place === place);
  const nextExit = guideExit(objective, place)?.name ?? null;
  const exitCue = (name) => (
    <TapCue next={nextExit === name} label={guideTap?.target === name ? guideTap.label : undefined} />
  );

  // Through the first portal, the first walk is done.
  useEffect(() => {
    if (firstWalkDone || place !== "mictlan") return;
    setFirstWalkDone(true);
    saveFirstWalkDone();
    const npub = accountRef.current?.npub;
    if (npub) saveStoryProgress(npub, { firstWalk: { completed: true, completedAt: new Date().toISOString() } });
  }, [firstWalkDone, place]);

  // Music is on by default. Browsers hold it until the first tap or key,
  // so every gesture also nudges it (and the sound effects) awake.
  useEffect(() => {
    const player = createVillageMusic();
    music.current = player;
    const voicePlayer = createVillageVoice();
    speech.current = voicePlayer;
    if (musicPreference()) void player.play();
    function unlock() {
      unlockSound();
      voicePlayer.unlock();
      player.resume();
    }
    function visibility() {
      if (document.hidden) player.suspend();
      else player.resume();
    }
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("keydown", unlock, true);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
      document.removeEventListener("visibilitychange", visibility);
      voicePlayer.destroy();
      speech.current = null;
      player.destroy();
      music.current = null;
    };
  }, []);

  // Record ahead: once a conversation is the next step, its lines get ready
  // in the background (downloaded if saved, recorded if not), so they play
  // at once when the player gets there.
  const nextStep = objective?.key;
  useEffect(() => {
    if (!nextStep) return;
    for (const line of linesAhead(nextStep, locale.language)) speech.current?.prepare(line, voice);
  }, [locale.language, nextStep, voice]);

  function toggleMusic() {
    const next = !musicOn;
    setMusicOn(next);
    saveMusicPreference(next);
    if (next) void music.current?.play();
    else music.current?.pause();
    cue("select");
  }

  function openPanel(nextPanel) {
    scene.current?.setPaused(true);
    setPanel(nextPanel);
    cue("open");
  }

  const cancelGreeting = useCallback(() => {
    scene.current?.endGreeting();
    closePanel();
  }, [closePanel]);

  function openQuest(id) {
    setQuestId(id);
    setPanel("quest");
    cue("open");
  }

  // `target: "bird"` turns the dog to the hummingbird; `onClose` replaces
  // what closing the dialogue early does.
  function startDialogue(lines, finish, { target, onClose } = {}) {
    speech.current?.unlock();
    scene.current?.beginGreeting(target);
    setDialogue({ lines, finish, close: onClose });
    setPanel("dialogue");
    cue("open");
  }

  // The speaker's face follows the line playing (Huitzilin's, at the river).
  const followLine = useCallback((line) => {
    scene.current?.setNpcMood(line?.mood);
  }, []);

  // Huitzilin's note, in Nahuatl. Opened beside Xochitl, it offers to
  // translate it for her.
  function openLetter(translates = false) {
    setLetterTranslates(translates);
    // While the note is read, Huitzilin's opening line and the dog's translation get ready.
    if (translates) {
      const [first, second] = noteTranslation();
      speech.current?.prepare(first, voice);
      speech.current?.prepare(second, voice);
    }
    scene.current?.setPaused(true);
    setPanel("letter");
    cue("open");
  }

  // The dog reads the note to Xochitl in her language, line by line, and she
  // thanks him. That finishes the quest, and the note's lesson opens as a
  // review of what it said.
  function noteTranslation() {
    return noteTranslationLines(locale.language);
  }

  function translateNote() {
    startDialogue(noteTranslation(), () => {
      updateNoteQuest("learned");
      scene.current?.endGreeting();
      openNote("amatl", { status: note.completed });
    });
  }

  // Once the first three quests are done, Xochitl (in the player's own
  // language) says her grandmother left her a note she can't read, and the
  // note opens for the dog to translate. Until he has, talking to her opens
  // the note again.
  function talkToXochitl() {
    const carried = carriedFor("xochitl");
    if (carried) {
      deliverNote(carried);
      return;
    }
    const noteReady = boneQuestRef.current === "learned" && cornQuestRef.current === "learned";
    if (firstQuest === "active") {
      setQuestId("introduction");
      openPanel("quest");
    } else if (firstQuest === "learned" && noteReady && noteQuestRef.current === "locked") {
      startDialogue(xochitlNoteLines(note.xochitl, locale.language), () => {
        updateNoteQuest("active");
        scene.current?.endGreeting();
        openLetter(true);
      });
    } else if (firstQuest === "learned" && noteQuestRef.current === "active") {
      openLetter(true);
    } else if (firstQuest === "learned") {
      startDialogue(repeatGreeting, cancelGreeting);
    } else {
      startDialogue(greeting, () => {
        updateQuest("active");
        scene.current?.endGreeting();
        openQuest("introduction");
      });
    }
  }

  // Xolotl asks for a bone, thanks you when you bring one, and is glad to see you after.
  function talkToXolotl() {
    const stage = boneQuestRef.current;
    if (stage === "active") {
      setQuestId("omitl");
      openPanel("quest");
    } else if (stage === "carrying") {
      startDialogue([...xolotlEating, ...xolotlThanks], () => {
        updateBoneQuest("learned");
        scene.current?.endGreeting();
        openNote("omitl", { status: bone.completed, slide: boneReviewStart(boneSlides.current) });
      });
    } else if (stage === "learned") {
      startDialogue(xolotlThanks, cancelGreeting);
    } else {
      startDialogue(xolotlGreeting, () => {
        updateBoneQuest("active");
        scene.current?.endGreeting();
        openQuest("omitl");
      });
    }
  }

  // Abuelo knows the dog by name. The dog asks if he's hungry; he is. Bring
  // him corn and he thanks you, and says what he misses. Once it's done, the
  // lesson opens as a review of everything that was said.
  function talkToAbuelo() {
    const carried = carriedFor("abuelo");
    if (carried) {
      deliverNote(carried);
      return;
    }
    const stage = cornQuestRef.current;
    if (stage === "active") {
      setQuestId("centli");
      openPanel("quest");
    } else if (stage === "carrying") {
      startDialogue(abueloThanks, () => {
        updateCornQuest("learned");
        scene.current?.endGreeting();
        openNote("centli", { status: corn.completed });
      });
    } else if (stage === "learned") {
      startDialogue(abueloRepeat, cancelGreeting);
    } else {
      const [hello, question, response] = abueloGreeting;
      startDialogue([hello, { ...question, hold: true, answer: corn }, response], () => {
        updateCornQuest("active");
        scene.current?.endGreeting();
        openQuest("centli");
      });
    }
  }

  // The hummingbird says "¡Xinechtoka!" (follow me), and the quest is on,
  // however the line ends.
  function startFollowing() {
    if (birdQuestRef.current === "locked") updateBirdQuest("active");
    scene.current?.endGreeting();
    openQuest("huitzilin");
  }

  // What the hummingbird reports as it leads the way down.
  function followHummingbird(id) {
    const stage = birdQuestRef.current;
    if (id === "arrived" && stage === "locked" && !panelRef.current) {
      startDialogue(hummingbirdCall, startFollowing, { target: "bird", onClose: startFollowing });
    } else if (id === "awake" && stage === "active") {
      updateBirdQuest("awake");
      cue("interact");
    } else if (id === "open" && (stage === "active" || stage === "awake")) {
      updateBirdQuest("open");
      cue("open");
    } else if (id === "through") {
      cue("interact");
    } else if (id === "her" && stage !== "learned" && !panelRef.current) {
      talkToHuitzilin();
    }
  }

  // Act 2: a level entered, its trial's news, her memory found.
  function followDescent(event) {
    const level = levelById[event.level];
    if (!level) return;
    if (event.type === "level") {
      // The first time down to the next level, its trial is explained.
      const next = currentLevel(levelsRef.current);
      if (birdQuestRef.current === "learned" && next.id === level.id
        && (levelsRef.current[level.id] || "locked") === "locked") {
        updateLevel(level.id, "active");
        const hint = descent.hints[hintKey(level.trial)];
        if (hint) villageToast({ title: hint, status: "info", duration: 6000 });
      }
    } else if (event.type === "trial" && event.id === "hint") {
      const hint = descent.hints[hintKey(level.trial)];
      if (hint) villageToast({ title: hint, status: "info", duration: 5000 });
    } else if (event.type === "trial" && event.id === "knock") {
      cue("select");
    } else if (event.type === "trial" && event.id === "word") {
      cue("interact");
      villageToast({
        title: descent.hints.words.replace("{word}", event.word).replace("{n}", event.count).replace("{total}", event.total),
        status: "success", duration: 2200,
      });
    } else if (event.type === "pickup") {
      const stage = levelsRef.current[level.id] || "locked";
      if (stage !== "locked" && stage !== "active") return;
      updateLevel(level.id, "active");
      updateLevel(level.id, "carrying");
      cue("interact");
      villageToast({ title: descent.found, description: descent.quests[level.id], status: "success", duration: 3200 });
    }
  }

  // The level whose note is in the dog's mouth, if it's for `who`.
  function carriedFor(who) {
    return LEVELS.find((level) => levelsRef.current[level.id] === "carrying" && level.recipient === who) || null;
  }

  // Bringing a note home: the opener, then the note itself in Nahuatl.
  function deliverNote(level) {
    const lines = deliveryLines(level, descent, locale.language);
    startDialogue(lines.slice(0, 1), () => {
      scene.current?.endGreeting();
      setDelivery(level.id);
      scene.current?.setPaused(true);
      setPanel("memoryLetter");
      cue("open");
    });
  }

  // Reading it: the dog translates, or Xochitl or Weyitatah read it
  // themselves; they answer, and the note is home. Its lesson opens as a review.
  function readNote() {
    const level = levelById[delivery];
    if (!level) return;
    startDialogue(deliveryLines(level, descent, locale.language).slice(1), () => {
      updateLevel(level.id, "learned");
      if (level.id === "chicunamictlan") updateEnding("active");
      scene.current?.endGreeting();
      setDelivery(null);
      laterAfter.current = level.id;
      openNote(level.id, { status: quest.completed });
    });
  }

  // The journey through Mictlan takes four years. Once a note's lesson is
  // closed the day ends: "3 months later…", and he's back on Huitzilin's
  // landing beside her, instead of walking all the way down again. A lesson
  // reopened from the quest log just closes.
  function closeMemoryNote() {
    const level = levelById[laterAfter.current];
    laterAfter.current = null;
    if (!level?.later) {
      closePanel();
      return;
    }
    scene.current?.setPaused(true);
    setLater({ chapter: `${level.n} · ${descent.quests[level.id]}`, text: laterText(locale.language, level.later) });
    setPanel("later");
  }

  function moveOnLater() {
    scene.current?.goTo("apanohuayan", huitzilin.x - 60, { facing: 1, turn: false });
  }

  function finishLater() {
    setLater(null);
    closePanel();
  }

  // Mictecacihuatl asks who he is; once he has answered, she keeps his place.
  function talkToMictecacihuatl() {
    const stage = levelsRef.current.chicunamictlan;
    if (answered || stage === "carrying" || stage === "learned") {
      startDialogue(mictecacihuatlLines([[MICTECACIHUATL.place, descent.gloss.place]]), cancelGreeting);
      return;
    }
    startDialogue(mictecacihuatlLines([[MICTECACIHUATL.ask, descent.gloss.ask]]), () => {
      scene.current?.endGreeting();
      setPanel("choice");
    });
  }

  function answerMictecacihuatl(choice) {
    if (choice !== MICTECACIHUATL.correct) {
      startDialogue(mictecacihuatlLines([[MICTECACIHUATL.no, descent.gloss.no]]), () => {
        scene.current?.endGreeting();
        setPanel("choice");
      });
      return;
    }
    startDialogue([
      identityAnswer(),
      ...mictecacihuatlLines([[MICTECACIHUATL.place, descent.gloss.place]]),
    ], () => {
      setAnswered(true);
      scene.current?.endGreeting();
      closePanel();
    });
  }

  // The end: she can rest now. They say goodbye, and he swims out with her.
  function crossWithHer() {
    startDialogue(finaleLines(descent.gloss), () => {
      scene.current?.endGreeting();
      setPanel("finale");
      scene.current?.playFinale(() => {
        updateEnding("learned");
        // The end card freezes the canvas. Let the page turn reveal the
        // starting courtyard first, including when the player chooses review.
        scene.current?.goTo("village", undefined, { onArrive: () => openPanel("ending") });
      });
    });
  }

  // Huitzilin can't believe it's him, asks what he's doing here, and is
  // overjoyed. That finishes the quest, and its lesson opens as a review of
  // what was said. After that she's simply glad to see him.
  function talkToHuitzilin() {
    if (endingRef.current === "active") {
      crossWithHer();
      return;
    }
    if (birdQuestRef.current === "learned") {
      startDialogue(huitzilinRepeat, cancelGreeting);
      return;
    }
    startDialogue(reunionLines(descent.gloss), () => {
      updateBirdQuest("learned");
      scene.current?.endGreeting();
      openNote("huitzilin", { status: bird.completed });
    });
  }

  function talkToNpc() {
    if (panel) return;
    if (place === "mictlan") talkToXolotl();
    else if (place === "farm") talkToAbuelo();
    else if (place === "apanohuayan") talkToHuitzilin();
    else if (place === "chicunamictlan") talkToMictecacihuatl();
    else talkToXochitl();
  }

  // A tap sends the dog trotting over; he goes through, or picks the bone up.
  function enterPortal() {
    if (panel) return;
    scene.current?.approach("portal", () => {
      cue("interact");
      scene.current?.cross();
    });
  }

  // The lone door at the end of the milpa opens onto Abuelo's farm, and back.
  function enterDoor() {
    if (panel) return;
    scene.current?.approach("door", () => {
      cue("interact");
      scene.current?.cross("door");
    });
  }

  // The deep portals between Apanohuayan and the levels below.
  function enterPassage(name) {
    if (panel) return;
    scene.current?.approach(name, () => {
      cue("interact");
      scene.current?.cross(name);
    });
  }

  // The deeper portal, from Itzcuintlan down to Apanohuayan and back.
  function enterDescent() {
    if (panel) return;
    scene.current?.approach("descent", () => {
      cue("interact");
      scene.current?.cross("descent");
    });
  }

  // A tap on something to pick up sends the dog trotting over; he picks it
  // up as he reaches it, the same as walking over it.
  function pickUp(name) {
    if (panel) return;
    scene.current?.approach(name);
  }

  function pickupLabel({ kind, word }) {
    if (kind === "bone") return copy.bone;
    if (kind === "corn") return corn.found;
    if (kind === "memory") return note.quest;
    return word;
  }

  function openNote(id = questId, from = null) {
    scene.current?.setPaused(true);
    setQuestId(id);
    setNoteFrom(from);
    setPanel("note");
    cue("open");
  }

  // The first quest ends with the account's key, once, for accounts made here.
  const finishQuestNotice = useCallback(() => {
    const current = accountRef.current;
    if (current?.method !== "created" || current.keyPrompted) {
      closePanel();
      return;
    }
    rememberAccount({ ...current, keyPrompted: true });
    saveStoryProgress(current.npub, { keyPromptedAt: new Date().toISOString() });
    setIntroduction("");
    setPanel("saveKey");
    cue("open");
  }, [closePanel, rememberAccount]);

  function finishIntroduction(line) {
    updateQuest("learned");
    setIntroduction(line);
    openQuest("introduction");
  }

  const inMictlan = place === "mictlan";
  const onFarm = place === "farm";
  const atCrossing = place === "apanohuayan";
  const deepLevel = levelById[place];
  const placeName = deepLevel ? `${deepLevel.name}, ${descent.realms[deepLevel.id]}`
    : atCrossing ? copy.apanohuayan : inMictlan ? copy.underworld : onFarm ? copy.farm : copy.village;
  const zoneNames = deepLevel ? [deepLevel.name, descent.realms[deepLevel.id]] : atCrossing
    ? copy.apanohuayanZones
    : inMictlan ? copy.mictlanZones : onFarm ? copy.farmZones : copy.zones;
  const npcName = deepLevel ? "Mictecacihuatl"
    : atCrossing ? huitzilin.name : inMictlan ? xolotl.name : onFarm ? abuelo.name : xochitl.name;
  const questCopy = { omitl: bone, centli: corn, amatl: note, huitzilin: bird }[questId] || quest;
  // A notice's Learn button; the corn and hummingbird lessons wait until
  // their quests are done (they open as reviews).
  const learnFromNotice = questId === "centli" || questId === "huitzilin" ? null : () => openNote(questId);
  // The quest log: until the note is translated it's read; after, its lesson
  // opens (noteDone, above).

  const steerScene = useCallback((value) => {
    scene.current?.steer(value);
  }, []);

  return (
    <main className="nahuatl-village" lang={locale.language} aria-label={placeName}>
      <VillageSayContext.Provider value={listen}>
      {identity.identityRuntime}
      <TouchStick disabled={Boolean(panel)} onSteer={steerScene}>
        <canvas ref={canvas} role="img" aria-label={placeName} />
        <p className="nahuatl-sr" aria-live="polite">{zoneNames[location]}</p>
        <button ref={npcTarget} hidden type="button" className="nahuatl-npc"
          aria-label={npcName} aria-haspopup="dialog" onClick={talkToNpc}>
          {guideTap?.target === "npc" ? <TapCue label={guideTap.label} /> : questHere ? <QuestMark /> : null}
        </button>
        <button ref={portalTarget} hidden type="button" className="nahuatl-npc nahuatl-portal nahuatl-exit"
          aria-label={copy.portal} onClick={enterPortal}>
          {exitCue("portal")}
        </button>
        <button ref={doorTarget} hidden type="button" className="nahuatl-npc nahuatl-exit nahuatl-exit--door"
          aria-label={copy.door} onClick={enterDoor}>
          {exitCue("door")}
        </button>
        {PICKUPS.map((item) => (
          <button key={item.name} ref={pickupTargets.current[item.name]} hidden type="button" className="nahuatl-npc"
            aria-label={pickupLabel(item)} onClick={() => pickUp(item.name)} />
        ))}
        <button ref={descentTarget} hidden type="button" className="nahuatl-npc nahuatl-portal nahuatl-exit"
          aria-label={copy.descent} onClick={enterDescent}>
          {exitCue("descent")}
        </button>
        <button ref={upTarget} hidden type="button" className="nahuatl-npc nahuatl-portal nahuatl-exit"
          aria-label={copy.ascent} onClick={() => enterPassage("up")}>
          {exitCue("up")}
        </button>
        <button ref={downTarget} hidden type="button" className="nahuatl-npc nahuatl-portal nahuatl-exit"
          aria-label={copy.descent} onClick={() => enterPassage("down")}>
          {exitCue("down")}
        </button>
        <VillageGuideBubble anchorRef={dogHintTarget} bubble={guideBubble} />
      </TouchStick>
      <VillageXpBar xp={xp} gain={xpGain} copy={copy} />
      <VillageZoneBanner place={enteredPlace} blocked={COVERING_PANELS.has(panel) || panel === "later"} copy={copy} />
      <VillageToasts />
      <nav className="nahuatl-hud" inert={panel === "finale" || panel === "later"}>
        <button type="button" className="nahuatl-hud-button" aria-label={copy.log} title={copy.log}
          aria-haspopup="dialog" onClick={() => openPanel("codex")}>
          <PixelIcon paint={scrollIcon} />
        </button>
        <button type="button" className="nahuatl-hud-button" aria-label={copy.bitcoin} title={copy.bitcoin}
          aria-haspopup="dialog" aria-expanded={panel === "bitcoin"} onClick={() => openPanel("bitcoin")}>
          <PixelIcon paint={bitcoinIcon} />
        </button>
        <button type="button" className="nahuatl-hud-button" aria-label={copy.settings} title={copy.settings}
          aria-haspopup="dialog" aria-expanded={panel === "settings"} onClick={() => openPanel("settings")}>
          <PixelIcon paint={settingsIcon} />
        </button>
      </nav>
      {panel === "codex" && (
        <VillageCodex onClose={closePanel}
          onLearn={(id) => (id === "amatl" && !noteDone ? openLetter() : openNote(id))}
          copy={copy}
          locale={locale} learnLabel={quest.learn} onSkip={ON_LOCALHOST ? skipQuest : undefined}
          onSkipAll={ON_LOCALHOST ? () => skipQuest(STORY_CHAIN.at(-1)) : undefined}
          quests={{
            introduction: { status: firstQuest, title: quest.quest },
            omitl: { status: boneQuest, title: bone.quest },
            centli: { status: cornQuest, title: corn.quest, review: true },
            amatl: { status: noteQuest, title: note.quest, action: noteDone ? undefined : note.learn },
            huitzilin: { status: birdQuest, title: bird.quest, review: true },
            ...Object.fromEntries(LEVELS.map((level) => [level.id, {
              status: levels[level.id] || "locked", title: descent.quests[level.id], review: true,
            }])),
            ending: { status: ending, title: descent.quests.ending, review: true },
          }} />
      )}
      {panel === "settings" && (
        <VillageSettings onClose={closePanel} locale={locale} copy={copy} profile={profile} voice={voice}
          music={musicOn} onMusic={toggleMusic} place={place}
          onTeleport={ON_LOCALHOST ? teleportTo : undefined}
          onResetQuests={ON_LOCALHOST ? resetQuests : undefined}
          onResetNote={ON_LOCALHOST ? resetNoteQuest : undefined}
          onVoice={(choice) => {
            setVoice(choice);
            saveVoicePreference(choice);
            cue("select");
          }} />
      )}
      {panel === "dialogue" && dialogue && (
        <VillageGreeting key={dialogue.lines.map((line) => line.text).join("|")} lines={dialogue.lines}
          onClose={dialogue.close || cancelGreeting} onFinish={dialogue.finish} onLine={followLine} locale={locale}
          voice={voice} player={speech.current} copy={copy} />
      )}
      {panel === "quest" && (
        <VillageQuestNotice quest={questCopy} next={copy.next} locale={locale} introduction={introduction}
          onLearn={learnFromNotice}
          onClose={introduction ? finishQuestNotice : closePanel} />
      )}
      {panel === "letter" && (
        <VillageLetter label={note.quest} next={copy.next} dir={locale.pageDirection} onClose={closePanel}
          action={letterTranslates && noteQuest === "active" ? { label: note.translate, onClick: translateNote } : null} />
      )}
      {panel === "note" && questId === "amatl" && (
        <VillageLetterNote quest={note} copy={copy} locale={locale} status={noteFrom?.status} onClose={closePanel} />
      )}
      {panel === "note" && isLevel(questId) && (
        <VillageMemoryNote levelId={questId} words={descent} quest={quest} copy={copy} locale={locale} status={noteFrom?.status}
          onClose={closeMemoryNote} />
      )}
      {panel === "later" && later && (
        <VillageLater chapter={later.chapter} text={later.text} dir={locale.pageDirection}
          onCovered={moveOnLater} onDone={finishLater} />
      )}
      {panel === "memoryLetter" && delivery && (
        <VillageLetter label={descent.quests[delivery]} next={copy.next} dir={locale.pageDirection} onClose={closePanel}
          lines={levelById[delivery].note}
          action={{ label: levelById[delivery].recipient === "abuelo" ? descent.letter.give : descent.letter.read, onClick: readNote }} />
      )}
      {panel === "choice" && (
        <VillageChoice title={descent.choice.title} question={MICTECACIHUATL.ask} answers={MICTECACIHUATL.answers}
          dir={locale.pageDirection} onAnswer={answerMictecacihuatl} onClose={closePanel} />
      )}
      {panel === "ending" && (
        <VillageEnding words={descent.end} copy={copy} locale={locale}
          onReview={() => openNote("ending", { status: quest.completed })} onClose={closePanel} />
      )}
      {panel === "note" && questId === "ending" && (
        <VillageEndingNote words={descent} quest={quest} copy={copy} locale={locale} status={noteFrom?.status}
          onClose={closePanel} />
      )}
      {panel === "note" && questId === "huitzilin" && (
        <VillageBirdNote quest={bird} copy={copy} locale={locale} status={noteFrom?.status} onClose={closePanel} />
      )}
      {panel === "note" && questId === "omitl" && (
        <VillageBoneNote quest={bone} copy={copy} locale={locale} completed={boneQuest === "learned"}
          status={noteFrom?.status} initialSlide={noteFrom?.slide} onSlide={recordBoneSlide} onClose={closePanel} />
      )}
      {panel === "note" && questId === "centli" && (
        <VillageCornNote quest={corn} copy={copy} locale={locale} completed={cornQuest === "learned"}
          status={noteFrom?.status} onClose={closePanel} />
      )}
      {panel === "note" && questId === "introduction" && (
        <VillageIntroductionNote quest={quest} copy={copy} locale={locale} completed={firstQuest === "learned"}
          onComplete={finishIntroduction} onClose={closePanel} />
      )}
      {panel === "welcome" && (
        <VillageWelcome copy={copy} locale={locale} profile={profile} onCreate={createAccount} joining={joining} />
      )}
      {panel === "onboarding" && (
        <VillageOnboarding copy={copy} locale={locale} profile={profile} onFinish={finishOnboarding} />
      )}
      {panel === "saveKey" && (
        <VillageSaveKey copy={copy} quest={quest} locale={locale} profile={profile} onClose={closePanel} />
      )}
      {panel === "bitcoin" && (
        <FeatureErrorBoundary fallback={() => <ClosesOnMount onClose={closeWallet} />}>
          <Suspense fallback={null}>
            <VillageWallet npub={accountNpub} recipient={recipient} onRecipient={chooseRecipient} locale={locale}
              onClose={closePanel} onHistory={() => setPanel("transactions")}
              introSeen={purseIntroSeen} onIntroSeen={finishPurseIntro} />
          </Suspense>
        </FeatureErrorBoundary>
      )}
      {panel === "transactions" && (
        <FeatureErrorBoundary fallback={() => <ClosesOnMount onClose={closeWallet} />}>
          <Suspense fallback={null}>
            <NutzapTransactionsDrawer isOpen onClose={() => setPanel("bitcoin")} userLanguage={locale.language}
              visualStyle="paper" />
          </Suspense>
        </FeatureErrorBoundary>
      )}
      </VillageSayContext.Provider>
    </main>
  );
}
