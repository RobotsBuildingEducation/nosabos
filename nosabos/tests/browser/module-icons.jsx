// The six lesson modules as paper cut-outs, large, in the lesson tutorial and,
// with ?popup=1, in the popup that opens before a lesson.
// /tests/browser/module-icons.html?theme=light&lang=ar&popup=1&color=%233B82F6
import { createRoot } from "react-dom/client";
import { Box, ChakraProvider, HStack, VStack } from "@chakra-ui/react";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import "../../src/index.css";
import PaperModuleIcon from "../../src/components/PaperModuleIcon";
import TutorialStepper from "../../src/components/TutorialStepper";
import { LessonDetailModal } from "../../src/components/SkillTree";

const query = new URLSearchParams(window.location.search);
const lang = query.get("lang") || "en";
useThemeStore.getState().syncThemeMode(query.get("theme") || "dark");
if (lang === "ar") document.documentElement.dir = "rtl";
const modules = ["vocabulary", "grammar", "reading", "stories", "realtime", "game"];
// A game lesson, so that opening the popup prepares nothing and calls no AI
const lesson = { id: "module-icons", isGame: true, modes: modules, xpReward: 20, cefrLevel: "A1", title: { en: "Getting started" }, description: { en: "A first look at every kind of practice." }, content: {} };
const unit = { id: "module-icons-unit", color: query.get("color") || "#10B981", cefrLevel: "A1", title: { en: "Tutorial" }, lessons: [lesson] };

createRoot(document.getElementById("root")).render(
  <ChakraProvider theme={theme}>
    <Box bg="var(--app-surface)" minH="100vh" p={3}>
      <VStack spacing={8} align="stretch" maxW="760px" mx="auto">
        <HStack justify="center" flexWrap="wrap" spacing={3}>
          {modules.map((m) => <PaperModuleIcon key={m} module={m} size={104} />)}
        </HStack>
        {[0, 2, 5].map((at) => (
          <TutorialStepper key={at} modules={modules} currentModule={modules[at]} completedModules={modules.slice(0, at)} lang={lang} supportLang={lang} />
        ))}
      </VStack>
    </Box>
    {query.has("popup") && <LessonDetailModal isOpen onClose={() => {}} lesson={lesson} unit={unit} supportLang={lang} targetLang="es" activeNpub="preview" />}
  </ChakraProvider>,
);
