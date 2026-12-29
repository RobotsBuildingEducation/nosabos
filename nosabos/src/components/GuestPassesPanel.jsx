import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Accordion,
  AccordionButton,
    AccordionItem,
  AccordionPanel,
  Box,
  Button,
  Heading,
  HStack,
  IconButton,
  Stack,
  Text,
} from "@chakra-ui/react";
import { AccordionIcon, useToast } from "../paperIcons/chakra";
import {
  LuCheck, LuClock, LuCopy, LuGift, LuKeyRound, LuLink, LuSend, LuShare2, LuTicket, LuTimerOff,
  LuUserCheck,
} from "../paperIcons";
import { oneColor } from "../paperIcons/tone";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  getLanguageDirection,
  normalizeSupportLanguage,
} from "../constants/languages";
import { APP_SQUIRCLE_SHAPE } from "../theme";
import { PASS_CROSS_APP_ENABLED } from "../utils/invitePassConfig";
import {
  availablePasses,
  canRedeemInvite,
  canStillEarn,
  guestPassState,
  passDaysLeft,
} from "../utils/invitePassModel";
import GuestPassSavedRow from "./GuestPassSavedRow";
import GuestPassTicket from "./GuestPassTicket";
import InviteCodeForm from "./InviteCodeForm";
import { formatPassDate, invitePassesCopy } from "./invitePassesCopy";
import useGuestPassSharing, {
  storedSecretKey,
  useCopyText,
} from "./useGuestPassSharing";

const STATES = {
  available: { icon: LuTicket, color: "teal.500", label: "stateAvailable" },
  sent: { icon: LuSend, color: "#a855f7", label: "stateSent" },
  waiting: { icon: LuClock, color: "#d97706", label: "stateWaiting" },
  joined: { icon: LuUserCheck, color: "#0284c7", label: "stateJoined" },
  credited: { icon: LuCheck, color: "#2f9e5b", label: "stateCredited" },
  expired: { icon: LuTimerOff, color: "#94a3b8", label: "stateExpired" },
};

function useCopy(appLanguage, status) {
  const lang = normalizeSupportLanguage(appLanguage, DEFAULT_SUPPORT_LANGUAGE);
  const t = useMemo(() => invitePassesCopy(lang, status), [lang, status]);
  return { lang, t, isRtl: getLanguageDirection(lang) === "rtl" };
}

function PassRow({ pass, state, t, isRtl, sharing }) {
  const { icon, color, label } = STATES[state];
  const canSend = state === "available" || state === "sent";
  return (
    <GuestPassTicket
      icon={icon}
      color={color}
      isRtl={isRtl}
      isMuted={state === "expired"}
    >
      <Box flex="1" minW={0}>
        <Text
          dir="ltr"
          textAlign={isRtl ? "right" : "left"}
          fontFamily="mono"
          fontSize="sm"
          fontWeight="bold"
          whiteSpace="nowrap"
        >
          {pass.code}
        </Text>
        <Text fontSize="xs" lineHeight="1.35" color="var(--app-text-secondary)">
          {t(label)}
        </Text>
      </Box>
      {canSend ? (
        <HStack spacing={1} flexShrink={0}>
          <IconButton
            size="sm"
            variant="ghost"
            icon={<LuCopy size={17} />}
            aria-label={`${t("copyCode")}: ${pass.code}`}
            title={t("copyCode")}
            onClick={() => sharing.copyCode(pass.code)}
          />
          <IconButton
            size="sm"
            variant="ghost"
            icon={<LuLink size={17} />}
            aria-label={`${t("copyLink")}: ${pass.code}`}
            title={t("copyLink")}
            onClick={() => sharing.copyLink(pass.code)}
          />
          {sharing.canShare ? (
            <IconButton
              size="sm"
              colorScheme="teal"
              icon={<LuShare2 size={17} />}
              aria-label={`${t("share")}: ${pass.code}`}
              title={t("share")}
              onClick={() => sharing.share(pass.code)}
            />
          ) : null}
        </HStack>
      ) : null}
    </GuestPassTicket>
  );
}

