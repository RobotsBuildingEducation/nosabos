import React, { useEffect, useRef, useState } from "react";
import { Box, HStack } from "@chakra-ui/react";
import { getHandsFreeAudioGraph } from "../hooks/useHandsFreeVoiceStore";
import {
  getLiveAssistantSpeechSnapshot,
  subscribeLiveAssistantSpeech,
} from "../hooks/useTutorVoiceLevel";
import {
  createTutorVoiceEnvelope,
  waveformRms,
} from "../utils/tutorVoiceEnvelope";
import {
  STATIC_LISTENING_SWIRL_FRAME,
  SWIRL_CENTER,
  SWIRL_VIEWBOX_SIZE,
  computeListeningSwirlFrame,
} from "../utils/listeningSwirlGeometry";

// Classic 4-bar sound wave silhouette (short, tall, medium-tall, short)
const RESTING_SCALES = [0.42, 0.92, 0.68, 0.38];
const BAR_WEIGHTS = [0.82, 1.0, 0.94, 0.74];
// Proportional frequency bands (within lower ~35% of Nyquist where speech energy lives)
const BAND_RANGES = [
  [0.01, 0.04],
  [0.04, 0.1],
  [0.1, 0.2],
  [0.2, 0.34],
];

function sampleAnalyserRms(analyser, floatBuffer) {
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

function sampleAnalyserBands(analyser, freqCacheRef) {
  if (
    !analyser ||
    analyser.context?.state === "suspended" ||
    analyser.context?.state === "closed"
  ) {
    return null;
  }
  try {
    const binCount = analyser.frequencyBinCount;
    if (!binCount) return null;
    if (!freqCacheRef.current || freqCacheRef.current.length !== binCount) {
      freqCacheRef.current = new Uint8Array(binCount);
    }
    const data = freqCacheRef.current;
    analyser.getByteFrequencyData(data);

    const noiseFloor = 16;
    const maxLevel = 180;
    const out = [0, 0, 0, 0];

    for (let i = 0; i < 4; i += 1) {
      const [startRatio, endRatio] = BAND_RANGES[i];
      const start = Math.max(1, Math.floor(binCount * startRatio));
      const end = Math.max(
        start,
        Math.min(binCount - 1, Math.ceil(binCount * endRatio)),
      );
      let sum = 0;
      let count = 0;
      for (let b = start; b <= end; b += 1) {
        sum += data[b];
        count += 1;
      }
      const avg = count > 0 ? sum / count : 0;
      out[i] =
        avg <= noiseFloor
          ? 0
          : Math.min(1, (avg - noiseFloor) / (maxLevel - noiseFloor));
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * Compact, icon-sized top-bar voice glyph with state-specific animations:
 * - Speaking (orchestrator or live Tutor): 60fps speech-reactive 4-bar sound waves
 * - Thinking / loading action / connecting: animated 3-dot ellipsis
 * - Listening: smooth animated swirl that subtly responds to mic input
 * - Idle / disconnected / paused: crisp static 4-bar sound wave icon (zero rAF)
 */
export default function TopBarVoiceWaveIcon({
  voiceActive = false,
  voiceStatus = "idle",
  size = 16,
  color = "currentColor",
}) {
  const [tutorSpeaking, setTutorSpeaking] = useState(
    () => getLiveAssistantSpeechSnapshot().active,
  );
  const barRefs = useRef([]);
  const swirlPathRefs = useRef([]);
  const swirlCoreRef = useRef(null);
  const smoothRef = useRef([...RESTING_SCALES]);
  const freqCacheRef = useRef(null);

  useEffect(() => {
    const sync = () => {
      const next = getLiveAssistantSpeechSnapshot().active;
      setTutorSpeaking((prev) => (prev === next ? prev : next));
    };
    sync();
    return subscribeLiveAssistantSpeech(sync);
  }, []);

  const visualMode = tutorSpeaking
    ? "speaking"
    : voiceActive && voiceStatus === "speaking"
      ? "speaking"
      : voiceActive &&
          (voiceStatus === "thinking" || voiceStatus === "connecting")
        ? "thinking"
        : voiceActive && voiceStatus === "listening"
          ? "listening"
          : "idle";

  // 60fps speech-reactive bar driver when speaking (zero React re-renders)
  useEffect(() => {
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    const applyResting = () => {
      for (let i = 0; i < 4; i += 1) {
        smoothRef.current[i] = RESTING_SCALES[i];
        const el = barRefs.current[i];
        if (el) {
          el.style.transform = `scaleY(${RESTING_SCALES[i].toFixed(3)})`;
          el.style.opacity = "1";
        }
      }
    };

    if (visualMode !== "speaking" || reduceMotion) {
      applyResting();
      return undefined;
    }

    const speechEnvelope = createTutorVoiceEnvelope({ microphone: false });
    let rafId = 0;
    let prevNow = null;

    const tick = (now) => {
      const dt = prevNow == null ? 16 : Math.min(50, now - prevNow);
      prevNow = now;

      const assistant = getLiveAssistantSpeechSnapshot();
      const graph = voiceActive ? getHandsFreeAudioGraph() : null;
      const fallbackPulse =
        0.14 + 0.08 * Math.sin(now * 0.011) + 0.04 * Math.sin(now * 0.019);

      let targets = RESTING_SCALES;

      if (assistant.active) {
        const bands = sampleAnalyserBands(assistant.analyser, freqCacheRef);
        const level = Math.min(1, Math.max(0, assistant.level || 0));
        targets = [0, 1, 2, 3].map((i) => {
          const bandEnergy = bands ? bands[i] : 0;
          const shapedLevel = Math.min(
            1,
            Math.max(
              bandEnergy * 0.85,
              level * BAR_WEIGHTS[i],
              fallbackPulse * BAR_WEIGHTS[i],
            ),
          );
          const phase = 0.06 * Math.sin(now * 0.014 + i * 1.45);
          return Math.max(0.24, Math.min(1, 0.26 + shapedLevel * 0.72 + phase));
        });
      } else {
        const bands = sampleAnalyserBands(graph?.analyser, freqCacheRef);
        const rms = graph
          ? speechEnvelope(sampleAnalyserRms(graph.analyser, graph.floatBuffer), dt)
          : speechEnvelope(0, dt);
        targets = [0, 1, 2, 3].map((i) => {
          const bandEnergy = bands ? bands[i] : 0;
          const energy = Math.min(
            1,
            Math.max(
              bandEnergy * 0.85,
              rms * BAR_WEIGHTS[i],
              fallbackPulse * BAR_WEIGHTS[i],
            ),
          );
          const phase = 0.06 * Math.sin(now * 0.014 + i * 1.45);
          return Math.max(0.24, Math.min(1, 0.26 + energy * 0.72 + phase));
        });
      }

      const stepUp = 1 - Math.exp(-(dt / 1000) * 26);
      const stepDown = 1 - Math.exp(-(dt / 1000) * 14);

      for (let i = 0; i < 4; i += 1) {
        const prev = smoothRef.current[i];
        const target = targets[i];
        const next =
          prev + (target - prev) * (target > prev ? stepUp : stepDown);
        smoothRef.current[i] = next;

        const el = barRefs.current[i];
        if (el) {
          el.style.transform = `scaleY(${next.toFixed(3)})`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      applyResting();
    };
  }, [visualMode, voiceActive]);

  // 60fps fluid inward-flowing swirl driver for listening state (zero React re-renders)
  useEffect(() => {
    const applyFrame = (frame) => {
      for (let i = 0; i < frame.ribbons.length; i += 1) {
        const pathEl = swirlPathRefs.current[i];
        if (!pathEl) continue;
        const ribbon = frame.ribbons[i];
        pathEl.setAttribute("d", ribbon.d);
        pathEl.setAttribute("fill-opacity", ribbon.opacity.toFixed(3));
      }
      const coreEl = swirlCoreRef.current;
      if (coreEl) {
        coreEl.setAttribute("r", frame.core.r.toFixed(2));
        coreEl.setAttribute("fill-opacity", frame.core.opacity.toFixed(3));
      }
    };

    if (visualMode !== "listening") {
      return undefined;
    }

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (reduceMotion) {
      applyFrame(STATIC_LISTENING_SWIRL_FRAME);
      return undefined;
    }

    const micEnvelope = createTutorVoiceEnvelope({ microphone: true });
    let rafId = 0;
    let prevNow = null;
    let flow = 0.24;
    let drift = -0.35;
    let smoothMic = 0;

    const tick = (now) => {
      const dt = prevNow == null ? 16 : Math.min(50, now - prevNow);
      prevNow = now;
      const dtSec = dt / 1000;

      const graph = getHandsFreeAudioGraph();
      const rawMic = graph
        ? micEnvelope(
            sampleAnalyserRms(graph.micAnalyser, graph.micFloatBuffer),
            dt,
          )
        : micEnvelope(0, dt);
      smoothMic += (rawMic - smoothMic) * (rawMic > smoothMic ? 0.3 : 0.12);

      // Ribbons glide continuously inward along curving vortex channels,
      // accelerating softly and plumping when the learner speaks.
      flow += (0.44 + smoothMic * 0.52) * dtSec;
      drift = (drift + (0.42 + smoothMic * 0.55) * dtSec) % (Math.PI * 2);

      applyFrame(computeListeningSwirlFrame({ flow, drift, mic: smoothMic }));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [visualMode]);

  const numSize = typeof size === "number" ? size : parseInt(size, 10) || 16;

  if (visualMode === "thinking") {
    const dotSize = Math.max(3, Math.round(numSize * 0.2));
    return (
      <HStack
        spacing="2.5px"
        h={`${numSize}px`}
        w={`${numSize}px`}
        align="center"
        justify="center"
        display="inline-flex"
        aria-hidden="true"
      >
        {[0, 150, 300].map((delayMs, i) => (
          <Box
            key={i}
            w={`${dotSize}px`}
            h={`${dotSize}px`}
            borderRadius="full"
            bg={color}
            sx={{
              animation: `voiceTopBarEllipsis 1.15s ease-in-out ${delayMs}ms infinite`,
              "@keyframes voiceTopBarEllipsis": {
                "0%, 80%, 100%": {
                  opacity: 0.32,
                  transform: "translateY(0px) scale(0.84)",
                },
                "40%": {
                  opacity: 1,
                  transform: "translateY(-1.5px) scale(1.12)",
                },
              },
              "@media (prefers-reduced-motion: reduce)": {
                animation: "none",
                opacity: 0.85,
              },
            }}
          />
        ))}
      </HStack>
    );
  }

  if (visualMode === "listening") {
    return (
      <Box
        w={`${numSize}px`}
        h={`${numSize}px`}
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        color={color}
        aria-hidden="true"
      >
        <svg
          width={numSize}
          height={numSize}
          viewBox={`0 0 ${SWIRL_VIEWBOX_SIZE} ${SWIRL_VIEWBOX_SIZE}`}
          fill="currentColor"
          xmlns="http://www.w3.org/2000/svg"
          style={{ display: "block", overflow: "visible" }}
        >
          {STATIC_LISTENING_SWIRL_FRAME.ribbons.map((ribbon, i) => (
            <path
              key={i}
              ref={(el) => {
                swirlPathRefs.current[i] = el;
              }}
              d={ribbon.d}
              fillOpacity={ribbon.opacity.toFixed(3)}
            />
          ))}
          <circle
            ref={swirlCoreRef}
            cx={SWIRL_CENTER}
            cy={SWIRL_CENTER}
            r={STATIC_LISTENING_SWIRL_FRAME.core.r.toFixed(2)}
            fillOpacity={STATIC_LISTENING_SWIRL_FRAME.core.opacity.toFixed(3)}
          />
        </svg>
      </Box>
    );
  }

  // Speaking (live 60fps sound waves) or Idle / Disconnected / Paused (static 4-bar glyph)
  const barWidth = Math.max(2, Math.round(numSize * 0.13));
  const spacing = Math.max(2, Math.round(numSize * 0.12));

  return (
    <HStack
      spacing={`${spacing}px`}
      h={`${numSize}px`}
      align="center"
      justify="center"
      display="inline-flex"
      aria-hidden="true"
    >
      {RESTING_SCALES.map((scale, i) => (
        <Box
          key={i}
          ref={(el) => {
            barRefs.current[i] = el;
          }}
          w={`${barWidth}px`}
          h={`${numSize}px`}
          borderRadius="full"
          bg={color}
          style={{
            transform: `scaleY(${scale})`,
            transformOrigin: "center",
            willChange: "transform",
          }}
        />
      ))}
    </HStack>
  );
}
