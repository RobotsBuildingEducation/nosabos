import { useState, useEffect, useCallback } from "react";

import { Buffer } from "buffer";
import { bech32 } from "bech32";

const DEFAULT_NOSTR_RELAYS = [
  "wss://relay.ditto.pub",
  "wss://relay.primal.net",
  "wss://nos.lol",
];

let ndkRuntimePromise = null;
let sharedNdk = null;
let ndkConnectPromise = null;

function loadNdkRuntime() {
  if (!ndkRuntimePromise) {
    ndkRuntimePromise = import("@nostr-dev-kit/ndk")
      .then((mod) => {
        const NDK = mod.default;
        if (!sharedNdk) {
          sharedNdk = new NDK({
            explicitRelayUrls: DEFAULT_NOSTR_RELAYS,
          });
        }
        return {
          ndk: sharedNdk,
          NDK,
          NDKPrivateKeySigner: mod.NDKPrivateKeySigner,
          NDKNip07Signer: mod.NDKNip07Signer,
          NDKKind: mod.NDKKind,
          NDKEvent: mod.NDKEvent,
        };
      })
      .catch((err) => {
        ndkRuntimePromise = null;
        throw err;
      });
  }
  return ndkRuntimePromise;
}

// Without a limit, NDK waits for EVERY relay to connect, so one relay that
// never answers (relay.primal.net, 2026-12-09) left every post, including
// saving a profile name, waiting forever. After this long it goes ahead with
// the relays that answered; the others keep connecting in the background.
const NDK_CONNECT_TIMEOUT_MS = 3000;
export const NDK_EOSE_TIMEOUT_MS = 3000;

export const waitForSubscriptionEose = (
  subscription,
  timeoutMs = NDK_EOSE_TIMEOUT_MS,
) =>
  new Promise((resolve) => {
    let settled = false;
    const finish = (timedOut = false) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (timedOut) {
        try {
          subscription?.stop?.();
        } catch {}
      }
      resolve();
    };
    const timer = setTimeout(() => finish(true), timeoutMs);
    subscription.on("eose", () => finish(false));
  });

const ensureNdkConnected = async () => {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new Error("Offline");
  }
  const runtime = await loadNdkRuntime();
  if (!ndkConnectPromise) {
    ndkConnectPromise = runtime.ndk.connect(NDK_CONNECT_TIMEOUT_MS).catch((err) => {
      ndkConnectPromise = null;
      throw err;
    });
  }
  await ndkConnectPromise;
  return runtime;
};

