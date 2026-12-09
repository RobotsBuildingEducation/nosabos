import { Breakdown, Patterns } from "./VillageLessonParts.jsx";
import VillageLessonCarousel from "./VillageLessonCarousel.jsx";
import { huitzilinNote } from "./villageNoteCopy.js";

// The lesson made from Huitzilin's note, opened as a review once the dog has
// read it to Xochitl. One idea per slide: the note with its meanings; line
// one word by word; line two word by word; the whole note read two ways
// (idiomatic and literal); then one word at a time, piece by piece: mo‑
// "your" beside no‑ and i‑; mitsyolewa, "raises your heart"; tikpiyas with
// the future ‑s; timoskaltis with mo‑ "yourself"; nimitstlasotla, tlaso‑
// from Tlasokamati; ti‑ and mits‑, the two ways to say you; spellings.
// Colors: subject red, verb green, the object purple, nouns blue, the
// future ‑s underlined.
const motlaokol = <><span className="note-prefix">mo</span><span className="note-stem">tlaokol</span></>;
const mitsyolewa = <><span className="note-object">mits</span><span className="note-noun">yol</span><span className="note-stem">ewa</span></>;
const tikpiyas = (
  <><span className="note-prefix">ti</span><span className="note-object">k</span><span className="note-stem">piya</span><span className="note-ending">s</span></>
);
const timoskaltis = (
  <><span className="note-prefix">ti</span><span className="note-object">mo</span><span className="note-stem">skalti</span><span className="note-ending">s</span></>
);
const nimitstlasotla = (
  <><span className="note-prefix">ni</span><span className="note-object">mits</span><span className="note-stem">tlasotla</span></>
);

// A whole line of the note, colored, with what it means word for word.
function NoteLine({ children, meaning }) {
  return (
    <div className="village-note-answer">
      <p className="village-note-word" lang="nah" dir="ltr">{children}</p>
      <p className="village-note-meaning">{meaning}</p>
    </div>
  );
}

