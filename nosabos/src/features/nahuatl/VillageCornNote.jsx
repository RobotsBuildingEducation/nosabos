import { Fragment } from "react";
import { QuestLines } from "./VillageSay.jsx";
import { DogNameSlide, ThanksSlide } from "./VillageWordSlides.jsx";
import { getVillageLinesCopy } from "./villageLinesCopy.js";
import VillageLessonCarousel from "./VillageLessonCarousel.jsx";
import { abueloGreeting, abueloThanks } from "./villageVoice.js";

const [HELLO, ASK, YES] = abueloGreeting;
const [THANKS, MISSES] = abueloThanks;

// Weyitatah's lesson follows his conversation, one idea per slide: the lines
// themselves; Itskuintsin, from his greeting; ¿Tiapismiki? (ti‑ "you",
// apismiki "dying of hunger" and the softer mayana, one verb for three
// people, a question with no question word); Kema and Amo; Tlasokamati; and, once the corn is delivered, his last line taken apart:
// the whole sentence, nikilnamiki (remember, miss), and itlaxkal Huitzilin
// (whose tortillas). Colors follow the other lessons: subject red, verb
// green, the object pointer purple, nouns blue.
function Chip({ className, word, gloss }) {
  return (
    <div className={`note-chip ${className}`}>
      <b lang="nah" dir="ltr">{word}</b>
      <span>{gloss}</span>
    </div>
  );
}

// Word, its pieces, and what it means. `chips` are [className, word, gloss].
function Breakdown({ quest, word, chips, meaning, sentence = false }) {
  return (
    <dl className={`village-word-breakdown${sentence ? " village-word-breakdown--sentence" : ""}`}>
      <div>
        <dt>{quest.word}</dt>
        <dd className="village-note-word" lang="nah" dir="ltr">{word}</dd>
      </div>
      <div>
        <dt>{quest.morphemes}</dt>
        <dd className="village-morphemes">
          {chips.map(([className, chip, gloss], i) => (
            <Fragment key={chip}>
              {i > 0 && <span aria-hidden="true">+</span>}
              <Chip className={className} word={chip} gloss={gloss} />
            </Fragment>
          ))}
        </dd>
      </div>
      <div>
        <dt>{quest.means}</dt>
        <dd className="village-note-meaning">{meaning}</dd>
      </div>
    </dl>
  );
}

// A list of Nahuatl phrases and what each means.
function Patterns({ rows }) {
  return (
    <ul className="village-note-patterns">
      {rows.map(([phrase, meaning]) => (
        <li key={meaning}>
          <b lang="nah" dir="ltr">{phrase}</b>
          <span>{meaning}</span>
        </li>
      ))}
    </ul>
  );
}

const ni = <span className="note-prefix">Ni</span>;
const ti = <span className="note-prefix">Ti</span>;
const apismiki = <span className="note-stem">apismiki</span>;

