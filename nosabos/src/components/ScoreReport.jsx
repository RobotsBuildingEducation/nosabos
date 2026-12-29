import { Box, Flex, Text } from "@chakra-ui/react";
import { APP_MESSAGE_RADIUS } from "../theme";
import { useThemeStore } from "../useThemeStore";
import { questionSquircleStyle } from "./questionUiStyles";

const TONES = {
  dark: {
    green: "#48BB78",
    teal: "#38B2AC",
    yellow: "#ECC94B",
    red: "#FC8181",
    purple: "#B794F4",
  },
  light: {
    green: "#166534",
    teal: "#0f766e",
    yellow: "#a16207",
    red: "#b91c1c",
    purple: "#7547b0",
  },
};

function toneFor(score, lowTone) {
  if (score >= 8) return "green";
  if (score >= 6) return "teal";
  if (score >= 4) return "yellow";
  return lowTone;
}

// A graded entry is either { score, note } or a bare number.
function readScore(entry) {
  const raw = typeof entry?.score === "number" ? entry.score : entry;
  if (typeof raw !== "number") return null;
  return Math.max(1, Math.min(10, raw));
}

const rowSx = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) auto",
  gridTemplateAreas: '"name score" "note note"',
  columnGap: "16px",
  rowGap: "4px",
  alignItems: "baseline",
  "@container score-report (min-width: 560px)": {
    gridTemplateColumns: "136px minmax(0, 1fr) 32px",
    gridTemplateAreas: '"name note score"',
    columnGap: "24px",
  },
};

/**
 * One graded result as a single sheet: the total on top, then a row per
 * criterion. Shared by the Reading speech review and the proficiency test.
 * Without an explicit `total` (out of 10) the total is the sum of the rows.
 * `plain` drops the card for places that already sit on a panel.
 */
export default function ScoreReport({
  criteria,
  scores,
  lang = "en",
  label,
  totalLabel,
  total,
  lowTone = "red",
  plain = false,
}) {
  const isLight = useThemeStore((s) => s.themeMode) === "light";
  const tones = isLight ? TONES.light : TONES.dark;
  const rows = criteria
    .map((criterion) => {
      const entry = scores?.[criterion.key];
      return {
        key: criterion.key,
        name: criterion[lang] || criterion.en,
        score: readScore(entry),
        note: typeof entry?.note === "string" ? entry.note : "",
      };
    })
    .filter((row) => row.score !== null);

  if (!rows.length) return null;

  const shownTotal = total ?? rows.reduce((sum, row) => sum + row.score, 0);
  const outOf = total == null ? rows.length * 10 : 10;

  return (
    <Box
      {...(!plain && {
        bg: isLight ? "var(--app-surface)" : "var(--app-surface-elevated)",
        border: "1px solid var(--app-border)",
        borderRadius: APP_MESSAGE_RADIUS,
        style: questionSquircleStyle,
        px: { base: 4, md: 6 },
        py: 1,
      })}
      color="var(--app-text-primary)"
      sx={{ containerType: "inline-size", containerName: "score-report" }}
    >
      <Flex align="baseline" justify="space-between" gap={4} py={4}>
        <Text fontSize="md" fontWeight="semibold">
          {totalLabel}
        </Text>
        <Text
          dir="ltr"
          fontSize="3xl"
          fontWeight="bold"
          lineHeight="1"
          flexShrink={0}
          sx={{ fontVariantNumeric: "tabular-nums" }}
        >
          {shownTotal}
          <Text
            as="span"
            fontSize="md"
            fontWeight="normal"
            color="var(--app-text-muted)"
          >
            /{outOf}
          </Text>
        </Text>
      </Flex>

      <Box as="dl" m={0} aria-label={label}>
        {rows.map((row) => (
          <Box
            key={row.key}
            py={3.5}
            borderTop="1px solid var(--app-border)"
            sx={rowSx}
          >
            <Text as="dt" gridArea="name" fontSize="sm" fontWeight="semibold">
              {row.name}
            </Text>
            <Text
              as="dd"
              gridArea="score"
              m={0}
              textAlign="end"
              fontSize="lg"
              fontWeight="bold"
              lineHeight="1"
              color={tones[toneFor(row.score, lowTone)]}
              sx={{ fontVariantNumeric: "tabular-nums" }}
            >
              {row.score}
            </Text>
            {row.note && (
              <Text
                as="dd"
                gridArea="note"
                m={0}
                fontSize="sm"
                lineHeight="1.55"
                color="var(--app-text-secondary)"
              >
                {row.note}
              </Text>
            )}
          </Box>
        ))}
      </Box>
    </Box>
  );
}
