import { useState } from "react";
import { INVITE_PASSES_ENABLED } from "../utils/invitePassConfig";
import { checkInviteCode } from "../utils/invitePassesApi";
import {
  readPendingInviteCode,
  savePendingInviteCode,
} from "../utils/pendingInviteCode";

// For friends who were given a code instead of a link. It is remembered just
// like a link's, and unlocks the same way once setup is done. Call this once per
// page and hand the result to every SignupInviteCode on it.
export default function useSignupInviteCode() {
  const [isHidden] = useState(
    () => !INVITE_PASSES_ENABLED || Boolean(readPendingInviteCode()),
  );
  const [isAdded, setIsAdded] = useState(false);
  return {
    isHidden,
    isAdded,
    onRedeem: async (code) => {
      await checkInviteCode(code);
      savePendingInviteCode(code);
    },
    onRedeemed: () => setIsAdded(true),
  };
}
