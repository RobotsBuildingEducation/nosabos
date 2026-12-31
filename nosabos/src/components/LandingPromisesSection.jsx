import OnboardingPromises from "./OnboardingPromises";
import { onboardingPromisesCopy } from "./onboardingPromisesCopy";

// The last onboarding step, shown before someone signs up: what their first 90
// dailies lead to and what it costs to try.
export default function LandingPromisesSection({ lang, hasInviteCode }) {
  return (
    <>
      <div className="lp-section-heading">
        <h2 id="lp-promises-title">{onboardingPromisesCopy(lang).title}</h2>
      </div>
      <OnboardingPromises lang={lang} hasInviteCode={hasInviteCode} isWide />
    </>
  );
}
