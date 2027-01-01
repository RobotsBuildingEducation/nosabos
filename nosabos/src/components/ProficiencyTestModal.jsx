import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Button,
  HStack,
  Modal,
  ModalBody,
    ModalContent,
  ModalOverlay,
  Text,
  VStack,
} from "@chakra-ui/react";
import { ModalCloseButton } from "../paperIcons/chakra";
import { CheckIcon } from "../paperIcons";
import useSoundSettings from "../hooks/useSoundSettings";
import { selectSound, submitActionSound } from "../constants/sounds";
import dogSticker from "../assets/10.webp";
import { useThemeStore } from "../useThemeStore";
import { registerLocaleOverrides, t as tFn } from "../utils/translation";
import { PROFICIENCY_MODAL_TRANSLATIONS } from "../utils/proficiencyModalTranslations";
import { estimateSelfReportedPlacement, SELF_ASSESSMENT_OPTIONS } from "../utils/proficiencySelfAssessment";

registerLocaleOverrides(PROFICIENCY_MODAL_TRANSLATIONS);
import { getCefrLevelDetails } from "../utils/cefrLevelInfo";
import {
  nativeModalMotionProps,
  nativeOverlayMotionProps,
} from "../utils/modalMotion";
import { useHandsFreeVoiceAdapter } from "../hooks/useHandsFreeVoiceStore";

