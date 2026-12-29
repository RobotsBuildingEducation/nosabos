// The real onboarding drawer with no account: nothing is saved.
// /tests/browser/onboarding.html?lang=es&theme=dark&goal=Talk+with+my+grandmother
// Add &name=Ana for someone who already gave a name on the landing page.
import { createRoot } from "react-dom/client";
import { ChakraProvider } from "@chakra-ui/react";
import { MemoryRouter } from "react-router-dom";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import "../../src/index.css";
import Onboarding from "../../src/components/Onboarding";

const query = new URLSearchParams(window.location.search);
const lang = query.get("lang") || "en";
const goal = query.get("goal") || "";
const themeMode = query.get("theme") || "light";
useThemeStore.getState().syncThemeMode(themeMode);

const initialDraft = {
  supportLang: lang,
  targetLang: "es",
  learningGoals: { es: goal },
  displayName: query.get("name") || "",
  themeMode,
};

createRoot(document.getElementById("root")).render(
  <ChakraProvider theme={theme}>
    <MemoryRouter initialEntries={["/onboarding"]}>
      <Onboarding
        userLanguage={lang}
        initialDraft={initialDraft}
        onComplete={async (payload) => {
          await new Promise((resolve) => setTimeout(resolve, 600));
          window.__onboardingPayload = payload;
        }}
      />
    </MemoryRouter>
  </ChakraProvider>,
);
