/* eslint-disable react-refresh/only-export-components -- Standalone browser preview. */
// Phonics with no account: nothing is saved.
// /tests/browser/phonics-cards.html?target=ja&lang=es&level=A1&theme=dark
// Add &view=sheet to see the type of every card in a level.
import { createRoot } from "react-dom/client";
import { Box, ChakraProvider, SimpleGrid, Text } from "@chakra-ui/react";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import "../../src/index.css";
import { getAuthoredPhonicsDeck, loadPhonicsLanguage } from "../../src/data/phonics/loader.js";
import AlphabetBootcamp from "../../src/components/AlphabetBootcamp";
import PhonicsTypeShape from "../../src/components/PhonicsTypeShape";
import { PHONICS_TYPE_COLORS, phonicsCardType, phonicsTextSize } from "../../src/components/phonicsCardTypes";

const query = new URLSearchParams(window.location.search);
const target = query.get("target") || "es", lang = query.get("lang") || "en", level = query.get("level") || "Pre-A1";
useThemeStore.getState().syncThemeMode(query.get("theme") || "light");
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
await loadPhonicsLanguage(target);

const Sheet = () => (
  <SimpleGrid minChildWidth="250px" spacing={4} p={4}>
    {getAuthoredPhonicsDeck(target, lang, level).map((card) => {
      const type = phonicsCardType(card), { paper } = PHONICS_TYPE_COLORS[type];
      return (
        <Box key={card.id} bg={paper} borderRadius="48px" px={6} pt={4} pb={8} color="#2b231b" sx={{ "--phonics-paper": paper }}>
          <Text fontSize="sm" fontWeight="bold" mb={4}>{type}</Text>
          <Box display="grid" placeItems="center" color="var(--app-text-primary)">
            <PhonicsTypeShape type={type}><Text {...phonicsTextSize(card.letter)} fontWeight="bold">{card.letter}</Text></PhonicsTypeShape>
          </Box>
        </Box>
      );
    })}
  </SimpleGrid>
);

createRoot(document.getElementById("root")).render(
  <ChakraProvider theme={theme}>
    {query.get("view") === "sheet"
      ? <Sheet />
      : <Box maxW="1100px" mx="auto" pb={40}><AlphabetBootcamp appLanguage={lang} targetLang={target} npub="" cefrLevel={level} placementLevel={level} /></Box>}
  </ChakraProvider>,
);