// When the corn is delivered it opens with the quest's status, as a review
// of everything that was said.
export default function VillageCornNote({ quest, copy, locale, completed, status, onClose }) {
  const lines = getVillageLinesCopy(locale.language);
  const slides = [
    {
      id: "lines",
      content: (
        <QuestLines title={lines.title} lines={[
          { line: HELLO, meaning: lines.abueloHello },
          { line: ASK, meaning: lines.dogHungry },
          { line: YES, meaning: lines.abueloYes },
          { line: THANKS, meaning: lines.abueloThanks },
          { line: MISSES, meaning: lines.abueloMisses },
        ]} />
      ),
    },
    {
      id: "name",
      content: <DogNameSlide quest={quest} lines={lines} stem="itskuin" />,
    },
    {
      id: "you",
      content: (
        <section className="village-note-section">
          <h3>{quest.youTitle}</h3>
          <p className="village-slide-lead">{quest.youLead}</p>
          <Breakdown quest={quest} sentence word={<>¿{ti}{apismiki}?</>} meaning={quest.areYouHungry} chips={[
            ["note-prefix", "ti‑", quest.you],
            ["note-stem", "‑apismiki", quest.hungry],
          ]} />
        </section>
      ),
    },
    {
      id: "apismiki",
      content: (
        <section className="village-note-section">
          <h3>{quest.apisTitle}</h3>
          <p className="village-slide-lead">{quest.apisLead}</p>
          <Breakdown quest={quest} meaning={quest.starving}
            word={<><span className="note-noun">apis</span><span className="note-stem">miki</span></>} chips={[
              ["note-noun", "apis(tli)", quest.hunger],
              ["note-stem", "miki", quest.die],
            ]} />
        </section>
      ),
    },
    {
      id: "mayana",
      content: (
        <section className="village-note-section">
          <h3>{quest.mayanaTitle}</h3>
          <p className="village-slide-lead">{quest.mayanaLead}</p>
          <Patterns rows={[
            [<>{ni}<span className="note-stem">mayana</span></>, quest.nimayana],
            [<>{ni}{apismiki}</>, quest.niapismikiStrong],
          ]} />
        </section>
      ),
    },
    {
      id: "persons",
      content: (
        <section className="village-note-section">
          <h3>{quest.personsTitle}</h3>
          <Patterns rows={[
            [<>{ni}{apismiki}</>, quest.imHungry],
            [<>{ti}{apismiki}</>, quest.youreHungry],
            [<span className="note-stem">Apismiki</span>, quest.theyreHungry],
          ]} />
          <div className="village-morphemes">
            <Chip className="note-prefix" word="ni‑" gloss={quest.I} />
            <Chip className="note-prefix" word="ti‑" gloss={quest.you} />
            <Chip className="note-prefix" word="—" gloss={quest.heShe} />
          </div>
          <p>{quest.personsNote}</p>
        </section>
      ),
    },
    {
      id: "question",
      content: (
        <section className="village-note-section">
          <h3>{quest.questionTitle}</h3>
          <p className="village-slide-lead">{quest.questionLead}</p>
          <Patterns rows={[
            [<>{ti}{apismiki}.</>, quest.youreHungry],
            [<>¿{ti}{apismiki}? ↗</>, quest.areYouHungry],
          ]} />
        </section>
      ),
    },
    {
      id: "yes-no",
      content: (
        <section className="village-note-section">
          <h3>{quest.yesNoTitle}</h3>
          <p className="village-slide-lead">{quest.yesNoLead}</p>
          <Patterns rows={[
            [<span className="note-noun">Kema.</span>, quest.yes],
            [<span className="note-noun">Amo.</span>, quest.no],
            [<><span className="note-noun">Kema,</span> <span className="note-prefix">ni</span>{apismiki}.</>, lines.abueloYes.replace(/[.。।]$/u, "")],
            [<><span className="note-noun">Amo</span> <span className="note-prefix">ni</span>{apismiki}.</>, quest.notHungry],
          ]} />
        </section>
      ),
    },
    {
      id: "thanks",
      content: <ThanksSlide quest={quest} lines={lines} />,
    },
  ];

  // His last line, once the corn is delivered: the whole sentence first,
  // then each half on its own slide.
  if (completed) {
    slides.push(
      {
        id: "tortilla",
        content: (
          <section className="village-note-section">
            <h3>{quest.tortillaTitle}</h3>
            <p className="village-slide-lead">{quest.tortillaLead}</p>
            <div className="village-note-answer">
              <p className="village-note-word" lang="nah" dir="ltr">
                {ni}<span className="note-object">k</span><span className="note-stem">ilnamiki</span>{" "}
                <span className="note-prefix">i</span><span className="note-stem">tlaxkal</span>{" "}
                <span className="note-noun">Huitzilin</span>
              </p>
              <p className="village-note-meaning">{quest.missTortillas}</p>
            </div>
            <Patterns rows={[
              [<>{ni}<span className="note-object">k</span><span className="note-stem">ilnamiki</span></>, quest.rememberIt],
              [<><span className="note-prefix">i</span><span className="note-stem">tlaxkal</span></>, quest.herTortilla],
              [<span className="note-noun">Huitzilin</span>, quest.hummingbird],
            ]} />
          </section>
        ),
      },
      {
        id: "remember",
        content: (
          <section className="village-note-section">
            <h3>{quest.rememberTitle}</h3>
            <p className="village-slide-lead">{quest.rememberNote}</p>
            <Breakdown quest={quest} sentence meaning={quest.rememberIt}
              word={<>{ni}<span className="note-object">k</span><span className="note-stem">ilnamiki</span></>} chips={[
                ["note-prefix", "ni‑", quest.I],
                ["note-object", "‑k‑", quest.it],
                ["note-stem", "‑ilnamiki", quest.remember],
              ]} />
            <p>{quest.pointerNote}</p>
          </section>
        ),
      },
      {
        id: "possession",
        content: (
          <section className="village-note-section">
            <h3>{quest.possessionTitle}</h3>
            <p className="village-slide-lead">{quest.possessionNote}</p>
            <Breakdown quest={quest} meaning={quest.herTortilla}
              word={<><span className="note-prefix">i</span><span className="note-stem">tlaxkal</span></>} chips={[
                ["note-prefix", "i‑", quest.her],
                ["note-stem", "tlaxkal(li)", quest.tortilla],
              ]} />
            <p>{quest.huitzilinNote}</p>
          </section>
        ),
      },
    );
  }

  slides.push({
    id: "spellings",
    content: (
      <aside className="village-note-spellings">
        <h3>{quest.alternateSpellings}</h3>
        <p><bdi lang="nah" dir="ltr">tiapizmiki, tiapismiqui</bdi></p>
        <p><bdi lang="nah" dir="ltr">kema, kemah, quema, quemah, kena, quena</bdi></p>
        {completed && <p><bdi lang="nah" dir="ltr">niquilnamiqui, itlaxcal, Witsilin</bdi></p>}
      </aside>
    ),
  });

  return (
    <VillageLessonCarousel
      label={quest.note}
      kicker={status ? `${status} · ${quest.quest}` : quest.quest}
      title={quest.note}
      slides={slides}
      locale={locale}
      copy={copy}
      onClose={onClose}
    />
  );
}
