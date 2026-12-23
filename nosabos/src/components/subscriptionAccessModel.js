export function resolveSubscriptionAccess({
  patreonVerified = false,
  passcodeVerified = false,
  passVerified = false,
} = {}) {
  const authorized = Boolean(patreonVerified || passVerified);

  return {
    authorized,
    accessKind: patreonVerified ? "patreon" : passVerified ? "pass" : "none",
    requiresPatreonMigration: Boolean(passcodeVerified) && !authorized,
  };
}
