import { useEffect, useRef } from "react";
import { BookUser } from "lucide-react";
import { FaPatreon } from "react-icons/fa6";
import { paintCodexIcon } from "./villageIcons.js";
import VillageApps, { VillageAppLink } from "./VillageApps.jsx";
import VillageScroll, { ScrollClose } from "./VillageScroll.jsx";

function Glyph({ kind }) {
  const canvas = useRef(null);
  useEffect(() => {
    paintCodexIcon(canvas.current, kind, false);
  }, [kind]);
  return <canvas ref={canvas} className="village-speaker-portrait" aria-hidden="true" />;
}

// Back in the courtyard after the crossing.
export default function VillageEnding({ words, copy, locale, onReview, onClose }) {
  const { translations, pageDirection } = locale;
  return (
    <VillageScroll label={words.thanks} dir={pageDirection} className="village-ending" tone="gold" onClose={onClose}>
      <div className="village-ending-content">
        <header className="village-quest-header">
          <div className="village-ending-portraits" aria-hidden="true">
            <Glyph kind="huitzilin" />
            <Glyph kind="hummingbird" />
            <Glyph kind="itskwintsin" />
          </div>
          <p className="codex-kicker"><bdi lang="nah">{words.title}</bdi> · {words.kicker}</p>
          <h2 tabIndex={-1} data-scroll-focus>{words.thanks}</h2>
          <ScrollClose label={translations.close} onClose={onClose} />
        </header>
        <VillageApps copy={copy} translations={translations}>
          <VillageAppLink href="https://piyali.app/citizenship" icon={<BookUser aria-hidden="true" />}
            title={translations.citizenshipTitle} description={translations.citizenshipDescription} />
          <VillageAppLink href="https://subscribe.piyali.app/membership" icon={<FaPatreon size={24} aria-hidden="true" />}
            title={words.subscribe} description={words.subscription} />
        </VillageApps>
      </div>
      <div className="village-quest-footer">
        <button type="button" className="village-back" onClick={onReview}>{words.review}</button>
        <button type="button" className="codex-action" onClick={onClose}>{words.next}</button>
      </div>
    </VillageScroll>
  );
}
