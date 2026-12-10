import React, {
  startTransition,
  useMemo,
  useCallback,
  useRef,
  useEffect,
  useState,
} from "react";
import {
  Box,
  Button,
  FormControl,
  FormLabel,
  HStack,
  IconButton,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
  VStack,
} from "@chakra-ui/react";
import { FiClock, FiPause, FiPlay, FiRotateCcw, FiX } from "react-icons/fi";
import useSoundSettings from "../hooks/useSoundSettings";
import useEscapeToClose from "../hooks/useEscapeToClose";
import { useThemeStore } from "../useThemeStore";
import { useSessionTimerRemaining } from "../provider/SessionTimerProvider";
import { formatTimerCountdown } from "../utils/formatTimerCountdown";
import { WaveBar } from "./WaveBar";
import { selectSound, submitActionSound } from "../constants/sounds";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  getLanguageDirection,
  normalizeSupportLanguage,
} from "../constants/languages";
import {
  nativeModalMotionProps,
  nativeOverlayMotionProps,
} from "../utils/modalMotion";

const APP_SURFACE = "var(--app-surface)";
const APP_SURFACE_ELEVATED = "var(--app-surface-elevated)";
const APP_SURFACE_MUTED = "var(--app-surface-muted)";
const APP_BORDER = "var(--app-border)";
const APP_BORDER_STRONG = "var(--app-border-strong)";
const APP_TEXT_PRIMARY = "var(--app-text-primary)";
const APP_TEXT_SECONDARY = "var(--app-text-secondary)";
const APP_TEXT_MUTED = "var(--app-text-muted)";
const APP_SHADOW = "var(--app-shadow-soft)";
const DEFAULT_TIMER_MINUTES = "10";

const normalizeTimerMinutesDraft = (value) => {
  if (value === undefined || value === null || String(value).trim() === "") {
    return DEFAULT_TIMER_MINUTES;
  }
  return String(value);
};

// Helper: get angle in degrees (0=12 o'clock, clockwise) from pointer to element center
function getAngleFromCenter(clientX, clientY, rect) {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const rad = Math.atan2(clientX - cx, -(clientY - cy)); // 0 = up, clockwise positive
  return ((rad * 180) / Math.PI + 360) % 360;
}

// Analog clock component that visualizes the selected duration
const STEP = 5; // minute increment per tick