export default function ProficiencyTestModal({
  isOpen,
  onStartAtLevel,
  // Voice may pick a learner's first level. Changing one that is already set
  // restarts the Score and locks content, so that always takes a tap.
  canStartByVoice = false,
  onTakeTest,
  onClose,
  lang = "en",
  targetLangLabel = "",
  useSharedBackdrop = false,
}) {
  const playSound = useSoundSettings((s) => s.playSound);
  const isLightTheme = useThemeStore((s) => s.themeMode) === "light";
  const [scene, setScene] = useState("choice");
  const [selectedIds, setSelectedIds] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const language = targetLangLabel || tFn(lang, "proficiency_modal_language_fallback");
  const ui = (key, vars) => tFn(lang, key, vars);
  const estimate = estimateSelfReportedPlacement(selectedIds);
  const levelDetails = estimate ? getCefrLevelDetails(estimate.level, lang) : null;

  useEffect(() => {
    if (!isOpen) return;
    setScene("choice");
    setSelectedIds([]);
    setIsSaving(false);
    setSaveError(false);
  }, [isOpen, targetLangLabel]);

  const deferSound = useCallback((sound) => {
    if (typeof window === "undefined") return void playSound(sound);
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => void playSound(sound)));
  }, [playSound]);

  const handleStart = useCallback(async (level, rating, ids, source = "self_report") => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError(false);
    try {
      await onStartAtLevel?.({ level, rating, selectedIds: ids, source });
      deferSound(submitActionSound);
    } catch (error) {
      console.warn("Could not save proficiency placement:", error);
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  }, [deferSound, isSaving, onStartAtLevel]);

  const toggleOption = (id) => {
    setSelectedIds((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id]);
    void playSound(selectSound);
  };

  const goTo = (nextScene) => {
    setScene(nextScene);
    void playSound(selectSound);
  };

  const handleTakeTest = () => {
    onTakeTest?.();
    deferSound(submitActionSound);
  };

  const selectionPage = scene === "first_five" ? 0 : 1;
  const options = SELF_ASSESSMENT_OPTIONS.slice(selectionPage * 5, selectionPage * 5 + 5);

  const startByVoice = async (level, rating, ids, source, message) => {
    if (!canStartByVoice) {
      return {
        ok: false,
        error: `Nothing changed. Voice can't change the level this learner already has. If they want ${level}, they need to tap the button on screen.`,
      };
    }
    await handleStart(level, rating, ids, source);
    return { ok: true, level, message };
  };
  const tapOnly = canStartByVoice
    ? ""
    : " They already have a level, and you cannot change it: choosing a new one restarts their Score, so it only happens when they tap the button on screen themselves. Say so if they ask you to start at a level.";

  useHandsFreeVoiceAdapter(
    isOpen
      ? {
          id: "proficiency-test-modal",
          courseKind: "proficiency",
          priority: 128,
          itemKey: `proficiency:${scene}:${selectedIds.join(",")}:${estimate?.level || ""}`,
          hostingStyle:
            scene === "choice"
              ? `Ask the learner warmly in 1-2 short sentences whether they are completely new to ${language}, want to quickly find their level with a few questions, or want to jump straight into the live speaking placement test. Call submit_answer with choiceIndex 0 (completely new), choiceIndex 1 (find my level), or answer 'take placement test'.${tapOnly}`
              : scene === "first_five" || scene === "second_five"
                ? `Briefly summarize the 5 ${language} skill statements in part ${selectionPage + 1} of 2 and ask which ones they can already do (they can say numbers, topics, 'all of them', or 'none'). Call submit_answer with choiceIndices (0-4) or answer ('all'/'none') to check statements, then call next_item to continue to ${selectionPage === 0 ? "part 2" : "their estimated level"}.`
                : `Warmly share their estimated starting level (${estimate?.level || "Pre-A1"}${levelDetails?.name ? ` — ${levelDetails.name}` : ""}) in 1-2 short sentences and ask whether they want to start at ${estimate?.level || "Pre-A1"} now or take the live speaking placement test instead. ${canStartByVoice ? "Call next_item (or submit_answer with choiceIndex 0) to start at this level, or submit_answer" : "Call submit_answer"} with answer 'take placement test' (choiceIndex 1) to take the test.${tapOnly}`,
          snapshot: {
            scene,
            language,
            part: scene === "first_five" ? 1 : scene === "second_five" ? 2 : null,
            options:
              scene === "first_five" || scene === "second_five"
                ? options.map((opt, idx) => ({
                    index: idx,
                    id: opt.id,
                    label: ui(`proficiency_self_${opt.id}`, { language }),
                    selected: selectedIds.includes(opt.id),
                  }))
                : scene === "choice"
                  ? [
                      { index: 0, label: ui("proficiency_modal_completely_new", { language }) },
                      { index: 1, label: ui("proficiency_modal_find_level") },
                    ]
                  : [
                      {
                        index: 0,
                        label: ui("proficiency_modal_start_level", {
                          level: estimate?.level || "Pre-A1",
                        }),
                      },
                      { index: 1, label: ui("proficiency_modal_take_test_now") },
                    ],
            selectedCount: selectedIds.length,
            estimatedLevel: estimate?.level || null,
            levelName: levelDetails?.name || "",
            startingElo: estimate?.rating ?? null,
          },
          allowedTools: [
            "submit_answer",
            "next_item",
            "skip_item",
            "navigate_app",
            "pause_or_end_voice_mode",
          ],
          handlers: {
            submitAnswer: async (payload = {}) => {
              const raw = String(payload.answer || "").trim().toLowerCase();
              if (scene === "choice") {
                if (
                  payload.choiceIndex === 0 ||
                  /\b(new|beginner|scratch|zero|nothing|pre[- ]?a1|start over|principiante|nuevo|nueva|cero)\b/.test(
                    raw,
                  )
                ) {
                  return startByVoice("Pre-A1", 0, [], "completely_new", `Started ${language} at Pre-A1 (complete beginner).`);
                }
                if (
                  /\b(test|placement|speaking|live|examen|prueba)\b/.test(raw)
                ) {
                  handleTakeTest();
                  return {
                    ok: true,
                    message: "Launching the live speaking placement test.",
                  };
                }
                goTo("first_five");
                return {
                  ok: true,
                  nextScene: "first_five",
                  message: "Opened the quick self-assessment (Part 1 of 2).",
                };
              }

              if (scene === "first_five" || scene === "second_five") {
                if (/\b(back|previous|volver|atras)\b/.test(raw)) {
                  goTo(selectionPage === 0 ? "choice" : "first_five");
                  return { ok: true, message: "Went back to the previous step." };
                }
                if (/\b(none|nothing|neither|ninguno|ninguna|nada)\b/.test(raw)) {
                  const pageIds = new Set(options.map((o) => o.id));
                  setSelectedIds((cur) => cur.filter((id) => !pageIds.has(id)));
                  if (selectionPage === 0) {
                    goTo("second_five");
                    return { ok: true, message: "Selected none for part 1 and moved to part 2." };
                  }
                  if (estimate) {
                    goTo("result");
                    return { ok: true, message: "Moved to your estimated level result." };
                  }
                  return startByVoice("Pre-A1", 0, [], "completely_new", "Starting at Pre-A1 based on your answers.");
                }
                if (/\b(all|every|everything|todos|todas)\b/.test(raw)) {
                  const pageIds = options.map((o) => o.id);
                  setSelectedIds((cur) => [...new Set([...cur, ...pageIds])]);
                  void playSound(selectSound);
                  return {
                    ok: true,
                    selectedCount: pageIds.length,
                    message: `Selected all ${pageIds.length} statements on part ${selectionPage + 1}.`,
                  };
                }
                const pickedIndices = [];
                if (Array.isArray(payload.choiceIndices)) {
                  payload.choiceIndices.forEach((idx) => {
                    const n = Number(idx);
                    if (Number.isInteger(n) && n >= 0 && n < options.length) {
                      pickedIndices.push(n);
                    }
                  });
                } else if (
                  Number.isInteger(Number(payload.choiceIndex)) &&
                  Number(payload.choiceIndex) >= 0 &&
                  Number(payload.choiceIndex) < options.length
                ) {
                  pickedIndices.push(Number(payload.choiceIndex));
                } else if (raw) {
                  options.forEach((opt, idx) => {
                    const label = ui(`proficiency_self_${opt.id}`, { language }).toLowerCase();
                    if (
                      label.includes(raw) ||
                      raw.includes(String(idx + 1)) ||
                      opt.id.toLowerCase().includes(raw)
                    ) {
                      pickedIndices.push(idx);
                    }
                  });
                }
                if (pickedIndices.length > 0) {
                  const pickedIds = pickedIndices.map((idx) => options[idx].id);
                  setSelectedIds((cur) => {
                    const next = new Set(cur);
                    pickedIds.forEach((id) => {
                      if (next.has(id)) next.delete(id);
                      else next.add(id);
                    });
                    return [...next];
                  });
                  void playSound(selectSound);
                  return {
                    ok: true,
                    toggled: pickedIndices,
                    message: `Updated ${pickedIndices.length} selection(s). Ask if they want to select more or move on.`,
                  };
                }
                return {
                  ok: false,
                  error: "Couldn't match any statement on this page. Ask which numbers or skills apply, or if they want to continue.",
                };
              }

              // scene === "result"
              if (
                payload.choiceIndex === 1 ||
                /\b(test|placement|speaking|live|examen|prueba)\b/.test(raw)
              ) {
                handleTakeTest();
                return {
                  ok: true,
                  message: "Starting the live speaking placement test.",
                };
              }
              if (
                payload.choiceIndex === 2 ||
                /\b(back|change|edit|volver|atras)\b/.test(raw)
              ) {
                goTo("second_five");
                return { ok: true, message: "Went back to part 2." };
              }
              if (estimate) {
                return startByVoice(estimate.level, estimate.rating, selectedIds, "self_report", `Starting ${language} at ${estimate.level}!`);
              }
              return { ok: false, error: "No estimated level ready yet." };
            },
            nextItem: async () => {
              if (scene === "choice") {
                goTo("first_five");
                return { ok: true, message: "Opened part 1 of 2." };
              }
              if (scene === "first_five") {
                goTo("second_five");
                return { ok: true, message: "Moved to part 2 of 2." };
              }
              if (scene === "second_five") {
                if (estimate) {
                  goTo("result");
                  return { ok: true, estimatedLevel: estimate.level, message: "Showing your estimated level." };
                }
                return startByVoice("Pre-A1", 0, [], "completely_new", "Starting at Pre-A1.");
              }
              if (estimate) {
                return startByVoice(estimate.level, estimate.rating, selectedIds, "self_report", `Starting at ${estimate.level}!`);
              }
              return { ok: true };
            },
            skipItem: async () => {
              if (scene === "result") {
                goTo("second_five");
                return { ok: true, message: "Went back to part 2." };
              }
              if (scene === "second_five") {
                goTo("first_five");
                return { ok: true, message: "Went back to part 1." };
              }
              if (scene === "first_five") {
                goTo("choice");
                return { ok: true, message: "Went back to the first choice." };
              }
              if (onClose) {
                onClose();
                return { ok: true, message: "Closed the proficiency modal." };
              }
              return { ok: false, error: "Choose an option to get started." };
            },
          },
        }
      : null,
  );
  const textPrimary = isLightTheme ? "var(--app-text-primary)" : "gray.100";
  const textSecondary = "var(--app-text-secondary)";
  const textMuted = isLightTheme ? "var(--app-text-secondary)" : "var(--app-text-muted)";
  const neutralButton = {
    bg: isLightTheme ? "var(--app-surface-elevated)" : "gray.800",
    color: textPrimary,
    borderColor: isLightTheme ? "var(--app-border)" : "gray.600",
    _hover: { bg: isLightTheme ? "var(--app-surface-muted)" : "gray.700" },
  };
  const choiceButtonShadow = "0 4px 0 var(--app-button-neutral-edge), 0 7px 16px var(--app-button-neutral-glow)";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose || (() => {})}
      isCentered
      size="lg"
      closeOnOverlayClick={Boolean(onClose)}
      closeOnEsc={Boolean(onClose)}
      motionPreset="none"
      returnFocusOnClose={false}
    >
      <ModalOverlay
        motionProps={nativeOverlayMotionProps}
        bg={useSharedBackdrop ? "transparent" : "var(--app-overlay)"}
      />
      <ModalContent
        motionProps={nativeModalMotionProps}
        bg={isLightTheme ? "var(--app-surface-elevated)" : "gray.900"}
        color={textPrimary}
        border="1px solid"
        borderColor={isLightTheme ? "var(--app-border)" : "gray.700"}
        borderRadius={{ base: "20px", sm: "24px" }}
        shadow="xl"
        overflow="hidden"
        maxW={{ base: "calc(100vw - 24px)", sm: "450px" }}
        maxH="calc(100dvh - 24px)"
        mx={{ base: 3, sm: "auto" }}
      >
        <Box
          className="app-modal-header"
          bgGradient="linear(to-r, cyan.400, cyan.500)"
          flexShrink={0}
          px={{ base: 4, md: 6 }}
          py={{ base: 3, md: 4 }}
          position="relative"
        >
          {Boolean(onClose) && (
            <ModalCloseButton
              color="white"
              _hover={{ bg: "whiteAlpha.200" }}
              position="absolute"
              right={3}
              top={3}
              zIndex={3}
              onClick={onClose}
            />
          )}
          <VStack spacing={1.5}>
            <Box
              as="img"
              src={dogSticker}
              alt=""
              aria-hidden="true"
              w={{ base: "88px", md: "105px" }}
              h={{ base: "42px", md: "50px" }}
              objectFit="cover"
              objectPosition="center bottom"
            />
            <Text fontWeight="bold" fontSize={{ base: "16px", md: "18px" }} lineHeight="1.3" textAlign="center" color="white">
              {scene === "result"
                ? ui("proficiency_modal_result_title")
                : ui("proficiency_modal_choose_start", { language })}
            </Text>
          </VStack>
        </Box>

        <ModalBody
          overflowY="auto"
          minH={0}
          px={{ base: 4, sm: 5, md: 6 }}
          py={{ base: 4, md: 5 }}
        >
          {scene === "choice" && (
            <VStack spacing={{ base: 3.5, md: 4 }} align="stretch">
              <Text fontSize="sm" color={textSecondary} textAlign="center" mb={{ base: 1, md: 2 }} lineHeight="1.4">
                {ui("proficiency_modal_choice_description")}
              </Text>
              <Button
                w="100%" size="lg" variant="outline" {...neutralButton}
                whiteSpace="normal" h="auto" minH={{ base: "52px", md: "56px" }}
                py={{ base: 3, md: 3.5 }} px={4}
                borderRadius="18px"
                boxShadow={choiceButtonShadow}
                _active={{ boxShadow: "none", transform: "translateY(3px)" }}
                isLoading={isSaving}
                onClick={() => void handleStart("Pre-A1", 0, [], "completely_new")}
              >
                <Text fontWeight="bold" fontSize={{ base: "15px", md: "md" }} textAlign="center">
                  {ui("proficiency_modal_completely_new", { language })}
                </Text>
              </Button>
              <Button
                w="100%" size="lg" variant="outline" {...neutralButton}
                whiteSpace="normal" h="auto" minH={{ base: "52px", md: "56px" }}
                py={{ base: 3, md: 3.5 }} px={4}
                borderRadius="18px"
                boxShadow={choiceButtonShadow}
                _active={{ boxShadow: "none", transform: "translateY(3px)" }}
                isDisabled={isSaving}
                onClick={() => goTo("first_five")}
              >
                <Text fontWeight="bold" fontSize={{ base: "15px", md: "md" }} textAlign="center">
                  {ui("proficiency_modal_find_level")}
                </Text>
              </Button>
            </VStack>
          )}

          {(scene === "first_five" || scene === "second_five") && (
            <VStack spacing={{ base: 2, md: 2.5 }} align="stretch">
              <VStack spacing={0.5} textAlign="center" mb={{ base: 1, md: 1.5 }}>
                <Text fontSize={{ base: "13px", md: "14px" }} fontWeight="medium" color={textSecondary} lineHeight="1.3">
                  {ui("proficiency_modal_select_all")}
                </Text>
                <Text fontSize="xs" fontWeight="bold" color={textMuted}>
                  {ui("proficiency_modal_part", { part: selectionPage + 1 })}
                </Text>
              </VStack>
              <VStack spacing={{ base: 2, md: 2.5 }} align="stretch">
                {options.map((option) => {
                  const selected = selectedIds.includes(option.id);
                  return (
                    <Box
                      as="button"
                      type="button"
                      key={option.id}
                      w="100%"
                      textAlign="left"
                      py={{ base: 2.5, md: 3 }}
                      px={{ base: 3.5, md: 4 }}
                      borderRadius="16px"
                      border="1.5px solid"
                      borderColor={
                        selected
                          ? isLightTheme ? "#0e8095" : "#22d3ee"
                          : isLightTheme ? "var(--app-border)" : "gray.700"
                      }
                      bg={
                        selected
                          ? isLightTheme ? "#e6f8fa" : "rgba(34, 211, 238, 0.12)"
                          : isLightTheme ? "var(--app-surface-elevated)" : "var(--app-surface-muted)"
                      }
                      boxShadow={
                        selected
                          ? isLightTheme ? "0 2px 8px rgba(14, 128, 149, 0.12)" : "0 2px 8px rgba(0, 0, 0, 0.25)"
                          : "none"
                      }
                      _hover={{
                        borderColor: selected
                          ? isLightTheme ? "#0e8095" : "#22d3ee"
                          : isLightTheme ? "gray.400" : "gray.500",
                        bg: selected
                          ? isLightTheme ? "#d9f4f7" : "rgba(34, 211, 238, 0.18)"
                          : isLightTheme ? "var(--app-surface-muted)" : "whiteAlpha.100",
                      }}
                      _active={{
                        transform: "scale(0.99)",
                      }}
                      transition="all 140ms ease"
                      cursor="pointer"
                      aria-pressed={selected}
                      onClick={() => toggleOption(option.id)}
                    >
                      <HStack align="center" spacing={{ base: 3, md: 3.5 }}>
                        <Box
                          aria-hidden="true"
                          flexShrink={0}
                          w="22px"
                          h="22px"
                          display="inline-flex"
                          alignItems="center"
                          justifyContent="center"
                          borderRadius="full"
                          border="2px solid"
                          borderColor={
                            selected
                              ? "#0e8095"
                              : isLightTheme ? "gray.300" : "gray.500"
                          }
                          bg={
                            selected
                              ? "#0e8095"
                              : isLightTheme ? "white" : "transparent"
                          }
                          transition="background-color 140ms ease, border-color 140ms ease"
                        >
                          {selected && <CheckIcon boxSize="10px" color="white" />}
                        </Box>
                        <Text
                          flex="1"
                          fontSize={{ base: "13.5px", md: "14.5px" }}
                          lineHeight="1.3"
                          fontWeight={selected ? "semibold" : "medium"}
                          color={textPrimary}
                        >
                          {ui(`proficiency_self_${option.id}`, { language })}
                        </Text>
                      </HStack>
                    </Box>
                  );
                })}
              </VStack>
              <HStack spacing={3} pt={{ base: 2.5, md: 3.5 }}>
                <Button
                  flex="1"
                  size="md"
                  h={{ base: "44px", md: "46px" }}
                  borderRadius="16px"
                  variant="outline"
                  fontWeight="bold"
                  {...neutralButton}
                  onClick={() => goTo(selectionPage === 0 ? "choice" : "first_five")}
                >
                  {ui("proficiency_modal_back")}
                </Button>
                <Button
                  flex="1"
                  size="md"
                  h={{ base: "44px", md: "46px" }}
                  borderRadius="16px"
                  colorScheme="cyan"
                  bg="cyan.500"
                  color="white"
                  fontWeight="bold"
                  boxShadow="0 4px 0 var(--chakra-colors-cyan-800, #086F83)"
                  _hover={{ bg: "cyan.400" }}
                  _active={{ boxShadow: "none", transform: "translateY(3px)" }}
                  isDisabled={selectionPage === 1 && !estimate}
                  onClick={() => goTo(selectionPage === 0 ? "second_five" : "result")}
                >
                  {ui(selectionPage === 0 ? "proficiency_modal_next" : "proficiency_modal_done")}
                </Button>
              </HStack>
            </VStack>
          )}

          {scene === "result" && estimate && (
            <VStack spacing={{ base: 4, md: 5 }} align="stretch" textAlign="center">
              <Text fontSize="sm" color={textSecondary} lineHeight="1.4">
                {ui("proficiency_modal_result_description")}
              </Text>
              <Box
                borderRadius="18px"
                bg={isLightTheme ? "#F1FAFB" : "whiteAlpha.100"}
                border="1.5px solid"
                borderColor={isLightTheme ? "#46B9CD" : "cyan.500"}
                py={{ base: 3.5, md: 4 }}
                px={4}
              >
                <Text fontSize={{ base: "2xl", md: "3xl" }} fontWeight="black" color={isLightTheme ? "#155D70" : "cyan.200"}>
                  {estimate.level}
                </Text>
                {levelDetails?.name && (
                  <Text
                    fontSize={{ base: "md", md: "lg" }}
                    fontWeight="bold"
                    color={textPrimary}
                    mt={0.5}
                  >
                    {levelDetails.name}
                  </Text>
                )}
                {levelDetails?.description && (
                  <Text
                    fontSize="sm"
                    color={textSecondary}
                    mt={1}
                    lineHeight="1.4"
                  >
                    {levelDetails.description}
                  </Text>
                )}
                <Text fontSize="xs" fontWeight="medium" color={textMuted} mt={2.5}>
                  {ui("proficiency_modal_starting_elo", { score: estimate.rating })}
                </Text>
              </Box>
              <Button
                variant="outline" {...neutralButton}
                size="lg" w="100%" whiteSpace="normal" h="auto" minH={{ base: "50px", md: "54px" }}
                px={4} py={{ base: 3, md: 3.5 }}
                borderRadius="18px"
                boxShadow={choiceButtonShadow}
                _active={{ boxShadow: "none", transform: "translateY(3px)" }}
                isLoading={isSaving}
                onClick={() => void handleStart(estimate.level, estimate.rating, selectedIds)}
              >
                <Text fontWeight="bold" fontSize={{ base: "15px", md: "md" }}>
                  {ui("proficiency_modal_start_level", { level: estimate.level })}
                </Text>
              </Button>
              <Button
                variant="outline" {...neutralButton}
                size="lg" w="100%" whiteSpace="normal" h="auto" minH={{ base: "50px", md: "54px" }}
                px={4} py={{ base: 3, md: 3.5 }}
                borderRadius="18px"
                boxShadow={choiceButtonShadow}
                _active={{ boxShadow: "none", transform: "translateY(3px)" }}
                onClick={handleTakeTest} isDisabled={isSaving}
              >
                <Text fontWeight="bold" fontSize={{ base: "15px", md: "md" }}>
                  {ui("proficiency_modal_take_test_now")}
                </Text>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                borderRadius="14px"
                color={textPrimary}
                onClick={() => goTo("second_five")}
                isDisabled={isSaving}
              >
                {ui("proficiency_modal_back")}
              </Button>
            </VStack>
          )}
          {saveError && (
            <Text color={isLightTheme ? "red.700" : "red.200"} fontSize="sm" textAlign="center" mt={3} role="alert">
              {ui("proficiency_modal_save_error")}
            </Text>
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
