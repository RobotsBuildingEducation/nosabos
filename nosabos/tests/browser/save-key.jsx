/* eslint-disable react-refresh/only-export-components -- Standalone browser fixture. */
// The save-your-key window with a made-up key: no account, nothing saved.
// /tests/browser/save-key.html?lang=es&theme=dark
// Add &voice=1 to run it with the real hands-free voice (uses the microphone and
// costs what a normal voice session costs).
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { ChakraProvider, Button, Center } from "@chakra-ui/react";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import { ensureTranslationsLoaded } from "../../src/utils/translation";
import "../../src/index.css";
import SaveKeyModal from "../../src/components/SaveKeyModal";
import useHandsFreeVoiceStore from "../../src/hooks/useHandsFreeVoiceStore";

const query = new URLSearchParams(window.location.search);
const lang = query.get("lang") || "en";
const withVoice = query.has("voice");
useThemeStore.getState().syncThemeMode(query.get("theme") || "light");

// The real window reads this browser's key. Show a fake one without storing it.
const readItem = Storage.prototype.getItem;
Storage.prototype.getItem = function getItem(key) {
  if (key === "local_nsec") return `nsec1${"example".repeat(8)}4x7q`;
  return readItem.call(this, key);
};

function Preview() {
  const [isOpen, setIsOpen] = useState(!withVoice);
  const caption = useHandsFreeVoiceStore((s) => s.lastCaption);
  const open = async () => {
    if (withVoice && !useHandsFreeVoiceStore.getState().active) {
      await useHandsFreeVoiceStore.getState().startSession({
        targetLang: lang === "es" ? "en" : "es",
        supportLang: lang,
      });
    }
    setIsOpen(true);
  };
  return (
    <Center minH="100vh" flexDirection="column" gap={4} p={6}>
      <Button onClick={open}>{withVoice ? "Open with voice" : "Open"}</Button>
      {withVoice && <p>{caption}</p>}
      <SaveKeyModal
        isOpen={isOpen}
        lang={lang}
        nextCourse={query.get("next")}
        onClose={() => {
          setIsOpen(false);
          if (withVoice) {
            setTimeout(() => {
              void useHandsFreeVoiceStore.getState().stopSession();
            }, 1500);
          }
        }}
      />
    </Center>
  );
}

await ensureTranslationsLoaded(lang);
createRoot(document.getElementById("root")).render(
  <ChakraProvider theme={theme}>
    <Preview />
  </ChakraProvider>,
);
