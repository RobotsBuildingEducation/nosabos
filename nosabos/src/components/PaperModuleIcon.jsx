import { Box } from "@chakra-ui/react";
import { Book, Gamepad, Mic, OpenBook, StoryPage, Writing } from "../paperIcons/things";

// The kinds of practice a lesson is made of, as paper cut-outs.
const MODULES = { vocabulary: Book, grammar: Writing, reading: OpenBook, stories: StoryPage, realtime: Mic, game: Gamepad };

// `fallback` stands in for a module nobody has drawn yet.
export default function PaperModuleIcon({ module, size = 32, fallback = null, ...rest }) {
  const Icon = MODULES[module];
  return Icon ? <Box as={Icon} size={size} flexShrink={0} {...rest} /> : fallback;
}
