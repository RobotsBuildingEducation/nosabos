import { useEffect, useRef } from "react";
import { guideHeading, guideRealm } from "./villageGuide.js";
import { dismissToast, isToastShown, updateToast, villageToast } from "./villageToasts.js";

const GUIDE_MS = 6000;
// After a panel closes or the dog arrives somewhere, before the helper shows.
const SETTLE_MS = 700;
// A helper cut off this soon by a panel opening shows again afterwards.
const CUT_SHORT_MS = 2500;
const WATCH_MS = 200;
// Where the toasts drop under the HUD row, onto the realm banner's spot.
const NARROW = "(max-width: 1140px)";

// The quest helper: a toast saying what to do next, with an arrow that keeps
// pointing the way while the dog walks. It shows once on load, whenever the
// next step changes, and on arriving in another place, as soon as no panel
// is open (and, on narrow screens, once the realm banner has gone).
export function useVillageGuide({ objective, panel, place, scene, copy, guide, bannerUp }) {
  const shown = useRef({ key: null, place: null, at: 0 });
  const toast = useRef(0);
  const watch = useRef(0);
  const current = useRef(objective);
  current.current = objective;
  const words = useRef({ copy, guide });
  words.current = { copy, guide };

  const key = objective?.key ?? null;
  const waitForBanner = bannerUp && typeof window !== "undefined" && window.matchMedia?.(NARROW).matches;

  // A panel or a finished quest takes the helper away.
  useEffect(() => {
    if (!toast.current || (!panel && key)) return;
    if (Date.now() - shown.current.at < CUT_SHORT_MS) shown.current = { key: null, place: null, at: 0 };
    dismissToast(toast.current);
    toast.current = 0;
  }, [key, panel]);

  useEffect(() => {
    if (!key || panel || waitForBanner || !place) return undefined;
    if (shown.current.key === key && shown.current.place === place) return undefined;
    const timer = window.setTimeout(() => {
      const step = current.current;
      if (!step) return;
      const { copy: labels, guide: say } = words.current;
      const heading = () => {
        const where = scene.current?.where();
        return guideHeading(current.current || step, where?.place, where?.x) || "here";
      };
      let pointing = heading();
      shown.current = { key, place, at: Date.now() };
      if (toast.current) dismissToast(toast.current);
      const id = villageToast({
        status: "guide",
        title: say[step.action].replace("{name}", step.name || ""),
        description: say.where.replace("{place}", labels.realms[guideRealm(step)].name),
        heading: pointing,
        headingLabel: say[pointing],
        duration: GUIDE_MS,
      });
      toast.current = id;
      // The arrow follows the dog while the toast is up, from place to place.
      window.clearInterval(watch.current);
      watch.current = window.setInterval(() => {
        if (!isToastShown(id)) {
          window.clearInterval(watch.current);
          if (toast.current === id) toast.current = 0;
          return;
        }
        const next = heading();
        if (next === pointing) return;
        pointing = next;
        updateToast(id, { heading: next, headingLabel: words.current.guide[next] });
      }, WATCH_MS);
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [key, panel, place, scene, waitForBanner]);

  useEffect(() => () => {
    window.clearInterval(watch.current);
    if (toast.current) dismissToast(toast.current);
  }, []);
}
