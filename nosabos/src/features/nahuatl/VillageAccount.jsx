import { useEffect, useRef, useState } from "react";
import VillageApps from "./VillageApps.jsx";
import VillageScroll, { ScrollClose } from "./VillageScroll.jsx";
import { cue } from "./villageAudio.js";
import { paintCodexIcon, paintSecretKey, settingsIcon } from "./villageIcons.js";

function Portrait({ kind }) {
  const canvas = useRef(null);
  useEffect(() => {
    paintCodexIcon(canvas.current, kind, false);
  }, [kind]);
  return <canvas ref={canvas} aria-hidden="true" />;
}

// The first page of the game: join with the key this device already holds,
// or sign in with a key from another app on the platform. joining: the
// account is being looked up after either one.
export function VillageWelcome({ copy, locale, profile, onCreate, joining = false }) {
  const [step, setStep] = useState("welcome");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const keyInput = useRef(null);
  const signInButton = useRef(null);
  const stepChanged = useRef(false);
  const busy = creating || profile.isSwitching || joining;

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
            aria-busy={profile.isSwitching || joining}>
            {profile.isSwitching || joining ? "…" : copy.signIn}
          </button>
        </form>
      )}
    </VillageScroll>
  );
}

function SecretKeyArt() {
  const canvas = useRef(null);
  useEffect(() => paintSecretKey(canvas.current), []);
  return <canvas ref={canvas} aria-hidden="true" />;
}

function SettingsIcon() {
  const canvas = useRef(null);
  useEffect(() => settingsIcon(canvas.current), []);
  return <canvas ref={canvas} aria-hidden="true" />;
}

function KeyLaterNote({ text, settingsLabel }) {
  const [before, after = ""] = text.split("{settings}");
  return (
    <p className="village-key-later">
      {before}
      <span className="village-inline-settings">
        <SettingsIcon />
        <span>{settingsLabel}</span>
      </span>
      {after}
    </p>
  );
}

const ONBOARDING_STEPS = ["thanks", "name", "key"];
// Escape (or the dialog's cancel) steps back a page; the first page has no way out.
const PREVIOUS_STEP = { name: "thanks", key: "name" };

function Pips({ step }) {
  return (
    <span className="village-pips" aria-hidden="true">
      {ONBOARDING_STEPS.map((name) => <i key={name} className={step === name ? "is-on" : undefined} />)}
    </span>
  );
}

// Three pages right after joining, once per account (the flag lives on the
// user document): how NahuaStory is played, the account's username (its
// Nostr name, shared by every app), then the account's secret key.
export function VillageOnboarding({ copy, locale, profile, onFinish }) {
  const [step, setStep] = useState("thanks");
  const name = profile.usernameInput.trim();
  const [copied, setCopied] = useState(false);
  const [nsec] = useState(() => {
    const saved = localStorage.getItem("local_nsec") || "";
    return saved.startsWith("nsec") ? saved : "";
  });
  const heading = useRef(null);
  const stepChanged = useRef(false);

  // Each page starts at its heading. The name field waits for a tap, so a
  // phone's keyboard doesn't jump up over the page as it opens.
  useEffect(() => {
    if (stepChanged.current) heading.current?.focus();
  }, [step]);

  function goTo(next) {
    stepChanged.current = true;
    cue("select");
    setStep(next);
  }

  async function copyKey() {
    if (await profile.handleCopySecretKey({ showSuccessToast: false })) {
      setCopied(true);
      cue("select");
    }
  }

  // A new or changed name is published as the account's Nostr profile name;
  // an unchanged one (signing in) just moves on.
  async function saveName(event) {
    event.preventDefault();
    if (!name || profile.isSaving) return;
    if (name !== profile.displayName && !(await profile.handleSaveProfile({ showSuccessToast: false }))) return;
    goTo("key");
  }

  const label = { thanks: copy.thanksTitle, name: copy.nameTitle, key: copy.keyTitle }[step];
  const back = PREVIOUS_STEP[step];

  return (
    <VillageScroll label={label} dir={locale.pageDirection} className="village-scroll--onboarding"
      onClose={back && !profile.isSaving ? () => goTo(back) : undefined}>
      {step === "thanks" ? (
        <div className="village-onboarding">
          <div className="village-stories">
            <span className="village-story-ring"><Portrait kind="xochitl" /></span>
            <span className="village-story-ring"><Portrait kind="itskwintsin" /></span>
          </div>
          <h2 ref={heading} tabIndex={-1} data-scroll-focus>{copy.thanksTitle}</h2>
          <div className="village-onboarding-footer">
            <Pips step={step} />
            <button type="button" className="codex-action" onClick={() => goTo("name")}>{copy.next}</button>
          </div>
        </div>
      ) : step === "name" ? (
        <form className="village-onboarding" onSubmit={(event) => void saveName(event)}>
          {/* The name as the village will show it, beside the dog's portrait. */}
          <div className="village-name-preview" aria-hidden="true">
            <span className="village-name-portrait"><Portrait kind="itskwintsin" /></span>
            <span className="village-name-plate">{name || "…"}</span>
          </div>
          <h2 ref={heading} tabIndex={-1}>{copy.nameTitle}</h2>
          {/* The heading already says what goes here, so the field has no label of its own. */}
          <div className="village-field village-name-field">
            <input value={profile.usernameInput} placeholder={locale.translations.enterUsername}
              aria-label={locale.translations.username} maxLength={40}
              autoComplete="nickname" autoCapitalize="words" spellCheck={false} required
              onChange={(event) => profile.setUsernameInput(event.target.value)} />
          </div>
          <div className="village-onboarding-footer">
            <Pips step={step} />
            <button type="submit" className="codex-action" disabled={!name || profile.isSaving}
              aria-busy={profile.isSaving}>
              {profile.isSaving ? "…" : copy.next}
            </button>
          </div>
        </form>
      ) : (
        <div className="village-onboarding">
          <div className="village-key-plate"><SecretKeyArt /></div>
          <h2 ref={heading} tabIndex={-1}>{copy.keyTitle}</h2>
          <p>{copy.keyBody}</p>
          <KeyLaterNote text={copy.keyLater} settingsLabel={copy.settings} />
          {/* Masked throughout: the key is copied, never shown. */}
          {nsec && (
            <input className="village-key-field" type="password" readOnly value={nsec} dir="ltr"
              aria-label={copy.keyTitle} autoComplete="off" />
          )}
          <button type="button" className="codex-action village-copy-key" onClick={() => void copyKey()}>
            {copied ? `✓ ${copy.copied}` : copy.copyKey}
          </button>
          <p className="nahuatl-sr" aria-live="polite">{copied ? copy.copied : ""}</p>
          <div className="village-onboarding-footer">
            <Pips step={step} />
            <button type="button" className="codex-action codex-action--quiet" onClick={onFinish}>
              {copy.startPlaying}
            </button>
          </div>
        </div>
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
          <VillageApps copy={copy} translations={locale.translations} />
        </section>
        <div className="village-key-footer">
          <button type="button" className="codex-action codex-action--quiet" onClick={onClose}>{copy.done}</button>
        </div>
      </div>
    </VillageScroll>
  );
}
