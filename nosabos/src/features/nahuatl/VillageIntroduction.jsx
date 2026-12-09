import { useId, useState } from "react";
import { QuestLines } from "./VillageSay.jsx";
import { DogNameSlide } from "./VillageWordSlides.jsx";
import { getVillageLinesCopy } from "./villageLinesCopy.js";
import VillageLessonCarousel from "./VillageLessonCarousel.jsx";
import VillageScroll, { ScrollClose } from "./VillageScroll.jsx";
import { introductionLine } from "./villageQuest.js";
import { greeting, repeatGreeting } from "./villageVoice.js";

// Without onLearn (a quest whose lesson waits until it's done) the notice
// just continues. `lineLang` marks a completing line that isn't in Nahuatl.
export function VillageQuestNotice({ quest, next, locale, introduction, lineLang, onLearn, onClose }) {
  const complete = Boolean(introduction);
  const status = complete ? quest.completed : quest.started;
  const learnable = !complete && Boolean(onLearn);

  return (
    <VillageScroll label={status} dir={locale.pageDirection} className="village-scroll--under-hud" tone="gold"
      onClose={onClose}>
      <header className="village-quest-header">
        <p className="codex-kicker">{status}</p>
        <h2>{quest.quest}</h2>
        <ScrollClose label={locale.translations.close} onClose={onClose} />
      </header>
      <div className="village-quest-footer">
        {complete && (lineLang
          ? <p className="village-spoken village-spoken--support" lang={lineLang} dir="auto">{introduction}</p>
          : <p className="village-spoken" lang="nah" dir="ltr">{introduction}</p>)}
        <button type="button" className="codex-action" data-scroll-focus onClick={learnable ? onLearn : onClose}>
          {learnable ? quest.learn : next}
        </button>
      </div>
    </VillageScroll>
  );
}

export function VillageIntroductionNote({ quest, copy, locale, completed, onComplete, onClose }) {
  const [name, setName] = useState("");
  const nameId = useId();
  const playerName = name.trim();
  const lines = getVillageLinesCopy(locale.language);

  const slides = [
    {
      id: "lines",
      content: (
        <QuestLines title={lines.title} lines={[
          { line: greeting[0], meaning: lines.dogIntro },
          { line: greeting[1], meaning: lines.xochitlHello },
          { line: repeatGreeting[0], meaning: lines.xochitlRepeat },
        ]} />
      ),
    },
    {
      id: "word",
      content: (
        <>
          <p className="village-slide-lead">{quest.agglutination}</p>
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
        </>
      ),
    },
    {
      id: "rules",
      content: (
        <section className="village-note-section">
          <h3>{quest.grammar}</h3>
          <p>{quest.sentence}</p>
          <p>{quest.endings}</p>
          <div className="village-word-steps" lang="nah" dir="ltr">
            <span className="note-chip note-stem">toka</span>
            <span aria-hidden="true">+</span>
            <span className="note-chip note-ending">‑tl</span>
            <span aria-hidden="true">→</span>
            <span className="note-chip"><span className="note-stem">toka</span><span className="note-ending">tl</span></span>
          </div>
        </section>
      ),
    },
    {
      id: "formation",
      content: (
        <section className="village-note-section">
          <div className="village-word-steps village-word-steps--hero" lang="nah" dir="ltr">
            <span className="note-chip"><span className="note-stem">toka</span><span className="note-ending">tl</span></span>
            <span aria-hidden="true">→</span>
            <span className="note-chip note-stem">toka</span>
            <span aria-hidden="true">→</span>
            <span className="note-chip"><span className="note-prefix">no</span><span className="note-stem">toka</span></span>
          </div>
          <p>{quest.formation}</p>
        </section>
      ),
    },
    {
      id: "name",
      content: <DogNameSlide quest={quest} lines={lines} />,
    },
    {
      id: "greeting",
      content: (
        <>
          <aside className="village-note-greeting">
            <div>
              <strong lang="nah" dir="ltr">Piyali</strong>
              <span>{quest.hello}</span>
            </div>
            <p>{quest.greeting}</p>
          </aside>
          <aside className="village-note-spellings">
            <h3>{quest.alternateSpellings}</h3>
            <p><bdi lang="nah" dir="ltr">tocaitl, tokaitl, tocatl, tokaj</bdi></p>
            <p><bdi lang="nah" dir="ltr">itzcuintzin, itzkwintzin, itscuintsin, itzkuintzin, itskuintsin</bdi></p>
          </aside>
        </>
      ),
    },
  ];

  if (!completed) {
    slides.push({
      id: "introduce",
      hideNext: true,
      content: (
        <form className="village-intro-form village-intro-form--slide" onSubmit={(event) => {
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
      ),
    });
  }

  return (
    <VillageLessonCarousel
      label={quest.note}
      kicker={quest.quest}
      title={quest.note}
      slides={slides}
      locale={locale}
      copy={copy}
      onClose={onClose}
    />
  );
}
