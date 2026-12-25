import { LearningGoalField } from "./LearningGoalSettings";
import { goalOnboardingCopy } from "../utils/learningGoalCopy";
import { astraGoalsEnabled } from "../utils/learningIntelligence";
// src/components/Onboarding.jsx
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Box,
  Button,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerOverlay,
  FormControl,
  FormErrorMessage,
  FormLabel,
  HStack,
  Input,
  Text,
  VStack,
  Menu,
  MenuButton,
  MenuList,
  MenuItemOption,
  MenuOptionGroup,
} from "@chakra-ui/react";
import { ChevronDownIcon, SettingsIcon } from "@chakra-ui/icons";
import { submitActionSound, selectSound } from "../constants/sounds";
import useSoundSettings, {
  DEFAULT_TUTOR_VOLUME,
} from "../hooks/useSoundSettings";
import { useLocation, useNavigate } from "react-router-dom";

import {
  ensureTranslationsLoaded,
  getTranslationRevision,
  subscribeTranslations,
  translations,
} from "../utils/translation";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  DEFAULT_TARGET_LANGUAGE,
  getDefaultTargetForSupport,
  getPracticeLanguageOptions,
  getSupportLanguageOptions,
  normalizePracticeLanguage,
  normalizeSupportLanguage,
} from "../constants/languages";
import { syncDocumentLanguage } from "../utils/documentLanguage";
import RandomCharacter from "./RandomCharacter";
import OnboardingPromises from "./OnboardingPromises";
import { onboardingPromisesCopy } from "./onboardingPromisesCopy";
import { onboardingUsernameCopy } from "./onboardingUsernameCopy";
import useSignupInviteCode from "../hooks/useSignupInviteCode";
import CommunityLanguageResourcesModal from "./CommunityLanguageResourcesModal";
import SupportLanguageMenu from "./SupportLanguageMenu";
import { useThemeStore } from "../useThemeStore";
import { isCommunityResourceLanguage } from "../data/communityLanguageResources";
import {
  nativeDrawerMotionProps,
  nativeOverlayMotionProps,
} from "../utils/modalMotion";
import { normalizeTutorVoice } from "../utils/tutorRealtime";
import { isLegacyDefaultPersona } from "../utils/personaDefaults";
import { isNsecSecretKeyLike } from "../utils/nostrKeyDetection";

const BASE_PATH = "/onboarding";
const DEFAULT_VOICE_PAUSE_MS = 1200;
const STEP_COUNT = 2;

const personaDefaultFor = (lang) =>
  translations?.[lang]?.DEFAULT_PERSONA ||
  translations?.[lang]?.onboarding_persona_default_example ||
  translations?.en?.onboarding_persona_default_example ||
  "";

const normalizePersonaValue = (value) =>
  String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!]+$/g, "")
    .toLocaleLowerCase();

const isDefaultPersonaValue = (value) => {
  if (value === undefined || value === null) return true;
  const normalized = normalizePersonaValue(value);
  if (!normalized) return false;
  if (isLegacyDefaultPersona(normalized)) return true;
  return ["en", "es", "pt", "it", "fr", "de", "ja", "hi", "ar", "zh"].some(
    (lang) =>
      normalized ===
        normalizePersonaValue(translations?.[lang]?.DEFAULT_PERSONA) ||
      normalized ===
        normalizePersonaValue(
          translations?.[lang]?.onboarding_persona_default_example,
        ),
  );
};

const personaForSupportLanguage = (currentPersona, supportLang) => {
  if (currentPersona === undefined || currentPersona === null) {
    return personaDefaultFor(supportLang) || "";
  }
  if (!isDefaultPersonaValue(currentPersona)) return currentPersona;
  return personaDefaultFor(supportLang) || currentPersona || "";
};

