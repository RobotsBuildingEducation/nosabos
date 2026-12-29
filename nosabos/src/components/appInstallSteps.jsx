import React from "react";
import { Box } from "@chakra-ui/react";
import { IoIosMore } from "react-icons/io";
import { MdInstallMobile, MdOutlineFileUpload } from "react-icons/md";
import { CiSquarePlus } from "react-icons/ci";
import { LuBadgeCheck } from "react-icons/lu";
import { RxExternalLink } from "react-icons/rx";
import { t as tFn } from "../utils/translation";

const STEP_4_ICONS = { "{home}": CiSquarePlus, "{app}": MdInstallMobile };

// The same steps as plain sentences, for the voice.
export const appInstallStepTexts = (lang) =>
  [1, 2, 3, 4, 5].map((step) =>
    String(tFn(lang, `app_install_step${step}`) || "")
      .replace(/\{(?:home|app)\}/g, "")
      .replace(/\s+/g, " ")
      .trim(),
  );

// How to put the app on a phone's home screen, one icon and line per step.
export function appInstallSteps(lang) {
  return [
    {
      id: "step1",
      icon: <IoIosMore size="1em" />,
      text: tFn(lang, "app_install_step1"),
    },
    {
      id: "step2",
      icon: <RxExternalLink size="0.82em" />,
      text: tFn(lang, "app_install_step2"),
    },
    {
      id: "step3",
      icon: <MdOutlineFileUpload size="1em" />,
      text: tFn(lang, "app_install_step3"),
    },
    {
      id: "step4",
      icon: <CiSquarePlus size="1em" />,
      // Localized template with {home}/{app} markers where the option icons render.
      text: String(tFn(lang, "app_install_step4") || "")
        .split(/(\{home\}|\{app\})/g)
        .map((part, i) => {
          const Icon = STEP_4_ICONS[part];
          if (!Icon) return part;
          return (
            <Box
              as="span"
              key={i}
              display="inline-flex"
              alignItems="center"
              verticalAlign="middle"
            >
              <Icon size="1.25em" />
            </Box>
          );
        }),
    },
    {
      id: "step5",
      icon: <LuBadgeCheck size="1em" />,
      text: tFn(lang, "app_install_step5"),
    },
  ];
}
