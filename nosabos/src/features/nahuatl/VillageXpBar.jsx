import { useEffect, useRef, useState } from "react";
import { cue } from "./villageAudio.js";
import { paintCodexIcon } from "./villageIcons.js";
import { levelOf, XP_PER_LEVEL } from "./villageXp.js";

const FILL_MS = 480;
const LEVEL_UP_MS = 1700;

function HeroPortrait() {
  const canvas = useRef(null);
  useEffect(() => {
    paintCodexIcon(canvas.current, "itskwintsin", false);
  }, []);
  return <canvas ref={canvas} aria-hidden="true" />;
}

// Top-left, opposite the HUD: the dog's portrait, as in the dialogues, and
// the account's XP at 100 per level. An award floats up under the bar; a
// level up fills the bar, rolls it over and flashes the frame.
export default function VillageXpBar({ xp, gain, copy }) {
  const { total, level, progress } = levelOf(xp);
  const [fill, setFill] = useState({ level, progress, instant: true });
  const [leveling, setLeveling] = useState(false);
  const shownLevel = useRef(level);

  useEffect(() => {
    const from = shownLevel.current;
    shownLevel.current = level;
    // Loading the account or taking back an award just moves the bar.
    if (level <= from || !gain) {
      setFill({ level, progress, instant: level !== from });
      return undefined;
    }
    setFill({ level: from, progress: XP_PER_LEVEL, instant: false });
    const timers = [
      setTimeout(() => {
        setFill({ level, progress: 0, instant: true });
        setLeveling(true);
        cue("levelUp");
      }, FILL_MS),
      setTimeout(() => setFill({ level, progress, instant: false }), FILL_MS + 50),
    ];
    return () => timers.forEach(clearTimeout);
  }, [gain, level, progress]);

  useEffect(() => {
    if (!leveling) return undefined;
    const timer = setTimeout(() => setLeveling(false), LEVEL_UP_MS);
    return () => clearTimeout(timer);
  }, [leveling]);

  return (
    <div className={`village-xp${leveling ? " is-leveling" : ""}`}>
      <div className="village-xp-portrait">
        <HeroPortrait />
        <b className="village-xp-badge" aria-hidden="true">{fill.level}</b>
      </div>
      <div className="village-xp-meter">
        <div className="village-xp-row">
          {leveling && <b className="village-xp-level" dir="auto">{copy.levelUp}</b>}
          <span className="village-xp-count" dir="ltr">{total}<small> XP</small></span>
        </div>
        <div className="village-xp-track" role="progressbar" aria-label={copy.experience}
          aria-valuemin={0} aria-valuemax={XP_PER_LEVEL} aria-valuenow={progress}
          aria-valuetext={`${copy.level} ${level}, ${total} XP`}>
          <i className={fill.instant ? "is-instant" : undefined} style={{ width: `${fill.progress}%` }} />
          {gain && <b key={gain.id} className="village-xp-shine" />}
        </div>
      </div>
      {gain && (
        <span key={gain.id} className="village-xp-gain" dir="ltr" aria-hidden="true">+{gain.amount} XP</span>
      )}
      <p className="nahuatl-sr" aria-live="polite">
        {gain ? `+${gain.amount} XP` : ""}
        {leveling ? ` ${copy.levelUp} ${copy.level} ${level}` : ""}
      </p>
    </div>
  );
}
