/* eslint-disable react-refresh/only-export-components -- Standalone browser preview. */
// The app's own screens with the paper icons in them, on made-up data.
// /tests/browser/icon-places.html?view=path&theme=dark&lang=ar
import { createRoot } from "react-dom/client";
import { Accordion, AccordionButton, AccordionItem, AccordionPanel, Alert, Box, Button, ChakraProvider, HStack, IconButton, Modal, ModalContent, VStack } from "@chakra-ui/react";
import { MemoryRouter } from "react-router-dom";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import "../../src/index.css";
import { IdentityPanel } from "../../src/components/IdentityDrawer";
import CompanionRepairModal from "../../src/components/CompanionRepairModal";
import DailyGoalModal from "../../src/components/DailyGoalModal";
import SkillTree from "../../src/components/SkillTree";
import FlashcardSkillTree from "../../src/components/FlashcardSkillTree";
import DailyPlateHome from "../../src/components/DailyPlateHome";
import ActivityMenu from "../../src/components/ActivityMenu";
import FeedbackRail from "../../src/components/FeedbackRail";
import SessionTimerModal from "../../src/components/SessionTimerModal";
import GettingStartedModal from "../../src/components/GettingStartedModal";
import NotesDrawer from "../../src/components/NotesDrawer";
import SaveKeyModal from "../../src/components/SaveKeyModal";
import VirtualKeyboard from "../../src/components/VirtualKeyboard";
import BitcoinIntroCarousel from "../../src/components/BitcoinIntroCarousel";
import FeedbackContactModal from "../../src/components/FeedbackContactModal";
import MicAccessHelpModal from "../../src/components/MicAccessHelpModal";
import PaperPencilModal from "../../src/components/PaperPencilModal";
import * as Icons from "../../src/paperIcons";
import { AccordionIcon, AlertIcon, useToast } from "../../src/paperIcons/chakra";

const query = new URLSearchParams(window.location.search);
const mode = query.get("theme") || "light", lang = query.get("lang") || "en", view = query.get("view") || "path";
useThemeStore.getState().syncThemeMode(mode);
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
const nothing = () => {};
const label = (key) => ({ correct: "Correct!", try_again: "Try again", flashcard_explain_answer: "Explain answer" })[key] || key;
const cardProgress = { flashcards: {} };
const user = { local_npub: "preview", progress: { targetLang: "es", totalXp: 640, languageXp: { es: 640 } } };

function Buttons() {
  const toast = useToast();
  const { FiVolume2, FaMicrophone, FiX, FiCheck, SettingsIcon, FiArrowRight, RiBookmarkLine, MdOutlineSupportAgent, FiPause, FiTrash2, LuCopy } = Icons;
  return (
    <VStack align="stretch" spacing={5}>
      {["solid", "outline", "ghost"].map((variant) => (
        <HStack key={variant} wrap="wrap">
          {["teal", "red", "blue", "yellow", "gray"].map((c) => <Button key={c} colorScheme={c} variant={variant} leftIcon={<FiVolume2 />} rightIcon={<FiArrowRight />}>{c}</Button>)}
          {[FaMicrophone, FiX, FiCheck, SettingsIcon, RiBookmarkLine, MdOutlineSupportAgent, FiPause, FiTrash2, LuCopy].map((I, i) => <IconButton key={i} aria-label={`b${i}`} variant={variant} icon={<I />} />)}
        </HStack>
      ))}
      <HStack wrap="wrap">{["xs", "sm", "md", "lg"].map((s) => <Button key={s} size={s} leftIcon={<LuCopy />}>Copy {s}</Button>)}<Button isDisabled leftIcon={<FaMicrophone />}>Disabled</Button></HStack>
      {["success", "error", "warning", "info"].map((status) => <Alert key={status} status={status}><AlertIcon />{status} notice</Alert>)}
      <Accordion allowToggle defaultIndex={0}>{[1, 2].map((n) => <AccordionItem key={n}><AccordionButton><Box flex="1">Section {n}</Box><AccordionIcon /></AccordionButton><AccordionPanel>Text</AccordionPanel></AccordionItem>)}</Accordion>
      <Button onClick={() => ["success", "error", "warning", "info"].forEach((status) => toast({ status, title: `${status} toast`, duration: null }))}>Toasts</Button>
    </VStack>
  );
}
const rail = (props) => <FeedbackRail t={label} userLanguage={lang} xp={5} showNext onNext={nothing} nextLabel="Next question" onExplainAnswer={nothing} onCreateNote={nothing} lessonProgress={{ pct: 40, earned: 20, total: 50, label: "Lesson" }} {...props} />;

