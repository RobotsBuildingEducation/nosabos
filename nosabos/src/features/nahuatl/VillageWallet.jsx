import { useEffect, useId, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { BITCOIN_RECIPIENTS } from "../../constants/bitcoinRecipients.js";
import VillageLessonCarousel from "./VillageLessonCarousel.jsx";
import VillageScroll, { ScrollClose } from "./VillageScroll.jsx";
import { saveWalletCreated } from "./villageAccount.js";
import { cue } from "./villageAudio.js";
import { getBitcoinIntroCopy } from "../../utils/bitcoinIntroCopy.js";
import { getVillageCopy } from "./villageCopy.js";
import { bitcoinIcon, paintCodexIcon, qrIcon, scrollIcon } from "./villageIcons.js";
import { hydrateVillageWallet, useVillageWalletStore } from "./villageWallet.js";
import { getVillageWalletCopy } from "./villageWalletCopy.js";

// The app's own deposit size.
const DEPOSIT_SATS = 100;

function Coin() {
  const canvas = useRef(null);
  useEffect(() => {
    bitcoinIcon(canvas.current);
  }, []);
  return <canvas ref={canvas} aria-hidden="true" />;
}

// One framed pixel picture: a 16px icon painter, or a codex glyph by name.
function Tile({ paint, glyph, tone }) {
  const canvas = useRef(null);
  useEffect(() => {
    if (glyph) paintCodexIcon(canvas.current, glyph, false);
    else paint(canvas.current);
  }, [glyph, paint]);
  return (
    <span className={`village-purse-tile${tone ? ` village-purse-tile--${tone}` : ""}`}>
      <canvas ref={canvas} aria-hidden="true" />
    </span>
  );
}

const Arrow = () => <span className="village-purse-arrow" aria-hidden="true">→</span>;

// Each intro step's picture, on the purse's plum plate: learning into
// Bitcoin; a small ₿100; XP sending ₿1 to someone; scan a code; a village.
const INTRO_ART = [
  () => <><Tile paint={scrollIcon} /><Arrow /><Tile paint={bitcoinIcon} tone="coin" /></>,
  () => <><Tile paint={bitcoinIcon} tone="coin" /><b className="village-purse-chip" dir="ltr">₿100</b></>,
  () => (
    <>
      <b className="village-purse-chip" dir="ltr">+XP</b><Arrow />
      <b className="village-purse-chip village-purse-chip--coin" dir="ltr">₿1</b><Arrow />
      <Tile glyph="xochitl" />
    </>
  ),
  () => <><Tile paint={qrIcon} /><Arrow /><Tile paint={bitcoinIcon} tone="coin" /></>,
  () => <><Tile glyph="house" /><Tile glyph="corn" /><Tile glyph="house" /></>,
];

// Shown once, the first time the purse opens: what the purse is for, how
// little it holds, and why. The last step opens the purse itself.
function PurseIntro({ copy, locale, onClose, onDone }) {
  const village = getVillageCopy(locale.language);
  const intro = getBitcoinIntroCopy(locale.language);
  const slides = intro.steps.map((step, index) => {
    const Art = INTRO_ART[index];
    return {
      id: `purse-${index}`,
      content: (
        <div className="village-purse-step">
          {Art && <div className="village-purse-art"><Art /></div>}
          {step.title && <h3>{step.title}</h3>}
          {step.body.map((paragraph, at) => (
            <p key={at} className={at === 0 ? "village-slide-lead" : undefined}>{paragraph}</p>
          ))}
        </div>
      ),
    };
  });
  return (
    <VillageLessonCarousel label={copy.title} kicker={copy.kicker} title={copy.title} slides={slides}
      locale={locale} copy={village} onClose={onClose} tone="crimson"
      className="village-scroll--wallet village-scroll--purse-intro" onFinish={onDone} finishLabel={intro.finish} />
  );
}

// The Bitcoin panel as a page of the codex: the app's wallet (create,
// deposit by Lightning invoice, balance, transactions, recipient), drawn
// as the game's purse. Transactions open the app's own list, which can't
// sit over a modal page, so the purse hands off to it (onHistory).
export default function VillageWallet({
  npub, recipient, onRecipient, locale, onClose, onHistory, introSeen = true, onIntroSeen,
}) {
  const copy = getVillageWalletCopy(locale.language);
  const { store, state } = useVillageWalletStore();
  const [loading, setLoading] = useState(true);
  const [noWallet, setNoWallet] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [nsec, setNsec] = useState("");
  const [copied, setCopied] = useState(false);
  const keyId = useId();
  const wallet = state.cashuWallet;
  const invoice = state.invoice;
  const balance = Math.max(0, Number(state.walletBalance) || 0);
  // Extension sign-ins can't sign for a new wallet without the key itself.
  const needsKey = noWallet && localStorage.getItem("nip07_signer") === "true";

  useEffect(() => {
    let alive = true;
    void hydrateVillageWallet(npub).then((found) => {
      if (!alive) return;
      setNoWallet(found === null);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [npub]);

  useEffect(() => {
    setCopied(false);
  }, [invoice]);

  async function create() {
    if (busy || !store) return;
    const key = nsec.trim();
    setError("");
    if (needsKey && !key) return setError(copy.keyRequired);
    if (key && !key.startsWith("nsec")) return setError(copy.badKey);
    cue("select");
    setBusy("create");
    try {
      const current = store.getState();
      if (!(current.ndkInstance && current.signer) && !(await current.init())) {
        setError(copy.notReady);
        return;
      }
      if (npub) saveWalletCreated(npub);
      if (await store.getState().createNewWallet(needsKey ? key : null)) {
        setNsec("");
        setNoWallet(false);
      } else {
        console.warn("Could not create the wallet", store.getState().errorMessage);
        setError(copy.createFailed);
      }
    } catch (failure) {
      console.warn("Could not create the wallet", failure);
      setError(copy.createFailed);
    } finally {
      setBusy("");
    }
  }

  async function deposit() {
    if (busy || !store) return;
    setError("");
    if (!recipient) return setError(copy.chooseFirst);
    cue("select");
    setBusy("deposit");
    try {
      if (!(await store.getState().initiateDeposit(DEPOSIT_SATS))) setError(copy.invoiceFailed);
    } catch (failure) {
      console.warn("Could not make an invoice", failure);
      setError(copy.invoiceFailed);
    } finally {
      setBusy("");
    }
  }

  async function copyInvoice() {
    try {
      await navigator.clipboard.writeText(invoice || "");
      setCopied(true);
      cue("select");
    } catch {
      // Selecting the QR's text by hand still works.
    }
  }

  function choose(next) {
    setError("");
    cue("select");
    onRecipient(next);
  }

  if (!introSeen) return <PurseIntro copy={copy} locale={locale} onClose={onClose} onDone={onIntroSeen} />;

  return (
    <VillageScroll label={copy.title} dir={locale.pageDirection} className="village-scroll--wallet"
      onClose={onClose}>
      <header>
        <p className="codex-kicker">{copy.kicker}</p>
        <h2 tabIndex={-1} data-scroll-focus>{copy.title}</h2>
        <ScrollClose label={locale.translations.close} onClose={onClose} />
      </header>
      <div className="village-wallet" tabIndex={0}>
        <section className="village-purse" aria-live="polite" aria-busy={loading}>
          <Coin />
          {loading ? (
            <p className="village-purse-note">{copy.loading}</p>
          ) : wallet ? (
            <p className="village-purse-balance">
              <span>{copy.balance}</span>
              <strong dir="ltr">₿{balance.toLocaleString(locale.language)}</strong>
            </p>
          ) : (
            <p className="village-purse-note">{copy.empty}</p>
          )}
        </section>

        {!loading && !wallet && (
          <form className="village-wallet-create" onSubmit={(event) => {
            event.preventDefault();
            void create();
          }}>
            {needsKey && (
              <div className="village-wallet-key">
                <strong>{copy.keyTitle}</strong>
                <p>{copy.keyBody}</p>
                <label className="village-field" htmlFor={keyId}>
                  <input id={keyId} dir="ltr" type="password" autoComplete="off" autoCapitalize="none"
                    spellCheck={false} placeholder="nsec1…" value={nsec} onChange={(event) => setNsec(event.target.value)} />
                </label>
                <p className="village-wallet-fine">{copy.keyNote}</p>
              </div>
            )}
            <button type="submit" className="codex-action" disabled={Boolean(busy) || !store}
              aria-busy={busy === "create"}>
              {busy === "create" ? copy.creating : copy.create}
            </button>
          </form>
        )}

        {wallet && invoice && (
          <section className="village-invoice">
            <div className="village-invoice-qr">
              <QRCodeSVG value={invoice} size={168} marginSize={2} bgColor="#fffaf0" fgColor="#241b17" />
            </div>
            <p className="village-wallet-fine">{copy.invoiceNote}</p>
            <div className="village-wallet-actions">
              <button type="button" className="codex-action" onClick={() => void copyInvoice()}>
                {copied ? `✓ ${copy.copied}` : copy.copyInvoice}
              </button>
              <button type="button" className="codex-action codex-action--quiet" disabled={Boolean(busy)}
                aria-busy={busy === "deposit"} onClick={() => void deposit()}>
                {busy === "deposit" ? copy.depositing : copy.newInvoice}
              </button>
            </div>
          </section>
        )}

        {wallet && !invoice && (
          <div className="village-wallet-actions">
            {balance <= 0 && (
              <button type="button" className="codex-action" disabled={Boolean(busy)} aria-busy={busy === "deposit"}
                onClick={() => void deposit()}>
                {busy === "deposit" ? copy.depositing : copy.deposit}
              </button>
            )}
            {balance > 0 && (
              <button type="button" className="codex-action codex-action--quiet" onClick={onHistory}>
                {copy.history}
              </button>
            )}
          </div>
        )}

        <fieldset className="village-recipients">
          <legend>{copy.recipient}</legend>
          {BITCOIN_RECIPIENTS.map((option) => (
            <label key={option.npub} className={recipient === option.npub ? "is-chosen" : undefined}>
              <input type="radio" name="village-recipient" value={option.npub}
                checked={recipient === option.npub} onChange={() => choose(option.npub)} />
              <strong lang="en" dir="ltr">{option.label}</strong>
              {option.identityUrl && (
                <a href={option.identityUrl} target="_blank" rel="noopener noreferrer">{copy.visit} ↗</a>
              )}
            </label>
          ))}
        </fieldset>

        {error && <p className="village-wallet-error" role="alert">{error}</p>}
      </div>
    </VillageScroll>
  );
}