export default function Onboarding({
  onComplete,
  userLanguage = "en",
  initialDraft = {},
  includeSelectorHidden = false,
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const normalizedUserLang = normalizeSupportLanguage(
    userLanguage,
    DEFAULT_SUPPORT_LANGUAGE,
  );
  const initialSupportLang = normalizeSupportLanguage(
    initialDraft.supportLang || normalizedUserLang,
    normalizedUserLang,
  );
  const [supportLang, setSupportLang] = useState(initialSupportLang);
  const inviteCode = useSignupInviteCode();
  // Follow the resolved app language (set on the landing page / /links / the
  // user doc) until the user explicitly picks a support language here — so a
  // late language resolution can't leave this stuck on the default.
  const userPickedSupportLangRef = useRef(false);
  useEffect(() => {
    if (userPickedSupportLangRef.current) return;
    const next = normalizeSupportLanguage(
      userLanguage,
      DEFAULT_SUPPORT_LANGUAGE,
    );
    setSupportLang((prev) => (prev === next ? prev : next));
  }, [userLanguage]);
  // Only the boot language is bundled up front: load the picked support
  // language's UI chunk and re-render once it lands.
  const translationRevision = useSyncExternalStore(
    subscribeTranslations,
    getTranslationRevision,
    getTranslationRevision,
  );
  useEffect(() => {
    void ensureTranslationsLoaded(supportLang);
  }, [supportLang]);
  const ui = translations[supportLang] || translations.en;
  const storedThemeMode = useThemeStore((s) => s.themeMode);

  const defaults = useMemo(() => {
    return {
      level: initialDraft.level || "beginner",
      supportLang: initialSupportLang,
      targetLang: normalizePracticeLanguage(
        initialDraft.targetLang,
        getDefaultTargetForSupport(initialSupportLang),
      ),
      tutorVoice: normalizeTutorVoice(
        initialDraft.tutorVoice || initialDraft.voice,
      ),
      voicePersona:
        personaForSupportLanguage(
          initialDraft.tutorVoicePersona ?? initialDraft.voicePersona,
          initialSupportLang,
        ) ??
        personaDefaultFor(initialSupportLang) ??
        translations.en.onboarding_persona_default_example,
      pauseMs:
        typeof initialDraft.pauseMs === "number" && initialDraft.pauseMs > 0
          ? initialDraft.pauseMs
          : DEFAULT_VOICE_PAUSE_MS,
      soundEnabled:
        typeof initialDraft.soundEnabled === "boolean"
          ? initialDraft.soundEnabled
          : true,
      soundVolume:
        typeof initialDraft.soundVolume === "number"
          ? initialDraft.soundVolume
          : 100,
      tutorVolume:
        typeof initialDraft.tutorVolume === "number"
          ? initialDraft.tutorVolume
          : DEFAULT_TUTOR_VOLUME,
      themeMode:
        initialDraft.themeMode === "dark" || initialDraft.themeMode === "light"
          ? initialDraft.themeMode
          : storedThemeMode === "dark"
          ? "dark"
          : "light",
    };
  }, [initialDraft, initialSupportLang, storedThemeMode]);

  const {
    level,
    tutorVoice,
    pauseMs,
    soundEnabled,
    soundVolume,
    tutorVolume,
    themeMode,
  } = defaults;
  const [targetLang, setTargetLang] = useState(defaults.targetLang);
  const goalsEnabled = astraGoalsEnabled();
  const stepCopy = goalOnboardingCopy(supportLang);
  const stepHeadingRef = useRef(null);
  const stepBodyRef = useRef(null);
  // 1: username, languages and goal. 2: what the first 90 dailies lead to.
  const [step, setStep] = useState(1);
  const promisesCopy = onboardingPromisesCopy(supportLang);
  // Starting waits until the end of step 2 has been on screen once. A screen
  // tall enough to show everything passes right away.
  const promisesEndRef = useRef(null);
  const [hasSeenPromises, setHasSeenPromises] = useState(false);
  useEffect(() => {
    const end = promisesEndRef.current;
    if (step !== 2 || hasSeenPromises || !end) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setHasSeenPromises(true);
      },
      { root: stepBodyRef.current, rootMargin: "0px 0px 8px 0px" },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [step, hasSeenPromises]);
  const usernameCopy = onboardingUsernameCopy(supportLang);
  const [displayName, setDisplayName] = useState(
    initialDraft.displayName || "",
  );
  // People arriving from /links have just copied their secret key, and this name
  // is public.
  const isSecretKeyAsName = isNsecSecretKeyLike(displayName);
  const [learningGoals, setLearningGoals] = useState(
    initialDraft.learningGoals || {},
  );
  const [communityLanguageCode, setCommunityLanguageCode] = useState(null);
  const [voicePersona, setVoicePersona] = useState(defaults.voicePersona);
  const playSound = useSoundSettings((s) => s.playSound);

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    syncDocumentLanguage(supportLang);
  }, [supportLang]);

  const playOnboardingSound = (sound) => {
    if (!soundEnabled) return;
    void playSound(sound);
  };

  const goToStep = (nextStep) => {
    playOnboardingSound(selectSound);
    setStep(nextStep);
    stepBodyRef.current?.scrollTo({ top: 0 });
    requestAnimationFrame(() =>
      stepHeadingRef.current?.focus({ preventScroll: true }),
    );
  };

  // Japanese is visible for everyone (beta label applied in UI)
  const showJapanese = true;

  const supportLanguageOptions = useMemo(
    () => getSupportLanguageOptions({ ui, uiLang: supportLang }),
    [supportLang, ui],
  );

  const practiceLanguageOptions = useMemo(
    () =>
      getPracticeLanguageOptions({
        ui,
        uiLang: supportLang,
        showJapanese,
        includeSelectorHidden,
      }),
    [includeSelectorHidden, supportLang, ui, showJapanese],
  );

  const handlePracticeLanguageChange = (value) => {
    playOnboardingSound(selectSound);
    if (isCommunityResourceLanguage(value)) {
      setCommunityLanguageCode(value);
      return;
    }
    setTargetLang(normalizePracticeLanguage(value, DEFAULT_TARGET_LANGUAGE));
  };

  const handleSupportLanguageChange = (value) => {
    userPickedSupportLangRef.current = true;
    playOnboardingSound(selectSound);
    const normalized = normalizeSupportLanguage(
      value,
      DEFAULT_SUPPORT_LANGUAGE,
    );
    const nextPersona = personaForSupportLanguage(voicePersona, normalized);

    setSupportLang(normalized);
    if (nextPersona && nextPersona !== voicePersona) {
      setVoicePersona(nextPersona);
    }
  };

  useEffect(() => {
    const localizedDefault = personaDefaultFor(supportLang);
    const current = (voicePersona || "").trim();

    if (isDefaultPersonaValue(current)) {
      const next = localizedDefault || current;
      if (next && next !== current) {
        setVoicePersona(next);
      }
    }
    // Re-run when the picked language's translations finish loading so the
    // default persona is localized rather than the English fallback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supportLang, translationRevision]);

  useEffect(() => {
    // Redirect to onboarding base path if not already there
    if (!location.pathname.startsWith(BASE_PATH)) {
      navigate(BASE_PATH, { replace: true });
    }
  }, [location.pathname, navigate]);

  async function handleStart() {
    if (typeof onComplete !== "function") {
      console.error("Onboarding.onComplete is not provided.");
      return;
    }
    setIsSaving(true);
    try {
      playOnboardingSound(submitActionSound);
      const payload = {
        level,
        supportLang,
        tutorVoice,
        tutorVoicePersona: voicePersona,
        targetLang,
        displayName: displayName.trim(),
        learningGoals,
        pauseMs,
        soundEnabled,
        soundVolume,
        tutorVolume,
        themeMode,
      };
      await Promise.resolve(onComplete(payload));
    } finally {
      setIsSaving(false);
    }
  }

  const selectedPracticeOption =
    practiceLanguageOptions.find((option) => option.value === targetLang) ||
    practiceLanguageOptions[0];
  return (
    <Box
      minH="100vh"
      bg="var(--app-page-bg)"
      color="var(--app-text-primary)"
      sx={{
        "@supports (height: 100dvh)": {
          minHeight: "100dvh",
        },
      }}
    >
      <Drawer
        isOpen={true}
        placement="bottom"
        onClose={() => {}}
        initialFocusRef={stepHeadingRef}
      >
        <DrawerOverlay
          motionProps={nativeOverlayMotionProps}
          bg="var(--app-overlay)"
        />
        <DrawerContent
          motionProps={nativeDrawerMotionProps}
          bg="var(--app-surface)"
          color="var(--app-text-primary)"
          borderTopRadius="24px"
          display="flex"
          flexDirection="column"
          h={{ base: "100vh", md: "min(860px, calc(100vh - 32px))" }}
          maxH={{ base: "100vh", md: "860px" }}
          overflow="hidden"
          sx={{
            "@supports (height: 100dvh)": {
              maxHeight: "100dvh",
              height: "100dvh",
              "@media screen and (min-width: 48em)": {
                height: "min(860px, calc(100dvh - 32px))",
                maxHeight: "min(860px, calc(100dvh - 32px))",
              },
            },
          }}
        >
          <DrawerBody
            ref={stepBodyRef}
            px={6}
            pt="max(24px, env(safe-area-inset-top))"
            pb={4}
            flex="1"
            overflowY="auto"
          >
            <Box
              maxW="600px"
              mx="auto"
              w="100%"
              display="flex"
              flexDirection="column"
            >
              <HStack
                role="img"
                aria-label={(
                  ui.onboarding_step_indicator || "Step {current} of {total}"
                )
                  .replace("{current}", step)
                  .replace("{total}", STEP_COUNT)}
                spacing={2}
                mb={4}
              >
                {Array.from({ length: STEP_COUNT }, (_, index) => (
                  <Box
                    key={index}
                    flex="1"
                    h="6px"
                    borderRadius="full"
                    bg={index < step ? "teal.500" : "var(--app-surface-muted)"}
                    transition="background-color 0.25s ease"
                  />
                ))}
              </HStack>

              <VStack align="stretch" spacing={1} mb={4}>
                <HStack display="flex" alignItems="center" spacing={2.5}>
                  <Box flexShrink={0}>
                    <RandomCharacter
                      key={step}
                      notSoRandomCharacter={step === 1 ? "24" : "33"}
                      containerHeight="60px"
                    />
                  </Box>
                  <Text
                    as="h1"
                    ref={stepHeadingRef}
                    tabIndex={-1}
                    outline="none"
                    fontWeight="bold"
                    fontSize="2xl"
                  >
                    {step === 1
                      ? ui.onboarding_title || "Welcome"
                      : promisesCopy.title}
                  </Text>
                </HStack>
                {step === 1 ? (
                  <Text opacity={0.85} fontSize="sm">
                    {ui.onboarding_subtitle}
                  </Text>
                ) : null}
              </VStack>

              {step === 2 ? (
                <>
                  <OnboardingPromises
                    lang={supportLang}
                    goal={goalsEnabled ? learningGoals[targetLang] || "" : ""}
                    invite={inviteCode}
                  />
                  <Box ref={promisesEndRef} h="1px" aria-hidden="true" />
                </>
              ) : (
                <Box
                  display="flex"
                  flexDirection="column"
                  mb={{ base: 4, md: 5 }}
                >
                  <VStack align="stretch" spacing={4} w="100%">
                    {/* Username */}
                    <FormControl
                      bg="gray.800"
                      p={3}
                      rounded="md"
                      isInvalid={isSecretKeyAsName}
                    >
                      <FormLabel fontSize="sm" fontWeight="semibold" mb={1}>
                        {usernameCopy.title}
                      </FormLabel>
                      <Text fontSize="xs" opacity={0.7} mb="12px">
                        {usernameCopy.description}
                      </Text>
                      <Input
                        value={displayName}
                        onChange={(event) => setDisplayName(event.target.value)}
                        placeholder={usernameCopy.placeholder}
                        maxLength={50}
                        autoComplete="nickname"
                        autoCapitalize="none"
                        spellCheck={false}
                        bg="gray.700"
                        fontSize="16px"
                      />
                      <FormErrorMessage fontSize="xs">
                        {usernameCopy.secretKey}
                      </FormErrorMessage>
                    </FormControl>

                    {/* Support Language */}
                    <Box
                      bg="gray.800"
                      p={3}
                      rounded="md"
                      display="flex"
                      flexDirection="column"
                    >
                      <Text fontSize="sm" fontWeight="semibold" mb={1}>
                        {ui.onboarding_support_language_title}
                      </Text>
                      <Text fontSize="xs" opacity={0.7} mb="12px">
                        {ui.onboarding_support_language_desc}
                      </Text>
                      <SupportLanguageMenu
                        options={supportLanguageOptions}
                        value={supportLang}
                        onChange={handleSupportLanguageChange}
                        onTriggerClick={() => playOnboardingSound(selectSound)}
                        menuLabel={ui.onboarding_support_menu_label || "Support:"}
                      />
                    </Box>

                    {/* Practice Language */}
                    <Box
                      bg="gray.800"
                      p={3}
                      rounded="md"
                      display="flex"
                      flexDirection="column"
                    >
                      <Text fontSize="sm" fontWeight="semibold" mb={1}>
                        {ui.onboarding_practice_language_title}
                      </Text>
                      <Text fontSize="xs" opacity={0.7} mb="12px">
                        {ui.onboarding_practice_language_desc}
                      </Text>
                      <Menu autoSelect={false} isLazy>
                        <MenuButton
                          as={Button}
                          rightIcon={<ChevronDownIcon />}
                          variant="outline"
                          size="sm"
                          borderColor="gray.700"
                          bg="gray.800"
                          _hover={{ bg: "gray.750" }}
                          _active={{ bg: "gray.750" }}
                          w="100%"
                          textAlign="left"
                          title={ui.onboarding_practice_label_title}
                          padding={5}
                          onClick={() => playOnboardingSound(selectSound)}
                        >
                          <HStack spacing={2}>
                            {selectedPracticeOption?.flag}
                            <Text as="span">
                              {selectedPracticeOption?.label}
                            </Text>
                          </HStack>
                        </MenuButton>
                        <MenuList
                          borderColor="gray.700"
                          bg="gray.900"
                          maxH="300px"
                          overflowY="auto"
                          sx={{
                            "&::-webkit-scrollbar": {
                              width: "8px",
                            },
                            "&::-webkit-scrollbar-track": {
                              bg: "gray.800",
                              borderRadius: "4px",
                            },
                            "&::-webkit-scrollbar-thumb": {
                              bg: "gray.600",
                              borderRadius: "4px",
                            },
                            "&::-webkit-scrollbar-thumb:hover": {
                              bg: "var(--app-gray-500-surface)",
                            },
                          }}
                        >
                          <Box
                            px={3}
                            pt={2}
                            pb={1}
                            fontSize="xs"
                            fontWeight="semibold"
                            color="gray.400"
                          >
                            {ui.onboarding_practice_menu_label || "Practice:"}
                          </Box>
                          <MenuOptionGroup
                            type="radio"
                            value={targetLang}
                            onChange={handlePracticeLanguageChange}
                          >
                            {practiceLanguageOptions.map((option) => (
                              <MenuItemOption
                                key={option.value}
                                value={option.value}
                                padding={5}
                                pl={1}
                              >
                                <div style={{ display: "inline-flex" }}>
                                  {option?.flag}&nbsp;
                                  {option.label}
                                </div>
                              </MenuItemOption>
                            ))}
                          </MenuOptionGroup>
                        </MenuList>
                      </Menu>
                    </Box>

                    {/* Learning Goal */}
                    {goalsEnabled && (
                      <Box
                        bg="gray.800"
                        p={3}
                        rounded="md"
                        display="flex"
                        flexDirection="column"
                      >
                        <LearningGoalField
                          lang={supportLang}
                          value={learningGoals[targetLang] || ""}
                          onChange={(value) =>
                            setLearningGoals((previous) => ({
                              ...previous,
                              [targetLang]: value,
                            }))
                          }
                          description={stepCopy.description}
                          minH="100px"
                          rows={3}
                          textareaBg="gray.700"
                        />
                        <Text
                          mt={2}
                          fontSize="xs"
                          lineHeight="tall"
                          color="var(--app-text-secondary)"
                          opacity={0.88}
                        >
                          {stepCopy.hint
                            .split("{settingsIcon}")
                            .map((part, index) => (
                              <React.Fragment key={index}>
                                {index > 0 && (
                                  <SettingsIcon
                                    aria-hidden="true"
                                    boxSize="0.95em"
                                    verticalAlign="-0.1em"
                                  />
                                )}
                                {part}
                              </React.Fragment>
                            ))}
                        </Text>
                      </Box>
                    )}
                  </VStack>
                </Box>
              )}
            </Box>
          </DrawerBody>

          {/* Complete onboarding with the saved defaults for voice and effects. */}
          <Box
            px={6}
            pt={4}
            pb="max(24px, env(safe-area-inset-bottom))"
            display="flex"
            justifyContent="flex-end"
            alignItems="center"
          >
            <HStack maxW="600px" mx="auto" w="100%" spacing={3}>
              {step > 1 && (
                <Button
                  size="lg"
                  variant="outline"
                  isDisabled={isSaving}
                  onClick={() => goToStep(step - 1)}
                >
                  {promisesCopy.back}
                </Button>
              )}
              <Button
                size="lg"
                colorScheme="teal"
                onClick={
                  step < STEP_COUNT ? () => goToStep(step + 1) : handleStart
                }
                isDisabled={
                  isSecretKeyAsName || (step === 2 && !hasSeenPromises)
                }
                isLoading={isSaving}
                loadingText={ui.common_saving}
                flex="1"
              >
                {step < STEP_COUNT
                  ? ui.onboarding_cta_next || "Next"
                  : ui.onboarding_cta_start}
              </Button>
            </HStack>
          </Box>
        </DrawerContent>
      </Drawer>
      <CommunityLanguageResourcesModal
        isOpen={Boolean(communityLanguageCode)}
        onClose={() => setCommunityLanguageCode(null)}
        languageCode={communityLanguageCode}
        appLanguage={supportLang}
      />
    </Box>
  );
}
