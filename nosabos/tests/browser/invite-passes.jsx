/* eslint-disable react-refresh/only-export-components -- Standalone browser fixture. */
// Every Guest Pass screen with made-up data: no account, network or real codes.
// /tests/browser/invite-passes.html?view=welcome&lang=es&theme=dark
import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { ChakraProvider, Box, Button, Center } from "@chakra-ui/react";
import { MemoryRouter } from "react-router-dom";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import "../../src/index.css";
import InviteRewardModal from "../../src/components/InviteRewardModal";
import InviteWelcomeCard from "../../src/components/InviteWelcomeCard";
import SubscriptionGate from "../../src/components/SubscriptionGate";
import SubscriptionSettingsPanel from "../../src/components/SubscriptionSettingsPanel";
import { InvitePaywallOptions } from "../../src/components/GuestPassesPanel";
import { InvitePassError } from "../../src/utils/invitePassesApi";
import { emptyPassStatus, isPassActive } from "../../src/utils/invitePassModel";

const query = new URLSearchParams(window.location.search);
const view = query.get("view") || "welcome";
const lang = query.get("lang") || "en";
useThemeStore.getState().syncThemeMode(query.get("theme") || "light");
// Phones have a share sheet; the desktop fixture browser does not.
if (query.has("share")) {
  Object.defineProperty(navigator, "share", { value: async () => {}, configurable: true });
}

const DAY = 24 * 60 * 60 * 1000;
const base = { ...emptyPassStatus(), fromServer: true };
const active = {
  ...base,
  starterClaimed: true,
  freeAccessUntilMs: Date.now() + 15 * DAY - 1000,
  referralCreditsCount: 1,
};
const code = (value, status, extra) => ({ code: value, status, ...extra });
const fresh = [
  code("PIY-7K9D-2M4X", "active"),
  code("PIY-HWNM-8Q3R", "active"),
  code("PIY-QQWW-MM44", "active"),
];
const mixed = [
  code("PIY-7K9D-2M4X", "credited"),
  code("PIY-HWNM-8Q3R", "redeemed"),
  code("PIY-QQWW-MM44", "active"),
  code("PIY-3RTY-9KLM", "active"),
  code("PIY-XX22-YY33", "expired"),
];

const STATUS = {
  welcome: { ...base, freeAccessUntilMs: Date.now() + base.inviteDays * DAY },
  starter: { ...active, passes: fresh },
  activated: { ...active, passes: fresh },
  loading: active,
  subscriber: { ...base, savedDays: 15, passes: fresh },
  // A subscription that ended after one friend's bonus.
  lapsed: { ...active, freeAccessUntilMs: Date.now() + 30 * DAY - 1000, passes: mixed },
  settings: { ...active, passes: mixed },
  subscriberSettings: { ...base, savedDays: 30, referralCreditsCount: 1, passes: mixed },
  paywall: { ...active, freeAccessUntilMs: 0, passes: fresh },
  paywallCode: base,
};

function Harness() {
  const [isOpen, setIsOpen] = useState(true);
  const [sharedCodes, setSharedCodes] = useState(["PIY-3RTY-9KLM"]);
  const status = STATUS[view];
  const passes = useMemo(
    () => ({
      enabled: true,
      status,
      sharedCodes,
      checkedAtMs: Date.now(),
      verified: isPassActive(status),
      markShared: (value) => setSharedCodes((codes) => [...codes, value]),
      redeem: async (value) => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        if (value !== "PIY-7K9D-2M4X") throw new InvitePassError("code_used", 409);
      },
    }),
    [sharedCodes, status],
  );
  const close = () => setIsOpen(false);

  if (!isOpen) {
    return (
      <Center minH="100dvh">
        <Button onClick={() => setIsOpen(true)}>Reopen invite card</Button>
      </Center>
    );
  }
  if (view === "welcome") {
    return (
      <InviteWelcomeCard
        isOpen={isOpen}
        onClose={close}
        lang={lang}
        status={status}
        petType={query.get("pet") || undefined}
        showBothApps={!query.has("oneApp")}
      />
    );
  }
  if (["starter", "activated", "subscriber", "lapsed", "loading"].includes(view)) {
    return (
      <InviteRewardModal
        isOpen={isOpen}
        onContinue={close}
        kind={view === "lapsed" ? "starter" : view}
        lang={lang}
        status={status}
        sharedCodes={sharedCodes}
        onShared={passes.markShared}
        petType={query.get("pet") || "axolotl"}
        showBothApps={!query.has("oneApp")}
      />
    );
  }
  if (["settings", "subscriberSettings"].includes(view)) {
    const isMember = view === "subscriberSettings";
    return (
      <Box maxW="600px" mx="auto" p={4}>
        <SubscriptionSettingsPanel
          appLanguage={lang}
          invitePasses={passes}
          statusPayload={{
            configured: true,
            authorized: isMember,
            linked: isMember,
            subscription: isMember ? { status: "active" } : null,
          }}
        />
      </Box>
    );
  }
  return (
    <SubscriptionGate
      appLanguage={lang}
      inviteOptions={<InvitePaywallOptions appLanguage={lang} passes={passes} />}
    />
  );
}

createRoot(document.getElementById("root")).render(
  <ChakraProvider theme={theme}>
    <MemoryRouter>
      <Harness />
    </MemoryRouter>
  </ChakraProvider>,
);