function ClockVisual({
  minutes,
  onMinutesChange,
  rotationMinutes = 120,
  maxMinutes = 240,
  playSliderTick,
  isLightTheme = false,
  dragHint = "Drag around the clock or use an option below",
}) {
  const parsedMinutes = Math.max(0, Math.min(maxMinutes, Number(minutes) || 0));
  const clockRef = useRef(null);
  const dragState = useRef(null);

  // Keep stable refs so the effect doesn't tear down on every render
  const minutesRef = useRef(minutes);
  minutesRef.current = minutes;
  const onMinutesChangeRef = useRef(onMinutesChange);
  onMinutesChangeRef.current = onMinutesChange;
  const playSliderTickRef = useRef(playSliderTick);
  playSliderTickRef.current = playSliderTick;

  // Circular drag gesture handling — stable effect, runs once on mount
  useEffect(() => {
    const el = clockRef.current;
    if (!el) return;

    const onPointerMove = (e) => {
      const state = dragState.current;
      if (!state) return;
      e.preventDefault();

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const currentAngle = getAngleFromCenter(clientX, clientY, state.rect);

      // Calculate shortest angular delta (-180 to 180)
      let delta = currentAngle - state.lastAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;

      state.lastAngle = currentAngle;

      // Convert angular delta to minutes (360° = rotationMinutes)
      const minuteDelta = (delta / 360) * rotationMinutes;
      state.accumMinutes = Math.max(
        0,
        Math.min(maxMinutes, state.accumMinutes + minuteDelta),
      );

      // Snap to nearest STEP
      const snapped = Math.round(state.accumMinutes / STEP) * STEP;
      if (snapped !== state.lastEmitted) {
        state.lastEmitted = snapped;
        onMinutesChangeRef.current?.(String(snapped));
        playSliderTickRef.current?.(snapped, STEP, maxMinutes);
      }
    };

    const onPointerUp = () => {
      dragState.current = null;
      window.removeEventListener("mousemove", onPointerMove);
      window.removeEventListener("mouseup", onPointerUp);
      window.removeEventListener("touchmove", onPointerMove);
      window.removeEventListener("touchend", onPointerUp);
    };

    const onPointerDown = (e) => {
      if (!onMinutesChangeRef.current) return;
      e.preventDefault();

      const rect = el.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const current = Math.max(
        0,
        Math.min(maxMinutes, Number(minutesRef.current) || 0),
      );

      dragState.current = {
        rect,
        lastAngle: getAngleFromCenter(clientX, clientY, rect),
        accumMinutes: current,
        lastEmitted: current,
      };

      window.addEventListener("mousemove", onPointerMove, { passive: false });
      window.addEventListener("mouseup", onPointerUp);
      window.addEventListener("touchmove", onPointerMove, { passive: false });
      window.addEventListener("touchend", onPointerUp);
    };

    el.addEventListener("mousedown", onPointerDown);
    el.addEventListener("touchstart", onPointerDown, { passive: false });

    return () => {
      el.removeEventListener("mousedown", onPointerDown);
      el.removeEventListener("touchstart", onPointerDown);
      window.removeEventListener("mousemove", onPointerMove);
      window.removeEventListener("mouseup", onPointerUp);
      window.removeEventListener("touchmove", onPointerMove);
      window.removeEventListener("touchend", onPointerUp);
    };
  }, [rotationMinutes, maxMinutes]);

  // Calculate the current rotation remainder.
  const remainder = parsedMinutes % rotationMinutes;
  const isFullCircle = parsedMinutes >= rotationMinutes && remainder === 0;

  // Calculate angle for the minute hand (full rotation = rotationMinutes)
  const handMinutes = isFullCircle
    ? rotationMinutes
    : remainder || parsedMinutes;
  const angle = (handMinutes / rotationMinutes) * 360 - 90; // -90 to start from 12 o'clock

  // Generate tick marks for the clock face
  const ticks = useMemo(() => {
    const items = [];
    for (let i = 0; i < 12; i++) {
      const tickAngle = (i / 12) * 360 - 90;
      const isQuarter = i % 3 === 0;
      const outerRadius = 45;
      const innerRadius = isQuarter ? 38 : 41;

      const x1 = 50 + innerRadius * Math.cos((tickAngle * Math.PI) / 180);
      const y1 = 50 + innerRadius * Math.sin((tickAngle * Math.PI) / 180);
      const x2 = 50 + outerRadius * Math.cos((tickAngle * Math.PI) / 180);
      const y2 = 50 + outerRadius * Math.sin((tickAngle * Math.PI) / 180);

      items.push(
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={
            isQuarter
              ? isLightTheme
                ? "#43a19d"
                : "#38B2AC"
              : isLightTheme
                ? "#6d6457"
                : "#4A5568"
          }
          strokeWidth={isQuarter ? 2 : 1.25}
          strokeLinecap="round"
        />,
      );
    }
    return items;
  }, [isLightTheme]);

  // Arc path generator for a given portion of the circle
  const createArcPath = useCallback(
    (startMin, endMin, radius) => {
      if (endMin <= startMin) return "";

      const startAngle = (startMin / rotationMinutes) * 360 - 90;
      const endAngle = (endMin / rotationMinutes) * 360 - 90;
      const cx = 50;
      const cy = 50;

      const startX = cx + radius * Math.cos((startAngle * Math.PI) / 180);
      const startY = cy + radius * Math.sin((startAngle * Math.PI) / 180);
      const endX = cx + radius * Math.cos((endAngle * Math.PI) / 180);
      const endY = cy + radius * Math.sin((endAngle * Math.PI) / 180);

      const largeArc = endMin - startMin > rotationMinutes / 2 ? 1 : 0;

      return `M ${cx} ${cy} L ${startX} ${startY} A ${radius} ${radius} 0 ${largeArc} 1 ${endX} ${endY} Z`;
    },
    [rotationMinutes],
  );

  // First layer arc (teal) - up to first 120 minutes
  const firstLayerMinutes = Math.min(parsedMinutes, rotationMinutes);
  const firstArcPath = useMemo(() => {
    if (parsedMinutes === 0) return "";
    if (parsedMinutes >= rotationMinutes) {
      // Full circle for first layer
      return null; // We'll render a full circle instead
    }
    return createArcPath(0, firstLayerMinutes, 35);
  }, [createArcPath, parsedMinutes, firstLayerMinutes, rotationMinutes]);

  // Second layer arc (purple/magenta) - 120-240 minutes
  const secondLayerMinutes = parsedMinutes > rotationMinutes ? remainder : 0;
  const secondArcPath = useMemo(() => {
    if (parsedMinutes <= rotationMinutes) return "";
    if (parsedMinutes >= rotationMinutes * 2) {
      // Full circle for second layer
      return null;
    }
    return createArcPath(0, secondLayerMinutes, 35);
  }, [createArcPath, parsedMinutes, secondLayerMinutes, rotationMinutes]);

  // Hand end point
  const handLength = 32;
  const handX = 50 + handLength * Math.cos((angle * Math.PI) / 180);
  const handY = 50 + handLength * Math.sin((angle * Math.PI) / 180);
  const clockFaceBackground = isLightTheme
    ? "radial-gradient(circle at 50% 38%, rgba(255, 252, 247, 0.98) 0%, rgba(244, 236, 225, 0.96) 64%, rgba(232, 219, 203, 0.94) 100%)"
    : "gray.800";
  const clockBorderColor = isLightTheme ? APP_BORDER_STRONG : "gray.700";
  const clockShadow = isLightTheme
    ? "0 10px 24px rgba(120, 94, 61, 0.08)"
    : "0 0 30px rgba(56, 178, 172, 0.3), inset 0 0 20px rgba(0,0,0,0.5)";
  const accentColor = isLightTheme ? "#43a19d" : "#38B2AC";
  const accentTipColor = isLightTheme ? "#6bd3cb" : "#81E6D9";
  const centerTextColor = isLightTheme ? "#3f9f9b" : "#4FD1C5";

  return (
    <Box
      display="flex"
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      py={4}
    >
      <Box
        ref={clockRef}
        position="relative"
        width={{ base: "136px", sm: "150px" }}
        height={{ base: "136px", sm: "150px" }}
        borderRadius="full"
        bg={clockFaceBackground}
        boxShadow={clockShadow}
        border="3px solid"
        borderColor={clockBorderColor}
        cursor={onMinutesChange ? "grab" : "default"}
        userSelect="none"
        style={onMinutesChange ? { touchAction: "none" } : undefined}
        _active={onMinutesChange ? { cursor: "grabbing" } : {}}
      >
        <svg
          viewBox="0 0 100 100"
          style={{
            width: "100%",
            height: "100%",
            transform: "rotate(0deg)",
          }}
        >
          {/* Gradient definitions */}
          <defs>
            <linearGradient
              id="arcGradient"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop
                offset="0%"
                stopColor={
                  isLightTheme
                    ? "rgba(93, 196, 180, 0.32)"
                    : "rgba(56, 178, 172, 0.4)"
                }
              />
              <stop
                offset="100%"
                stopColor={
                  isLightTheme
                    ? "rgba(67, 161, 157, 0.52)"
                    : "rgba(49, 151, 149, 0.6)"
                }
              />
            </linearGradient>
            <linearGradient
              id="arcGradient2"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop
                offset="0%"
                stopColor={
                  isLightTheme
                    ? "rgba(137, 146, 228, 0.34)"
                    : "rgba(21, 53, 255, 0.5)"
                }
              />
              <stop
                offset="100%"
                stopColor={
                  isLightTheme
                    ? "rgba(109, 116, 203, 0.5)"
                    : "rgba(7, 0, 198, 0.7)"
                }
              />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* First layer - teal (0-120 minutes) */}
          {parsedMinutes >= rotationMinutes ? (
            // Full circle for first layer
            <circle
              cx="50"
              cy="50"
              r="35"
              fill="url(#arcGradient)"
              opacity={0.8}
            />
          ) : parsedMinutes > 0 && firstArcPath ? (
            <path d={firstArcPath} fill="url(#arcGradient)" opacity={0.8} />
          ) : null}

          {/* Second layer - purple (120-240 minutes) */}
          {parsedMinutes >= rotationMinutes * 2 ? (
            // Full circle for second layer
            <circle
              cx="50"
              cy="50"
              r="35"
              fill="url(#arcGradient2)"
              opacity={0.85}
            />
          ) : secondArcPath ? (
            <path d={secondArcPath} fill="url(#arcGradient2)" opacity={0.85} />
          ) : null}

          {/* Clock face ticks */}
          {ticks}

          {/* Center circle */}
          <circle
            cx="50"
            cy="50"
            r="4"
            fill={accentColor}
            filter={isLightTheme ? undefined : "url(#glow)"}
          />

          {/* Minute hand */}
          <line
            x1="50"
            y1="50"
            x2={handX}
            y2={handY}
            stroke={accentColor}
            strokeWidth="3"
            strokeLinecap="round"
            filter={isLightTheme ? undefined : "url(#glow)"}
            style={{
              transition: dragState.current ? "none" : "all 0.3s ease-out",
            }}
          />

          {/* Hand tip dot */}
          <circle
            cx={handX}
            cy={handY}
            r="3"
            fill={accentTipColor}
            filter={isLightTheme ? undefined : "url(#glow)"}
            style={{
              transition: dragState.current ? "none" : "all 0.3s ease-out",
            }}
          />
        </svg>

        {/* Center text showing minutes */}
        <Box
          position="absolute"
          bottom="25px"
          left="50%"
          transform="translateX(-50%)"
          textAlign="center"
        >
          <Text
            fontSize="lg"
            fontWeight="bold"
            color={centerTextColor}
            textShadow={
              isLightTheme ? "none" : "0 0 10px rgba(56, 178, 172, 0.5)"
            }
          >
            {parsedMinutes}m
          </Text>
        </Box>
      </Box>
      {onMinutesChange && (
        <Text
          fontSize="xs"
          color={isLightTheme ? APP_TEXT_MUTED : "gray.500"}
          mt={2}
        >
          {dragHint}
        </Text>
      )}
    </Box>
  );
}

