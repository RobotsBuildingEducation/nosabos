import { QuestLines } from "./VillageSay.jsx";
import { DogNameSlide, ThanksSlide } from "./VillageWordSlides.jsx";
import { getVillageLinesCopy } from "./villageLinesCopy.js";
import VillageLessonCarousel from "./VillageLessonCarousel.jsx";
import { abueloGreeting, abueloThanks } from "./villageVoice.js";

const [HELLO, ASK, YES] = abueloGreeting;
const [THANKS, MISSES] = abueloThanks;

// The lesson Abuelo's quest teaches: centli and the ‑tli ending again, ti‑
// ("you") beside ni‑ ("I"), one verb across three people, and a yes/no
// question with no question word (¿Tiapismiki? Kena). Once the corn is
// delivered, a last slide takes apart what Abuelo said: Nikilnamiki itlaxkal
// Huitzilin. Colors follow the bone lesson: subject red, verb green, the
// object pointer purple.
function Chip({ className, word, gloss }) {
  return (
    <div className={`note-chip ${className}`}>
      <b lang="nah" dir="ltr">{word}</b>
      <span>{gloss}</span>
    </div>
  );
}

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
      id: "corn",
      content: (
        <>
          <p className="village-note-goal">{quest.goal}</p>
          <section className="village-note-section">
            <h3>{quest.cornTitle}</h3>
            <p className="village-slide-lead">{quest.cornLead}</p>
            <dl className="village-word-breakdown">
              <div>
                <dt>{quest.word}</dt>
                <dd className="village-note-word" lang="nah" dir="ltr">
                  <span className="note-stem">cen</span><span className="note-ending">tli</span>
                </dd>
              </div>
              <div>
                <dt>{quest.morphemes}</dt>
                <dd className="village-morphemes">
                  <Chip className="note-stem" word="cen" gloss={quest.corn} />
                  <span aria-hidden="true">+</span>
                  <Chip className="note-ending" word="‑tli" gloss={quest.ending} />
                </dd>
              </div>
              <div>
                <dt>{quest.means}</dt>
                <dd className="village-note-meaning">{quest.earOfCorn}</dd>
              </div>
            </dl>
          </section>
        </>
      ),
    },
    {
      id: "you",
      content: (
        <section className="village-note-section">
          <h3>{quest.youTitle}</h3>
          <p className="village-slide-lead">{quest.youLead}</p>
          <dl className="village-word-breakdown village-word-breakdown--sentence">
            <div>
              <dt>{quest.word}</dt>
              <dd className="village-note-word" lang="nah" dir="ltr">
                ¿<span className="note-prefix">Ti</span><span className="note-stem">apismiki</span>?
              </dd>
            </div>
            <div>
              <dt>{quest.morphemes}</dt>
              <dd className="village-morphemes">
                <Chip className="note-prefix" word="ti‑" gloss={quest.you} />
                <span aria-hidden="true">+</span>
                <Chip className="note-stem" word="‑apismiki" gloss={quest.hungry} />
              </dd>
            </div>
            <div>
              <dt>{quest.means}</dt>
              <dd className="village-note-meaning">{quest.areYouHungry}</dd>
            </div>
          </dl>
        </section>
      ),
    },
    {
      id: "persons",
      content: (
        <section className="village-note-section">
          <h3>{quest.personsTitle}</h3>
          <ul className="village-note-patterns">
            <li>
              <b lang="nah" dir="ltr"><span className="note-prefix">Ni</span><span className="note-stem">apismiki</span></b>
              <span>{quest.imHungry}</span>
            </li>
            <li>
              <b lang="nah" dir="ltr"><span className="note-prefix">Ti</span><span className="note-stem">apismiki</span></b>
              <span>{quest.youreHungry}</span>
            </li>
            <li>
              <b lang="nah" dir="ltr"><span className="note-stem">Apismiki</span></b>
              <span>{quest.theyreHungry}</span>
            </li>
          </ul>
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
          <ul className="village-note-patterns">
            <li>
              <b lang="nah" dir="ltr"><span className="note-prefix">Ti</span><span className="note-stem">apismiki</span>.</b>
              <span>{quest.youreHungry}</span>
            </li>
            <li>
              <b lang="nah" dir="ltr">¿<span className="note-prefix">Ti</span><span className="note-stem">apismiki</span>? ↗</b>
              <span>{quest.areYouHungry}</span>
            </li>
          </ul>
          <aside className="village-note-greeting">
            <div>
              <strong lang="nah" dir="ltr">Kena</strong>
              <span>{quest.yes}</span>
            </div>
            <div>
              <strong lang="nah" dir="ltr">Amo</strong>
              <span>{quest.no}</span>
            </div>
          </aside>
        </section>
      ),
    },
  ];

  slides.push({
    id: "thanks",
    content: <ThanksSlide quest={quest} lines={lines} />,
  });

  if (completed) {
    slides.push({
      id: "tortilla",
      content: (
        <section className="village-note-section">
          <h3>{quest.tortillaTitle}</h3>
          <p className="village-slide-lead">{quest.tortillaLead}</p>
          <div className="village-note-answer">
            <p className="village-note-word" lang="nah" dir="ltr">
              <span className="note-prefix">Ni</span><span className="note-object">k</span><span className="note-stem">ilnamiki</span>{" "}
              <span className="note-prefix">i</span><span className="note-stem">tlaxkal</span> Huitzilin
            </p>
            <div className="village-morphemes">
              <Chip className="note-prefix" word="ni‑" gloss={quest.I} />
              <span aria-hidden="true">+</span>
              <Chip className="note-object" word="‑k‑" gloss={quest.it} />
              <span aria-hidden="true">+</span>
              <Chip className="note-stem" word="‑ilnamiki" gloss={quest.remember} />
              <span aria-hidden="true">·</span>
              <Chip className="note-prefix" word="i‑" gloss={quest.her} />
              <span aria-hidden="true">+</span>
              <Chip className="note-stem" word="‑tlaxkal" gloss={quest.tortilla} />
            </div>
            <p className="village-note-meaning">{quest.missTortillas}</p>
          </div>
          <p>{quest.possessionNote}</p>
        </section>
      ),
    });
  }

  slides.push({
    id: "spellings",
    content: (
      <aside className="village-note-spellings">
        <h3>{quest.alternateSpellings}</h3>
        <p><bdi lang="nah" dir="ltr">sintli, sentli, centli</bdi></p>
        <p><bdi lang="nah" dir="ltr">tiapizmiki, tiapismiqui</bdi></p>
        <p><bdi lang="nah" dir="ltr">quena, kena</bdi></p>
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
