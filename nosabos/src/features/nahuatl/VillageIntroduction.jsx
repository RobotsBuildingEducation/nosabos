import { useId, useState } from "react";
import VillageScroll, { ScrollClose } from "./VillageScroll.jsx";
import { introductionLine } from "./villageQuest.js";

export function VillageQuestNotice({ quest, next, locale, introduction, onLearn, onClose }) {
  const complete = Boolean(introduction);
  const status = complete ? quest.completed : quest.started;

  return (
    <VillageScroll label={status} dir={locale.pageDirection} className="village-scroll--under-hud" onClose={onClose}>
      <header className="village-quest-header">
        <p className="codex-kicker">{status}</p>
        <h2>{quest.quest}</h2>
        <ScrollClose label={locale.translations.close} onClose={onClose} />
      </header>
      <div className="village-quest-footer">
        {complete && <p className="village-spoken" lang="nah" dir="ltr">{introduction}</p>}
        <button type="button" className="codex-action" data-scroll-focus onClick={complete ? onClose : onLearn}>
          {complete ? next : quest.learn}
        </button>
      </div>
    </VillageScroll>
  );
}

export function VillageIntroductionNote({ quest, locale, completed, onComplete, onClose }) {
  const [name, setName] = useState("");
  const nameId = useId();
  const playerName = name.trim();

  return (
    <VillageScroll label={quest.note} dir={locale.pageDirection} className="village-scroll--note" onClose={onClose}>
      <header className="village-note-header">
        <p className="codex-kicker">{quest.quest}</p>
        <h2 tabIndex={-1} data-scroll-focus>{quest.note}</h2>
        <ScrollClose label={locale.translations.close} onClose={onClose} />
      </header>
      <div className="village-note-body" tabIndex={0}>
        <p>{quest.agglutination}</p>
        <dl className="village-word-breakdown">
          <div>
            <dt>{quest.word}</dt>
            <dd className="village-note-word" lang="nah" dir="ltr">
              <span className="note-prefix">No</span><span className="note-stem">toka</span>
            </dd>
          </div>
          <div>
            <dt>{quest.morphemes}</dt>
            <dd className="village-morphemes">
              <div className="note-chip note-prefix"><b lang="nah" dir="ltr">No</b><span>{quest.my}</span></div>
              <span aria-hidden="true">+</span>
              <div className="note-chip note-stem"><b lang="nah" dir="ltr">Toka</b><span>{quest.name}</span></div>
            </dd>
          </div>
          <div>
            <dt>{quest.means}</dt>
            <dd className="village-note-meaning">{quest.myName}</dd>
          </div>
        </dl>
        <section className="village-note-section">
          <h3>{quest.grammar}</h3>
          <p>{quest.sentence}</p>
          <p>{quest.endings}</p>
          <div className="village-word-steps" lang="nah" dir="ltr">
            <span className="note-chip"><span className="note-stem">toka</span><span className="note-ending">tl</span></span>
            <span aria-hidden="true">→</span>
            <span className="note-chip note-stem">toka</span>
            <span aria-hidden="true">→</span>
            <span className="note-chip"><span className="note-prefix">no</span><span className="note-stem">toka</span></span>
          </div>
          <p>{quest.formation}</p>
        </section>
        <aside className="village-note-greeting">
          <div>
            <strong lang="nah" dir="ltr">Piyali</strong>
            <span>{quest.hello}</span>
          </div>
          <p>{quest.greeting}</p>
        </aside>
        {!completed && (
          <form className="village-intro-form" onSubmit={(event) => {
            event.preventDefault();
            if (playerName) onComplete(introductionLine(playerName));
          }}>
            <label htmlFor={nameId}>{quest.yourName}</label>
            <div className="village-intro-line">
              <span lang="nah" dir="ltr">Piyali, notoka</span>
              <input id={nameId} type="text" value={name} onChange={(event) => setName(event.target.value)}
                maxLength={48} autoComplete="off" dir="auto" required />
            </div>
            <button type="submit" className="codex-action" disabled={!playerName}>{quest.introduce}</button>
          </form>
        )}
        <aside className="village-note-spellings">
          <h3>{quest.alternateSpellings}</h3>
          <p><bdi lang="nah" dir="ltr">tocaitl, tokaitl, tocatl, tokaj</bdi></p>
          <p><bdi lang="nah" dir="ltr">itzcuintzin, itzkwintzin, itscuintsin, itzkuintzin, itskuintsin</bdi></p>
        </aside>
      </div>
    </VillageScroll>
  );
}
