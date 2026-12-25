import React from "react";
import { Button } from "@chakra-ui/react";
import { LuKeyRound, LuLayoutGrid } from "react-icons/lu";
import GuestPassInfoRow from "./GuestPassInfoRow";
import { storedSecretKey, useCopyText } from "./useGuestPassSharing";

// The free days open our other app too, with the same key.
export default function GuestPassAppsRow({ t }) {
  const copyText = useCopyText(t);
  return (
    <GuestPassInfoRow
      icon={LuLayoutGrid}
      color="#0284c7"
      title={t("bothAppsTitle")}
      body={t("bothAppsBody")}
    >
      {storedSecretKey() ? (
        <Button
          display="flex"
          mt={2.5}
          mb={1}
          mx="auto"
          size="sm"
          h="auto"
          minH={8}
          maxW="100%"
          py={1.5}
          whiteSpace="normal"
          variant="ghost"
          colorScheme="teal"
          leftIcon={<LuKeyRound size={15} aria-hidden="true" />}
          onClick={() => copyText(storedSecretKey(), "secretKeyCopied", 4000)}
        >
          {t("copySecretKey")}
        </Button>
      ) : null}
    </GuestPassInfoRow>
  );
}
