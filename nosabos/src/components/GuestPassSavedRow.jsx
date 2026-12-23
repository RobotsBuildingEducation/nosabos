import React from "react";
import { LuGift } from "react-icons/lu";
import { canStillEarn } from "../utils/invitePassModel";
import GuestPassInfoRow from "./GuestPassInfoRow";

// A subscriber's own free days, waiting until their subscription ends.
export default function GuestPassSavedRow({ status, t }) {
  if (!status.savedDays) return null;
  return (
    <GuestPassInfoRow
      icon={LuGift}
      color="#2f9e5b"
      title={t("savedTitle", { days: status.savedDays })}
      body={
        canStillEarn(status)
          ? `${t("savedWhen")} ${t("savedMore")}`
          : t("savedWhen")
      }
    />
  );
}
