import { useCallback, useEffect, useRef, useState } from "react";
import { useLinksLanguage } from "../publicCopy/useLinksLanguage.js";
import { usePublicIdentity } from "../publicStartup/usePublicIdentity.jsx";
import { usePublicProfile } from "../publicStartup/usePublicProfile.js";
import VillageGreeting from "./VillageGreeting.jsx";
import { VillageIntroductionNote, VillageQuestNotice } from "./VillageIntroduction.jsx";
import { getVillageIntroCopy } from "./villageIntroCopy.js";
import VillageSettings from "./VillageSettings.jsx";
import { getVillageCopy } from "./villageCopy.js";
import { restoreFirstQuest, saveFirstQuest } from "./villageQuest.js";
import { createVillageVoice, greeting, repeatGreeting, saveVoicePreference, voicePreference } from "./villageVoice.js";
import { xochitl } from "./xochitl.js";
import VillageCodex from "./VillageCodex.jsx";
import { createVillageMusic, cue, musicPreference, saveMusicPreference, unlockSound } from "./villageAudio.js";
import { musicOffIcon, musicOnIcon, scrollIcon, settingsIcon } from "./villageIcons.js";
import { createVillageScene } from "./villageScene.js";
import "./NahuatlVillage.css";

const STICK_RADIUS = 46;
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

export default function NahuatlVillage() {
  const canvas = useRef(null);
  const scene = useRef(null);
  const xochitlTarget = useRef(null);
  const [location, setLocation] = useState(1);
  const music = useRef(null);
  const speech = useRef(null);
  const [musicOn, setMusicOn] = useState(musicPreference);
  const [voice, setVoice] = useState(voicePreference);
  const [panel, setPanel] = useState(null);
  const [introduction, setIntroduction] = useState("");
  const [firstQuest, setFirstQuest] = useState(restoreFirstQuest);
  const locale = useLinksLanguage();
  const copy = getVillageCopy(locale.language);
  const quest = getVillageIntroCopy(locale.language);
  const identity = usePublicIdentity();

  const closePanel = useCallback(() => {
    scene.current?.setPaused(false);
    setPanel(null);
    setIntroduction("");
    cue("select");
  }, []);
  const profile = usePublicProfile(identity, locale.translations, closePanel);

  const updateQuest = useCallback((next) => {
    setFirstQuest(next);
    saveFirstQuest(next);
  }, []);

  useEffect(() => {
    scene.current = createVillageScene(canvas.current, {
      onLocation: setLocation,
      onInteract: (event) => cue(event.type),
      xochitlTarget: xochitlTarget.current,
    });
    return () => {
      scene.current.destroy();
      scene.current = null;
    };
  }, []);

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

  function talkToXochitl() {
    if (panel) return;
    if (firstQuest === "active") {
      openPanel("quest");
      return;
    }

    speech.current?.unlock();
    scene.current?.beginGreeting();
    setPanel(firstQuest === "learned" ? "repeatGreeting" : "greeting");
    cue("open");
  }

  const cancelGreeting = useCallback(() => {
    scene.current?.endGreeting();
    closePanel();
  }, [closePanel]);

  const finishGreeting = useCallback(() => {
    updateQuest("active");
    scene.current?.endGreeting();
    setPanel("quest");
    cue("open");
  }, [updateQuest]);

  function openNote() {
    setPanel("note");
    cue("open");
  }

  function finishIntroduction(line) {
    updateQuest("learned");
    setIntroduction(line);
    setPanel("quest");
    cue("open");
  }

  return (
    <main className="nahuatl-village" lang={locale.language} aria-label={copy.village}>
      {identity.identityRuntime}
      <canvas ref={canvas} role="img" aria-label={copy.village} />
      <p className="nahuatl-sr" aria-live="polite">{copy.zones[location]}</p>
      <TouchStick onSteer={(value) => scene.current?.steer(value)} />
      <button ref={xochitlTarget} hidden type="button" className="nahuatl-npc" aria-label={xochitl.name}
        aria-haspopup="dialog" onClick={talkToXochitl} />
      <nav className="nahuatl-hud">
        <button type="button" className="nahuatl-hud-button" aria-label={copy.log} title={copy.log}
          aria-haspopup="dialog" onClick={() => openPanel("codex")}>
          <PixelIcon paint={scrollIcon} />
        </button>
        <button type="button" className="nahuatl-hud-button" aria-label={copy.music} aria-pressed={musicOn}
          title={copy.music} onClick={toggleMusic}>
          <PixelIcon paint={musicOn ? musicOnIcon : musicOffIcon} />
        </button>
        <button type="button" className="nahuatl-hud-button" aria-label={copy.settings} title={copy.settings}
          aria-haspopup="dialog" aria-expanded={panel === "settings"} onClick={() => openPanel("settings")}>
          <PixelIcon paint={settingsIcon} />
        </button>
      </nav>
      {panel === "codex" && (
        <VillageCodex onClose={closePanel} onLearn={openNote} copy={copy} locale={locale}
          firstQuest={firstQuest} quest={quest} />
      )}
      {panel === "settings" && (
        <VillageSettings onClose={closePanel} locale={locale} copy={copy} profile={profile} voice={voice}
          onVoice={(choice) => {
            setVoice(choice);
            saveVoicePreference(choice);
            cue("select");
          }} />
      )}
      {(panel === "greeting" || panel === "repeatGreeting") && (
        <VillageGreeting lines={panel === "greeting" ? greeting : repeatGreeting} onClose={cancelGreeting}
          onFinish={panel === "greeting" ? finishGreeting : cancelGreeting} locale={locale}
          voice={voice} player={speech.current} />
      )}
      {panel === "quest" && (
        <VillageQuestNotice quest={quest} next={copy.next} locale={locale} introduction={introduction}
          onLearn={openNote} onClose={closePanel} />
      )}
      {panel === "note" && (
        <VillageIntroductionNote quest={quest} locale={locale} completed={firstQuest === "learned"}
          onComplete={finishIntroduction} onClose={closePanel} />
      )}
    </main>
  );
}
