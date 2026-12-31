// The landing page below its hero, with no account: nothing is saved.
// /tests/browser/landing-page.html?lang=es&theme=dark (add &code for someone with an invite code)
import { createRoot } from "react-dom/client";
import { ChakraProvider } from "@chakra-ui/react";
import { theme } from "../../src/theme";
import { useThemeStore } from "../../src/useThemeStore";
import "../../src/index.css";
import { loadPublicPageCopy } from "../../src/features/publicCopy/index.js";
import LandingPageSections from "../../src/components/LandingPageSections";

const query = new URLSearchParams(window.location.search);
const lang = query.get("lang") || "en";
useThemeStore.getState().syncThemeMode(query.get("theme") || "light");
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

const { copy } = await loadPublicPageCopy("landing", lang);
const faqs = [1, 2, 3, 4].map((n) => ({ q: copy[`faq_q${n}`], a: copy[`faq_a${n}`] }));

createRoot(document.getElementById("root")).render(
  <ChakraProvider theme={theme}>
    <LandingPageSections copy={copy} lang={lang} features={[]} faqs={faqs} hasInviteCode={query.has("code")} />
  </ChakraProvider>,
);
