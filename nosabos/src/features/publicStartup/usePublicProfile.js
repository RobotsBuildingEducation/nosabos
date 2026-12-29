import { useState } from "react";
import { useToast } from "@chakra-ui/react";
import { updatePublicUser } from "./firebase.js";

// options.toast: a page's own toast(), called with Chakra's toast options
// (NahuaStory shows them as game toasts). Chakra's toasts otherwise.
export function usePublicProfile(identity, translations, onAccountSwitched, options = {}) {
  const { generateNostrKeys, auth, postNostrContent, connectToNostr } = identity;
  const chakraToast = useToast();
  const toast = options.toast || chakraToast;
  const [displayName, setDisplayName] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("displayName") || "";
  });
  const [usernameInput, setUsernameInput] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("displayName") || "";
  });
  const [nsecInput, setNsecInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);

  // Handle profile save (the username). Resolves to whether it saved.
  // showSuccessToast: false saves quietly (problems still show).
  const handleSaveProfile = async ({ showSuccessToast = true } = {}) => {
    const username = usernameInput.trim();
    if (!username) {
      toast({
        title: translations.noChanges,
        description: translations.enterUsername,
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return false;
    }

    setIsSaving(true);
    try {
      // Saving replaces the whole public profile, so a picture chosen earlier
      // has to go along or it would be erased.
      const savedPicture = (
        localStorage.getItem("profilePictureUrl") ||
        localStorage.getItem("profilePicture") ||
        ""
      ).trim();

      // Build metadata object
      const metadata = {
        name: username,
        about: "A student onboarded with Robots Building Education",
      };

      if (savedPicture) {
        metadata.picture = savedPicture;
        metadata.profilePictureUrl = savedPicture;
      }

      // Post kind 0 (metadata) event to update profile
      await postNostrContent(JSON.stringify(metadata), 0);

      // Save to localStorage and Firestore
      localStorage.setItem("displayName", username);
      setDisplayName(username);

      // Also update the app's record of this account, if it has one yet
      const storedNpub = localStorage.getItem("local_npub");
      if (storedNpub) {
        await updatePublicUser(storedNpub, { displayName: username });
      }

      if (showSuccessToast) {
        toast({
          position: "top",
          title: translations.profileUpdated,
          description: translations.profileSaved,
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      }
      return true;
    } catch (error) {
      console.error("Failed to save profile:", error);
      toast({
        title: translations.error,
        description: error.message || translations.failedUpdateProfile,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  // Handle copy secret key
  const handleCopySecretKey = async ({ showSuccessToast = true } = {}) => {
    try {
      if (!localStorage.getItem("local_nsec")) await generateNostrKeys("");
    } catch {
      toast({ title: translations.error, description: translations.failedCopy, status: "error", isClosable: true });
      return false;
    }
    const nsec = localStorage.getItem("local_nsec");
    if (!nsec || nsec === "nip07") {
      toast({
        position: "top",
        title: translations.noSecretKey,
        description: translations.usingExtension,
        status: "info",
        duration: 3000,
        isClosable: true,
      });
      return false;
    }

    try {
      await navigator.clipboard.writeText(nsec);
      if (showSuccessToast) {
        toast({
          position: "top",
          title: translations.copied,
          description: translations.secretKeyCopied,
          status: "success",
          duration: 2000,
          isClosable: true,
        });
      }
      return true;
    } catch {
      toast({
        title: translations.error,
        description: translations.failedCopy,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return false;
    }
  };

  // Fetch profile from Nostr for a given npub
  const fetchNostrProfile = async (npubToFetch) => {
    try {
      const connection = await connectToNostr();
      if (!connection) return null;

      const { ndkInstance } = connection;

      const { profileFilter } = await import("./nostrProfile.js");
      const filter = profileFilter(npubToFetch);

      const subscription = ndkInstance.subscribe(filter, { closeOnEose: true });

      return new Promise((resolve) => {
        let profile = null;
        subscription.on("event", (event) => {
          try {
            const metadata = JSON.parse(event.content);
            profile = metadata;
          } catch (e) {
            console.error("Failed to parse profile metadata:", e);
          }
        });
        subscription.on("eose", () => {
          resolve(profile);
        });
        // Timeout after 5 seconds
        setTimeout(() => resolve(profile), 5000);
      });
    } catch (error) {
      console.error("Failed to fetch profile:", error);
      return null;
    }
  };

  // Handle switch account
  const handleSwitchAccount = async ({
    successTitle = translations.accountSwitched,
    successDescription = translations.loginSuccess,
  } = {}) => {
    const key = nsecInput.trim();
    if (!key.startsWith("nsec")) {
      toast({
        title: translations.invalidKey,
        description: translations.enterValidNsec,
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsSwitching(true);
    try {
      const result = await auth(key);
      if (result) {
        const newNpub = result.user.npub;
        setNsecInput("");

        // Fetch profile from Nostr to get username and picture
        const profile = await fetchNostrProfile(newNpub);
        if (profile?.name) {
          localStorage.setItem("displayName", profile.name);
          setDisplayName(profile.name);
          setUsernameInput(profile.name);
        } else {
          localStorage.setItem("displayName", "");
          setDisplayName("");
          setUsernameInput("");
        }

        if (profile?.picture) {
          localStorage.setItem("profilePicture", profile.picture);
          localStorage.setItem("profilePictureUrl", profile.picture);
        } else {
          localStorage.setItem("profilePicture", "");
          localStorage.setItem("profilePictureUrl", "");
        }

        toast({
          position: "top",
          title: successTitle,
          description: successDescription,
          status: "success",
          duration: 3000,
          isClosable: true,
        });
        onAccountSwitched?.();
      } else {
        throw new Error("Failed to authenticate");
      }
    } catch (error) {
      console.error("Failed to switch account:", error);
      toast({
        title: translations.error,
        description: translations.authFailed,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsSwitching(false);
    }
  };

  return {
    displayName, usernameInput, setUsernameInput, nsecInput, setNsecInput,
    isSaving, isSwitching, handleSaveProfile, handleCopySecretKey, handleSwitchAccount,
  };
}
