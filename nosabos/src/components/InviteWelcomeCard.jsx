import React, { useMemo } from "react";
import { Button } from "@chakra-ui/react";
import { LuHeart, LuTicket } from "react-icons/lu";
import { submitActionSound } from "../constants/sounds";
import useSoundSettings from "../hooks/useSoundSettings";
import { PASS_CROSS_APP_ENABLED } from "../utils/invitePassConfig";
import GuestPassAppsRow from "./GuestPassAppsRow";
import GuestPassInfoRow from "./GuestPassInfoRow";
import GuestPassModal from "./GuestPassModal";
import { GuestPassFan } from "./GuestPassTicket";
import { formatPassDate, invitePassesCopy } from "./invitePassesCopy";

// What a friend's gift leads to.
const ROWS = [
  { key: "invitedFriend", icon: LuHeart, color: "#f59e0b" },
  { key: "invitedPasses", icon: LuTicket, color: "#a855f7" },
];

// The first thing an invited friend sees after onboarding.
export default function InviteWelcomeCard({
  isOpen,
  onClose,
  lang,
  status,
  petType,
  showBothApps = PASS_CROSS_APP_ENABLED,
}) {
  const t = useMemo(() => invitePassesCopy(lang, status), [lang, status]);
  const playSound = useSoundSettings((s) => s.playSound);
  return (
    <GuestPassModal
      isOpen={isOpen}
      onClose={onClose}
      lang={lang}
      title={t("welcomeTitle")}
      subtitle={t("passUntil", {
        date: formatPassDate(lang, status.freeAccessUntilMs),
      })}
      footer={
        <Button
          colorScheme="teal"
          size="lg"
          w="100%"
          onClick={() => {
            void playSound(submitActionSound);
            onClose();
          }}
        >
          {t("thanksLabel")}
        </Button>
      }
      hero={<GuestPassFan petType={petType} />}
    >
      {ROWS.map(({ key, icon, color }) => (
        <GuestPassInfoRow
          key={key}
          icon={icon}
          color={color}
          title={t(`${key}Title`)}
          body={t(`${key}Body`)}
        />
      ))}
      {showBothApps ? <GuestPassAppsRow t={t} /> : null}
    </GuestPassModal>
  );
}
