import React, { useId } from "react";
import { Box } from "@chakra-ui/react";

// Flat, app-styled "take notes" illustration: an open spiral notebook on a
// soft teal blob, teal cover with the same chunky bottom edge as our buttons, and a
// pencil that writes the last line once when the modal opens. Pure SVG so it
// stays crisp, weighs nothing, and adapts to light/dark.

const OUTLINE = "#2a2119";
// Muted teal tint (teal.500 at ~12% over the cream page), not a bright mint
const TEAL_TINT = "#E6F1ED";
const TEAL_400 = "#38B2AC";
const TEAL_500 = "#319795";
const TEAL_600 = "#2C7A7B";
const PAGE = "#FFFDF9";
const PAGE_STACK = "#E9DFD0";
const NOTE_LINE = "#D9CBB8";
const INK = "#4A5568";
const YELLOW = "#F6C343";
const YELLOW_DARK = "#DDA62A";
const HIGHLIGHT = "#FDE68A";
const PINK = "#F687B3";
const PINK_LINE = "#FBB6CE";
const CORAL = "#FC8181";
const METAL = "#CBD5E0";

const RING_YS = [56, 72, 88, 104, 120, 136, 152, 168, 184];

const STYLES = `
.nbi-write { stroke-dasharray: 1; stroke-dashoffset: 1; animation: nbi-draw 1.4s linear 0.35s both; }
.nbi-pencil { animation: nbi-pencil 1.4s linear 0.35s both; }
@keyframes nbi-draw { to { stroke-dashoffset: 0; } }
@keyframes nbi-pencil {
  0% { transform: translate(-68px, 0); }
  12.5% { transform: translate(-59.5px, -3px); }
  25% { transform: translate(-51px, 0); }
  37.5% { transform: translate(-42.5px, -3px); }
  50% { transform: translate(-34px, 0); }
  62.5% { transform: translate(-25.5px, -3px); }
  75% { transform: translate(-17px, 0); }
  87.5% { transform: translate(-8.5px, -3px); }
  100% { transform: translate(0, 0); }
}
@media (prefers-reduced-motion: reduce) {
  .nbi-write, .nbi-pencil { animation: none; stroke-dashoffset: 0; }
}
`;

