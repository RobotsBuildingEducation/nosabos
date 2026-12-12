import { QuestLines } from "./VillageSay.jsx";
import { Breakdown, Chip, Patterns, QuickCheck } from "./VillageLessonParts.jsx";
import { getLessonCheck } from "./villageCheckCopy.js";
import { getVillageLinesCopy } from "./villageLinesCopy.js";
import VillageLessonCarousel from "./VillageLessonCarousel.jsx";
import { getLessonSpellings } from "./villageSpellings.js";
import { abueloGreeting, abueloThanks } from "./villageVoice.js";

const [HELLO, ASK, YES] = abueloGreeting;
const [THANKS, MISSES] = abueloThanks;

// Weyitatah's lesson follows his conversation, one idea per slide: the lines
// themselves; Sintli (corn); ¿Tiapismiki? (ti‑ "you", apismiki "dying of
// hunger" and the softer mayana, one verb for three people, a question with no
// question word); Kena and Axkanaj; and once the corn is delivered, his last line
// taken apart: the whole sentence, nikilnamiki (remember, miss), and itlaxkal
// Huitzilin (whose tortillas), followed by a quick check and spellings.
// Colors: subject/possessor red, verb green, object pointer purple, nouns blue.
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
          ...(completed ? [
            { line: THANKS, meaning: lines.abueloThanks },
            { line: MISSES, meaning: lines.abueloMisses },
          ] : []),
        ]} />
      ),
    },
    {
      id: "corn",
      content: (
        <section className="village-note-section">
          <h3>{quest.cornTitle}</h3>
          <p className="village-slide-lead">{quest.cornLead}</p>
          <Breakdown quest={quest} meaning={quest.earOfCorn}
            word={<><span className="note-noun">Sin</span><span className="note-ending">tli</span></>} chips={[
              ["note-noun", "sin‑", quest.corn],
              ["note-ending", "‑tli", quest.ending],
            ]} />
        </section>
      ),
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
          <details className="village-note-spellings">
            <summary>{quest.mayanaTitle}</summary>
            <p className="village-slide-lead">{quest.mayanaLead}</p>
            <Patterns rows={[
              [<>{ni}<span className="note-stem">mayana</span></>, quest.nimayana],
              [<>{ni}{apismiki}</>, quest.niapismikiStrong],
            ]} />
          </details>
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
            [<span className="note-noun">Kena.</span>, quest.yes],
            [<span className="note-noun">Axkanaj.</span>, quest.no],
            [<><span className="note-noun">Kena,</span> <span className="note-prefix">ni</span>{apismiki}.</>, lines.abueloYes.replace(/[.。।]$/u, "")],
            [<><span className="note-noun">Axkanaj</span> <span className="note-prefix">ni</span>{apismiki}.</>, quest.notHungry],
          ]} />
        </section>
      ),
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
                <span className="note-prefix">i</span><span className="note-noun">tlaxkal</span>{" "}
                <span className="note-noun">Huitzilin</span>
              </p>
              <p className="village-note-meaning">{quest.missTortillas}</p>
            </div>
            <Patterns rows={[
              [<>{ni}<span className="note-object">k</span><span className="note-stem">ilnamiki</span></>, quest.rememberIt],
              [<><span className="note-prefix">i</span><span className="note-noun">tlaxkal</span></>, quest.herTortilla],
              [<span className="note-noun">Huitzilin</span>, quest.hummingbird],
            ]} />
            <details className="village-note-spellings">
              <summary>{quest.rememberTitle}</summary>
              <p className="village-slide-lead">{quest.rememberNote}</p>
              <Breakdown quest={quest} sentence meaning={quest.rememberIt}
                word={<>{ni}<span className="note-object">k</span><span className="note-stem">ilnamiki</span></>} chips={[
                  ["note-prefix", "ni‑", quest.I],
                  ["note-object", "‑k‑", quest.it],
                  ["note-stem", "‑ilnamiki", quest.remember],
                ]} />
              <p>{quest.pointerNote}</p>
            </details>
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
              word={<><span className="note-prefix">i</span><span className="note-noun">tlaxkal</span></>} chips={[
                ["note-prefix", "i‑", quest.her],
                ["note-noun", "tlaxkal(li)", quest.tortilla],
              ]} />
            <p>{quest.huitzilinNote}</p>
          </section>
        ),
      },
    );
  }

  slides.push(
    {
      id: "check",
      content: <QuickCheck check={getLessonCheck("centli", locale.language)} />,
    },
  );

  return (
    <VillageLessonCarousel
      label={quest.note}
      kicker={status ? `${status} · ${quest.quest}` : quest.quest}
      title={quest.note}
      slides={slides}
      spellings={getLessonSpellings("centli", locale.language)}
      locale={locale}
      copy={copy}
      onClose={onClose}
    />
  );
}
