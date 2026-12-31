import React, { useId } from "react";
import { Box } from "@chakra-ui/react";

// Shows a brush stroke, or paints it: `guide` is the middle of the stroke, and
// the ink appears along it from start to end once `painted` turns true. `reach`
// is how wide the brush uncovers, a little more than the stroke itself.
export default function InkStroke({ d, color, guide, reach = 13, painted = true, seconds = 1.1, delay = 0 }) {
  const id = useId().replace(/[^\w-]/g, "");
  if (!d) return null;
  if (!guide) return <path d={d} fill={color} />;
  return (
    <>
      <mask id={id} maskUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="140">
        <Box
          as="path"
          d={guide}
          pathLength="100"
          fill="none"
          stroke="#fff"
          strokeWidth={reach}
          strokeLinecap="round"
          strokeDasharray="101 300"
          strokeDashoffset={painted ? 0 : 101}
          // The round tip would show as a dot before the brush lands.
          opacity={painted ? 1 : 0}
          transition={`stroke-dashoffset ${seconds}s cubic-bezier(0.45, 0.05, 0.2, 1) ${delay}s, opacity 1ms linear ${delay}s`}
          sx={{ "@media (prefers-reduced-motion: reduce)": { transition: "none" } }}
        />
      </mask>
      <path d={d} fill={color} mask={`url(#${id})`} />
    </>
  );
}