const ActiveTimerControlCard = React.memo(function ActiveTimerControlCard({
  isRunning,
  isPaused,
  durationSeconds,
  isLightTheme,
  t,
  onTogglePause,
  onReset,
  onClear,
  isFrozen = false,
  isClosingRef,
}) {
  const liveRemaining = useSessionTimerRemaining();
  const frozenRemainingRef = useRef(liveRemaining);
  const frozen = isFrozen || Boolean(isClosingRef?.current);
  if (!frozen && liveRemaining !== null) {
    frozenRemainingRef.current = liveRemaining;
  }
  const remaining = frozen ? frozenRemainingRef.current : liveRemaining;
  if (remaining === null) return null;

  const duration = Math.max(1, Number(durationSeconds) || remaining || 1);
  const progressPct = Math.max(0, Math.min(100, (remaining / duration) * 100));

  return (
    <Box
      px={3.5}
      py={2.5}
      borderRadius="xl"
      bg={
        isPaused
          ? isLightTheme
            ? "rgba(120, 113, 108, 0.10)"
            : "rgba(148, 163, 184, 0.10)"
          : isLightTheme
            ? "rgba(63, 159, 155, 0.10)"
            : "rgba(45, 212, 191, 0.10)"
      }
      border="1px solid"
      borderColor={
        isPaused
          ? isLightTheme
            ? "rgba(120, 113, 108, 0.28)"
            : "rgba(148, 163, 184, 0.28)"
          : isLightTheme
            ? "rgba(63, 159, 155, 0.34)"
            : "rgba(45, 212, 191, 0.34)"
      }
    >
      <HStack justify="space-between" align="center" spacing={2} flexWrap="wrap">
        <HStack spacing={2.5} align="baseline">
          <Box
            w="7px"
            h="7px"
            borderRadius="full"
            alignSelf="center"
            bg={
              isPaused
                ? "gray.400"
                : isRunning
                  ? isLightTheme
                    ? "teal.500"
                    : "teal.300"
                  : "gray.400"
            }
          />
          <Text
            fontSize="xl"
            fontWeight="extrabold"
            lineHeight="1.1"
            letterSpacing="0.02em"
            color={
              isPaused
                ? isLightTheme
                  ? "gray.600"
                  : "gray.300"
                : isLightTheme
                  ? APP_TEXT_PRIMARY
                  : "white"
            }
            style={{ fontVariantNumeric: "tabular-nums" }}
          >
            {formatTimerCountdown(remaining)}
          </Text>
        </HStack>

        <HStack spacing={1.5} flexShrink={0}>
          <Button
            size="xs"
            leftIcon={isPaused ? <FiPlay /> : <FiPause />}
            colorScheme={isPaused ? "teal" : "gray"}
            variant="solid"
            bg={
              isPaused
                ? isLightTheme
                  ? "#3f9f9b"
                  : "teal.500"
                : isLightTheme
                  ? APP_SURFACE_ELEVATED
                  : "gray.700"
            }
            color={
              isPaused
                ? "white"
                : isLightTheme
                  ? APP_TEXT_PRIMARY
                  : "gray.100"
            }
            border="1px solid"
            borderColor={
              isPaused
                ? isLightTheme
                  ? "#2f807d"
                  : "teal.400"
                : isLightTheme
                  ? APP_BORDER_STRONG
                  : "gray.600"
            }
            boxShadow={
              isPaused
                ? isLightTheme
                  ? "0px 3px 0px #2b6f6c"
                  : "0px 3px 0px #1d4044"
                : isLightTheme
                  ? "0px 3px 0px #d5ccc0"
                  : "0px 3px 0px #1a202c"
            }
            transform="translateY(0)"
            transition="transform 120ms ease, box-shadow 120ms ease, background 120ms ease"
            _hover={{
              bg: isPaused
                ? isLightTheme
                  ? "#398f8b"
                  : "teal.400"
                : isLightTheme
                  ? APP_SURFACE_MUTED
                  : "gray.600",
            }}
            _active={{
              bg: isPaused
                ? isLightTheme
                  ? "#33807c"
                  : "teal.600"
                : isLightTheme
                  ? APP_SURFACE_MUTED
                  : "gray.800",
              boxShadow: "none",
              transform: "translateY(3px)",
            }}
            onClick={() => {
              onTogglePause?.();
            }}
          >
            {isPaused
              ? t.timer_resume_label || "Resume"
              : t.timer_pause_label || "Pause"}
          </Button>
          <Button
            size="xs"
            variant="ghost"
            leftIcon={<FiRotateCcw />}
            color={isLightTheme ? APP_TEXT_SECONDARY : "gray.300"}
            onClick={() => {
              onReset?.();
            }}
          >
            {t.timer_reset_label || "Reset"}
          </Button>
          {onClear ? (
            <IconButton
              size="xs"
              variant="ghost"
              icon={<FiX size={14} />}
              aria-label={t.timer_remove_label || "Remove timer"}
              title={t.timer_remove_label || "Remove timer"}
              minW="24px"
              w="24px"
              h="24px"
              color={isLightTheme ? APP_TEXT_MUTED : "gray.400"}
              _hover={{
                color: isLightTheme ? APP_TEXT_PRIMARY : "white",
                bg: isLightTheme ? APP_SURFACE_MUTED : "whiteAlpha.200",
              }}
              onClick={() => {
                onClear?.();
              }}
            />
          ) : null}
        </HStack>
      </HStack>

      <Box mt={2} opacity={isPaused ? 0.45 : 1} transition="opacity 0.2s ease">
        <WaveBar
          value={progressPct}
          height={6}
          bg={
            isLightTheme
              ? "rgba(255, 255, 255, 0.65)"
              : "rgba(255, 255, 255, 0.12)"
          }
          border={
            isLightTheme
              ? "rgba(91, 75, 58, 0.10)"
              : "rgba(255, 255, 255, 0.12)"
          }
        />
      </Box>
    </Box>
  );
});

