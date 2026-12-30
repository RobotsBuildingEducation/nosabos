export const BITCOIN_RECIPIENTS = [
  {
    npub: "npub1auhch9697q3jxjjtj7jq3glqtl2eyf7quu357ppja2fr5fvvhlxsqla9n5",
    label: "Robots Building Education",
    identityUrl: "https://github.com/robotsBuildingEducation",
  },
  {
    npub: "npub1nfs0vz2pnwdmdu4rw06v9xw82vr7zvvuclez9wvw2dqml0wuff6sddkngx",
    label: "Girls On Campus",
    identityUrl: "https://girlsoncampus.org",
  },
];

// The name to count a recipient under. No choice yet sends to the first one.
export function bitcoinRecipientName(npub) {
  if (!npub) return BITCOIN_RECIPIENTS[0].label;
  return BITCOIN_RECIPIENTS.find((one) => one.npub === npub)?.label || "Other";
}
