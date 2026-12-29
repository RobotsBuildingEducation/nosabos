import React, { useMemo } from "react";
import { Center, HStack, Text } from "@chakra-ui/react";
import { LuCheck } from "../paperIcons/shared";
import { emptyPassStatus } from "../utils/invitePassModel";
import InviteCodeForm from "./InviteCodeForm";
import { invitePassesCopy } from "./invitePassesCopy";

// `invite` comes from useSignupInviteCode, so a code added in one form shows as
// added in the others.
export default function SignupInviteCode({ invite, lang }) {
  const t = useMemo(() => invitePassesCopy(lang, emptyPassStatus()), [lang]);
  if (invite.isHidden) return null;
  if (invite.isAdded) {
    return (
      <HStack
        role="status"
        justify="center"
        w="100%"
        minH="48px"
        px={3}
        py={2}
        spacing={2}
        border="2px solid"
        borderColor="green.500"
        borderRadius="16px"
        bg="color-mix(in srgb, #2fbf71 22%, var(--app-surface-elevated))"
        color="var(--app-text-primary)"
      >
        <Center
          className="corner-round"
          flexShrink={0}
          boxSize="24px"
          borderRadius="full"
          bg="#1b7f4d"
          color="white"
        >
          <LuCheck size={16} strokeWidth={3.5} aria-hidden="true" />
        </Center>
        <Text fontSize="15px" fontWeight="bold">{t("codeAdded")}</Text>
      </HStack>
    );
  }
  return (
    <InviteCodeForm
      t={t}
      submitLabel={t("codeAdd")}
      onRedeem={invite.onRedeem}
      onRedeemed={invite.onRedeemed}
    />
  );
}
