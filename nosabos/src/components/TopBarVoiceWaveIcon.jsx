import React, { useEffect, useRef, useState } from "react";
import { Box, HStack } from "@chakra-ui/react";
import { FiHeadphones } from "react-icons/fi";
import { getHandsFreeAudioGraph } from "../hooks/useHandsFreeVoiceStore";
import {
  getLiveAssistantSpeechSnapshot,
  subscribeLiveAssistantSpeech,
} from "../hooks/useTutorVoiceLevel";
import { resolveTopBarVoiceVisualMode } from "../utils/handsFreeVoice";
import {
  createTutorVoiceEnvelope,
  waveformRms,
} from "../utils/tutorVoiceEnvelope";
import {
  NEBULA_CENTER,
  NEBULA_VIEWBOX_SIZE,
  STATIC_LISTENING_NEBULA_FRAME,
  computeListeningNebulaFrame,
} from "../utils/listeningNebulaGeometry";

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
 * - Orchestrator off: static headphones, so the start button reads as
 *   "turn on voice mode" and never reacts to standalone Tutor speech
 * - Speaking (orchestrator speaking, or yielded to live Tutor while active):
 *   60fps speech-reactive 4-bar sound waves
 * - Thinking / loading action / connecting: animated 3-dot ellipsis
 * - Listening: a soft nebula — translucent cloud layers drifting and morphing
 *   around a breathing core, with faint ripples drawn inward; it swells and
 *   ripples harder while the learner speaks
 * - Active but idle / paused / dozing / yielding-silent: crisp static 4-bar
 *   sound wave (zero rAF)
 */
