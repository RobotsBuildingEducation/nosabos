// Every paper icon, large and at the size of a button.
// /tests/browser/paper-icons.html?theme=light&set=things|strokes|lessons&big=56
import { createRoot } from "react-dom/client";
import { Box, ChakraProvider, Flex, HStack, Text } from "@chakra-ui/react";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import "../../src/index.css";

const sets = import.meta.glob("../../src/paperIcons/{things,strokes,lessons}.js", { eager: true });
const query = new URLSearchParams(window.location.search);
useThemeStore.getState().syncThemeMode(query.get("theme") || "dark");
const only = query.get("set"), big = Number(query.get("big")) || 52;
const [from, to] = (query.get("part") || "0-999").split("-").map(Number);
const icons = Object.entries(sets).filter(([path]) => !only || path.includes(only)).flatMap(([, set]) => Object.entries(set)).slice(from, to);

createRoot(document.getElementById("root")).render(
  <ChakraProvider theme={theme}>
    <Box bg="var(--app-surface)" color="var(--app-text-primary)" minH="100vh" p={3}>
      <Flex flexWrap="wrap" gap={2}>
        {icons.map(([name, Icon]) => (
          <Box key={name} w={`${big + 52}px`} textAlign="center" py={1}>
            <HStack justify="center" spacing={3}><Icon size={big} /><Icon size={18} /></HStack>
            <Text fontSize="10px" mt={1}>{name}</Text>
          </Box>
        ))}
      </Flex>
    </Box>
  </ChakraProvider>,
);
