import React, { useMemo } from "react";
import { Box, Button, Stack, Text, VStack } from "@chakra-ui/react";
import { getLanguageDirection } from "../constants/languages";
import { PASS_CROSS_APP_ENABLED } from "../utils/invitePassConfig";
import { availablePasses, passDaysLeft } from "../utils/invitePassModel";
import GuestPassAppsRow from "./GuestPassAppsRow";
import GuestPassModal from "./GuestPassModal";
import GuestPassSavedRow from "./GuestPassSavedRow";
import GuestPassShareRow from "./GuestPassShareRow";
import { GuestPassFan } from "./GuestPassTicket";
import { formatPassDate, invitePassesCopy } from "./invitePassesCopy";
import useGuestPassSharing from "./useGuestPassSharing";

const TITLES = {
  starter: "rewardStarterTitle",
  activated: "rewardActivatedTitle",
  subscriber: "subscriberTitle",
};

export default function InviteRewardModal({
  isOpen,
  onContinue,
  isContinuing = false,
  kind = "starter",
  lang = "en",
  status,
  sharedCodes = [],
  onShared,
  petType = "ghost",
  showBothApps = PASS_CROSS_APP_ENABLED,
}) {
  const isGift = kind === "subscriber";
  const t = useMemo(
    () =>
      invitePassesCopy(lang, {
        ...status,
        // Days saved during a subscription can add up to more than a starter.
        starterDays: Math.max(status.starterDays, passDaysLeft(status)),
      }),
    [lang, status],
  );
  const sharing = useGuestPassSharing({ t, onShared });
  const available = availablePasses(status);
  // Empty places while the codes load, so the card does not jump.
  const codes = status.passes
    ? available.map((pass) => pass.code)
    : Array.from({ length: status.guestPasses }, () => "");
  // Someone whose subscription ended may have given some away already.
  const hasPasses = codes.length > 0;
  const passesHeading =
    codes.length < status.guestPasses
      ? t("paywallPassesTitle", { count: codes.length })
      : t("passesHeading");

  let subtitle = t("rewardBody");
  if (isGift) {
    subtitle = t(showBothApps ? "subscriberBodyBoth" : "subscriberBody");
  } else if (!hasPasses) {
    subtitle = t("passUntil", {
      date: formatPassDate(lang, status.freeAccessUntilMs),
    });
  }

  return (
    <GuestPassModal
      isOpen={isOpen}
      onClose={onContinue}
      lang={lang}
      title={t(TITLES[kind] || TITLES.starter)}
      subtitle={subtitle}
      footer={
        <VStack w="100%" spacing={1}>
          {hasPasses ? (
            <Text
              fontSize="xs"
              lineHeight="1.4"
              textAlign="center"
              color="var(--app-text-secondary)"
              sx={{ textWrap: "balance" }}
            >
              {t("passesNote")}
            </Text>
          ) : null}
          <Button variant="ghost" w="100%" onClick={onContinue} isLoading={isContinuing}>
            {t("continueLabel")}
          </Button>
        </VStack>
      }
      hero={<GuestPassFan petType={petType} />}
    >
      {/* Short screens show the passes first, so they are never out of sight. */}
      <Box
        _empty={{ display: "none" }}
        sx={{ "@media (max-height: 900px)": { order: 1 } }}
      >
        {isGift ? <GuestPassSavedRow status={status} t={t} /> : null}
        {kind === "starter" && showBothApps ? <GuestPassAppsRow t={t} /> : null}
      </Box>
      {hasPasses ? (
        <Text
          fontSize="sm"
          fontWeight="bold"
          lineHeight="1.3"
          textAlign="center"
          color="var(--app-text-secondary)"
        >
          {passesHeading}
        </Text>
      ) : null}
      <Stack spacing={2} _empty={{ display: "none" }}>
        {codes.map((code, index) => (
          <GuestPassShareRow
            key={code || index}
            code={code}
            isSent={sharedCodes.includes(code)}
            isRtl={getLanguageDirection(lang) === "rtl"}
            sharing={sharing}
            t={t}
          />
        ))}
      </Stack>
    </GuestPassModal>
  );
}
