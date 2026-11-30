// src/components/VoiceMenuOrbTrigger.jsx
//
// Live 3D VoiceOrb buddy (same Three.js orb used in Tutor, with its native
// baked-in animations, reactions, audio-reactive waves, and palette/color
// transformations) embedded directly into the bottom menu button while
// Voice-Only Mode is active.

import React, { useEffect, useRef } from "react";
import { Box } from "@chakra-ui/react";
import { useReducedMotion } from "framer-motion";
import { useThemeStore } from "../useThemeStore";
import VoiceOrbNext from "./VoiceOrbNext";
import useHandsFreeVoiceStore, {
  getHandsFreeAudioGraph,
} from "../hooks/useHandsFreeVoiceStore";
import useVoiceBorderGlow, {
  resolveVoiceOrbPalette,
} from "../hooks/useVoiceBorderGlow";
import {
  createTutorVoiceEnvelope,
  waveformRms,
} from "../utils/tutorVoiceEnvelope";

function mapVoiceStatusToOrbState(status) {
  if (status === "speaking") return "speaking";
  if (status === "thinking" || status === "connecting") return "thinking";
  if (status === "listening") return "listening";
  return "idle";
}

export default function VoiceMenuOrbTrigger({
  status = "listening",
  hasPendingTeamInvite = false,
  showBorderGlow = false,
}) {
  const isLightTheme = useThemeStore((s) => s.themeMode) === "light";
  const orbFeedback = useHandsFreeVoiceStore((s) => s.orbFeedback);
  const reduceMotion = useReducedMotion();
  const ringRef = useRef(null);
  const audioLevelRef = useRef(0);
  const orbState = mapVoiceStatusToOrbState(status);
  const orbPalette = resolveVoiceOrbPalette(status, isLightTheme);

  // Modest, breathy border glow strictly on the menu button border (when
  // rendered inside a multi-button lesson bar; CompactActionBar owns the
  // border glow in single-button mode).
  useVoiceBorderGlow(ringRef, {
    active: showBorderGlow,
    status,
    isLightTheme,
    reduceMotion,
  });

  // Feed the 3D VoiceOrb's native audioLevelRef using the exact same smoothed
  // envelope as Tutor.jsx — zero external CSS scaling on the orb itself.
  useEffect(() => {
    audioLevelRef.current = 0;
    if (orbState !== "listening" && orbState !== "speaking") return undefined;

    const microphone = orbState === "listening";
    const envelope = createTutorVoiceEnvelope({ microphone });
    let rafId = 0;
    let prevNow = null;
    let samples = null;

    const tick = (now) => {
      const dt = prevNow == null ? 0 : now - prevNow;
      prevNow = now;
      let rms = 0;
      const graph = getHandsFreeAudioGraph();
      const analyser = microphone ? graph?.micAnalyser : graph?.analyser;
      const graphBuf = microphone ? graph?.micFloatBuffer : graph?.floatBuffer;
      if (
        analyser &&
        analyser.context?.state !== "suspended" &&
        analyser.context?.state !== "closed"
      ) {
        try {
          samples = graphBuf || samples;
          if (!samples || samples.length !== analyser.fftSize) {
            samples = new Float32Array(analyser.fftSize);
          }
          analyser.getFloatTimeDomainData(samples);
          rms = waveformRms(samples);
        } catch {
          // Audio graph closed cleanly; envelope settles to 0.
        }
      }
      audioLevelRef.current = envelope(rms, dt);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      audioLevelRef.current = 0;
    };
  }, [orbState]);

  return (
    <Box
      ref={ringRef}
      position="relative"
      w="44px"
      h="44px"
      borderRadius="xl"
      display="flex"
      alignItems="center"
      justifyContent="center"
      overflow="visible"
      transition="box-shadow 0.08s linear"
    >
      <VoiceOrbNext
        variant="tutor"
        size={44}
        centered={false}
        force3D={true}
        sharedRenderer={true}
        defer3D={false}
        showShadow={false}
        maxDpr={2}
        theme={isLightTheme ? "light" : "dark"}
        palette={orbPalette}
        state={orbState}
        callActive={status !== "paused"}
        feedback={orbFeedback}
        audioLevelRef={audioLevelRef}
      />
      {hasPendingTeamInvite && (
        <Box
          position="absolute"
          top="3px"
          right="3px"
          w="9px"
          h="9px"
          borderRadius="full"
          bg="red.500"
          border="2px solid"
          borderColor={isLightTheme ? "var(--app-page-bg)" : "gray.900"}
          aria-hidden="true"
        />
      )}
    </Box>
  );
}
