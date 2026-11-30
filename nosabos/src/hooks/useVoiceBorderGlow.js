// src/hooks/useVoiceBorderGlow.js
//
// Shared palette resolver + modest, breathy speech-reactive border glow hook
// for the Voice-Only Mode menu button. Drives border glow directly via rAF
// using the same tutorVoiceEnvelope RMS pipeline as Tutor.jsx (zero re-renders).

import { useEffect, useRef } from "react";
import { ORB_PALETTES } from "../components/orbing/orbModel";
import {
  createTutorVoiceEnvelope,
  waveformRms,
} from "../utils/tutorVoiceEnvelope";
import { getHandsFreeAudioGraph } from "./useHandsFreeVoiceStore";

function hexToRgbTuple(hex = "#65c7ff") {
  const clean = String(hex).replace("#", "");
  if (clean.length !== 6) return [101, 199, 255];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

const PALETTE_RGB = Object.fromEntries(
  ORB_PALETTES.map((p) => [
    p.id,
    {
      deep: hexToRgbTuple(p.colors[0]),
      mid: hexToRgbTuple(p.colors[1]),
    },
  ]),
);

/**
 * Smoothly shifts the live 3D orb palette (and matching menu border glow)
 * across listening, speaking, thinking/connecting, and paused states.
 */
export function resolveVoiceOrbPalette(status, isLightTheme) {
  if (status === "paused" || status === "yielding" || status === "idle") {
    return isLightTheme ? "pearl" : "obsidian";
  }
  if (status === "connecting" || status === "thinking") {
    return "lilac";
  }
  if (status === "speaking") {
    // Transform color cleanly when the orchestrator speaks vs listens
    return isLightTheme ? "blue" : "mint";
  }
  // Default listening palette matches each theme's signature Tutor orb
  return isLightTheme ? "mint" : "blue";
}

function sampleGraphRms(analyser, floatBuffer) {
  if (
    !analyser ||
    analyser.context?.state === "suspended" ||
    analyser.context?.state === "closed"
  ) {
    return 0;
  }
  try {
    const buf =
      floatBuffer && floatBuffer.length === analyser.fftSize
        ? floatBuffer
        : new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(buf);
    return waveformRms(buf);
  } catch {
    return 0;
  }
}

/**
 * Applies a modest, subtle, breathy glow strictly along the border of the menu
 * button container. Follows the orchestrator's real speech amplitude when
 * speaking and gently breathes while listening/thinking/paused.
 */
export default function useVoiceBorderGlow(
  targetRef,
  {
    active = false,
    status = "idle",
    isLightTheme = false,
    reduceMotion = false,
  } = {},
) {
  const statusRef = useRef(status);
  statusRef.current = status;

  useEffect(() => {
    const el = targetRef?.current;
    if (!el) return undefined;

    if (!active) {
      el.style.boxShadow = "";
      return undefined;
    }

    const initialPaletteId = resolveVoiceOrbPalette(
      statusRef.current,
      isLightTheme,
    );
    const initialColors = PALETTE_RGB[initialPaletteId] || PALETTE_RGB.mint;
    const curBorder = [...(isLightTheme ? initialColors.deep : initialColors.mid)];
    const curHalo = [...initialColors.mid];

    if (reduceMotion) {
      const alpha = statusRef.current === "paused" ? 0.22 : 0.42;
      const bStr = curBorder.map(Math.round).join(", ");
      const hStr = curHalo.map(Math.round).join(", ");
      el.style.boxShadow = `inset 0 0 0 1.25px rgba(${bStr}, ${alpha}), 0 0 7px 0px rgba(${hStr}, ${(alpha * 0.35).toFixed(3)})`;
      return () => {
        el.style.boxShadow = "";
      };
    }

    const speechEnvelope = createTutorVoiceEnvelope({ microphone: false });
    const micEnvelope = createTutorVoiceEnvelope({ microphone: true });
    let rafId = 0;
    let prevNow = null;
    let smoothedSpeech = 0;

    const tick = (now) => {
      const dt = prevNow == null ? 16 : Math.min(50, now - prevNow);
      prevNow = now;

      const curStatus = statusRef.current;
      const paletteId = resolveVoiceOrbPalette(curStatus, isLightTheme);
      const targetColors = PALETTE_RGB[paletteId] || PALETTE_RGB.mint;
      const targetBorder = isLightTheme ? targetColors.deep : targetColors.mid;
      const targetHalo = targetColors.mid;

      // Smoothly lerp border RGB channels alongside the 3D orb's color transition
      const colorStep = 1 - Math.exp(-(dt / 1000) * 5);
      for (let i = 0; i < 3; i += 1) {
        curBorder[i] += (targetBorder[i] - curBorder[i]) * colorStep;
        curHalo[i] += (targetHalo[i] - curHalo[i]) * colorStep;
      }

      const graph = getHandsFreeAudioGraph();
      const rawPlayback =
        curStatus === "speaking" && graph
          ? speechEnvelope(sampleGraphRms(graph.analyser, graph.floatBuffer), dt)
          : speechEnvelope(0, dt);
      const rawMic =
        curStatus === "listening" && graph
          ? micEnvelope(sampleGraphRms(graph.micAnalyser, graph.micFloatBuffer), dt)
          : micEnvelope(0, dt);

      const signal =
        curStatus === "speaking"
          ? Math.max(
              rawPlayback,
              0.12 + 0.08 * Math.sin(now * 0.0085) + 0.04 * Math.sin(now * 0.015),
            )
          : rawMic * 0.45;
      const levelBlend = signal > smoothedSpeech ? 0.24 : 0.09;
      smoothedSpeech += (signal - smoothedSpeech) * levelBlend;

      // Slow, calm, organic breathing cadence (~3.4s cycle)
      const breathFreq =
        curStatus === "connecting" || curStatus === "thinking"
          ? 0.0028
          : curStatus === "speaking"
            ? 0.0022
            : 0.0018;
      const breath = 0.5 + 0.5 * Math.sin(now * breathFreq);

      let borderAlpha;
      let haloAlpha;
      let haloBlur;
      let haloSpread;

      if (curStatus === "paused" || curStatus === "yielding") {
        borderAlpha = 0.16 + breath * 0.1;
        haloAlpha = 0.05 + breath * 0.05;
        haloBlur = 4 + breath * 2;
        haloSpread = 0;
      } else if (curStatus === "connecting" || curStatus === "thinking") {
        borderAlpha = 0.24 + breath * 0.22;
        haloAlpha = 0.09 + breath * 0.11;
        haloBlur = 5 + breath * 3.5;
        haloSpread = breath * 0.4;
      } else if (curStatus === "speaking") {
        // Modest, breathy border glow that softly follows speech cadence
        borderAlpha = Math.min(
          0.74,
          0.26 + breath * 0.14 + smoothedSpeech * 0.36,
        );
        haloAlpha = Math.min(
          0.38,
          0.1 + breath * 0.07 + smoothedSpeech * 0.22,
        );
        haloBlur = 5 + breath * 2.5 + smoothedSpeech * 5.5;
        haloSpread = smoothedSpeech * 0.7;
      } else {
        // Calm listening breath with a subtle nod when the learner speaks
        borderAlpha = Math.min(
          0.56,
          0.22 + breath * 0.14 + smoothedSpeech * 0.22,
        );
        haloAlpha = Math.min(
          0.26,
          0.07 + breath * 0.06 + smoothedSpeech * 0.14,
        );
        haloBlur = 4.5 + breath * 2 + smoothedSpeech * 3.5;
        haloSpread = smoothedSpeech * 0.35;
      }

      const bStr = curBorder.map(Math.round).join(", ");
      const hStr = curHalo.map(Math.round).join(", ");
      el.style.boxShadow = `inset 0 0 0 1.25px rgba(${bStr}, ${borderAlpha.toFixed(3)}), 0 0 ${haloBlur.toFixed(1)}px ${haloSpread.toFixed(1)}px rgba(${hStr}, ${haloAlpha.toFixed(3)})`;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      el.style.boxShadow = "";
    };
  }, [active, isLightTheme, reduceMotion, targetRef]);
}
