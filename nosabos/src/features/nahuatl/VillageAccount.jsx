import { useEffect, useRef, useState } from "react";
import VillageScroll, { ScrollClose } from "./VillageScroll.jsx";
import { paintCodexIcon } from "./villageIcons.js";

const PLATFORM_APPS = [
  { name: "Robots Building Education", href: "https://robotsbuildingeducation.com", role: "codingTutor" },
  { name: "Piyali", href: "https://piyali.app", role: "languageTutor" },
];

function Portrait({ kind }) {
  const canvas = useRef(null);
  useEffect(() => {
    paintCodexIcon(canvas.current, kind, false);
  }, [kind]);
  return <canvas ref={canvas} aria-hidden="true" />;
}

// The first page of the game: join with the key this device already holds,
// or sign in with a key from another app on the platform.
export function VillageWelcome({ copy, locale, profile, onCreate }) {
  const [step, setStep] = useState("welcome");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const keyInput = useRef(null);
  const signInButton = useRef(null);
  const stepChanged = useRef(false);
  const busy = creating || profile.isSwitching;

  useEffect(() => {
    if (!stepChanged.current) return;
    if (step === "signIn") keyInput.current?.focus();
    else signInButton.current?.focus();
  }, [step]);

  function goTo(next) {
    stepChanged.current = true;
    setError("");
    setStep(next);
  }

  async function create() {
    if (busy) return;
    setCreating(true);
    setError("");
    try {
      await onCreate();
    } catch (failure) {
      console.warn("Could not create a NahuaStory account", failure);
      setError(copy.createFailed);
      setCreating(false);
    }
  }

  return (
    <VillageScroll label={step === "signIn" ? copy.signIn : copy.welcome} dir={locale.pageDirection}
      className="village-scroll--welcome" onClose={step === "signIn" && !busy ? () => goTo("welcome") : undefined}>
      {step === "welcome" ? (
        <div className="village-welcome">
          <div className="village-welcome-portraits">
            <Portrait kind="xochitl" />
            <Portrait kind="itskwintsin" />
          </div>
          <h2 tabIndex={-1} data-scroll-focus>{copy.welcome}</h2>
          <div className="village-welcome-actions">
            <button type="button" className="codex-action" onClick={create} disabled={busy} aria-busy={creating}>
              {creating ? "…" : copy.createAccount}
            </button>
            <button ref={signInButton} type="button" className="codex-action codex-action--quiet"
              onClick={() => goTo("signIn")} disabled={busy}>
              {copy.signIn}
            </button>
          </div>
          {error && <p className="village-welcome-error" role="alert">{error}</p>}
        </div>
      ) : (
        <form className="village-welcome village-sign-in" onSubmit={(event) => {
          event.preventDefault();
          if (!busy) void profile.handleSwitchAccount({ successTitle: copy.signedIn, successDescription: null });
        }}>
          <button type="button" className="village-back" onClick={() => goTo("welcome")} disabled={busy}>
            <span className="village-back-arrow" aria-hidden="true">←</span>
            {copy.back}
          </button>
          <h2>{copy.signIn}</h2>
          <label className="village-field">
            <span>{copy.enterKey}</span>
            <input ref={keyInput} dir="ltr" type="password" autoComplete="off" autoCapitalize="none"
              spellCheck={false} placeholder="nsec1…" value={profile.nsecInput}
              onChange={(event) => profile.setNsecInput(event.target.value)} required />
          </label>
          <button type="submit" className="codex-action" disabled={busy || !profile.nsecInput.trim()}
            aria-busy={profile.isSwitching}>
            {profile.isSwitching ? "…" : copy.signIn}
          </button>
        </form>
      )}
    </VillageScroll>
  );
}

// Shown once, when the first quest ends: the key is the account, here and on
// every other app on the platform.
export function VillageSaveKey({ copy, quest, locale, profile, onClose }) {
  const [copied, setCopied] = useState(false);

  async function copyKey() {
    if (await profile.handleCopySecretKey({ showSuccessToast: false })) setCopied(true);
  }

  return (
    <VillageScroll label={copy.saveKeyTitle} dir={locale.pageDirection} className="village-scroll--key"
      onClose={onClose}>
      <header>
        <p className="codex-kicker">{quest.completed}</p>
        <h2 tabIndex={-1} data-scroll-focus>{copy.saveKeyTitle}</h2>
        <ScrollClose label={locale.translations.close} onClose={onClose} />
      </header>
      <div className="village-key-body">
        <p>{copy.saveKeyBody}</p>
        <button type="button" className="codex-action" onClick={() => void copyKey()}>
          {copied ? `✓ ${copy.copied}` : copy.copyKey}
        </button>
        <p className="nahuatl-sr" aria-live="polite">{copied ? copy.copied : ""}</p>
        <section>
          <h3>{copy.otherApps}</h3>
          <ul className="village-apps">
            {PLATFORM_APPS.map((app) => (
              <li key={app.href}>
                <a href={app.href} target="_blank" rel="noopener noreferrer">
                  <strong lang="en" dir="ltr">{app.name}</strong>
                  <span>{copy[app.role]}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <div className="village-key-footer">
          <button type="button" className="codex-action codex-action--quiet" onClick={onClose}>{copy.done}</button>
        </div>
      </div>
    </VillageScroll>
  );
}
