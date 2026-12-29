// The graded report used by Reading (speech review) and the proficiency test.
// /tests/browser/score-report.html?theme=light&lang=ar
import { createRoot } from "react-dom/client";
import { Box, ChakraProvider, VStack } from "@chakra-ui/react";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import "../../src/index.css";
import ScoreReport from "../../src/components/ScoreReport";

const query = new URLSearchParams(window.location.search);
const lang = query.get("lang") || "es";
useThemeStore.getState().syncThemeMode(query.get("theme") || "dark");
if (lang === "ar") document.documentElement.dir = "rtl";

const row = (key, es, en, ar) => ({ key, es, en, ar });
const criteria = [
  row("pronunciation", "Pronunciación", "Pronunciation", "النطق"),
  row("grammar", "Gramática", "Grammar", "القواعد"),
  row("vocabulary", "Vocabulario", "Vocabulary", "المفردات"),
  row("fluency", "Fluidez", "Fluency", "الطلاقة"),
  row("confidence", "Confianza", "Confidence", "الثقة"),
  row("comprehension", "Comprensión", "Comprehension", "الفهم"),
];
const scores = {
  pronunciation: { score: 8, note: "Buena evidencia de audio con un ritmo natural, pausas adecuadas y una articulación clara a lo largo de la conversación." },
  grammar: { score: 8, note: "Demuestra un buen control de la gramática y la sintaxis en oraciones complejas y condicionales implícitas sin errores notables." },
  vocabulary: { score: 5, note: "Vocabulario variado y preciso para discutir temas abstractos y tecnológicos ('cost-effective', 'monotony', 'manufactured')." },
  fluency: { score: 10, note: "Fluidez natural con pausas conversacionales normales." },
  confidence: { score: 7, note: "Habla con seguridad y de manera directa, expresando incluso sus opiniones y su estado de ánimo de forma natural." },
  comprehension: 3,
};

createRoot(document.getElementById("root")).render(
  <ChakraProvider theme={theme}>
    <Box bg="var(--app-surface)" minH="100vh" p={4}>
      <VStack spacing={8} align="stretch" maxW="1180px" mx="auto">
        <ScoreReport criteria={criteria} scores={scores} lang={lang} label="Desglose" totalLabel="Puntaje compuesto" total="8.1" />
        <Box w="100%" maxW="520px">
          <ScoreReport criteria={criteria} scores={scores} lang={lang} label="Desglose" totalLabel="Puntuación Total" lowTone="purple" plain />
        </Box>
      </VStack>
    </Box>
  </ChakraProvider>,
);
