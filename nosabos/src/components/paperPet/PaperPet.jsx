import { useEffect, useRef } from "react";
import { Box } from "@chakra-ui/react";
import { normalizePetType } from "../../utils/petTypes";
import { perform } from "./stage";

// The learner's pet as a paper cut-out. `mood` is the key of its health stage
// (happy, healthy, unhappy, stressed, unhealthy, dead), `dance` sets it
// jigging, `still` holds it in one pose and `close` suits a small avatar.
export default function PaperPet({ petType, mood = "happy", dance = false, still = false, close = false, size = "96px", label = "", ...box }) {
  const canvas = useRef(null), type = normalizePetType(petType);
  useEffect(() => perform(canvas.current, { type, mood, dance, still, close }), [type, mood, dance, still, close]);
  return <Box as="canvas" ref={canvas} display="block" flexShrink={0} w={size} h={size} role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} {...box} />;
}
