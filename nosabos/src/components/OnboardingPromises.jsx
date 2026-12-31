import React, { useMemo } from "react";
import {
  Box,
  Center,
  Flex,
  HStack,
  SimpleGrid,
  Text,
  VisuallyHidden,
  VStack,
} from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { useReducedMotion } from "framer-motion";
import { LuGift, LuTarget, LuTicket } from "../paperIcons";
import { getLanguageDirection } from "../constants/languages";
import { useThemeStore } from "../useThemeStore";
import { INVITE_PASSES_ENABLED } from "../utils/invitePassConfig";
import { emptyPassStatus } from "../utils/invitePassModel";
import GrowingVoiceWave from "./GrowingVoiceWave";
import GuestPassTicket from "./GuestPassTicket";
import { invitePassesCopy } from "./invitePassesCopy";
import { onboardingPromisesCopy, PROMISE_DAILIES } from "./onboardingPromisesCopy";

// The numbers get stronger with every promise: gray to black on light, gray to
// white on dark.
const NUMBER_COLORS = {
  light: {
    15: "#8c857e",
    30: "#67615b",
    45: "#453f39",
    60: "#25201b",
    90: "#000000",
  },
  dark: {
    15: "#8290a3",
    30: "#a0acbb",
    45: "#bfc8d3",
    60: "#dfe4ea",
    90: "#ffffff",
  },
};
const VOICE_COLORS = ["#8ceadd", "#62ddcf", "#43d0c3", "#2dc0b5", "#25aca4"];
const LAST_DAILY = PROMISE_DAILIES[PROMISE_DAILIES.length - 1];

const rise = keyframes`
  from { transform: translateY(10px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
`;

function PromiseRow({ daily, copy, goal, numberColor, reduceMotion, index, isWide }) {
  const isLast = daily === LAST_DAILY;
  return (
    <Flex
      as="li"
      direction={isWide ? { base: "row", lg: "column" } : "row"}
      align={isWide ? { base: "center", lg: "stretch" } : "center"}
      gap={3.5}
      py={2.5}
      animation={
        reduceMotion
          ? undefined
          : `${rise} 360ms cubic-bezier(0.22, 1, 0.36, 1) ${160 + index * 90}ms both`
      }
    >
      <Center
        flexDirection="column"
        alignItems={isWide ? { base: "center", lg: "flex-start" } : "center"}
        flexShrink={0}
        w="56px"
        color={numberColor}
      >
        <Text as="div" fontSize="26px" fontWeight="black" lineHeight="1">
          {daily}
        </Text>
        <Text as="div" mt="2px" fontSize="11px" fontWeight="bold" lineHeight="1.1">
          {copy.unit}
        </Text>
      </Center>
      <Box minW={0} flex="1">
        <Text
          as="div"
          fontSize={isLast ? "lg" : undefined}
          fontWeight="bold"
          lineHeight="1.3"
          sx={{ textWrap: "balance" }}
        >
          {copy[`daily${daily}Title`]}
        </Text>
        {goal ? (
          <HStack
            mt={1.5}
            mb={1.5}
            spacing={1.5}
            align="flex-start"
            fontSize="sm"
            fontWeight="semibold"
            lineHeight="1.4"
          >
            <Box flexShrink={0} pt="2px">
              <LuTarget size={16} aria-hidden="true" />
            </Box>
            <Text minW={0} noOfLines={3} wordBreak="break-word" dir="auto">
              <VisuallyHidden>{copy.yourGoal}: </VisuallyHidden>
              {goal}
            </Text>
          </HStack>
        ) : null}
        <Text
          as="div"
          mt={0.5}
          fontSize="sm"
          lineHeight="1.4"
          color={goal ? undefined : "var(--app-text-secondary)"}
          fontWeight={goal ? "bold" : undefined}
          sx={{ textWrap: "pretty" }}
        >
          {isLast && !goal ? copy.daily90NoGoalBody : copy[`daily${daily}Body`]}
        </Text>
      </Box>
    </Flex>
  );
}

function TicketText({ title, body }) {
  return (
    <Box minW={0} py={1}>
      <Text as="div" fontWeight="bold" lineHeight="1.3">
        {title}
      </Text>
      <Text
        as="div"
        mt={0.5}
        fontSize="sm"
        lineHeight="1.4"
        color="var(--app-text-secondary)"
        sx={{ textWrap: "pretty" }}
      >
        {body}
      </Text>
    </Box>
  );
}

// The free days every new account can unlock, and what inviting friends adds.
function FreeDays({ lang, hasInviteCode, isWide }) {
  const status = useMemo(() => emptyPassStatus(), []);
  const t = useMemo(() => invitePassesCopy(lang, status), [lang, status]);
  const isRtl = getLanguageDirection(lang) === "rtl";
  return (
    <SimpleGrid columns={isWide ? { base: 1, lg: 2 } : 1} spacing={isWide ? { base: 3, lg: 5 } : 3}>
      <GuestPassTicket icon={LuGift} color="teal.500" isRtl={isRtl}>
        <TicketText
          title={t("setupFreeTitle", { count: status.starterDays })}
          body={t(hasInviteCode ? "setupGiftBody" : "setupFreeBody")}
        />
      </GuestPassTicket>
      <GuestPassTicket icon={LuTicket} color="teal.400" isRtl={isRtl}>
        <TicketText
          title={t("invitedPassesTitle")}
          body={t("invitedPassesBody")}
        />
      </GuestPassTicket>
    </SimpleGrid>
  );
}

// Last onboarding step: nothing to fill in, just where the next 90 dailies lead
// and what it costs to try. The landing page shows it too: `isWide` puts the
// promises side by side under the voice when there is room, as if it were a graph.
export default function OnboardingPromises({
  lang,
  goal = "",
  hasInviteCode = false,
  isWide = false,
}) {
  const copy = onboardingPromisesCopy(lang);
  const reduceMotion = Boolean(useReducedMotion());
  const isLight = useThemeStore((state) => state.themeMode) === "light";
  return (
    <VStack align="stretch" spacing={isWide ? { base: 4, lg: 7 } : 4} pb={2}>
      <GrowingVoiceWave
        colors={VOICE_COLORS}
        label={copy.waveLabel}
        isRtl={getLanguageDirection(lang) === "rtl"}
        reduceMotion={reduceMotion}
        h={{ base: "112px", sm: "136px", ...(isWide && { lg: "190px" }) }}
      />
      <SimpleGrid
        as="ol"
        listStyleType="none"
        columns={isWide ? { base: 1, lg: PROMISE_DAILIES.length } : 1}
        spacingX={6}
      >
        {PROMISE_DAILIES.map((daily, index) => (
          <PromiseRow
            key={daily}
            daily={daily}
            index={index}
            copy={copy}
            goal={daily === LAST_DAILY ? goal.trim() : ""}
            numberColor={NUMBER_COLORS[isLight ? "light" : "dark"][daily]}
            reduceMotion={reduceMotion}
            isWide={isWide}
          />
        ))}
      </SimpleGrid>
      {INVITE_PASSES_ENABLED ? (
        <FreeDays lang={lang} hasInviteCode={hasInviteCode} isWide={isWide} />
      ) : null}
    </VStack>
  );
}