export default function VillageLetterNote({ quest, copy, locale, status, onClose }) {
  const slides = [
    {
      id: "note",
      content: (
        <section className="village-note-section">
          <h3>{quest.noteTitle}</h3>
          <p className="village-slide-lead">{quest.noteLead}</p>
          <Patterns className="village-note-patterns--letter"
            rows={huitzilinNote.map((line, i) => [line, quest.translation[i]])} />
        </section>
      ),
    },
    {
      id: "line-one",
      content: (
        <section className="village-note-section">
          <h3>{quest.lineOneTitle}</h3>
          <p className="village-slide-lead">{quest.lineOneLead}</p>
          <NoteLine meaning={quest.literalOne}>Ma {motlaokol} {mitsyolewa};</NoteLine>
          <Patterns rows={[
            [<span key="ma">Ma</span>, quest.let],
            [motlaokol, quest.yourSorrow],
            [mitsyolewa, quest.movesYourHeart],
          ]} />
        </section>
      ),
    },
    {
      id: "line-two",
      content: (
        <section className="village-note-section">
          <h3>{quest.lineTwoTitle}</h3>
          <p className="village-slide-lead">{quest.lineTwoLead}</p>
          <NoteLine meaning={quest.literalTwo}>okachi kwali {tikpiyas} intla {timoskaltis}.</NoteLine>
          <Patterns rows={[
            [<span key="kwali">okachi kwali</span>, quest.better],
            [tikpiyas, quest.youllKeepIt],
            [<span key="intla">intla</span>, quest.ifWord],
            [timoskaltis, quest.youGrow],
          ]} />
        </section>
      ),
    },
    {
      id: "readings",
      content: (
        <section className="village-note-section">
          <h3>{quest.readingsTitle}</h3>
          <p className="village-slide-lead">{quest.readingsLead}</p>
          <dl className="village-note-translations">
            <div>
              <dt>{quest.idiomaticLabel}</dt>
              <dd>{quest.idiomatic}</dd>
            </div>
            <div>
              <dt>{quest.literalLabel}</dt>
              <dd>{quest.literal}</dd>
            </div>
          </dl>
        </section>
      ),
    },
    {
      id: "your",
      content: (
        <section className="village-note-section">
          <h3>{quest.ownersTitle}</h3>
          <p className="village-slide-lead">{quest.ownersLead}</p>
          <Patterns rows={[
            [<><span className="note-prefix">no</span><span className="note-stem">toka</span></>, quest.myName],
            [motlaokol, quest.yourSorrow],
            [<><span className="note-prefix">i</span><span className="note-stem">tlaxkal</span></>, quest.herTortilla],
          ]} />
          <p>{quest.ownersNote}</p>
        </section>
      ),
    },
    {
      id: "heart",
      content: (
        <section className="village-note-section">
          <h3>{quest.heartTitle}</h3>
          <p className="village-slide-lead">{quest.heartLead}</p>
          <Breakdown quest={quest} sentence word={mitsyolewa} meaning={quest.movesYourHeart} chips={[
            ["note-object", "mits‑", quest.youObject],
            ["note-noun", "yol(lotl)", quest.heart],
            ["note-stem", "ewa", quest.raiseLift],
          ]} />
        </section>
      ),
    },
    {
      id: "future",
      content: (
        <section className="village-note-section">
          <h3>{quest.futureTitle}</h3>
          <p className="village-slide-lead">{quest.futureLead}</p>
          <Breakdown quest={quest} sentence word={tikpiyas} meaning={quest.youllKeepIt} chips={[
            ["note-prefix", "ti‑", quest.you],
            ["note-object", "‑k‑", quest.it],
            ["note-stem", "piya", quest.keep],
            ["note-ending", "‑s", quest.will],
          ]} />
        </section>
      ),
    },
    {
      id: "grow",
      content: (
        <section className="village-note-section">
          <h3>{quest.growTitle}</h3>
          <p className="village-slide-lead">{quest.growLead}</p>
          <Breakdown quest={quest} sentence word={timoskaltis} meaning={quest.youGrow} chips={[
            ["note-prefix", "ti‑", quest.you],
            ["note-object", "‑mo‑", quest.yourself],
            ["note-stem", "(i)skalti(a)", quest.raiseWord],
            ["note-ending", "‑s", quest.will],
          ]} />
          <p>{quest.growNote}</p>
        </section>
      ),
    },
    {
      id: "love",
      content: (
        <section className="village-note-section">
          <h3>{quest.loveTitle}</h3>
          <p className="village-slide-lead">{quest.loveLead}</p>
          <Breakdown quest={quest} sentence word={nimitstlasotla} meaning={quest.iLoveYou} chips={[
            ["note-prefix", "ni‑", quest.I],
            ["note-object", "‑mits‑", quest.youObject],
            ["note-stem", "tlasotla", quest.love],
          ]} />
          <p>{quest.loveNote}</p>
        </section>
      ),
    },
    {
      id: "two-you",
      content: (
        <section className="village-note-section">
          <h3>{quest.twoYouTitle}</h3>
          <p className="village-slide-lead">{quest.twoYouLead}</p>
          <Patterns rows={[
            [<><span className="note-prefix">ti</span><span className="note-stem">apismiki</span></>, quest.youreHungry],
            [tikpiyas, quest.youllKeepIt],
            [mitsyolewa, quest.movesYourHeart],
            [nimitstlasotla, quest.iLoveYou],
          ]} />
        </section>
      ),
    },
    {
      id: "spellings",
      content: (
        <aside className="village-note-spellings">
          <h3>{quest.alternateSpellings}</h3>
          <p><bdi lang="nah" dir="ltr">motlaocol, mitzyolehua</bdi></p>
          <p><bdi lang="nah" dir="ltr">ocachi cualli, okachi kuali, tiquipiaz, timozcaltiz</bdi></p>
          <p><bdi lang="nah" dir="ltr">nimitstlasohtla, nimitztlazohtla</bdi></p>
        </aside>
      ),
    },
  ];

  return (
    <VillageLessonCarousel
      label={quest.lesson}
      kicker={status ? `${status} · ${quest.quest}` : quest.quest}
      title={quest.lesson}
      slides={slides}
      locale={locale}
      copy={copy}
      onClose={onClose}
    />
  );
}
