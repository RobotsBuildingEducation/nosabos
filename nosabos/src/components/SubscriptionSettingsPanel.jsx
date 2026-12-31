import React, { useMemo, useState } from "react";
import {
  Alert,
    Box,
  Button,
  ButtonGroup,
  Center,
  Heading,
  Spinner,
  Stack,
  Text,
} from "@chakra-ui/react";
import { AlertIcon } from "../paperIcons/chakra";
import {
  DEFAULT_SUPPORT_LANGUAGE,
  normalizeSupportLanguage,
} from "../constants/languages";
import { SUBSCRIPTION_SETTINGS_COPY } from "./subscriptionSettingsCopy";
import {
  formatUsdEntitlement,
  getSubscriptionSettingsState,
  PATREON_MEMBERSHIP_URL,
  PATREON_PAYMENT_URL,
} from "./subscriptionSettingsModel";
import GuestPassesPanel, {
  ActiveGuestPass,
  InviteCodeEntry,
} from "./GuestPassesPanel";
import SubscriptionGate from "./SubscriptionGate";
import PatreonKeyReplacementGate from "./PatreonKeyReplacementGate";

export default function SubscriptionSettingsPanel({
  appLanguage = "en",
  statusPayload = {},
  isResolved = true,
  isBusy = false,
  actionError = "",
  patreonResult = "",
  onRefresh,
  onRetry,
  onReconnect,
  onDisconnect,
  onCheckout,
  onReplace,
  onCancelReplacement,
  invitePasses,
}) {
  const lang = normalizeSupportLanguage(appLanguage, DEFAULT_SUPPORT_LANGUAGE);
  const copy = SUBSCRIPTION_SETTINGS_COPY[lang] || SUBSCRIPTION_SETTINGS_COPY.en;
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false);
  const view = getSubscriptionSettingsState(statusPayload);
  const {
    subscription,
    linked,
    authorized,
    unavailable,
    status,
    entitledAmountCents,
    awaitingCheckout,
    replacementRequired,
  } = view;
  const statusText = useMemo(() => {
    if (unavailable || status === "unknown") return copy.unavailable;
    if (status === "active") return copy.active;
    if (status === "payment_issue") return copy.paymentIssue;
    if (status === "inactive" || status === "expired") return copy.inactive;
    return copy.notLinked;
  }, [copy, status, unavailable]);
  const checkedAt = Number(subscription?.lastVerifiedAtMs || 0);

  const activePass = invitePasses?.enabled ? (
    <ActiveGuestPass appLanguage={appLanguage} passes={invitePasses} />
  ) : null;
  const guestPasses = invitePasses?.enabled ? (
    <GuestPassesPanel appLanguage={appLanguage} passes={invitePasses} />
  ) : null;

  if (!isResolved) {
    return (
      <Center minH="280px" pb="max(24px, env(safe-area-inset-bottom))">
        <Spinner
          size="lg"
          thickness="4px"
          color="purple.300"
          aria-label={copy.refreshing}
        />
      </Center>
    );
  }

  if (
    !authorized &&
    (replacementRequired || patreonResult === "replace_required")
  ) {
    return (
      <Box pb="max(24px, env(safe-area-inset-bottom))">
        <PatreonKeyReplacementGate
          embedded
          appLanguage={appLanguage}
          onConfirm={onReplace}
          onCancel={onCancelReplacement}
          isChecking={isBusy}
          statusError={actionError}
        />
      </Box>
    );
  }

  if (!linked || awaitingCheckout) {
    const checkoutPending =
      awaitingCheckout ||
      ["checkout_required", "awaiting_subscription"].includes(patreonResult);
    return (
      <Stack spacing={6} pb="max(24px, env(safe-area-inset-bottom))">
        {!checkoutPending && activePass}
        {!checkoutPending && guestPasses}
        <SubscriptionGate
          embedded
          appLanguage={appLanguage}
          onPatreonConnect={onReconnect}
          isPatreonChecking={isBusy}
          isPatreonAvailable={statusPayload?.configured !== false}
          patreonResult={patreonResult}
          patreonStatusError={actionError || (unavailable ? "unavailable" : "")}
          onPatreonRefresh={onRefresh}
          onPatreonRetry={onRetry}
          onPatreonCheckout={onCheckout}
          isPatreonAwaiting={checkoutPending}
          inviteOptions={
            invitePasses?.enabled ? (
              <InviteCodeEntry
                appLanguage={appLanguage}
                passes={invitePasses}
              />
            ) : null
          }
        />
        {checkoutPending && activePass}
        {checkoutPending && guestPasses}
      </Stack>
    );
  }

  return (
    <Stack spacing={4} pb="max(56px, env(safe-area-inset-bottom))">
      {activePass}
      {guestPasses}
      <Box bg="gray.800" borderWidth="1px" borderColor="gray.700" borderRadius="24px" p={5}>
        <Heading size="sm">{copy.title}</Heading>
        <Text mt={2} color="gray.300">{statusText}</Text>
        {subscription?.stale && (
          <Alert status="warning" mt={4} borderRadius="16px" bg="orange.900">
            <AlertIcon />
            <Text fontSize="sm">{copy.stale}</Text>
          </Alert>
        )}
        {checkedAt > 0 && (
          <Text fontSize="xs" color="gray.400" mt={3}>
            {copy.lastChecked}: {new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(new Date(checkedAt))}
          </Text>
        )}
        {entitledAmountCents > 0 && (
          <Text fontSize="sm" color="gray.300" mt={3}>
            {copy.entitlement}: {formatUsdEntitlement(entitledAmountCents, lang)}
          </Text>
        )}
      </Box>

      <ButtonGroup flexWrap="wrap" gap={2}>
        {view.showConnect && (
          <Button colorScheme="teal" onClick={onReconnect} isDisabled={isBusy}>
            {copy.connect}
          </Button>
        )}
        {view.showReconnect && (
          <Button variant="outline" onClick={onReconnect} isDisabled={isBusy}>
            {copy.reconnect}
          </Button>
        )}
        {view.showManage && (
          <Button as="a" href={PATREON_MEMBERSHIP_URL} target="_blank" rel="noopener noreferrer" variant="outline">
            {copy.manage}
          </Button>
        )}
        {view.showPayment && (
          <Button as="a" href={PATREON_PAYMENT_URL} target="_blank" rel="noopener noreferrer" variant="outline">
            {copy.payment}
          </Button>
        )}
      </ButtonGroup>

      {view.showDisconnect && !confirmingDisconnect && (
        <Button alignSelf="flex-start" colorScheme="red" variant="ghost" onClick={() => setConfirmingDisconnect(true)}>
          {copy.disconnect}
        </Button>
      )}
      {linked && confirmingDisconnect && (
        <Alert status="warning" borderRadius="20px" bg="gray.800" alignItems="flex-start">
          <AlertIcon mt={1} />
          <Box flex="1">
            <Text fontWeight="bold">{copy.disconnectTitle}</Text>
            <Text fontSize="sm" mt={1} color="gray.300">{copy.disconnectBody}</Text>
            <ButtonGroup mt={4} size="sm">
              <Button variant="ghost" onClick={() => setConfirmingDisconnect(false)}>{copy.cancel}</Button>
              <Button colorScheme="red" onClick={onDisconnect} isLoading={isBusy} loadingText={copy.disconnecting}>{copy.confirm}</Button>
            </ButtonGroup>
          </Box>
        </Alert>
      )}
    </Stack>
  );
}
