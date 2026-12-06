import { useEffect, useId, useRef } from "react";
import {
  Modal, ModalBody, ModalCloseButton, ModalContent, ModalHeader, ModalOverlay,
} from "@chakra-ui/react";
import SupportLanguageMenu from "../../components/SupportLanguageMenu";
import { getSupportLanguageOptions } from "../../constants/languages";
import { musicOffIcon, musicOnIcon } from "./villageIcons.js";
import { voiceChoices } from "./villageVoice.js";

function MusicIcon({ on }) {
  const canvas = useRef(null);
  useEffect(() => {
    (on ? musicOnIcon : musicOffIcon)(canvas.current);
  }, [on]);
  return <canvas ref={canvas} aria-hidden="true" />;
}

export default function VillageSettings({ onClose, locale, copy, profile, voice, onVoice, music, onMusic }) {
  const { language, setLanguage, translations, pageDirection } = locale;
  const options = getSupportLanguageOptions({ ui: translations, uiLang: language });
  const languageLabelId = useId();
  const panelRef = useRef(null);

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
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
