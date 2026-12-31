import React from "react";
import { Box } from "@chakra-ui/react";
import { PaperScene } from "../paperIcons/scene";
import { notebook, pencil } from "../paperIcons/notebook";

// The "take notes" picture, cut out of paper like the rest of the app's icons.
// The pencil lies on a sheet of its own and writes the last line once, when the
// window opens. Everything shares one 480 × 248 page, so the pieces line up.
const STYLES = `
.nbi-write { stroke-dasharray: 1; stroke-dashoffset: 1; animation: nbi-draw 1.4s linear 0.5s both; }
.nbi-pencil { animation: nbi-pencil 1.4s linear 0.5s both; }
@keyframes nbi-draw { to { stroke-dashoffset: 0; } }
@keyframes nbi-pencil {
  0% { transform: translate(-14.1%, 1.4%); }
  12.5% { transform: translate(-12.4%, 0%); }
  25% { transform: translate(-10.6%, 1.1%); }
  37.5% { transform: translate(-8.8%, -0.4%); }
  50% { transform: translate(-7.1%, 0.7%); }
  62.5% { transform: translate(-5.3%, -0.8%); }
  75% { transform: translate(-3.5%, 0.4%); }
  87.5% { transform: translate(-1.8%, -1.1%); }
  100% { transform: translate(0, 0); }
}
@media (prefers-reduced-motion: reduce) {
  .nbi-write, .nbi-pencil { animation: none; stroke-dashoffset: 0; }
}
`;
const layer = { position: "absolute", inset: 0, width: "100%", height: "100%" };

export default function NotebookIllustration(props) {
  return (
    <Box position="relative" w="100%" mx="auto" aria-hidden="true" sx={{ aspectRatio: "480 / 248" }} {...props}>
      <style>{STYLES}</style>
      <PaperScene scene={notebook} style={layer} />
      <svg viewBox="0 0 480 248" focusable="false" style={layer}>
        <path
          className="nbi-write"
          pathLength="1"
          d="M262 176 q8.5 -6 17 0 t17 0 t17 0 t17 0"
          transform="rotate(-3 240 128)"
          fill="none"
          stroke="#4a79b4"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
      </svg>
      <PaperScene scene={pencil} className="nbi-pencil" style={layer} />
    </Box>
  );
}
