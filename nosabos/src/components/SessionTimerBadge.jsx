import { Box } from "@chakra-ui/react";
import { useSessionTimerRemaining } from "../provider/SessionTimerProvider";
import { useThemeStore } from "../useThemeStore";
import {
  WAVE_BAR_PROGRESS_END,
  WAVE_BAR_PROGRESS_START,
} from "./WaveBar";

export function DailyGoalRingBadge({ progressPct = 0 }) {
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";
  const progress = Math.max(0, Math.min(100, Number(progressPct) || 0));

  return (
    <Box
      as="svg"
      position="absolute"
      top="50%"
      left="50%"
      transform="translate(-50%, -50%)"
      width="46px"
      height="46px"
      viewBox="0 0 46 46"
      overflow="visible"
      pointerEvents="none"
      aria-hidden="true"
      zIndex={1}
    >
      <defs>
        <linearGradient
          id="dailyGoalProgressGradient"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
          gradientTransform="rotate(135 0.5 0.5)"
        >
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <rect
        x="1.75"
        y="1.75"
        width="42.5"
        height="42.5"
        rx="18.5"
        ry="18.5"
        fill="none"
        stroke={
          isLightTheme
            ? "rgba(120, 94, 61, 0.16)"
            : "rgba(255,255,255,0.10)"
        }
        strokeWidth="3.5"
      />
      {progress > 0 ? (
        <rect
          x="1.75"
          y="1.75"
          width="42.5"
          height="42.5"
          rx="18.5"
          ry="18.5"
          fill="none"
          stroke="url(#dailyGoalProgressGradient)"
          strokeWidth="3.5"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - progress}
          style={{
            transition: "stroke-dashoffset 0.55s ease",
          }}
        />
      ) : null}
    </Box>
  );
}

export default function SessionTimerBadge({
  durationSeconds,
  isRunning,
  hasTimer = false,
}) {
  const remaining = useSessionTimerRemaining();
  const themeMode = useThemeStore((s) => s.themeMode);
  const isLightTheme = themeMode === "light";
  const duration = Number(durationSeconds);
  const hasActiveProgress =
    hasTimer &&
    remaining !== null &&
    Number.isFinite(duration) &&
    duration > 0;
  const progress = hasActiveProgress
    ? Math.max(0, Math.min(100, (remaining / duration) * 100))
    : 0;
  const pausedStroke = isLightTheme
    ? "rgba(120, 113, 108, 0.58)"
    : "rgba(148, 163, 184, 0.56)";

  return (
    <Box
      as="svg"
      position="absolute"
      top="50%"
      left="50%"
      transform="translate(-50%, -50%)"
      width="46px"
      height="46px"
      viewBox="0 0 46 46"
      overflow="visible"
      pointerEvents="none"
      aria-hidden="true"
      zIndex={1}
    >
      <defs>
        <linearGradient
          id="sessionTimerProgressGradient"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
          gradientTransform="rotate(135 0.5 0.5)"
        >
          <stop offset="0%" stopColor={WAVE_BAR_PROGRESS_START} />
          <stop offset="100%" stopColor={WAVE_BAR_PROGRESS_END} />
        </linearGradient>
      </defs>
      <rect
        x="1.75"
        y="1.75"
        width="42.5"
        height="42.5"
        rx="18.5"
        ry="18.5"
        fill="none"
        stroke={
          isLightTheme
            ? "rgba(120, 94, 61, 0.16)"
            : "rgba(255,255,255,0.10)"
        }
        strokeWidth="3.5"
      />
      {hasActiveProgress && progress > 0 ? (
        <rect
          x="1.75"
          y="1.75"
          width="42.5"
          height="42.5"
          rx="18.5"
          ry="18.5"
          fill="none"
          stroke={
            isRunning ? "url(#sessionTimerProgressGradient)" : pausedStroke
          }
          strokeWidth="3.5"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - progress}
          opacity={isRunning ? 1 : 0.85}
          style={{
            transition:
              "stroke-dashoffset 0.8s ease, stroke 0.25s ease, opacity 0.2s ease",
          }}
        />
      ) : null}
    </Box>
  );
}