export const useDecentralizedIdentity = (initialNpub, initialNsec) => {
  const [isConnected, setIsConnected] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [nostrPubKey, setNostrPubKey] = useState(initialNpub || "");
  const [nostrPrivKey, setNostrPrivKey] = useState(initialNsec || "");

  useEffect(() => {
    // Hydrate local identity keys immediately without eagerly downloading NDK
    // or opening 3 relay WebSockets on cold boot. NDK connects on demand when
    // an actual Nostr read/write/sign operation is invoked.
    const storedNpub = localStorage.getItem("local_npub");
    const storedNsec = localStorage.getItem("local_nsec");

    if (storedNpub) {
      setNostrPubKey(storedNpub);
    }

    if (storedNsec && storedNsec !== "nip07") {
      setNostrPrivKey(storedNsec);
    }
  }, []);

  const generateNostrKeys = async (userDisplayName = null) => {
    console.log("[GENERATE_KEYS] Generating NEW nostr keys...");
    const { NDKPrivateKeySigner } = await loadNdkRuntime();
    const privateKeySigner = NDKPrivateKeySigner.generate();

    const privateKey = privateKeySigner.privateKey;
    const user = await privateKeySigner.user();

    const publicKey = user.npub;
    console.log("[GENERATE_KEYS] Generated new npub:", publicKey);

    const encodedNsec = bech32.encode(
      "nsec",
      bech32.toWords(Buffer.from(privateKey, "hex")),
    );
    setNostrPrivKey(encodedNsec);
    setNostrPubKey(publicKey);

    if (!localStorage.getItem("local_nsec")) {
      //Creating profile... 2/4
      // setLoadingMessage("createAccount.isCreatingProfile");

      postNostrContent(
        JSON.stringify({
          name: userDisplayName,
          about: "A student onboarded with Robots Building Education",
          // profilePictureUrl:
          //   "https://image.nostr.build/c8d21fe8773d7c5ddf3d6ef73ffe76dbeeec881c131bfb59927ce0b8b71a5607.png",
          // // "https://primal.b-cdn.net/media-cache?s=o&a=1&u=https%3A%2F%2Fm.primal.net%2FKBLq.png",
        }),
        0,
        publicKey,
        encodedNsec,
      );

      // setLoadingMessage("createAccount.isCreatingProfilePicture");
      // //Creating profile picture... 3/4
      // setProfilePicture(
      //   "https://primal.b-cdn.net/media-cache?s=o&a=1&u=https%3A%2F%2Fm.primal.net%2FKBLq.png",
      //   publicKey,
      //   encodedNsec
      // );

      // if (
      //   window.location.hostname !== "localhost" &&
      //   window.location.hostname !== "127.0.0.1"
      // ) {

      // setLoadingMessage("createAccount.isCreatingIntroPost");
      //Creating introduction post... 4/4
      // if (window.location.hostname !== "localhost") {
      postNostrContent(
        "gm nostr! I've joined #LearnWithNostr from Tiktok by creating an account with https://robotsbuildingeducation.com so I can learn how to code with AI.",
        1,
        publicKey,
        encodedNsec,
      );
      // }
      // await followUserOnNostr(
      //   "npub14vskcp90k6gwp6sxjs2jwwqpcmahg6wz3h5vzq0yn6crrsq0utts52axlt",
      //   publicKey,
      //   encodedNsec
      // );
    }
    console.log("encodednsec", encodedNsec);
    localStorage.setItem("local_nsec", encodedNsec);
    localStorage.setItem("local_npub", publicKey);
    localStorage.setItem("uniqueId", publicKey);
    try {
      sessionStorage.setItem("new_registration_npub", publicKey);
    } catch {}

    return { npub: publicKey, nsec: encodedNsec };
  };

  const connectToNostr = useCallback(
    async (npubRef = null, nsecRef = null) => {
      const defaultNpub =
        "npub1mgt5c7qh6dm9rg57mrp89rqtzn64958nj5w9g2d2h9dng27hmp0sww7u2v";

      const storedNsec = localStorage.getItem("local_nsec");
      const isNip07 = localStorage.getItem("nip07_signer") === "true";

      const nsec =
        nsecRef ||
        (storedNsec !== "nip07" ? storedNsec : null) ||
        nostrPrivKey ||
        null;
      const npub =
        npubRef ||
        localStorage.getItem("local_npub") ||
        nostrPubKey ||
        defaultNpub;

      try {
        // Decode the npub from Bech32
        const { words: npubWords } = bech32.decode(npub);
        const hexNpub = Buffer.from(bech32.fromWords(npubWords)).toString(
          "hex",
        );

        // Reuse the shared NDK instance instead of creating a new WebSocket pool per call
        const {
          ndk: ndkInstance,
          NDKPrivateKeySigner,
          NDKNip07Signer,
        } = await ensureNdkConnected();

        setIsConnected(true);

        // Handle NIP-07 mode - use extension signer
        if (isNip07 && typeof window !== "undefined" && window.nostr) {
          const signer = new NDKNip07Signer();
          await signer.blockUntilReady();
          return { ndkInstance, hexNpub, signer };
        }

        // Handle private key mode
        if (nsec && nsec.startsWith("nsec")) {
          const { words: nsecWords } = bech32.decode(nsec);
          const hexNsec = Buffer.from(bech32.fromWords(nsecWords)).toString(
            "hex",
          );
          return {
            ndkInstance,
            hexNpub,
            signer: new NDKPrivateKeySigner(hexNsec),
          };
        }

        // No signer available, return without one (read-only mode)
        return { ndkInstance, hexNpub, signer: null };
      } catch (err) {
        console.error("Error connecting to Nostr:", err);
        setErrorMessage(err.message);
        return null;
      }
    },
    [nostrPrivKey, nostrPubKey],
  );

  const auth = async (nsec) => {
    try {
      console.log(
        "[AUTH] Starting auth with nsec:",
        nsec?.substring(0, 20) + "...",
      );

      const { ndk, NDKPrivateKeySigner } = await loadNdkRuntime();

      // Decode nsec to hex
      const { words: nsecWords } = bech32.decode(nsec);
      const hexNsec = Buffer.from(bech32.fromWords(nsecWords)).toString("hex");
      console.log("[AUTH] Decoded hex length:", hexNsec.length);

      const signer = new NDKPrivateKeySigner(hexNsec);
      await signer.blockUntilReady();
      ndk.signer = signer;

      const user = await signer.user();
      console.log("[AUTH] Derived npub:", user.npub);
      ndk.activeUser = user; // Add this line

      setNostrPubKey(user.npub);
      setNostrPrivKey(nsec);
      localStorage.setItem("local_npub", user.npub);
      console.log("[AUTH] Stored local_npub:", user.npub);
      localStorage.setItem("local_nsec", nsec);
      console.log("[AUTH] Stored local_nsec:", nsec?.substring(0, 20) + "...");
      localStorage.removeItem("nip07_signer");
      setErrorMessage(null);

      return { user, signer };
    } catch (error) {
      console.error("[AUTH] Error logging in with keys:", error);
      setErrorMessage(error.message);
      return null;
    }
  };

  const isNip07Available = () => {
    return typeof window !== "undefined" && window.nostr;
  };

  const isNip07Mode = () => {
    return (
      typeof window !== "undefined" &&
      localStorage.getItem("nip07_signer") === "true"
    );
  };

  // Helper to ensure the signer is ready (initializes NIP-07 signer if needed)
  const ensureSigner = async () => {
    const { ndk, NDKPrivateKeySigner, NDKNip07Signer } = await loadNdkRuntime();
    if (ndk.signer) return ndk.signer;

    if (isNip07Mode() && isNip07Available()) {
      const signer = new NDKNip07Signer();
      await signer.blockUntilReady();
      ndk.signer = signer;
      return signer;
    }

    // Try to use stored nsec if available
    const storedNsec = localStorage.getItem("local_nsec");
    if (storedNsec && storedNsec !== "nip07" && storedNsec.startsWith("nsec")) {
      try {
        const { words: nsecWords } = bech32.decode(storedNsec);
        const hexNsec = Buffer.from(bech32.fromWords(nsecWords)).toString(
          "hex",
        );
        const signer = new NDKPrivateKeySigner(hexNsec);
        await signer.blockUntilReady();
        ndk.signer = signer;
        return signer;
      } catch (err) {
        console.error("Failed to initialize signer from stored nsec:", err);
      }
    }

    return null;
  };

  const authWithExtension = async () => {
    try {
      if (!isNip07Available()) {
        throw new Error(
          "No Nostr extension found. Please install a NIP-07 compatible extension like nos2x or Alby.",
        );
      }

      const { ndk, NDKNip07Signer } = await loadNdkRuntime();
      const signer = new NDKNip07Signer();
      await signer.blockUntilReady();
      ndk.signer = signer;

      const user = await signer.user();
      ndk.activeUser = user; // Add this
      const npub = user.npub;

      setNostrPubKey(npub);
      setNostrPrivKey(""); // No private key with NIP-07
      localStorage.setItem("local_npub", npub);
      localStorage.setItem("local_nsec", "nip07"); // Marker to indicate NIP-07 mode
      localStorage.setItem("nip07_signer", "true");
      localStorage.setItem("uniqueId", npub);
      setErrorMessage(null);

      return { user, signer };
    } catch (error) {
      console.error("Error logging in with NIP-07 extension:", error);
      setErrorMessage(error.message);
      return null;
    }
  };

  const postNostrContent = async (
    content,
    kind = 1,
    npubRef = null,
    nsecRef = null,
    tags = [],
  ) => {
    try {
      const { ndk, NDKEvent } = await ensureNdkConnected();
      setIsConnected(true);

      // If a nsecRef is provided and it's a valid nsec, login with it
      if (nsecRef && nsecRef.startsWith("nsec")) {
        const loginResult = await auth(nsecRef);
        if (!loginResult) return;
      }

      // Ensure we have a signer (will initialize NIP-07 or nsec signer if needed)
      const signer = await ensureSigner();
      if (!signer) {
        setErrorMessage("No signer available. Please login first.");
        return;
      }

      // If npubRef is provided, we can decode it to hex if needed.
      // But it's generally not required since NDKEvent uses ndk.signer to determine the pubkey.
      const event = new NDKEvent(ndk, {
        kind,
        tags: Array.isArray(tags) ? tags : [],
        content: content,
        created_at: Math.floor(Date.now() / 1000),
      });

      await event.sign(ndk.signer);
      const relays = await event.publish();

      if (relays.size > 0) {
        console.log("Posted successfully to relays:", Array.from(relays));
      } else {
        console.warn("No relay acknowledged the event.");
      }
    } catch (error) {
      console.error("Error posting content:", error);
      setErrorMessage(error.message);
    }
  };

  const getHexNPub = (npub) => {
    // Decode the npub from Bech32
    const { words: npubWords } = bech32.decode(npub);
    const hexNpub = Buffer.from(bech32.fromWords(npubWords)).toString("hex");

    return hexNpub;
  };

  const getLastNotesByNpub = async (
    npub = localStorage.getItem("local_npub"),
  ) => {
    try {
      const [{ NDKKind }, connection] = await Promise.all([
        loadNdkRuntime(),
        connectToNostr(),
      ]);
      if (!connection) return [];

      const { ndkInstance } = connection;
      const hexNpub = getHexNPub(npub); // Convert npub to hex

      // Create a filter for kind: 1 (text notes) by the author
      const filter = {
        kinds: [NDKKind.Text], // Kind 1 is for text notes
        authors: [hexNpub], // Filter by the author's public key
        limit: 5, // Limit to the last 100 events
      };

      // Create a subscription to fetch the events
      const subscription = ndkInstance.subscribe(filter, { closeOnEose: true });

      const notes = [];

      subscription.on("event", (event) => {
        notes.push({
          content: event.content,
          createdAt: event.created_at,
          tags: event.tags,
          id: event.id,
        });
      });

      // Wait for the subscription to finish (bounded so a blackholed relay cannot hang forever)
      await waitForSubscriptionEose(subscription);

      // Return the retrieved notes

      return notes;
    } catch (error) {
      console.error("Error retrieving notes:", error);
      setErrorMessage(error.message);
      return [];
    }
  };
  const getGlobalNotesWithProfilesByHashtag = useCallback(
    async (hashtag = "LearnWithNostr") => {
      try {
        const [{ NDKKind }, connection] = await Promise.all([
          loadNdkRuntime(),
          connectToNostr(),
        ]);
        if (!connection) return [];

        const { ndkInstance } = connection;

        // Step 1: Fetch notes with the hashtag
        const notesFilter = {
          kinds: [NDKKind.Text], // Kind 1 for text notes
          "#t": [hashtag], // Filter for the hashtag
          limit: 50, // Adjust the limit as needed
        };

        const notesSubscription = ndkInstance.subscribe(notesFilter, {
          closeOnEose: true,
        });

        const notes = [];
        const pubkeys = new Set(); // To store unique pubkeys

        notesSubscription.on("event", (event) => {
          notes.push({
            content: event.content,
            createdAt: event.created_at,
            tags: event.tags,
            id: event.id,
            pubkey: event.pubkey, // Store the pubkey for later use
            npub: bech32.encode(
              "npub",
              bech32.toWords(Buffer.from(event.pubkey, "hex")),
            ),
            profile: null, // Placeholder for profile data
          });
          pubkeys.add(event.pubkey); // Add the author's pubkey to the set
        });

        await waitForSubscriptionEose(notesSubscription);

        if (pubkeys.size === 0) return [];

        // Step 2: Fetch profiles for all unique pubkeys
        const profilesFilter = {
          kinds: [NDKKind.Metadata], // Kind 0 for metadata
          authors: Array.from(pubkeys), // Batch query for all pubkeys
        };

        const profilesSubscription = ndkInstance.subscribe(profilesFilter, {
          closeOnEose: true,
        });

        const profilesMap = new Map(); // Map to store profiles by pubkey

        profilesSubscription.on("event", (event) => {
          try {
            const metadata = JSON.parse(event.content);
            profilesMap.set(event.pubkey, {
              name: metadata.name || "New Private User",
              about: metadata.about || "",
              picture: metadata.picture || "",
            });
          } catch {}
        });

        await waitForSubscriptionEose(profilesSubscription);

        // Step 3: Merge notes with profiles
        const notesWithProfiles = notes.map((note) => {
          note.profile = profilesMap.get(note.pubkey) || {
            name: "New Private User",
            about: "",
            picture: "",
          };
          return note;
        });

        return notesWithProfiles;
      } catch (error) {
        console.error("Error fetching notes with profiles:", error);
        return [];
      }
    },
    [connectToNostr],
  );

  return {
    isConnected,
    errorMessage,
    nostrPubKey,
    nostrPrivKey,
    generateNostrKeys,
    postNostrContent,
    auth,
    authWithExtension,
    isNip07Available,
    isNip07Mode,
    ensureSigner,
    getLastNotesByNpub,
    getGlobalNotesWithProfilesByHashtag,
    connectToNostr,
    ndk: sharedNdk,
  };
};