function PassList({ passes, t, isRtl, sharing }) {
  return (
    <Stack spacing={3}>
      {passes.status.passes.map((pass) => (
        <PassRow
          key={pass.code}
          pass={pass}
          state={guestPassState(pass, passes.sharedCodes)}
          t={t}
          isRtl={isRtl}
          sharing={sharing}
        />
      ))}
    </Stack>
  );
}

function ActivePassCard({ passes, lang, t }) {
  const { status } = passes;
  const copyText = useCopyText(t);
  const [copied, setCopied] = useState(false);
  const copiedTimerRef = useRef(null);
  const hasSecretKey = Boolean(storedSecretKey());

  useEffect(() => () => clearTimeout(copiedTimerRef.current), []);

  const handleCopySecretKey = async () => {
    const key = storedSecretKey();
    if (!key) return;
    const ok = await copyText(key, "secretKeyCopied", 4000);
    if (!ok) return;
    setCopied(true);
    clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Box
      borderRadius="28px"
      style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
      p={{ base: 5, md: 6 }}
      color="white"
      bg="teal.500"
    >
      <HStack spacing={2} fontSize="sm" fontWeight="bold">
        <LuGift size={17} aria-hidden="true" />
        <Text>{t("passActive")}</Text>
      </HStack>
      <Text
        mt={1.5}
        fontSize={{ base: "xl", sm: "2xl" }}
        fontWeight="black"
        lineHeight="1.2"
      >
        {t("daysLeft", { days: passDaysLeft(status) })}
      </Text>
      <Text mt={1.5} fontSize="sm" lineHeight="1.55">
        {t("passUntil", {
          date: formatPassDate(lang, status.freeAccessUntilMs),
        })}
        {PASS_CROSS_APP_ENABLED ? ` ${t("crossApp")}` : ""}
        {PASS_CROSS_APP_ENABLED && hasSecretKey ? (
          <>
            {" "}
            <Button
              type="button"
              variant="ghost"
              size="xs"
              display="inline-flex"
              alignItems="center"
              gap={1}
              verticalAlign="middle"
              h="auto"
              minH={0}
              minW={0}
              px={2}
              py="1px"
              fontSize="xs"
              fontWeight="semibold"
              lineHeight="1.35"
              color="white"
              sx={oneColor}
              bg="whiteAlpha.200"
              borderWidth="1px"
              borderColor="whiteAlpha.400"
              borderRadius="full"
              style={{ cornerShape: "round" }}
              _hover={{ bg: "whiteAlpha.300" }}
              _active={{ bg: "whiteAlpha.400", transform: "scale(0.97)" }}
              _focusVisible={{
                boxShadow: "0 0 0 2px rgba(255, 255, 255, 0.85)",
              }}
              onClick={handleCopySecretKey}
            >
              {copied ? (
                <LuCheck size={12} aria-hidden="true" />
              ) : (
                <LuKeyRound size={12} aria-hidden="true" />
              )}
              <span>{t("copySecretKey")}</span>
            </Button>
          </>
        ) : null}
      </Text>
    </Box>
  );
}

// Settings → Subscription: how long the running free pass lasts.
export function ActiveGuestPass({ appLanguage, passes }) {
  const { lang, t, isRtl } = useCopy(appLanguage, passes.status);
  if (!passes.verified) return null;
  return (
    <Box dir={isRtl ? "rtl" : "ltr"}>
      <ActivePassCard passes={passes} lang={lang} t={t} />
    </Box>
  );
}

