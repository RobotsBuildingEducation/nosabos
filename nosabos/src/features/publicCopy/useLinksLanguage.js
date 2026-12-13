import { useCallback, useEffect, useRef } from "react";
import { useToast } from "@chakra-ui/react";
import useLanguage from "../../hooks/useLanguage";
import { getLanguageDirection } from "../../constants/languages";
import { loadPublicPageCopy, readPublicPageCopy } from "./index.js";

export function useLinksLanguage() {
  const { language, initLanguage, setLanguage: commitLanguage } = useLanguage();
  const activeLanguage = language || initLanguage();
  const { copy: translations, hero: heroCopy, profileHero: profileHeroCopy } =
    readPublicPageCopy("links", activeLanguage);
  const toast = useToast();
  const languageRequest = useRef(0);

  useEffect(() => {
    initLanguage();
    return () => { languageRequest.current += 1; };
  }, [initLanguage]);

  const setLanguage = useCallback(async (nextLanguage) => {
    const request = ++languageRequest.current;
    try {
      await loadPublicPageCopy("links", nextLanguage);
      if (request === languageRequest.current) commitLanguage(nextLanguage);
    } catch {
      if (request === languageRequest.current) {
        toast({ title: "Couldn’t load that language. Please try again.", status: "error" });
      }
    }
  }, [commitLanguage, toast]);

  return {
    language: activeLanguage, setLanguage, translations, heroCopy, profileHeroCopy,
    pageDirection: getLanguageDirection(activeLanguage),
  };
}
