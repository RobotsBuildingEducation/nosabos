// Every app screen that shows the learner's pet, with made-up data.
// /tests/browser/pet-places.html?view=home&pet=dog&health=100&theme=dark
import { createRoot } from "react-dom/client";
import { Box, ChakraProvider, HStack, SimpleGrid, Text } from "@chakra-ui/react";
import { MemoryRouter } from "react-router-dom";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import "../../src/index.css";
import PlatePetPanel from "../../src/components/PlatePetPanel";
import DailyGoalPetPanel from "../../src/components/DailyGoalPetPanel";
import CompanionCustomizeModal from "../../src/components/CompanionCustomizeModal";
import CompanionRewardDance from "../../src/components/CompanionRewardDance";
import FocusTransitionOverlay from "../../src/components/FocusTransitionOverlay";
import { ImmersionTasksContent } from "../../src/components/ImmersionTasksContent";
import TeamCompanionAvatar from "../../src/components/Teams/TeamCompanionAvatar";
import StoryCharacterAvatar from "../../src/features/stories/StoryCharacterAvatar";
import { getPetStage } from "../../src/components/companionStage";
import { PET_TYPES } from "../../src/utils/petTypes";

const query = new URLSearchParams(window.location.search);
const view = query.get("view") || "home", pet = query.get("pet") || "ghost", mode = query.get("theme") || "light";
const health = Number(query.get("health") ?? 100);
useThemeStore.getState().syncThemeMode(mode);
const nothing = () => {};
const words = { dead: "Not active", unhealthy: "Unhealthy", stressed: "Stressed", unhappy: "Unhappy", healthy: "Healthy", happy: "Happy" };

const views = {
  home: () => <PlatePetPanel health={health} petType={pet} companionLevel={50} dailyXp={40} dailyGoalXp={100} totalXp={4900} onCustomizePet={nothing} questBubble={query.has("bubble") ? { text: "Ready for today?", onDismiss: nothing } : null} />,
  goal: () => <DailyGoalPetPanel health={health} petType={pet} companionLevel={50} dailyXp={40} dailyGoalXp={100} onCustomizePet={nothing} />,
  picker: () => <CompanionCustomizeModal isOpen onClose={nothing} isLightTheme={mode === "light"} petType={pet} companionLevel={50} stage={getPetStage(health, words, mode === "light")} onSubmit={nothing} />,
  focus: () => <FocusTransitionOverlay celebration={{ completed: "path", next: "flashcards" }} petType={pet} onContinue={nothing} onViewNotes={nothing} />,
  immersion: () => <ImmersionTasksContent appLanguage="en" petType={pet} immersion={{ dayKey: "2026-12-27", tasks: [{ id: "a", title: "Label three things at home" }], completed: [true], rewarded: true, rewardJustAwarded: true, toggle: nothing }} />,
  avatars: () => (
    <Box>
      <HStack spacing={5} mb={6} wrap="wrap">{PET_TYPES.map((type) => <TeamCompanionAvatar key={type} companion={{ type }} label={type} size={64} />)}</HStack>
      <HStack spacing={5} mb={6} wrap="wrap">{PET_TYPES.map((type, i) => <StoryCharacterAvatar key={type} name="You" user={{ name: "You", dailyGoalPetType: type }} isSpeaking={i % 2 === 0} />)}<StoryCharacterAvatar name="Rosa" /><StoryCharacterAvatar name="Diego" size="64px" /></HStack>
      <SimpleGrid columns={{ base: 3, md: 6 }} spacing={3}>{PET_TYPES.map((type) => <Box key={type} textAlign="center"><CompanionRewardDance petType={type} /><Text fontSize="sm">{type}</Text></Box>)}</SimpleGrid>
    </Box>
  ),
};
const View = views[view] ?? views.home;
createRoot(document.getElementById("root")).render(
  <MemoryRouter>
    <ChakraProvider theme={theme}>
      <Box bg="var(--app-bg)" color="var(--app-text-primary)" minH="100vh" p={4}>
        <Box maxW="620px" mx="auto" pt={view === "home" ? 24 : 4}><View /></Box>
      </Box>
    </ChakraProvider>
  </MemoryRouter>,
);