// Settings → Subscription: the learner's own passes, folded so the
// membership stays in view right below.
export default function GuestPassesPanel({ appLanguage, passes }) {
  const { status } = passes;
  const { t, isRtl } = useCopy(appLanguage, status);
  const sharing = useGuestPassSharing({ t, onShared: passes.markShared });
  if (!status.passes?.length) return null;

  return (
    <Box dir={isRtl ? "rtl" : "ltr"}>
      <Accordion allowToggle>
        <AccordionItem border="none">
          <AccordionButton
            gap={3}
            px={4}
            py={3.5}
            textAlign="start"
            bg="var(--app-surface-muted)"
            borderWidth="1px"
            borderColor="var(--app-border)"
            borderRadius="24px"
            _hover={{ bg: "var(--app-surface-muted)" }}
            style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
          >
            <Box as={LuTicket} boxSize="22px" flexShrink={0} color="teal.500" aria-hidden="true" />
            <Box flex="1" minW={0}>
              <Text fontWeight="bold" lineHeight="1.3">
                {t("passesTitle")}
              </Text>
              <Text fontSize="xs" lineHeight="1.4" color="var(--app-text-secondary)">
                {t("earned", {
                  count: status.referralCreditsCount,
                  max: status.maxReferralCredits,
                })}
              </Text>
            </Box>
            <AccordionIcon color="var(--app-text-secondary)" />
          </AccordionButton>
          <AccordionPanel px={0} pt={4} pb={1}>
            <Box mb={3.5} _empty={{ display: "none" }}>
              <GuestPassSavedRow status={status} t={t} />
            </Box>
            {!status.savedDays &&
            canStillEarn(status) &&
            availablePasses(status).length > 0 ? (
              <Text mb={3.5} fontSize="sm" lineHeight="1.45" color="var(--app-text-secondary)">
                {t("rewardBody")}
              </Text>
            ) : null}
            <PassList passes={passes} t={t} isRtl={isRtl} sharing={sharing} />
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </Box>
  );
}

// "Have an invite code?", only for accounts that can still use one.
export function InviteCodeEntry({ appLanguage, passes }) {
  const { t } = useCopy(appLanguage, passes.status);
  const toast = useToast();
  if (!canRedeemInvite(passes.status)) return null;
  return (
    <InviteCodeForm
      t={t}
      onRedeem={passes.redeem}
      onRedeemed={() =>
        toast({
          title: t("redeemedTitle"),
          description: t("redeemedBody"),
          status: "success",
          duration: 8000,
          isClosable: true,
          position: "top",
        })
      }
    />
  );
}

// /subscribe: a second way back in, below the membership.
export function InvitePaywallOptions({ appLanguage, passes }) {
  const { status, sharedCodes } = passes;
  const { t } = useCopy(appLanguage, status);
  const sharing = useGuestPassSharing({ t, onShared: passes.markShared });
  const available = availablePasses(status);
  const next =
    available.find((pass) => !sharedCodes.includes(pass.code)) || available[0];

  return (
    <>
      {next && canStillEarn(status) ? (
        <Box
          bg="var(--app-surface-muted)"
          borderRadius="28px"
          style={{ cornerShape: APP_SQUIRCLE_SHAPE }}
          p={{ base: 4, md: 5 }}
        >
          <Heading size="sm">
            {t("paywallPassesTitle", { count: available.length })}
          </Heading>
          <Text
            mt={1.5}
            mb={4}
            fontSize="sm"
            lineHeight="1.45"
            color="var(--app-text-secondary)"
          >
            {t("paywallPassesBody")}
          </Text>
          <Button
            type="button"
            colorScheme="teal"
            w="100%"
            leftIcon={sharing.canShare ? <LuShare2 /> : <LuLink />}
            onClick={() =>
              sharing.canShare
                ? sharing.share(next.code)
                : sharing.copyLink(next.code)
            }
          >
            {t(sharing.canShare ? "sharePass" : "copyLink")}
          </Button>
        </Box>
      ) : null}
      <InviteCodeEntry appLanguage={appLanguage} passes={passes} />
    </>
  );
}
