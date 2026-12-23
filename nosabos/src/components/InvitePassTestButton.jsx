import React, { Suspense, lazy, useState } from "react";
import { Button, HStack, useToast } from "@chakra-ui/react";
import { LuCheck, LuCheckCheck, LuRotateCcw, LuTicket, LuZap } from "react-icons/lu";
import { finishPlateTasks } from "../utils/devPlateTasks";
import { activateInvite, claimStarterPass } from "../utils/invitePassesApi";
import { canRedeemInvite, emptyPassStatus } from "../utils/invitePassModel";
import { awardXp } from "../utils/utils";
import { formatPassDate } from "./invitePassesCopy";
import InviteWelcomeCard from "./InviteWelcomeCard";

const InviteRewardModal = lazy(() => import("./InviteRewardModal"));

// Development only. Each tap shows the next invite screen. With the local
// functions running it first gives this account real local passes, so a copied
// link works in another browser window; otherwise the codes are samples.
const SCREENS = [
  "starter", // no invite, first task done
  "welcome", // invited friend, onboarding done
  "activated", // invited friend, first task done
  "subscriber", // a member's gift
];

const SAMPLE = emptyPassStatus();
const SAMPLE_STATUS = {
  ...SAMPLE,
  freeAccessUntilMs: Date.now() + SAMPLE.inviteDays * 24 * 60 * 60 * 1000,
  passes: ["PIY-TEST-AAAA", "PIY-TEST-BBBB", "PIY-TEST-CCCC"].map((code) => ({
    code,
    status: "active",
  })),
};

// Enough to pass the free limit in one tap.
const TEST_XP = 350;

// What should happen past the free limit, so the result is easy to judge.
const EXPECTED = {
  always: {
    status: "warning",
    description:
      "This account is always unlocked, so it cannot test this. Use a new account.",
  },
  patreon: {
    status: "warning",
    description:
      "This account is a member, so it cannot test this. Use a new account.",
  },
  pass: {
    status: "success",
    description: (until) =>
      `Guest Pass active until ${until}: the app should stay open.`,
  },
  none: {
    status: "info",
    description: "No Guest Pass: the subscribe page should show.",
  },
};

export default function InvitePassTestButton({
  lang,
  npub,
  passes,
  petType,
  targetLang,
  accessKind = "none",
  courses = [],
  onResetTasks,
}) {
  const [opened, setOpened] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isAwarding, setIsAwarding] = useState(false);
  const [taskAction, setTaskAction] = useState("");
  const unfinished = courses.filter((course) => !course.done);
  const toast = useToast();
  const { status } = passes;
  const isReal = Boolean(status.passes?.length);
  const screen = opened ? SCREENS[(opened - 1) % SCREENS.length] : null;
  const passStatus = isReal ? status : SAMPLE_STATUS;
  const shown =
    screen === "subscriber"
      ? { ...passStatus, savedDays: passStatus.starterDays }
      : passStatus;
  const close = () => setIsOpen(false);

  const getRealPasses = async () => {
    if (isReal) return true;
    if (!passes.enabled) return false;
    try {
      if (canRedeemInvite(status)) await claimStarterPass(npub);
      else if (status.activationPending) await activateInvite(npub);
      return await passes.refresh({ signed: true });
    } catch {
      return false;
    }
  };

  const addXp = async () => {
    setIsAwarding(true);
    const { status: tone, description } = EXPECTED[accessKind];
    try {
      await awardXp(npub, TEST_XP, targetLang);
      toast({
        title: `+${TEST_XP} XP added`,
        description:
          typeof description === "function"
            ? description(formatPassDate("en", status.freeAccessUntilMs))
            : description,
        status: tone,
        position: "top",
        duration: 9000,
        isClosable: true,
      });
    } catch {
      toast({
        title: "XP was not added. Try again.",
        status: "error",
        position: "top",
      });
    }
    setIsAwarding(false);
  };

  // Runs the same celebrations, bonus and passes as finishing for real.
  const runTasks = async (action, run) => {
    setTaskAction(action);
    try {
      await run();
    } catch {
      toast({
        title: "The tasks were not updated. Try again.",
        status: "error",
        position: "top",
      });
    }
    setTaskAction("");
  };
  const finish = (action, tasks) =>
    runTasks(action, () => finishPlateTasks(npub, targetLang, tasks));

  const open = async () => {
    setIsPreparing(true);
    const hasRealPasses = await getRealPasses();
    setIsPreparing(false);
    if (!hasRealPasses && !toast.isActive("invite-sample")) {
      toast({
        id: "invite-sample",
        title: "Sample codes only: these links will not work.",
        description: "Start the local functions emulator to get real ones.",
        status: "warning",
        position: "top",
      });
    }
    setOpened((count) => count + 1);
    setIsOpen(true);
  };

  return (
    <>
      <HStack spacing={2} justify="flex-end" flexWrap="wrap">
        <Button
          size="sm"
          variant="outline"
          leftIcon={<LuTicket />}
          isLoading={isPreparing}
          loadingText="Test invite cards"
          onClick={open}
        >
          Test invite cards
        </Button>
        <Button
          size="sm"
          variant="outline"
          leftIcon={<LuZap />}
          isLoading={isAwarding}
          loadingText={`+${TEST_XP} XP`}
          onClick={addXp}
        >
          +{TEST_XP} XP
        </Button>
        {unfinished.length ? (
          <>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<LuCheck />}
              isLoading={taskAction === "one"}
              isDisabled={Boolean(taskAction)}
              loadingText="Finish 1 task"
              onClick={() => finish("one", unfinished.slice(0, 1))}
            >
              Finish 1 task
            </Button>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<LuCheckCheck />}
              isLoading={taskAction === "all"}
              isDisabled={Boolean(taskAction)}
              loadingText="Finish all"
              onClick={() => finish("all", unfinished)}
            >
              Finish all
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            variant="outline"
            leftIcon={<LuRotateCcw />}
            isLoading={taskAction === "reset"}
            loadingText="Reset tasks"
            onClick={() => runTasks("reset", onResetTasks)}
          >
            Reset tasks
          </Button>
        )}
      </HStack>
      {screen === "welcome" ? (
        <InviteWelcomeCard
          key={opened}
          isOpen={isOpen}
          onClose={close}
          lang={lang}
          status={shown}
          petType={petType}
          showBothApps
        />
      ) : null}
      {screen && screen !== "welcome" ? (
        <Suspense fallback={null}>
          <InviteRewardModal
            key={opened}
            isOpen={isOpen}
            onContinue={close}
            kind={screen}
            lang={lang}
            status={shown}
            sharedCodes={passes.sharedCodes}
            onShared={isReal ? passes.markShared : undefined}
            petType={petType}
            showBothApps
          />
        </Suspense>
      ) : null}
    </>
  );
}