export default function TopBarVoiceWaveIcon({
  voiceActive = false,
  voiceStatus = "idle",
  size = 16,
  // Optional larger size for the listening nebula. When set, every state
  // reserves this square slot so the host button never changes width as the
  // glyph switches between listening, thinking and speaking.
  listeningSize,
  color = "currentColor",
}) {
  const shouldTrackLiveAssistantSpeech =
    Boolean(voiceActive) && voiceStatus === "yielding";
  const [tutorSpeaking, setTutorSpeaking] = useState(
    () => shouldTrackLiveAssistantSpeech && getLiveAssistantSpeechSnapshot().active,
  );
  const barRefs = useRef([]);
  const nebulaLayerRefs = useRef([]);
  const nebulaRingRefs = useRef([]);
  const nebulaCoreRef = useRef(null);
  const smoothRef = useRef([...RESTING_SCALES]);
  const freqCacheRef = useRef(null);

  useEffect(() => {
    if (!shouldTrackLiveAssistantSpeech) {
      setTutorSpeaking(false);
      return undefined;
    }
    const sync = () => {
      const next = getLiveAssistantSpeechSnapshot().active;
      setTutorSpeaking((prev) => (prev === next ? prev : next));
    };
    sync();
    return subscribeLiveAssistantSpeech(sync);
  }, [shouldTrackLiveAssistantSpeech]);

  const visualMode = resolveTopBarVoiceVisualMode({
    voiceActive,
    voiceStatus,
    tutorSpeaking,
  });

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

      const assistant = shouldTrackLiveAssistantSpeech
        ? getLiveAssistantSpeechSnapshot()
        : null;
      const graph = voiceActive ? getHandsFreeAudioGraph() : null;
      const fallbackPulse =
        0.14 + 0.08 * Math.sin(now * 0.011) + 0.04 * Math.sin(now * 0.019);

      let targets = RESTING_SCALES;

      if (assistant?.active) {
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
  }, [visualMode, voiceActive, shouldTrackLiveAssistantSpeech]);

  // 60fps nebula driver for the listening state (zero React re-renders)
  useEffect(() => {
    const applyFrame = (frame) => {
      frame.layers.forEach((layer, i) => {
        const el = nebulaLayerRefs.current[i];
        if (!el) return;
        el.setAttribute("d", layer.d);
        el.setAttribute("fill-opacity", String(layer.opacity));
      });
      frame.rings.forEach((ring, i) => {
        const el = nebulaRingRefs.current[i];
        if (!el) return;
        el.setAttribute("d", ring.d);
        el.setAttribute("stroke-opacity", String(ring.opacity));
        el.setAttribute("stroke-width", String(ring.strokeWidth));
      });
      const coreEl = nebulaCoreRef.current;
      if (coreEl) {
        coreEl.setAttribute("r", String(frame.core.r));
        coreEl.setAttribute("fill-opacity", String(frame.core.opacity));
      }
    };

    if (visualMode !== "listening") {
      return undefined;
    }

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (reduceMotion) {
      applyFrame(STATIC_LISTENING_NEBULA_FRAME);
      return undefined;
    }

    const micEnvelope = createTutorVoiceEnvelope({ microphone: true });
    let rafId = 0;
    let prevNow = null;
    let flowTime = 0.9;
    let smoothMic = 0;

    const tick = (now) => {
      const dt = prevNow == null ? 16 : Math.min(50, now - prevNow);
      prevNow = now;

      const graph = getHandsFreeAudioGraph();
      const rawMic = graph
        ? micEnvelope(
            sampleAnalyserRms(graph.micAnalyser, graph.micFloatBuffer),
            dt,
          )
        : micEnvelope(0, dt);
      smoothMic += (rawMic - smoothMic) * (rawMic > smoothMic ? 0.3 : 0.12);

      // The whole cloud drifts at a calm pace and quickens while the learner
      // speaks, so the inward ripples arrive faster as it "takes in" sound.
      flowTime += (dt / 1000) * (1 + smoothMic * 1.6);

      applyFrame(computeListeningNebulaFrame({ time: flowTime, mic: smoothMic }));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [visualMode]);

  const numSize = typeof size === "number" ? size : parseInt(size, 10) || 16;
  const nebulaSize = Number.isFinite(Number(listeningSize))
    ? Math.max(numSize, Number(listeningSize))
    : numSize;
  const reserveSlot = (content) =>
    nebulaSize > numSize ? (
      <Box
        w={`${nebulaSize}px`}
        h={`${nebulaSize}px`}
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        flexShrink={0}
      >
        {content}
      </Box>
    ) : (
      content
    );

  if (visualMode === "thinking") {
    const dotSize = Math.max(3, Math.round(numSize * 0.2));
    return reserveSlot(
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
      </HStack>,
    );
  }

  if (visualMode === "listening") {
    return (
      <Box
        w={`${nebulaSize}px`}
        h={`${nebulaSize}px`}
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        color={color}
        aria-hidden="true"
      >
        <svg
          width={nebulaSize}
          height={nebulaSize}
          viewBox={`0 0 ${NEBULA_VIEWBOX_SIZE} ${NEBULA_VIEWBOX_SIZE}`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ display: "block", overflow: "visible" }}
        >
          {STATIC_LISTENING_NEBULA_FRAME.layers.map((layer, i) => (
            <path
              key={`layer-${i}`}
              ref={(el) => {
                nebulaLayerRefs.current[i] = el;
              }}
              d={layer.d}
              fill="currentColor"
              fillOpacity={layer.opacity}
            />
          ))}
          {STATIC_LISTENING_NEBULA_FRAME.rings.map((ring, i) => (
            <path
              key={`ring-${i}`}
              ref={(el) => {
                nebulaRingRefs.current[i] = el;
              }}
              d={ring.d}
              stroke="currentColor"
              strokeOpacity={ring.opacity}
              strokeWidth={ring.strokeWidth}
              strokeLinejoin="round"
            />
          ))}
          <circle
            ref={nebulaCoreRef}
            cx={NEBULA_CENTER}
            cy={NEBULA_CENTER}
            r={STATIC_LISTENING_NEBULA_FRAME.core.r}
            fill="currentColor"
            fillOpacity={STATIC_LISTENING_NEBULA_FRAME.core.opacity}
          />
        </svg>
      </Box>
    );
  }

  if (visualMode === "off") {
    return reserveSlot(
      <Box
        as="span"
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        color={color}
        aria-hidden="true"
      >
        <FiHeadphones size={numSize} />
      </Box>,
    );
  }

  // Speaking (live 60fps sound waves) or active-but-idle / paused (static 4-bar glyph)
  const barWidth = Math.max(2, Math.round(numSize * 0.13));
  const spacing = Math.max(2, Math.round(numSize * 0.12));

  return reserveSlot(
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
