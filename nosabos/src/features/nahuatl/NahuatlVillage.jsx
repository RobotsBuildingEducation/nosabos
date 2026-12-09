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
import VillageBoneNote from "./VillageBoneNote.jsx";
import VillageCornNote from "./VillageCornNote.jsx";
import VillageLetter from "./VillageLetter.jsx";
import VillageLetterNote from "./VillageLetterNote.jsx";
import { getVillageBoneCopy } from "./villageBoneCopy.js";
import { getVillageCornCopy } from "./villageCornCopy.js";
import { getVillageIntroCopy } from "./villageIntroCopy.js";
import { getVillageNoteCopy, huitzilinNote } from "./villageNoteCopy.js";
import { getVillageGuideCopy } from "./villageGuideCopy.js";
import { nextObjective } from "./villageGuide.js";
import { useVillageGuide } from "./useVillageGuide.js";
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
  BONE_STAGES, CORN_STAGES, NOTE_STAGES, restoreBoneQuest, restoreCornEars, restoreCornQuest, restoreFirstQuest,
  restoreNoteQuest, saveBoneQuest, saveCornEars, saveCornQuest, saveFirstQuest, saveNoteQuest,
} from "./villageQuest.js";
import { farmEars } from "./villageQuestProps.js";
import {
  abueloGreeting, abueloRepeat, abueloThanks, createVillageVoice, greeting, repeatGreeting, saveVoicePreference,
  dogTranslationLines, voicePreference, xochitlNoteLines, xochitlThanksLines, xolotlGreeting, xolotlThanks,
} from "./villageVoice.js";
import { abuelo } from "./abuelo.js";
import { xochitl } from "./xochitl.js";
import { xolotl } from "./xolotl.js";
import VillageCodex from "./VillageCodex.jsx";
import { VillageSayContext } from "./villageSayContext.js";
import { createVillageMusic, cue, musicPreference, saveMusicPreference, unlockSound } from "./villageAudio.js";
import { bitcoinIcon, scrollIcon, settingsIcon } from "./villageIcons.js";
import { createVillageScene } from "./villageScene.js";
import "./NahuatlVillage.css";

// The purse (the app's wallet as a codex page) loads the first time the coin
// is tapped; its transactions are the app's own list.
const VillageWallet = lazy(() => import("./VillageWallet.jsx"));
const NutzapTransactionsDrawer = lazy(() => import("../../components/NutzapTransactionsDrawer.jsx"));

// Sign-in, key and profile messages come up as the game's own toasts.
const PROFILE_OPTIONS = { toast: villageToast };
const STICK_RADIUS = 46;
// Panels with a full backdrop hide the scene, so it stops drawing behind them.
// Dialogue and quest notices sit under the HUD over a live scene.
const COVERING_PANELS = new Set([
  "codex", "settings", "note", "letter", "welcome", "onboarding", "saveKey", "bitcoin", "transactions",
]);
const XP_GAIN_MS = 2000;
// TEMPORARY: the quest reset in Settings is only offered on a local dev server.
const ON_LOCALHOST = typeof window !== "undefined"
  && ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
const WALLET_DELAY_MS = 1600;
const DEAD_ZONE = 0.14;