export default function NotebookIllustration({ isLightTheme = true, ...rest }) {
  const gutterId = `nbi-gutter-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const blob = isLightTheme
    ? "rgba(49, 151, 149, 0.09)"
    : "rgba(49, 151, 149, 0.14)";
  const groundShadow = isLightTheme
    ? "rgba(47, 38, 29, 0.12)"
    : "rgba(0, 0, 0, 0.35)";

  return (
    <Box
      as="svg"
      viewBox="0 0 480 248"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      w="100%"
      display="block"
      mx="auto"
      {...rest}
    >
      <style>{STYLES}</style>
      <defs>
        <linearGradient id={`${gutterId}-l`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={OUTLINE} stopOpacity="0" />
          <stop offset="1" stopColor={OUTLINE} stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={`${gutterId}-r`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={OUTLINE} stopOpacity="0.1" />
          <stop offset="1" stopColor={OUTLINE} stopOpacity="0" />
        </linearGradient>
        {/* Same left-to-right teal.400 → teal.500 as the modal header/button */}
        <linearGradient id={`${gutterId}-cover`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={TEAL_400} />
          <stop offset="1" stopColor={TEAL_500} />
        </linearGradient>
      </defs>

      {/* Soft muted-teal blob behind everything */}
      <path
        d="M240 12 C332 8 432 30 448 104 C464 180 392 238 268 236 C148 234 28 222 32 140 C36 60 150 16 240 12 Z"
        fill={blob}
      />
      <ellipse cx="240" cy="224" rx="156" ry="9" fill={groundShadow} />

      <g transform="rotate(-3 240 128)">
        {/* Cover with the chunky button-style bottom edge */}
        <rect x="86" y="41" width="308" height="176" rx="18" fill={TEAL_600} stroke={OUTLINE} strokeWidth="3" />
        <rect x="86" y="34" width="308" height="176" rx="18" fill={`url(#${gutterId}-cover)`} stroke={OUTLINE} strokeWidth="3" />

        {/* Index tabs peeking out of the right edge */}
        <rect x="368" y="58" width="34" height="18" rx="6" fill={PINK} stroke={OUTLINE} strokeWidth="2.5" />
        <rect x="368" y="84" width="34" height="18" rx="6" fill={YELLOW} stroke={OUTLINE} strokeWidth="2.5" />
        <rect x="368" y="110" width="34" height="18" rx="6" fill={TEAL_500} stroke={OUTLINE} strokeWidth="2.5" />

        {/* Ribbon bookmark */}
        <path d="M206 186 h14 v44 l-7 -7 l-7 7 z" fill={CORAL} stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />

        {/* Page stacks + pages */}
        <rect x="96" y="45" width="140" height="156" rx="10" fill={PAGE_STACK} stroke={OUTLINE} strokeWidth="2.5" />
        <rect x="244" y="45" width="140" height="156" rx="10" fill={PAGE_STACK} stroke={OUTLINE} strokeWidth="2.5" />
        <rect x="96" y="40" width="140" height="156" rx="10" fill={PAGE} stroke={OUTLINE} strokeWidth="2.5" />
        <rect x="244" y="40" width="140" height="156" rx="10" fill={PAGE} stroke={OUTLINE} strokeWidth="2.5" />
        <rect x="204" y="41.5" width="30.5" height="153" fill={`url(#${gutterId}-l)`} />
        <rect x="245.5" y="41.5" width="30.5" height="153" fill={`url(#${gutterId}-r)`} />

        {/* Left page: margin, title, notes, highlight, checklist */}
        <line x1="111" y1="44" x2="111" y2="192" stroke={PINK_LINE} strokeWidth="1.5" />
        <line x1="120" y1="62" x2="180" y2="62" stroke={TEAL_500} strokeWidth="7" strokeLinecap="round" />
        <line x1="120" y1="84" x2="214" y2="84" stroke={NOTE_LINE} strokeWidth="4" strokeLinecap="round" />
        <rect x="142" y="95" width="52" height="14" rx="5" fill={HIGHLIGHT} />
        <line x1="120" y1="102" x2="200" y2="102" stroke={NOTE_LINE} strokeWidth="4" strokeLinecap="round" />
        <line x1="120" y1="120" x2="208" y2="120" stroke={NOTE_LINE} strokeWidth="4" strokeLinecap="round" />
        <rect x="119" y="136" width="14" height="14" rx="4" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="2" />
        <path d="M122 143 l3 3.5 l6 -7.5" fill="none" stroke={TEAL_500} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="142" y1="143" x2="204" y2="143" stroke={NOTE_LINE} strokeWidth="4" strokeLinecap="round" />
        <rect x="119" y="160" width="14" height="14" rx="4" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="2" />
        <line x1="142" y1="167" x2="190" y2="167" stroke={NOTE_LINE} strokeWidth="4" strokeLinecap="round" />

        {/* Right page: speech bubble, star sticker, notes, circled word */}
        <path
          d="M270 52 h38 a12 12 0 0 1 12 12 v12 a12 12 0 0 1 -12 12 h-26 l-14 10 l2 -10 a12 12 0 0 1 -12 -12 v-12 a12 12 0 0 1 12 -12 z"
          fill={TEAL_TINT}
          stroke={OUTLINE}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <text
          x="289"
          y="77"
          textAnchor="middle"
          fontSize="19"
          fontWeight="800"
          fill={TEAL_600}
          fontFamily="inherit"
        >
          Aa
        </text>
        <line x1="260" y1="114" x2="366" y2="114" stroke={NOTE_LINE} strokeWidth="4" strokeLinecap="round" />
        <line x1="260" y1="132" x2="342" y2="132" stroke={NOTE_LINE} strokeWidth="4" strokeLinecap="round" />
        <line x1="260" y1="152" x2="356" y2="152" stroke={NOTE_LINE} strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="282" cy="152" rx="22" ry="9" fill="none" stroke={PINK} strokeWidth="2.2" transform="rotate(-4 282 152)" />

        {/* Freshly written line (darker ink) */}
        <path
          className="nbi-write"
          pathLength="1"
          d="M262 176 q8.5 -6 17 0 t17 0 t17 0 t17 0"
          fill="none"
          stroke={INK}
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Spiral binding */}
        {RING_YS.map((y) => (
          <rect key={y} x="229" y={y - 3.5} width="22" height="7" rx="3.5" fill={METAL} stroke={OUTLINE} strokeWidth="2" />
        ))}

        {/* Pencil — tip rests at the end of the written line */}
        <g className="nbi-pencil">
          <g transform="translate(330 176) rotate(-36)">
            <path d="M20 -7 L0 0 L20 7 Z" fill="#F3D9B1" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M7 -2.5 L0 0 L7 2.5 Z" fill={OUTLINE} />
            <rect x="20" y="-7" width="72" height="14" fill={YELLOW} stroke={OUTLINE} strokeWidth="2.5" />
            <line x1="22" y1="2.5" x2="90" y2="2.5" stroke={YELLOW_DARK} strokeWidth="3" />
            <rect x="92" y="-7.5" width="11" height="15" fill={METAL} stroke={OUTLINE} strokeWidth="2.5" />
            <rect x="103" y="-7" width="13" height="14" rx="4.5" fill={PINK} stroke={OUTLINE} strokeWidth="2.5" />
          </g>
        </g>
      </g>
    </Box>
  );
}