const views = {
  path: () => <SkillTree userProgress={{ totalXp: 640, lessons: {} }} supportLang={lang} activeLessonLevel="A1" currentLessonLevel="B1" onStartLesson={nothing} lessonLevelCompletionStatus={{}} />,
  cards: () => <FlashcardSkillTree userProgress={cardProgress} supportLang={lang} activeCEFRLevel="Pre-A1" onStartFlashcard={nothing} onRandomPractice={nothing} />,
  home: () => <DailyPlateHome user={user} appLanguage={lang} dailyXp={40} dailyGoalXp={100} languageXp={640} petHealth={80} petType="dog" companionLevel={7} onStartPractice={nothing} onCustomizePet={nothing} />,
  buttons: Buttons,
  feedback: () => <VStack align="stretch" spacing={8}>{rail({ ok: true })}{rail({ ok: false })}{rail({ ok: null, isAssistant: true, assistantSupportText: "Think about who is speaking.", assistantLabel: "Assistant", onCloseAssistant: nothing, closeAssistantLabel: "Close" })}</VStack>,
  timer: () => <SessionTimerModal isOpen onClose={nothing} minutes={query.has("on") ? 20 : 30} onMinutesChange={nothing} onStart={nothing} isRunning={query.has("on")} hasTimer={query.has("on")} durationSeconds={1200} onTogglePause={nothing} onReset={nothing} onClear={nothing} lang={lang} />,
  start: () => <GettingStartedModal isOpen onClose={nothing} secretKey="preview-only" lang={lang} />,
  notes: () => <NotesDrawer isOpen onClose={nothing} appLanguage={lang} initialTab={query.get("tab") || "notes"} />,
  key: () => <SaveKeyModal isOpen onClose={nothing} lang={lang} />,
  account: () => <Modal isOpen onClose={nothing}><ModalContent bg="var(--app-surface)" p={4}><IdentityPanel onClose={nothing} t={{}} appLanguage={lang} activeNpub="preview" activeNsec="" auth={null} user={user} enableWallet={query.has("wallet")} /></ModalContent></Modal>,
  goal: () => <DailyGoalModal isOpen onClose={nothing} lang={lang} t={{}} npub="" defaultGoal={100} />,
  repair: () => <CompanionRepairModal isOpen onClose={nothing} appLanguage={lang} targetLang="es" items={[]} />,
  keyboard: () => <VStack align="stretch" spacing={6}>{["ja", "ru", "ga"].map((l) => <VirtualKeyboard key={l} lang={l} onKeyPress={nothing} onClose={nothing} />)}</VStack>,
  bitcoin: () => <BitcoinIntroCarousel language={lang} onFinish={nothing} />,
  contact: () => <FeedbackContactModal isOpen onClose={nothing} language={lang} title="Feedback" body="Tell us anything." emailSubject="Preview" mailIcon={<Icons.PaperLetter size={22} />} InstagramIcon={Icons.FaInstagram} closeIcon={<Icons.FiX size="1.15em" />} />,
  notebook: () => <PaperPencilModal isOpen onClose={nothing} lang={lang} />,
  mic: () => <MicAccessHelpModal issue={{ kind: "blocked" }} onClose={nothing} language={lang} />,
  menu: () => (
    <Box pt="520px">
      <ActivityMenu label="Path" modesLabel="Path" modesIcon={<Icons.PiPath size={20} />} backLabel="Back" selectedMode="path" onSelectMode={nothing}
        items={[["Settings", Icons.SettingsIcon], ["Teams", Icons.TbHeartHandshake], ["Help", Icons.MdOutlineSupportAgent], ["Notes", Icons.RiBookmarkLine]].map(([name, I]) => ({ id: name, label: name, icon: I && <I size={20} />, onClick: nothing }))}
        modes={[["Today's Focus", "PiSealQuestionDuotone"], ["Path", "PiPath"], ["Vocabulary", "PiCardsBold"], ["Grammar", "CiEdit"], ["Phonics", "LuLanguages"], ["Conversation", "RiChat3Line"], ["Tutor", "RiBook2Line"]].map(([name, icon]) => ({ id: name.toLowerCase(), label: name, icon: Icons[icon] }))} />
    </Box>
  ),
};
const View = views[view] ?? views.path;
createRoot(document.getElementById("root")).render(
  <MemoryRouter>
    <ChakraProvider theme={theme}>
      <Box bg="var(--app-bg)" color="var(--app-text-primary)" minH="100vh" p={4}><Box maxW="860px" mx="auto"><View /></Box></Box>
    </ChakraProvider>
  </MemoryRouter>,
);
