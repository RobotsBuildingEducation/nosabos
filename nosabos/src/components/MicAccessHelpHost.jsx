import { lazy, Suspense } from "react";
import { clearMicAccessIssue, useMicAccessStore } from "../utils/micAccess";
import { detectInitialLanguage } from "../utils/initialLanguage";
import { optionalComponent } from "../utils/optionalComponent.js";

// Mounted outside every error boundary, so a failed download must not throw.
const MicAccessHelpModal = lazy(
  optionalComponent(() => import("./MicAccessHelpModal")),
);

// Mounted once at the root (main.jsx) so every screen and route — signed in,
// onboarding, landing demo, /proficiency — gets the same mic help. Renders
// nothing until a mic request fails or the mic only sends silence; the modal
// chunk only loads then.
export default function MicAccessHelpHost() {
  const issue = useMicAccessStore((state) => state.issue);
  const lang = useMicAccessStore((state) => state.lang);
  if (!issue) return null;
  return (
    <Suspense fallback={null}>
      <MicAccessHelpModal
        key={issue.at}
        issue={issue}
        language={lang || detectInitialLanguage()}
        onClose={clearMicAccessIssue}
      />
    </Suspense>
  );
}
