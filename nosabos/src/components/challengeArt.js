import {
  FiBookOpen, FiBriefcase, FiCalendar, FiCoffee, FiCompass, FiHeadphones, FiHeart, FiHome, FiMapPin,
  FiMessageCircle, FiPenTool, FiStar, FiUsers, FiZap,
} from "../paperIcons";
import { around, inkStroke } from "./inkBrush";

const ICONS = {
  spark: FiZap, voice: FiMessageCircle, heart: FiHeart, people: FiUsers,
  ear: FiHeadphones, book: FiBookOpen, calendar: FiCalendar, food: FiCoffee,
  home: FiHome, note: FiPenTool, map: FiMapPin, story: FiBookOpen,
  compass: FiCompass, work: FiBriefcase, star: FiStar,
};
export const challengeIcon = (challenge) => ICONS[challenge?.icon] || FiStar;

// The circle of a completed challenge, drawn in one stroke of the brush. A few of
// them, used in turn so that neighbours differ.
export const CIRCLE = 44;
export const RING = CIRCLE / 2 - 2.6;
export const RINGS = [2.2, 2.75, 1.85, 2.5, 3.05].map((start, i) => {
  const sweep = Math.PI * 2 * (0.95 + (i % 3) * 0.012);
  const at = (angle) => `${(22 + Math.cos(angle) * RING).toFixed(2)} ${(22 + Math.sin(angle) * RING).toFixed(2)}`;
  return {
    d: inkStroke({ along: around(22, 22, RING, start, -0.9), length: sweep * RING, width: 4.4, seed: 11 + i * 7, dry: 0.42, steps: 26 }),
    guide: `M${at(start)}A${RING} ${RING} 0 0 1 ${at(start + Math.PI)}A${RING} ${RING} 0 0 1 ${at(start + sweep)}`,
  };
});
