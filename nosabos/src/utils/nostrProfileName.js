const PROFILE_READ_TIMEOUT_MS = 8000;
const DEFAULT_ABOUT = "A student onboarded with Robots Building Education";

const readProfile = (event) => {
  try {
    const profile = JSON.parse(event?.content || "{}");
    return profile && typeof profile === "object" ? profile : {};
  } catch {
    return {};
  }
};

// Publishes a new Nostr name. A profile event replaces the whole profile, so the
// picture, bio and other details already there are read first and kept. Nothing
// is published when they can't be read.
export async function publishNostrName(
  name,
  { connectToNostr, postNostrContent, timeoutMs = PROFILE_READ_TIMEOUT_MS },
) {
  const connection = await connectToNostr();
  if (!connection) return false;
  const { ndkInstance, hexNpub } = connection;

  let timer;
  const timedOut = Symbol("timed out");
  const event = await Promise.race([
    ndkInstance.fetchEvent({ kinds: [0], authors: [hexNpub] }),
    new Promise((resolve) => {
      timer = setTimeout(() => resolve(timedOut), timeoutMs);
    }),
  ]).finally(() => clearTimeout(timer));
  if (event === timedOut) return false;

  const existing = readProfile(event);
  const profile = { about: DEFAULT_ABOUT, ...existing, name };
  // Many Nostr apps show this one when a profile has it.
  if (existing.display_name) profile.display_name = name;
  await postNostrContent(JSON.stringify(profile), 0);
  return true;
}
