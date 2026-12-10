import { useEffect, useRef, useState } from "react";
import { isLevel } from "./mictlanLevels.js";

const INITIAL_DELAY_MS = 280;
// Lets the ripple portal open over the sky before the zone title fades in.
const CROSSING_DELAY_MS = 480;
const BANNER_MS = 4700;

function realmOf(place) {
  if (!place) return null;
  if (place === "mictlan") return "itzcuintlan";
  if (place === "apanohuayan") return "apanohuayan";
  if (isLevel(place)) return place;
  return "tlalticpac";
}

// Smooth, WoW-style zone title banner floating over the sky when entering a
// new realm. Both the village (Xochitl) and the farm (Abuelo) belong to
// Tlaltícpac; Mictlan (Xolotl) is Itzcuintlan; below it, where Huitzilin
// waits, is Apanohuayan.
// onShowing(true / false) says when the banner is on screen, so the quest
// helper can wait for it.
export default function VillageZoneBanner({ place, blocked, copy, onShowing }) {
  const [banner, setBanner] = useState(null);
  const lastRealm = useRef(null);
  const seq = useRef(0);

  useEffect(() => {
    const realm = realmOf(place);
    if (!realm || blocked || lastRealm.current === realm) return undefined;
    const delay = lastRealm.current === null ? INITIAL_DELAY_MS : CROSSING_DELAY_MS;
    const timer = window.setTimeout(() => {
      lastRealm.current = realm;
      seq.current += 1;
      setBanner({ realm, id: seq.current });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [place, blocked]);

  useEffect(() => {
    if (!banner) return undefined;
    if (blocked) {
      setBanner(null);
      return undefined;
    }
    const timer = window.setTimeout(() => setBanner(null), BANNER_MS);
    return () => window.clearTimeout(timer);
  }, [banner, blocked]);

  const info = banner && !blocked ? copy?.realms?.[banner.realm] : null;
  const showing = Boolean(info);
  useEffect(() => {
    onShowing?.(showing);
  }, [onShowing, showing]);

  if (!info) return null;

  return (
    <div
      key={banner.id}
      className={`village-zone-banner village-zone-banner--${isLevel(banner.realm) ? "deep" : banner.realm}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <p className="village-zone-title" dir="auto">{info.name}</p>
      <span className="village-zone-rule" aria-hidden="true"><i /></span>
      <p className="village-zone-subtitle" dir="auto">{info.subtitle}</p>
    </div>
  );
}
