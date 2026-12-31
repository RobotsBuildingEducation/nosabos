import { ChevronDownIcon as UsualChevron } from "@chakra-ui/icons";
import { FaFemale as UsualFemale, FaMale as UsualMale, FaMicrophoneAlt as UsualMic, FaMicrophoneSlash as UsualMicOff } from "react-icons/fa";
import { FiExternalLink as UsualExternal } from "react-icons/fi";
import { LuCheck as UsualCheck, LuChevronDown as UsualDown, LuGift as UsualGift, LuHeartHandshake as UsualHands, LuTicket as UsualTicket } from "react-icons/lu";
import * as Paper from "./index";
import { homeOnly } from "./engine";

// For parts that other pages show too: paper where atHome() says so, the
// usual icon elsewhere.
export const ChevronDownIcon = homeOnly(Paper.ChevronDownIcon, UsualChevron);
export const FaFemale = homeOnly(Paper.FaFemale, UsualFemale);
export const FaMale = homeOnly(Paper.FaMale, UsualMale);
export const FaMicrophoneAlt = homeOnly(Paper.FaMicrophoneAlt, UsualMic);
export const FaMicrophoneSlash = homeOnly(Paper.FaMicrophoneSlash, UsualMicOff);
export const FiExternalLink = homeOnly(Paper.FiExternalLink, UsualExternal);
export const LuCheck = homeOnly(Paper.LuCheck, UsualCheck);
export const LuChevronDown = homeOnly(Paper.LuChevronDown, UsualDown);
export const LuGift = homeOnly(Paper.LuGift, UsualGift);
export const LuHeartHandshake = homeOnly(Paper.LuHeartHandshake, UsualHands);
export const LuTicket = homeOnly(Paper.LuTicket, UsualTicket);
