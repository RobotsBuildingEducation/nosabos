import React, { useEffect, useRef, useState } from "react";
import { Box, HStack } from "@chakra-ui/react";

let sharedAudioContext = null;

function getSharedAudioContext() {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!sharedAudioContext || sharedAudioContext.state === "closed") {
      sharedAudioContext = new AudioCtx();
    }
    if (sharedAudioContext.state === "suspended") {
      sharedAudioContext.resume().catch(() => {});
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

const FREQ_BUCKETS = [
  { start: 1, end: 2 },   // Bass / fundamental vocal pitch (~300-600 Hz)
  { start: 3, end: 6 },   // Low-mid vowel formants (~900-1800 Hz)
  { start: 7, end: 13 },  // High-mid vowel/consonant formants (~2100-3900 Hz)
  { start: 14, end: 24 }, // Sibilance and high presence (~4200-7200 Hz)
];

const LEVEL_WEIGHTS = [0.85, 1.25, 1.05, 0.75];
const IDLE_POLL_MS = 120;
const REST_SCALE_STR = "scaleY(0.280)";
const REST_OPACITY_STR = "0.65";

/**
 * Minimalist voice equalizer wave icon.
 * Dynamically reacts to user speech when `stream` (MediaStream) or `audioLevelRef`
 * is supplied, with zero-re-render 60fps direct DOM animation.
 * Pauses automatically when inactive (`active === false`), silent/settled,
 * scrolled off-screen, or when the tab is hidden.
 * Falls back to an ambient CSS equalizer wave when no live source is supplied.
 */
export default function VoiceWaveIcon({
  color = "currentColor",
  size = 18,
  barCount = 4,
  stream = null,
  audioLevelRef = null,
  active = true,
  ...props
}) {
  const numSize = typeof size === "number" ? size : parseInt(size, 10) || 18;
  const barWidth = Math.max(2, Math.round(numSize * 0.14));
  const spacing = Math.max(2, Math.round(numSize * 0.12));

  const containerRef = useRef(null);
  const barRefs = useRef([]);
  const smoothRef = useRef([0, 0, 0, 0]);
  const lastTransformRef = useRef([]);
  const lastOpacityRef = useRef([]);
  const [isVisible, setIsVisible] = useState(
    () => typeof IntersectionObserver === "undefined",
  );
  const [isDocVisible, setIsDocVisible] = useState(
    () => typeof document === "undefined" || !document.hidden,
  );

  const defaultBars = [
    { scale: 0.45, delay: 0.0 },
    { scale: 1.0, delay: 0.18 },
    { scale: 0.75, delay: 0.36 },
    { scale: 0.45, delay: 0.12 },
  ];

  // Track viewport and tab visibility so off-screen / hidden icons burn 0 CPU.
  useEffect(() => {
    const node = containerRef.current;
    let observer = null;
    if (typeof IntersectionObserver !== "undefined" && node) {
      observer = new IntersectionObserver(([entry]) => {
        setIsVisible(Boolean(entry?.isIntersecting));
      });
      observer.observe(node);
    } else {
      setIsVisible(true);
    }
    const onVisibility = () => {
      setIsDocVisible(!document.hidden);
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibility);
    }
    return () => {
      observer?.disconnect();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibility);
      }
    };
  }, []);

  const hasLiveSource = !!(stream || audioLevelRef);
  const shouldRunLiveLoop = hasLiveSource && active && isVisible && isDocVisible;
  const shouldPlayAmbientCss = !hasLiveSource && active && isVisible && isDocVisible;

  useEffect(() => {
    const bars = barRefs.current;
    const applyRestingState = () => {
      for (let i = 0; i < barCount; i++) {
        smoothRef.current[i] = 0;
        const el = bars[i];
        if (!el) continue;
        el.style.animation = "none";
        if (lastTransformRef.current[i] !== REST_SCALE_STR) {
          el.style.transform = REST_SCALE_STR;
          lastTransformRef.current[i] = REST_SCALE_STR;
        }
        if (lastOpacityRef.current[i] !== REST_OPACITY_STR) {
          el.style.opacity = REST_OPACITY_STR;
          lastOpacityRef.current[i] = REST_OPACITY_STR;
        }
      }
    };

    if (!hasLiveSource) {
      // Clear any inline styles so default CSS animation runs when visible/active.
      for (let i = 0; i < bars.length; i++) {
        const el = bars[i];
        if (!el) continue;
        el.style.animation = "";
        el.style.transform = "";
        el.style.opacity = "";
        lastTransformRef.current[i] = "";
        lastOpacityRef.current[i] = "";
      }
      return undefined;
    }

    if (!shouldRunLiveLoop) {
      // Inactive, off-screen, or hidden tab: keep resting pose with zero rAF.
      applyRestingState();
      return undefined;
    }

    let sourceNode = null;
    let analyserNode = null;
    let animId = null;
    let idleTimerId = null;
    let isDisposed = false;
    let freqData = null;

    if (stream && stream.getAudioTracks && stream.getAudioTracks().length > 0) {
      const ctx = getSharedAudioContext();
      if (ctx) {
        try {
          analyserNode = ctx.createAnalyser();
          analyserNode.fftSize = 128;
          analyserNode.smoothingTimeConstant = 0.35;
          sourceNode = ctx.createMediaStreamSource(stream);
          sourceNode.connect(analyserNode);
          freqData = new Uint8Array(analyserNode.frequencyBinCount);
        } catch {
          analyserNode = null;
          sourceNode = null;
        }
      }
    }

    // Disable CSS keyframe animation so inline transform takes precedence smoothly.
    for (let i = 0; i < barCount; i++) {
      const el = bars[i];
      if (el) el.style.animation = "none";
    }

    const writeBar = (i, current) => {
      const el = barRefs.current[i];
      if (!el) return;
      const scaleY = 0.28 + current * 1.05;
      const opacity = 0.65 + current * 0.35;
      const transformStr = `scaleY(${scaleY.toFixed(3)})`;
      const opacityStr = opacity.toFixed(2);
      if (lastTransformRef.current[i] !== transformStr) {
        el.style.transform = transformStr;
        lastTransformRef.current[i] = transformStr;
      }
      if (lastOpacityRef.current[i] !== opacityStr) {
        el.style.opacity = opacityStr;
        lastOpacityRef.current[i] = opacityStr;
      }
    };

    const scheduleIdleCheck = () => {
      if (isDisposed) return;
      idleTimerId = window.setTimeout(() => {
        idleTimerId = null;
        if (isDisposed) return;
        const lvl = audioLevelRef ? Math.min(1, Math.max(0, audioLevelRef.current || 0)) : 0;
        if (lvl > 0.002) {
          animId = requestAnimationFrame(updateFrame);
        } else {
          scheduleIdleCheck();
        }
      }, IDLE_POLL_MS);
    };

    const updateFrame = () => {
      if (isDisposed) return;
      animId = null;

      const activeBarCount = barCount;

      if (analyserNode && freqData) {
        analyserNode.getByteFrequencyData(freqData);
        const noiseFloor = 14;
        const maxLevel = 175;

        for (let i = 0; i < activeBarCount; i++) {
          const bucket = FREQ_BUCKETS[i % FREQ_BUCKETS.length];
          let sum = 0;
          let count = 0;
          for (let b = bucket.start; b <= bucket.end && b < freqData.length; b++) {
            sum += freqData[b];
            count++;
          }
          const raw = count > 0 ? sum / count : 0;
          const normalized =
            raw <= noiseFloor
              ? 0
              : Math.min(1, (raw - noiseFloor) / (maxLevel - noiseFloor));

          const prev = smoothRef.current[i] || 0;
          const current =
            normalized > prev
              ? prev + (normalized - prev) * 0.72 // Fast attack
              : prev * 0.8; // Smooth decay
          smoothRef.current[i] = current < 0.001 ? 0 : current;
          writeBar(i, smoothRef.current[i]);
        }
        animId = requestAnimationFrame(updateFrame);
      } else if (audioLevelRef) {
        const rawLvl = Math.min(1, Math.max(0, audioLevelRef.current || 0));
        let maxSmoothed = 0;
        for (let i = 0; i < activeBarCount; i++) {
          const weight = LEVEL_WEIGHTS[i % LEVEL_WEIGHTS.length];
          const target = Math.min(1, rawLvl * weight);
          const prev = smoothRef.current[i] || 0;
          const next =
            target > prev
              ? prev + (target - prev) * 0.7
              : prev * 0.8;
          const current = next < 0.001 ? 0 : next;
          smoothRef.current[i] = current;
          if (current > maxSmoothed) maxSmoothed = current;
          writeBar(i, current);
        }
        // When audio level is silent and bars have settled to rest, stop 60 Hz rAF
        // and check lightly until audio resumes.
        if (rawLvl <= 0.002 && maxSmoothed === 0) {
          scheduleIdleCheck();
        } else {
          animId = requestAnimationFrame(updateFrame);
        }
      }
    };

    animId = requestAnimationFrame(updateFrame);

    return () => {
      isDisposed = true;
      if (animId) cancelAnimationFrame(animId);
      if (idleTimerId) window.clearTimeout(idleTimerId);
      try {
        sourceNode?.disconnect();
      } catch { /* The stream may already have disconnected. */ }
      try {
        analyserNode?.disconnect();
      } catch { /* The audio graph may already have closed. */ }
    };
  }, [hasLiveSource, shouldRunLiveLoop, stream, audioLevelRef, barCount]);

  return (
    <HStack
      ref={containerRef}
      spacing={`${spacing}px`}
      h={`${numSize}px`}
      align="center"
      justify="center"
      display="inline-flex"
      aria-hidden="true"
      {...props}
    >
      {Array.from({ length: barCount }, (_, i) => {
        const bar = defaultBars[i % defaultBars.length];
        return (
          <Box
            key={i}
            ref={(el) => {
              barRefs.current[i] = el;
            }}
            w={`${barWidth}px`}
            h={`${Math.round(numSize * bar.scale)}px`}
            borderRadius="full"
            bg={color}
            sx={{
              transformOrigin: "center",
              willChange: shouldRunLiveLoop || shouldPlayAmbientCss ? "transform, opacity" : "auto",
              animation: hasLiveSource
                ? "none"
                : `voiceWavePulse 0.75s ease-in-out ${bar.delay}s infinite alternate`,
              animationPlayState: shouldPlayAmbientCss ? "running" : "paused",
              "@keyframes voiceWavePulse": {
                "0%": {
                  transform: "scaleY(0.35)",
                  opacity: 0.65,
                },
                "100%": {
                  transform: "scaleY(1.3)",
                  opacity: 1,
                },
              },
            }}
          />
        );
      })}
    </HStack>
  );
}
