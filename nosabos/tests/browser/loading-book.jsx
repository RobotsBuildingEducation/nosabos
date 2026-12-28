// The game's loading screen on its own, for as long as you like.
// ?pet=dog&theme=dark&lang=ja
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ChakraProvider } from "@chakra-ui/react";
import { theme } from "/src/theme";
import "/src/index.css";
import LoadingMiniGame from "/src/components/LoadingMiniGame.jsx";
import { PaperLoadingBar } from "/src/components/PaperNote.jsx";
import useUserStore from "/src/hooks/useUserStore";
import { useThemeStore } from "/src/useThemeStore";
import { GAME_LOADING_MESSAGES } from "/src/utils/gameLoadingMessages";

const query = new URLSearchParams(location.search);
const lang = query.get("lang") || "en";
const pets = ["dog", "alien", "ghost", "robot", "slime", "axolotl"];
useUserStore.setState({ user: { dailyGoalPetType: query.get("pet") || "dog" } });
useThemeStore.setState({ themeMode: query.get("theme") || "light" });

export default function Page() {
  const [count, setCount] = useState(0);
  const messages = GAME_LOADING_MESSAGES[lang];
  useEffect(() => {
    const timer = setInterval(() => setCount((n) => n + 1), 1500);
    return () => clearInterval(timer);
  }, []);
  // The button only changes the pet here: there is nothing to cancel.
  const next = () => {
    const now = useUserStore.getState().user.dailyGoalPetType;
    const to = pets[(pets.indexOf(now) + 1) % pets.length];
    useUserStore.setState({ user: { dailyGoalPetType: to } });
  };
  return (
    <div style={{ position: "relative", height: "100dvh" }}>
      <LoadingMiniGame supportLang={lang} />
      <PaperLoadingBar
        text={messages[count % messages.length]}
        action="Next pet"
        onAction={next}
      />
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <ChakraProvider theme={theme}>
    <Page />
  </ChakraProvider>,
);
