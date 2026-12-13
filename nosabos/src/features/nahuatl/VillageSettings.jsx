import { useEffect, useId, useRef } from "react";
import {
  Modal, ModalBody, ModalCloseButton, ModalContent, ModalHeader, ModalOverlay,
} from "@chakra-ui/react";
import { FaInstagram } from "react-icons/fa";
import { SHEILFER_EMAIL, SHEILFER_INSTAGRAM_URL } from "../../components/FeedbackContactModal";
import GmailIcon from "../../components/GmailIcon";
import SupportLanguageMenu from "../../components/SupportLanguageMenu";
import { getAppFeedbackCopy, getFeedbackContactLabels } from "../../utils/appFeedbackCopy";
import { getSupportLanguageOptions } from "../../constants/languages";
import { LEVELS } from "./mictlanLevels.js";
import { musicOffIcon, musicOnIcon } from "./villageIcons.js";
import { voiceChoices } from "./villageVoice.js";

// TEMPORARY, for testing maps: every place in villageScene's PLACES, in world order.
function teleportMaps(copy) {
  return [
    { id: "village", name: copy.village, detail: copy.realms.tlalticpac.name },
    { id: "farm", name: copy.farm, detail: copy.realms.tlalticpac.name },
    { id: "mictlan", name: copy.realms.itzcuintlan.name, detail: copy.realms.itzcuintlan.subtitle },
    { id: "apanohuayan", name: copy.realms.apanohuayan.name, detail: copy.realms.apanohuayan.subtitle },
    ...LEVELS.map((level) => ({
      id: level.id,
      name: `${level.n}. ${level.name}`,
      detail: copy.realms[level.id]?.subtitle,
    })),
  ];
}

function MusicIcon({ on }) {
  const canvas = useRef(null);
  useEffect(() => {
    (on ? musicOnIcon : musicOffIcon)(canvas.current);
  }, [on]);
  return <canvas ref={canvas} aria-hidden="true" />;
}

export default function VillageSettings({
  onClose, locale, copy, profile, voice, onVoice, music, onMusic, place, onTeleport, onResetQuests, onResetNote,
}) {
  const { language, setLanguage, translations, pageDirection } = locale;
  const options = getSupportLanguageOptions({ ui: translations, uiLang: language });
  const languageLabelId = useId();
  const panelRef = useRef(null);
  // The language app's own report-issue words and contacts, thanking the
  // player for NahuaStory instead of Piyalli.
  const appFeedback = getAppFeedbackCopy(language);
  const feedback = {
    ...appFeedback,
    title: appFeedback.title.replaceAll("Piyalli", "NahuaStory"),
    body: appFeedback.body.replaceAll("Piyalli", "NahuaStory"),
  };
  const contact = getFeedbackContactLabels(language);

  return (
    <Modal isOpen onClose={onClose} closeOnOverlayClick={false} isCentered scrollBehavior="inside" motionPreset="none">
      <ModalOverlay bg="#0d0a16b8" backdropFilter="blur(2px)" />
      <ModalContent ref={panelRef} className="village-panel village-settings" lang={language} dir={pageDirection}>
        <ModalHeader>{copy.settings}</ModalHeader>
        <ModalCloseButton aria-label={translations.close} />
        <ModalBody className="village-settings-body">
          <div className="village-field">
            <span id={languageLabelId}>{copy.language}</span>
            <SupportLanguageMenu
              options={options}
              value={language}
              onChange={setLanguage}
              labelId={languageLabelId}
              portalRef={panelRef}
            />
          </div>
          <fieldset className="village-voices">
            <legend>{copy.voice}</legend>
            <div>
              {voiceChoices.map((choice) => (
                <label key={choice}>
                  <input type="radio" name="village-voice" value={choice}
                    checked={voice === choice} onChange={() => onVoice(choice)} />
                  <span>{copy[choice]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <button type="button" role="switch" aria-checked={music} className="village-music" onClick={onMusic}>
            <MusicIcon on={music} />
            <span>{copy.music}</span>
            <i className="village-switch" aria-hidden="true" />
          </button>
          <details className="village-account">
            <summary>{copy.account}</summary>
            <form onSubmit={(event) => {
              event.preventDefault();
              if (!profile.isSaving && !profile.isSwitching) void profile.handleSaveProfile();
            }}>
              <label className="village-field">
                <span>{translations.username}</span>
                <input value={profile.usernameInput} placeholder={translations.enterUsername}
                  onChange={(event) => profile.setUsernameInput(event.target.value)} />
              </label>
              <button className="village-action" type="submit" disabled={profile.isSaving || profile.isSwitching}>
                {profile.isSaving ? "…" : translations.saveProfile}
              </button>
            </form>
            <div className="village-secret">
              <button className="village-action" type="button" onClick={() => void profile.handleCopySecretKey()}>
                {translations.copySecretKey}
              </button>
              <p>{translations.secretKeyWarning}</p>
            </div>
            <details>
              <summary>{translations.switchAccount}</summary>
              <form onSubmit={(event) => {
                event.preventDefault();
                if (!profile.isSwitching && !profile.isSaving) void profile.handleSwitchAccount();
              }}>
                <label className="village-field">
                  <span>{translations.pasteNsec}</span>
                  <input dir="ltr" type="password" autoComplete="off" value={profile.nsecInput}
                    onChange={(event) => profile.setNsecInput(event.target.value)} />
                </label>
                <button className="village-action" type="submit" disabled={profile.isSwitching || profile.isSaving}>
                  {profile.isSwitching ? "…" : translations.switchAccount}
                </button>
                <p>{translations.switchAccountHelp}</p>
              </form>
            </details>
          </details>
          <details className="village-account village-feedback">
            <summary>{feedback.button}</summary>
            <div className="village-feedback-body">
              <strong>{feedback.title}</strong>
              <p>{feedback.body}</p>
              <div className="village-feedback-actions">
                <a className="village-action" href={SHEILFER_INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
                  <FaInstagram aria-hidden="true" />
                  {contact.instagram}
                </a>
                <a className="village-action codex-action--quiet"
                  href={`mailto:${SHEILFER_EMAIL}?subject=${encodeURIComponent("NahuaStory feedback")}`}>
                  <GmailIcon size={16} />
                  {contact.email}
                </a>
              </div>
            </div>
          </details>
          {/* TEMPORARY, for testing: remove before release. */}
          {onTeleport && (
            <details className="village-account village-teleport">
              <summary>Teleport to map (testing)</summary>
              <div className="village-teleport-list">
                {teleportMaps(copy).map((map) => {
                  const current = place === map.id;
                  return (
                    <button
                      key={map.id}
                      type="button"
                      className={`village-teleport-map${current ? " is-current" : ""}`}
                      aria-current={current ? "location" : undefined}
                      onClick={() => onTeleport(map.id)}
                    >
                      <strong>{map.name}</strong>
                      {map.detail && <span>{map.detail}</span>}
                    </button>
                  );
                })}
              </div>
            </details>
          )}
          {onResetQuests && (
            <button type="button" className="village-action" onClick={() => {
              if (window.confirm("Reset every quest to the start? (Testing only.)")) onResetQuests();
            }}>
              Reset quests (testing)
            </button>
          )}
          {onResetNote && (
            <button type="button" className="village-action" onClick={() => {
              if (window.confirm("Reset Huitzilin's note and everything after it? (Testing only.)")) onResetNote();
            }}>
              Reset Huitzilin’s note and after (testing)
            </button>
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