export default function SessionTimerModal({
  isOpen,
  onClose,
  minutes,
  onMinutesChange,
  onStart,
  isRunning,
  hasTimer = false,
  isPaused = false,
  durationSeconds = null,
  onTogglePause,
  onReset,
  onClear,
  helper,
  t = {},
  lang = "en",
  useSharedBackdrop = false,
}) {
  const presets = [10, 20, 30, 45, 60, 90, 120, 180, 240];
  const playSound = useSoundSettings((s) => s.playSound);
  const playSliderTick = useSoundSettings((s) => s.playSliderTick);
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";
  const resolvedLang = normalizeSupportLanguage(lang, DEFAULT_SUPPORT_LANGUAGE);
  const isRtl = getLanguageDirection(resolvedLang) === "rtl";

  // Freeze displayed timer UI while the modal is closing/exiting so actions
  // like Resume, Reset, Remove, or Change timer never mutate or shift the body
  // mid-exit animation.
  const isClosingRef = useRef(false);
  const prevIsOpenRef = useRef(isOpen);
  const pendingCloseActionRef = useRef(null);
  const closeFallbackTimerRef = useRef(null);
  const timerSnapshotRef = useRef({
    hasTimer,
    isRunning,
    isPaused,
    durationSeconds,
  });

  const flushPendingCloseAction = useCallback(() => {
    if (closeFallbackTimerRef.current) {
      clearTimeout(closeFallbackTimerRef.current);
      closeFallbackTimerRef.current = null;
    }
    const action = pendingCloseActionRef.current;
    if (!action) return;
    pendingCloseActionRef.current = null;
    action();
  }, []);

  if (isOpen && !prevIsOpenRef.current) {
    isClosingRef.current = false;
  }
  prevIsOpenRef.current = isOpen;

  const isFrozen = !isOpen || isClosingRef.current;
  if (!isFrozen) {
    timerSnapshotRef.current = {
      hasTimer,
      isRunning,
      isPaused,
      durationSeconds,
    };
  }
  const {
    hasTimer: displayHasTimer,
    isRunning: displayIsRunning,
    isPaused: displayIsPaused,
    durationSeconds: displayDurationSeconds,
  } = isFrozen
    ? timerSnapshotRef.current
    : { hasTimer, isRunning, isPaused, durationSeconds };

  useEffect(() => {
    if (isOpen && pendingCloseActionRef.current) {
      flushPendingCloseAction();
    }
  }, [isOpen, flushPendingCloseAction]);

  useEffect(() => {
    return () => {
      flushPendingCloseAction();
    };
  }, [flushPendingCloseAction]);

  // All editing (typing, presets, clock drag) updates only this local draft
  // so interactions stay instant. The parent App is synced at commit points:
  // close and start. This avoids an App re-render on every drag tick or
  // preset click.
  const [localMinutes, setLocalMinutes] = useState(() =>
    normalizeTimerMinutesDraft(minutes),
  );
  useEffect(() => {
    if (isOpen) setLocalMinutes(normalizeTimerMinutesDraft(minutes));
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Render the body in a single pass. (It used to be deferred one paint behind
  // the modal shell, which briefly showed an empty placeholder and read as a
  // flicker when the modal opened.)
  const shouldRenderBody = true;

  const deferPostAction = useCallback((task) => {
    if (typeof task !== "function") return;

    if (typeof window === "undefined") {
      task();
      return;
    }

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        task();
      });
    });
  }, []);

  const handleLocalMinutesChange = useCallback((value) => {
    setLocalMinutes(value);
  }, []);

  const handleInputChange = useCallback((e) => {
    const raw = e.target.value;
    const val = Number(raw);
    setLocalMinutes(val > 240 ? "240" : raw);
  }, []);

  const handleClose = useCallback(() => {
    isClosingRef.current = true;
    const nextMinutes = normalizeTimerMinutesDraft(localMinutes);
    onClose?.();
    void playSound(selectSound);

    if (onMinutesChange && nextMinutes !== minutes) {
      startTransition(() => {
        onMinutesChange(nextMinutes);
      });
    }
  }, [localMinutes, minutes, onClose, onMinutesChange, playSound]);

  const closeAndCommitAfterExit = useCallback(
    (action) => {
      if (isClosingRef.current) return;
      isClosingRef.current = true;
      pendingCloseActionRef.current =
        typeof action === "function" ? action : null;
      if (closeFallbackTimerRef.current) {
        clearTimeout(closeFallbackTimerRef.current);
      }
      // Fallback in case onCloseComplete is skipped (e.g. instant unmount).
      closeFallbackTimerRef.current = setTimeout(() => {
        flushPendingCloseAction();
      }, 200);
      void playSound(selectSound);
      onClose?.();
    },
    [flushPendingCloseAction, onClose, playSound],
  );

  const handleTogglePauseAction = useCallback(() => {
    if (isPaused) {
      closeAndCommitAfterExit(onTogglePause);
      return;
    }
    void playSound(selectSound);
    onTogglePause?.();
  }, [closeAndCommitAfterExit, isPaused, onTogglePause, playSound]);

  const handleResetAction = useCallback(() => {
    closeAndCommitAfterExit(onReset);
  }, [closeAndCommitAfterExit, onReset]);

  const handleClearAction = useCallback(() => {
    closeAndCommitAfterExit(onClear);
  }, [closeAndCommitAfterExit, onClear]);

  const handleStart = useCallback(() => {
    isClosingRef.current = true;
    const nextMinutes = normalizeTimerMinutesDraft(localMinutes);
    onStart?.(nextMinutes);
    deferPostAction(() => {
      onMinutesChange?.(nextMinutes);
      void playSound(submitActionSound);
    });
  }, [deferPostAction, onMinutesChange, onStart, localMinutes, playSound]);

  // trapFocus is off (so the modal doesn't focus an input and pop the keyboard),
  // which means Chakra's closeOnEsc can't fire — handle Escape ourselves.
  useEscapeToClose(isOpen, handleClose);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      onCloseComplete={flushPendingCloseAction}
      isCentered
      size="lg"
      closeOnEsc={false}
      motionPreset="none"
      returnFocusOnClose={false}
      trapFocus={false}
      autoFocus={false}
      useInert={false}
      blockScrollOnMount={false}
      preserveScrollBarGap={false}
      lockFocusAcrossFrames={false}
    >
      <ModalOverlay
        motionProps={nativeOverlayMotionProps}
        bg={useSharedBackdrop ? "transparent" : "var(--app-overlay)"}
      />
      <ModalContent
        motionProps={nativeModalMotionProps}
        bg={isLightTheme ? APP_SURFACE_ELEVATED : "gray.900"}
        color={isLightTheme ? APP_TEXT_PRIMARY : "gray.100"}
        borderColor={isLightTheme ? APP_BORDER : "gray.700"}
        border="1px solid"
        rounded="2xl"
        shadow={isLightTheme ? APP_SHADOW : "xl"}
        mx={3}
        my={3}
        maxH="calc(100dvh - 24px)"
        display="flex"
        flexDirection="column"
        overflow="hidden"
        sx={{
          "&& > .chakra-modal__header": {
            paddingTop: "22px !important",
            paddingBottom: "10px !important",
          },
          "&& > .chakra-modal__body, && > .chakra-modal__body:first-of-type": {
            paddingTop: "10px !important",
            paddingBottom: "18px !important",
          },
          "&& > .chakra-modal__footer": {
            paddingTop: "14px !important",
            paddingBottom: "20px !important",
          },
        }}
      >
        <ModalHeader
          py={3}
          px={5}
          pl={isRtl ? 12 : 5}
          pr={isRtl ? 5 : 12}
          flexShrink={0}
        >
          <HStack spacing={2} align="center">
            <Box
              as={FiClock}
              aria-hidden
              color={isLightTheme ? "#3f9f9b" : "teal.400"}
            />
            <Text fontSize="md">{t.timer_modal_title || "Session timer"}</Text>
          </HStack>
        </ModalHeader>
        <ModalBody px={5} py={2.5} overflowY="auto" flex="1" minH={0}>
          {shouldRenderBody ? (
            <VStack align="stretch" spacing={3}>
              {displayHasTimer ? (
                <ActiveTimerControlCard
                  isRunning={displayIsRunning}
                  isPaused={displayIsPaused}
                  durationSeconds={displayDurationSeconds}
                  isLightTheme={isLightTheme}
                  t={t}
                  onTogglePause={handleTogglePauseAction}
                  onReset={handleResetAction}
                  onClear={onClear ? handleClearAction : undefined}
                  isFrozen={isFrozen}
                  isClosingRef={isClosingRef}
                />
              ) : (
                <Text
                  fontSize="sm"
                  color={isLightTheme ? APP_TEXT_SECONDARY : "gray.400"}
                >
                  {t.timer_modal_description ||
                    "Set how long you want to focus."}
                </Text>
              )}

              {/* Clock visual — drag around the face to adjust time */}
              <ClockVisual
                minutes={localMinutes}
                onMinutesChange={handleLocalMinutesChange}
                playSliderTick={playSliderTick}
                isLightTheme={isLightTheme}
                dragHint={
                  t.timer_modal_drag_hint ||
                  "Drag around the clock or use an option below"
                }
              />

              {helper}

              <FormControl>
                <HStack spacing={2.5} align="center">
                  <FormLabel
                    mb={0}
                    fontSize="sm"
                    color={isLightTheme ? APP_TEXT_PRIMARY : undefined}
                  >
                    {t.timer_modal_minutes_label || "Minutes"}
                  </FormLabel>
                  <Input
                    type="number"
                    size="sm"
                    w="84px"
                    min={0}
                    max={240}
                    value={localMinutes}
                    onChange={handleInputChange}
                    bg={isLightTheme ? APP_SURFACE : "gray.800"}
                    color={isLightTheme ? APP_TEXT_PRIMARY : undefined}
                    borderColor={
                      isLightTheme ? APP_BORDER_STRONG : "gray.600"
                    }
                    _hover={{
                      borderColor: isLightTheme
                        ? APP_BORDER_STRONG
                        : "gray.500",
                    }}
                    _focus={{
                      borderColor: "teal.400",
                      boxShadow: isLightTheme
                        ? "0 0 0 1px rgba(63, 159, 155, 0.78)"
                        : "0 0 0 1px #38B2AC",
                    }}
                  />
                </HStack>
              </FormControl>

              <Box>
                <Text
                  fontSize="xs"
                  fontWeight="semibold"
                  mb={1.5}
                  color={isLightTheme ? APP_TEXT_SECONDARY : "gray.400"}
                >
                  {t.timer_modal_quick_picks || "Quick picks"}
                </Text>
                <HStack spacing={1.5} wrap="wrap">
                  {presets.map((preset) => {
                    const isActive = Number(localMinutes) === preset;
                    return (
                      <Button
                        key={preset}
                        size="xs"
                        px={2.5}
                        h="28px"
                        variant={
                          isLightTheme
                            ? "solid"
                            : isActive
                              ? "solid"
                              : "outline"
                        }
                        colorScheme={isLightTheme ? undefined : "teal"}
                        bg={
                          isLightTheme
                            ? isActive
                              ? "#3f9f9b"
                              : APP_SURFACE_ELEVATED
                            : undefined
                        }
                        color={
                          isLightTheme
                            ? isActive
                              ? "white"
                              : APP_TEXT_PRIMARY
                            : undefined
                        }
                        border="1px solid"
                        borderColor={
                          isLightTheme
                            ? isActive
                              ? "rgba(63, 159, 155, 0.7)"
                              : APP_BORDER
                            : undefined
                        }
                        boxShadow="none"
                        _hover={
                          isLightTheme
                            ? {
                                bg: isActive ? "#398f8b" : APP_SURFACE_MUTED,
                              }
                            : undefined
                        }
                        onClick={() => {
                          playSound(selectSound);
                          handleLocalMinutesChange(String(preset));
                        }}
                      >
                        {preset}m
                      </Button>
                    );
                  })}
                </HStack>
              </Box>
            </VStack>
          ) : (
            <Box
              minH="280px"
              borderRadius="xl"
              bg={isLightTheme ? APP_SURFACE_MUTED : "gray.800"}
              border="1px solid"
              borderColor={isLightTheme ? APP_BORDER : "gray.700"}
            />
          )}
        </ModalBody>
        <ModalFooter
          py={3}
          px={5}
          gap={2.5}
          flexWrap="wrap"
          flexShrink={0}
          borderTop="1px solid"
          borderColor={isLightTheme ? APP_BORDER : "gray.800"}
        >
          {shouldRenderBody ? (
            <>
              <Button
                size="sm"
                variant="ghost"
                colorScheme="gray"
                color={isLightTheme ? APP_TEXT_PRIMARY : undefined}
                onClick={handleClose}
              >
                {t.timer_modal_close || "Close"}
              </Button>
              <Button
                size="sm"
                colorScheme={isLightTheme ? undefined : "teal"}
                bg={isLightTheme ? "#3f9f9b" : undefined}
                color={isLightTheme ? "white" : undefined}
                _hover={isLightTheme ? { bg: "#398f8b" } : undefined}
                onClick={handleStart}
                boxShadow={"0px 3px 0px teal"}
              >
                {displayHasTimer
                  ? t.timer_modal_change || "Change timer"
                  : t.timer_modal_start || "Start timer"}
              </Button>
            </>
          ) : (
            <Box h="32px" />
          )}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
