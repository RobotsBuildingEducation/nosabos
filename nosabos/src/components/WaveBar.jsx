import React from "react";
import { Box } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { motion, useReducedMotion } from "framer-motion";

const clampPct = (n) => Math.max(0, Math.min(100, Number(n) || 0));

const waveDrift = keyframes`
  0%, 100% {
    transform: translate3d(-8.333%, 0, 0);
  }
  50% {
    transform: translate3d(0, 0, 0);
  }
`;

export const WAVE_BAR_PROGRESS_START = "#43e97b";
export const WAVE_BAR_PROGRESS_END = "#38f9d7";

export const WaveBar = ({
  value,
  height = 15,
  start = WAVE_BAR_PROGRESS_START,
  end = WAVE_BAR_PROGRESS_END,
  delay = 0,
  bg = "rgba(255,255,255,0.8)",
  border = "#ededed",
  // When false, render at the final width immediately instead of filling from 0
  // — for bars that show a static state (e.g. current pet health) rather than
  // progress.
  animateFill = true,
}) => {
  const reduceMotion = useReducedMotion();
  const shouldAnimate = animateFill && !reduceMotion;
  const clamped = clampPct(value);
  const widthPct = `${clamped}%`;
  const showWave = clamped > 0;

  return (
    <Box
      position="relative"
      bg={bg}
      borderRadius="9999px"
      overflow="hidden"
      height={`${height}px`}
      border={`1px solid ${border}`}
    >
      {showWave ? (
        <motion.div
          initial={{ width: shouldAnimate ? 0 : widthPct }}
          animate={{ width: widthPct }}
          transition={
            shouldAnimate
              ? { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }
              : { duration: 0 }
          }
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            bottom: 0,
            overflow: "hidden",
            background: `linear-gradient(90deg, ${start} 0%, ${end} 100%)`,
          }}
        >
          <Box
            position="absolute"
            top={0}
            left={0}
            bottom={0}
            w="110%"
            opacity={0.2}
            pointerEvents="none"
            animation={
              reduceMotion
                ? undefined
                : `${waveDrift} 10s ease-in-out ${delay}s infinite`
            }
            sx={{ willChange: reduceMotion ? "auto" : "transform" }}
          >
            <Box
              as="svg"
              viewBox="0 0 120 30"
              preserveAspectRatio="none"
              width="100%"
              height="100%"
              display="block"
            >
              <path
                d="M0,18 C10,14 20,22 30,18 S50,14 60,18 S80,22 90,18 S110,14 120,18 L120,30 L0,30 Z"
                fill="#fff"
              />
            </Box>
          </Box>
        </motion.div>
      ) : null}
    </Box>
  );
};
