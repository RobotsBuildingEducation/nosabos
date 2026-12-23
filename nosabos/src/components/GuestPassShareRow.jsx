import React from "react";
import { Box, Button, Spinner, Text } from "@chakra-ui/react";
import { LuCopy, LuSend, LuTicket } from "react-icons/lu";
import GuestPassTicket from "./GuestPassTicket";

// One Guest Pass on the reward card, with its own code and share button. The
// stub changes once it is sent, so the next friend gets a different one.
export default function GuestPassShareRow({
  code,
  isSent = false,
  isRtl = false,
  sharing,
  t,
}) {
  const send = sharing.canShare ? sharing.share : sharing.copyLink;
  const sendLabel = t(sharing.canShare ? "share" : "copyLink");
  return (
    <GuestPassTicket
      isCompact
      icon={isSent ? LuSend : LuTicket}
      color={isSent ? "#a855f7" : "teal.500"}
      isRtl={isRtl}
    >
      {code ? (
        <>
          <Box flex="1" minW={0}>
            <Text
              dir="ltr"
              textAlign={isRtl ? "right" : "left"}
              fontFamily="mono"
              fontSize={{ base: "13px", sm: "sm" }}
              fontWeight="bold"
              lineHeight="1.3"
              whiteSpace="nowrap"
            >
              {code}
            </Text>
            <Button
              variant="unstyled"
              display="inline-flex"
              alignItems="center"
              h="auto"
              minW={0}
              py={0.5}
              boxShadow="none"
              _hover={{ boxShadow: "none", textDecoration: "underline" }}
              _active={{ boxShadow: "none" }}
              fontSize="xs"
              fontWeight="medium"
              lineHeight="1.3"
              color="var(--app-text-secondary)"
              leftIcon={<LuCopy size={12} />}
              iconSpacing={1}
              aria-label={`${t("copyCode")}: ${code}`}
              onClick={() => sharing.copyCode(code)}
            >
              {t("copyCode")}
            </Button>
          </Box>
          <Button
            size="sm"
            colorScheme="teal"
            variant={isSent ? "outline" : "solid"}
            flexShrink={0}
            px={2.5}
            fontSize="xs"
            aria-label={`${sendLabel}: ${code}`}
            onClick={() => send(code)}
          >
            {sendLabel}
          </Button>
        </>
      ) : (
        <Spinner mx="auto" size="sm" color="teal.400" />
      )}
    </GuestPassTicket>
  );
}