// Touch steering stays anchored while a sideways drag on the right moves the dog.
function TouchStick({ onSteer }) {
  const base = useRef(null);
  const knob = useRef(null);
  const touch = useRef(null);

  function move(event) {
    const t = touch.current;
    if (!t || event.pointerId !== t.id) return;
    let dx = event.clientX - t.x,
      dy = event.clientY - t.y;
    const length = Math.hypot(dx, dy);
    if (length > STICK_RADIUS) {
      dx *= STICK_RADIUS / length;
      dy *= STICK_RADIUS / length;
    }
    knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
    const amount = Math.abs(dx) / STICK_RADIUS;
    const walk = amount < DEAD_ZONE ? 0 : (amount - DEAD_ZONE) / (1 - DEAD_ZONE);
    onSteer(Math.sign(dx) * walk);
  }

  function end(event) {
    if (!touch.current || event.pointerId !== touch.current.id) return;
    touch.current = null;
    base.current.classList.remove("is-held");
    knob.current.style.transform = "";
    onSteer(0);
  }

  return (
    <div className="nahuatl-stick" aria-hidden="true"
      onPointerDown={(event) => {
        if (touch.current || (event.pointerType === "mouse" && event.button !== 0)) return;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // The pointer may already be gone; moves still arrive while it's down.
        }
        touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        base.current.classList.add("is-held");
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}>
      <div className="nahuatl-stick-base" ref={base}>
        <i ref={knob} />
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
function linesAhead(key, language) {
  switch (key) {
    case "introduction:locked": return greeting;
    case "omitl:locked": return xolotlGreeting;
    case "omitl:active":
    case "omitl:carrying": return xolotlThanks;
    case "centli:locked": return abueloGreeting;
    case "centli:active":
    case "centli:carrying": return abueloThanks;
    case "amatl:locked":
      return [...xochitlNoteLines(getVillageNoteCopy(language).xochitl, language), ...noteTranslationLines(language)];
    case "amatl:active": return noteTranslationLines(language);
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
  const boneTarget = useRef(null);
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
  const [boneQuest, setBoneQuest] = useState(restoreBoneQuest);
  const boneQuestRef = useRef(boneQuest);
  const [cornQuest, setCornQuest] = useState(restoreCornQuest);
  const cornQuestRef = useRef(cornQuest);
  const [noteQuest, setNoteQuest] = useState(restoreNoteQuest);
  const noteQuestRef = useRef(noteQuest);
  // The open note offers to translate it for Xochitl (opened beside her).
  const [letterTranslates, setLetterTranslates] = useState(false);
  // The realm banner is on screen (the quest helper waits for it).
  const [bannerUp, setBannerUp] = useState(false);
  // The ears of corn already picked up (indices into farmEars).
  const [ears, setEars] = useState(restoreCornEars);
  const earsRef = useRef(ears);
  // The scene reports pickups here; set each render so it sees current state.
  const interactRef = useRef(null);
  // Which quest the open notice or note is about: "introduction", "omitl", "centli" or "amatl".
  const [questId, setQuestId] = useState("introduction");
  const [dialogue, setDialogue] = useState(null);
  // A lesson opened from inside a quest, and the status line it opens with.
  const [noteFrom, setNoteFrom] = useState(null);
  const locale = useLinksLanguage();
  const copy = getVillageCopy(locale.language);
  const quest = getVillageIntroCopy(locale.language);
  const bone = getVillageBoneCopy(locale.language);
  const corn = getVillageCornCopy(locale.language);
  const note = getVillageNoteCopy(locale.language);
  const guide = getVillageGuideCopy(locale.language);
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

  // TEMPORARY, for testing: every quest back to the start, here and on the
  // account (or the account's progress would come back on the next load).
  // XP and its receipts stay, so a replayed quest doesn't pay or send a sat
  // again; the bar shows the gain and settles back.
  const resetQuests = useCallback(() => {
    restoreQuest("locked");
    restoreBone("locked");
    restoreCorn("locked");
    restoreNote("locked");
    earsRef.current = [];
    setEars([]);
    saveCornEars([]);
    const npub = accountRef.current?.npub;
    if (npub) {
      saveStoryProgress(npub, { firstQuest: "locked", boneQuest: "locked", cornQuest: "locked", noteQuest: "locked" });
    }
    closePanel();
  }, [closePanel, restoreBone, restoreCorn, restoreNote, restoreQuest]);

  // TEMPORARY, for testing part 4 without replaying the game: only
  // Huitzilin's note goes back to the start (here and on the account). Its
  // XP receipt stays, so finishing it again doesn't pay or send a sat.
  const resetNoteQuest = useCallback(() => {
    restoreNote("locked");
    const npub = accountRef.current?.npub;
    if (npub) saveStoryProgress(npub, { noteQuest: "locked" });
    closePanel();
  }, [closePanel, restoreNote]);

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
    setXp(saved.xp);
    // Quests finished before joining (or before the game kept its own XP)
    // are paid now, without a sat or the +XP flourish.
    const receipts = saved.story?.xpReceipts || {};
    const unpaid = Object.fromEntries(Object.entries({
      ...questReward("introduction", progress),
      ...questReward("omitl", bones),
      ...questReward("centli", cornStage),
      ...questReward("amatl", noteStage),
    }).filter(([step]) => !receipts[step]));
    if (Object.keys(unpaid).length) {
      settleVillageXp(npub, unpaid).then((total) => {
        if (accountRef.current?.npub === npub) setXp(total);
      }, (error) => console.warn("Could not settle NahuaStory XP", error));
    }
    recipientRef.current = saved.identity;
    setRecipient(saved.identity);
    if (seenInDocument({ bitcoinIntro: saved.bitcoinIntro, nahuaStory: saved.story })) rememberBitcoinIntro(npub);
    return { story: saved.story, progress, bones, cornStage, noteStage };
  }, [restoreBone, restoreCorn, restoreNote, restoreQuest]);

  // Joining (or switching accounts) links this device to the account's user
  // document. Resolves to whether the account has been through NahuaStory's
  // onboarding (false if the document couldn't be read), or null if another
  // account took over meanwhile.
  const joinAccount = useCallback(async (npub, method) => {
    if (accountRef.current?.npub !== npub) {
      setXp(restoreVillageXp(npub));
      recipientRef.current = "";
      setRecipient("");
    }
    rememberAccount({ npub, method, keyPrompted: method === "signedIn" });
    const synced = await syncAccount(npub);
    if (accountRef.current?.npub !== npub) return null;
    if (!synced) return false;
    const { story, progress, bones, cornStage, noteStage } = synced;
    if (story?.keyPromptedAt && !accountRef.current.keyPrompted) {
      rememberAccount({ ...accountRef.current, keyPrompted: true });
    }
    saveStoryProgress(npub, { firstQuest: progress, boneQuest: bones, cornQuest: cornStage, noteQuest: noteStage });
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
        npc: npcTarget.current, portal: portalTarget.current, door: doorTarget.current, bone: boneTarget.current,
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

  // Picking up an ear: count it, and once all are found, carry them to Abuelo.
  useEffect(() => {
    interactRef.current = (event) => {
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
    intro: firstQuest, bone: boneQuest, corn: cornQuest, note: noteQuest, ears,
  }), [boneQuest, cornQuest, ears, firstQuest, noteQuest]);
  useVillageGuide({ objective, panel, place, scene, copy, guide, bannerUp });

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

  function startDialogue(lines, finish) {
    speech.current?.unlock();
    scene.current?.beginGreeting();
    setDialogue({ lines, finish });
    setPanel("dialogue");
    cue("open");
  }

  // Huitzilin's note, in Nahuatl. Opened beside Xochitl, it offers to
  // translate it for her.
  function openLetter(translates = false) {
    setLetterTranslates(translates);
    // While the note is read, the dog's first line gets ready.
    if (translates) speech.current?.prepare(noteTranslation()[0], voice);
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
      startDialogue(xolotlThanks, () => {
        updateBoneQuest("learned");
        scene.current?.endGreeting();
        setIntroduction(xolotlThanks[0].text);
        openQuest("omitl");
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
      startDialogue(abueloGreeting, () => {
        updateCornQuest("active");
        scene.current?.endGreeting();
        openQuest("centli");
      });
    }
  }

  function talkToNpc() {
    if (panel) return;
    if (place === "mictlan") talkToXolotl();
    else if (place === "farm") talkToAbuelo();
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

  function fetchBone() {
    if (panel) return;
    scene.current?.approach("bone", () => {
      updateBoneQuest("carrying");
      cue("interact");
    });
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
  const placeName = inMictlan ? copy.underworld : onFarm ? copy.farm : copy.village;
  const zoneNames = inMictlan ? copy.mictlanZones : onFarm ? copy.farmZones : copy.zones;
  const npcName = inMictlan ? xolotl.name : onFarm ? abuelo.name : xochitl.name;
  const questCopy = { omitl: bone, centli: corn, amatl: note }[questId] || quest;
  // A notice's Learn button; centli's lesson waits until it's done.
  const learnFromNotice = questId === "centli" ? null : () => openNote(questId);
  // The quest log: until the note is translated it's read; after, its lesson opens.
  const noteDone = noteQuest === "learned";

  return (
    <main className="nahuatl-village" lang={locale.language} aria-label={placeName}>
      <VillageSayContext.Provider value={listen}>
      {identity.identityRuntime}
      <canvas ref={canvas} role="img" aria-label={placeName} />
      <p className="nahuatl-sr" aria-live="polite">{zoneNames[location]}</p>
      <TouchStick onSteer={(value) => scene.current?.steer(value)} />
      <button ref={npcTarget} hidden type="button" className="nahuatl-npc"
        aria-label={npcName} aria-haspopup="dialog" onClick={talkToNpc} />
      <button ref={portalTarget} hidden type="button" className="nahuatl-npc nahuatl-portal" aria-label={copy.portal}
        onClick={enterPortal} />
      <button ref={doorTarget} hidden type="button" className="nahuatl-npc" aria-label={copy.door}
        onClick={enterDoor} />
      <button ref={boneTarget} hidden type="button" className="nahuatl-npc" aria-label={copy.bone}
        onClick={fetchBone} />
      <VillageXpBar xp={xp} gain={xpGain} copy={copy} />
      <VillageZoneBanner place={enteredPlace} blocked={COVERING_PANELS.has(panel)} copy={copy}
        onShowing={setBannerUp} />
      <VillageToasts />
      <nav className="nahuatl-hud">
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
        <VillageCodex onClose={closePanel} onLearn={(id) => (id === "amatl" && !noteDone ? openLetter() : openNote(id))}
          copy={copy}
          locale={locale} learnLabel={quest.learn}
          quests={{
            introduction: { status: firstQuest, title: quest.quest },
            omitl: { status: boneQuest, title: bone.quest },
            centli: { status: cornQuest, title: corn.quest, review: true },
            amatl: { status: noteQuest, title: note.quest, action: noteDone ? undefined : note.learn },
          }} />
      )}
      {panel === "settings" && (
        <VillageSettings onClose={closePanel} locale={locale} copy={copy} profile={profile} voice={voice}
          music={musicOn} onMusic={toggleMusic} onResetQuests={ON_LOCALHOST ? resetQuests : undefined}
          onResetNote={ON_LOCALHOST ? resetNoteQuest : undefined}
          onVoice={(choice) => {
            setVoice(choice);
            saveVoicePreference(choice);
            cue("select");
          }} />
      )}
      {panel === "dialogue" && dialogue && (
        <VillageGreeting key={dialogue.lines.map((line) => line.text).join("|")} lines={dialogue.lines}
          onClose={cancelGreeting} onFinish={dialogue.finish} locale={locale} voice={voice} player={speech.current} />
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
      {panel === "note" && questId === "omitl" && (
        <VillageBoneNote quest={bone} copy={copy} locale={locale} onClose={closePanel} />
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
