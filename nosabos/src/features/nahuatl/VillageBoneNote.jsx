import { useState } from "react";
import { QuestLines } from "./VillageSay.jsx";
import { ThanksSlide } from "./VillageWordSlides.jsx";
import { getVillageLinesCopy } from "./villageLinesCopy.js";
import VillageLessonCarousel from "./VillageLessonCarousel.jsx";
import { getLessonSpellings } from "./villageSpellings.js";
import { xolotlEating, xolotlGreeting, xolotlThanks } from "./villageVoice.js";

// The lesson Xolotl's quest teaches: subject/verb/object building blocks,
// how Nahuatl attaches the subject and -k- object pointer to the verb
// (Nikkwa omitl), pattern practice, and a mini-challenge (Nikitta kalli).
// Colors follow each role across every slide: subject red, verb green,
// object and object pointer purple so the pointer visually links to its object.
function Chip({ className, word, gloss }) {
  return (
    <div className={`note-chip ${className}`}>
      <b lang="nah" dir="ltr">{word}</b>
      <span>{gloss}</span>
    </div>
  );
}

export default function VillageBoneNote({
  quest, copy, locale, completed = false, status = "", initialSlide = null, onSlide, onClose,
}) {
  const [revealed, setRevealed] = useState(false);
  const lines = getVillageLinesCopy(locale.language);

  const slides = [
    {
      id: "lines",
      content: (
        <QuestLines title={lines.title} lines={[
          { line: xolotlGreeting[0], meaning: lines.xolotlWants },
          { line: xolotlEating[0], meaning: lines.xolotlBone },
          ...(completed ? [{ line: xolotlThanks[0], meaning: lines.xolotlThanks }] : []),
        ]} />
      ),
    },
    {
      id: "blocks",
      content: (
        <>
          {!completed && <p className="village-note-goal">{quest.goal}</p>}
          <section className="village-note-section">
            <h3>{quest.blocksTitle}</h3>
            <p className="village-slide-lead">{quest.blocksLead}</p>
            <ul className="village-note-parts">
              <li>
                <b className="note-prefix">{quest.subjectLabel}:</b>{" "}
                <span>{quest.subjectDesc}</span>
              </li>
              <li>
                <b className="note-stem">{quest.verbLabel}:</b>{" "}
                <span>{quest.verbDesc}</span>
              </li>
              <li>
                <b className="note-object">{quest.objectLabel}:</b>{" "}
                <span>{quest.objectDesc}</span>
              </li>
            </ul>
            <dl className="village-note-contrast">
              <div>
                <dt><b>{quest.intransitiveLabel}</b> <span>({quest.intransitiveTag})</span></dt>
                <dd>{quest.intransitive}</dd>
              </div>
              <div>
                <dt><b>{quest.transitiveLabel}</b> <span>({quest.transitiveTag})</span></dt>
                <dd>{quest.transitive}</dd>
              </div>
            </dl>
          </section>
        </>
      ),
    },
    {
      id: "intransitive",
      content: (
        <section className="village-note-section">
          <h3>{quest.intransitiveBuildTitle}</h3>
          <p className="village-slide-lead">{quest.intransitiveBuildLead}</p>
          <div className="village-word-steps village-word-steps--hero">
            <span className="note-chip note-prefix">{quest.subjectLabel}</span>
            <span aria-hidden="true">+</span>
            <span className="note-chip note-stem">{quest.verbLabel}</span>
          </div>
          <dl className="village-word-breakdown village-word-breakdown--sentence">
            <div>
              <dt>{quest.word}</dt>
              <dd className="village-note-word" lang="nah" dir="ltr">
                <span className="note-prefix">Ni</span><span className="note-stem">kochi</span>
              </dd>
            </div>
            <div>
              <dt>{quest.morphemes}</dt>
              <dd className="village-morphemes">
                <Chip className="note-prefix" word="ni‑" gloss={quest.I} />
                <span aria-hidden="true">+</span>
                <Chip className="note-stem" word="‑kochi" gloss={quest.sleep} />
              </dd>
            </div>
            <div>
              <dt>{quest.means}</dt>
              <dd className="village-note-meaning">{quest.iSleep}</dd>
            </div>
          </dl>
          <p>{quest.intransitiveBuildNote}</p>
        </section>
      ),
    },
    {
      id: "magnet",
      content: (
        <section className="village-note-section">
          <h3>{quest.magnetTitle}</h3>
          <p className="village-slide-lead">{quest.magnetLead}</p>
          <p>{quest.magnetNahuatl}</p>
          <div className="village-formula-stack">
            <div className="village-formula-row">
              <p className="village-formula-label">{quest.magnetGeneralLabel}</p>
              <div className="village-word-steps village-word-steps--hero">
                <span className="note-chip note-prefix">{quest.subjectLabel}</span>
                <span aria-hidden="true">+</span>
                <span className="note-chip note-object">{quest.placeholderLabel}</span>
                <span aria-hidden="true">+</span>
                <span className="note-chip note-stem">{quest.verbLabel}</span>
              </div>
            </div>
            <div className="village-formula-row">
              <p className="village-formula-label">{quest.magnetSpecificLabel}</p>
              <div className="village-word-steps village-word-steps--hero">
                <span className="note-chip note-prefix">{quest.subjectLabel}</span>
                <span aria-hidden="true">+</span>
                <span className="note-chip note-object">{quest.pointerLabel}</span>
                <span aria-hidden="true">+</span>
                <span className="note-chip note-stem">{quest.verbLabel}</span>
                <span aria-hidden="true">→</span>
                <span className="note-chip note-object">{quest.outsideObjectLabel}</span>
              </div>
            </div>
          </div>
        </section>
      ),
    },
    {
      id: "general",
      content: (
        <section className="village-note-section">
          <h3>{quest.generalTitle}</h3>
          <p className="village-slide-lead">{quest.generalLead}</p>
          <dl className="village-word-breakdown village-word-breakdown--sentence">
            <div>
              <dt>{quest.word}</dt>
              <dd className="village-note-word" lang="nah" dir="ltr">
                <span className="note-prefix">Ni</span><span className="note-object">tla</span><span className="note-stem">kwa</span>
              </dd>
            </div>
            <div>
              <dt>{quest.morphemes}</dt>
              <dd className="village-morphemes">
                <Chip className="note-prefix" word="ni‑" gloss={quest.I} />
                <span aria-hidden="true">+</span>
                <Chip className="note-object" word="‑tla‑" gloss={quest.something} />
                <span aria-hidden="true">+</span>
                <Chip className="note-stem" word="‑kwa" gloss={quest.eat} />
              </dd>
            </div>
            <div>
              <dt>{quest.means}</dt>
              <dd className="village-note-meaning">{quest.eatGeneral}</dd>
            </div>
          </dl>
          <p>{quest.generalTakeaway}</p>
        </section>
      ),
    },
    {
      id: "pointer",
      content: (
        <section className="village-note-section">
          <h3>{quest.pointerTitle}</h3>
          <p className="village-slide-lead">{quest.pointerLead}</p>
          <dl className="village-word-breakdown village-word-breakdown--sentence">
            <div>
              <dt>{quest.word}</dt>
              <dd className="village-note-word" lang="nah" dir="ltr">
                <span className="note-prefix">Ni</span><span className="note-object">k</span>
                <span className="note-stem">kwa</span> <span className="note-object">omitl</span>
              </dd>
            </div>
            <div>
              <dt>{quest.morphemes}</dt>
              <dd className="village-morphemes">
                <Chip className="note-prefix" word="ni‑" gloss={quest.I} />
                <span aria-hidden="true">+</span>
                <Chip className="note-object" word="‑k‑" gloss={quest.it} />
                <span aria-hidden="true">+</span>
                <Chip className="note-stem" word="‑kwa" gloss={quest.eat} />
                <span aria-hidden="true">·</span>
                <Chip className="note-object" word="omitl" gloss={quest.bone} />
              </dd>
            </div>
            <div>
              <dt>{quest.means}</dt>
              <dd className="village-note-meaning">{quest.eatBone}</dd>
            </div>
          </dl>
          <p>{quest.pointerTakeaway}</p>
        </section>
      ),
    },
    {
      id: "warning",
      content: (
        <aside className="village-note-warning">
          <p className="codex-kicker">{quest.warningLabel}</p>
          <h3>{quest.warningTitle}</h3>
          <p className="village-slide-lead">{quest.warningBody}</p>
        </aside>
      ),
    },
    {
      id: "swap",
      content: (
        <section className="village-note-section">
          <h3>{quest.swapTitle}</h3>
          <p className="village-slide-lead">{quest.swapLead}</p>
          <ul className="village-note-patterns">
            <li>
              <b lang="nah" dir="ltr">
                <span className="note-prefix">Ni</span><span className="note-object">k</span><span className="note-stem">kwa</span>{" "}
                <span className="note-object">omitl</span>
              </b>
              <span>{quest.eatBone}</span>
            </li>
            <li>
              <b lang="nah" dir="ltr">
                <span className="note-prefix">Ni</span><span className="note-object">k</span><span className="note-stem">kwa</span>{" "}
                <span className="note-object">tlaxkalli</span>
              </b>
              <span>{quest.eatTortilla}</span>
            </li>
            <li>
              <b lang="nah" dir="ltr">
                <span className="note-prefix">Ni</span><span className="note-object">k</span><span className="note-stem">kwa</span>{" "}
                <span className="note-object">nakatl</span>
              </b>
              <span>{quest.eatMeat}</span>
            </li>
          </ul>
          <p>{quest.swapNote}</p>
        </section>
      ),
    },
    ...(completed ? [{
      id: "thanks",
      content: <ThanksSlide line={xolotlThanks[0]} lines={lines} />,
    }] : []),
    {
      id: "check",
      content: (
        <section className="village-note-section">
          <h3>{quest.checkTitle}</h3>
          <p className="village-slide-lead">{quest.checkLead}</p>
          <div className="village-note-check">
            <p>{quest.checkPrompt}</p>
            {!revealed ? (
              <button
                type="button"
                className="codex-action"
                onClick={() => setRevealed(true)}
              >
                {quest.revealAnswer}
              </button>
            ) : (
              <div className="village-note-answer" aria-live="polite">
                <p className="village-note-word" lang="nah" dir="ltr">
                  <span className="note-prefix">Ni</span><span className="note-object">k</span>
                  <span className="note-stem">itta</span> <span className="note-object">kalli</span>
                </p>
                <div className="village-morphemes">
                  <Chip className="note-prefix" word="ni‑" gloss={quest.I} />
                  <span aria-hidden="true">+</span>
                  <Chip className="note-object" word="‑k‑" gloss={quest.itShort} />
                  <span aria-hidden="true">+</span>
                  <Chip className="note-stem" word="‑itta" gloss={quest.see} />
                  <span aria-hidden="true">·</span>
                  <Chip className="note-object" word="kalli" gloss={quest.house} />
                </div>
              </div>
            )}
          </div>
        </section>
      ),
    },
  ];

  return (
    <VillageLessonCarousel
      label={quest.note}
      kicker={status ? `${status} · ${quest.quest}` : quest.quest}
      title={quest.note}
      slides={slides}
      spellings={getLessonSpellings("omitl", locale.language)}
      initialSlide={initialSlide}
      onSlide={onSlide}
      locale={locale}
      copy={copy}
      onClose={onClose}
    />
  );
}
