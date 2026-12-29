// The one-color icons in the buttons that use them, beside the full drawings.
// /tests/browser/button-icons.html?theme=dark
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { Box, Button, ChakraProvider, Flex, HStack, IconButton, Text, VStack } from "@chakra-ui/react";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import "../../src/index.css";
import * as Icons from "../../src/paperIcons";
import * as marks from "../../src/paperIcons/marks";
import { stroke } from "../../src/paperIcons/engine";
import { fullColor, oneColor } from "../../src/paperIcons/tone";

const mode = new URLSearchParams(window.location.search).get("theme") || "light", light = mode === "light";
useThemeStore.getState().syncThemeMode(mode);
const { FaMicrophone, RiKeyboardLine, FiHeadphones, LuShare2, LuLink, LuKeyRound, LuCopy, RiBookmarkLine, FiHelpCircle, FaCalendarCheck, FiClock, ImPhoneHangUp, FiSend, FiVolume2, FiTrash2, FiSettings, FiArrowRight, FiPlay, FiCheck } = Icons;
const inUse = [
  ["Start", FaMicrophone, { size: "lg" }], ["Record", FaMicrophone, { colorScheme: "teal" }], ["Connecting", FaMicrophone, { colorScheme: "yellow" }],
  ["Speak", FaMicrophone, { colorScheme: "purple" }], ["Submit", RiKeyboardLine, { bg: light ? "#6b8ecf" : undefined, size: "lg" }], ["Start tasks", FiHeadphones, { colorScheme: "teal", size: "lg" }],
  ["Start tasks", FiPlay, { colorScheme: "teal", size: "lg" }], ["Share", LuShare2, { colorScheme: "teal" }], ["Copy link", LuLink, { colorScheme: "teal" }],
  ["Copy key", LuKeyRound, { colorScheme: "orange", size: "sm" }], ["Copy secret key", LuCopy, { colorScheme: "teal", size: "lg" }],
  ["Explain my answer", FiHelpCircle, { bg: light ? "#d8a4b6" : "#d45b88", color: light ? "#432b33" : "white", size: "lg" }],
];
const alone = [[RiBookmarkLine, "green", "sm"], [FaCalendarCheck, "teal", "md"], [FiClock, "teal", "md"], [ImPhoneHangUp, "red", "md"], [FiSend, "teal", "sm"], [LuShare2, "teal", "sm"], [FaMicrophone, "teal", "sm"], [FiVolume2, "blue", "md"], [FiTrash2, "red", "md"], [FiSettings, "gray", "md"], [FiCheck, "teal", "md"], [FiArrowRight, "teal", "md"]];

createRoot(document.getElementById("root")).render(
  <ChakraProvider theme={theme}>
    <VStack align="stretch" spacing={5} p={6} minH="100vh">
      <Flex wrap="wrap" gap={4} align="center">{inUse.map(([name, I, props], i) => <Button key={i} leftIcon={createElement(I, { size: props.size === "lg" ? 20 : 16 })} {...props}>{name}</Button>)}</Flex>
      <HStack spacing={4}>{alone.map(([I, colorScheme, size], i) => <IconButton key={i} aria-label={`${i}`} icon={createElement(I, { size: 18 })} colorScheme={colorScheme} size={size} />)}</HStack>
      <HStack spacing={4}>{alone.map(([I, , size], i) => <IconButton key={i} aria-label={`${i}`} icon={createElement(I, { size: 18 })} variant="outline" size={size} />)}</HStack>
      {/* Pale solid buttons keep the full drawing; the last two are colored without being solid */}
      <HStack spacing={4}>
        <Button size="sm" variant="solid" sx={fullColor} bg="var(--app-surface-elevated)" color="var(--app-text-primary)" leftIcon={<FiHelpCircle />}>Explain my answer</Button>
        <Button size="sm" sx={fullColor} background="transparent" color="var(--app-text-primary)" leftIcon={<FaMicrophone size={12} />}>Practice</Button>
        <IconButton aria-label="keyboard" variant="outline" sx={oneColor} bg="blue.500" color="white" icon={<RiKeyboardLine size={20} />} />
        <Box bg="teal.500" p={2}><Button variant="ghost" size="xs" sx={oneColor} color="white" bg="whiteAlpha.200" gap={1}><LuKeyRound size={12} />Copy secret key</Button></Box>
      </HStack>
      <Flex wrap="wrap" gap={3} sx={oneColor}>
        {Object.entries(marks).map(([name, draw]) => { const Mark = stroke(draw); return <Box key={name} w="84px" textAlign="center"><Mark size={56} /><Text fontSize="10px">{name}</Text></Box>; })}
      </Flex>
    </VStack>
  </ChakraProvider>,
);
