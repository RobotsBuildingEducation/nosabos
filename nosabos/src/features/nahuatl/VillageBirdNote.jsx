import { QuestLines } from "./VillageSay.jsx";
import { Breakdown, Chip, Patterns, QuickCheck } from "./VillageLessonParts.jsx";
import { getLessonCheck } from "./villageCheckCopy.js";
import { getVillageLinesCopy } from "./villageLinesCopy.js";
import VillageLessonCarousel from "./VillageLessonCarousel.jsx";
import { getLessonSpellings } from "./villageSpellings.js";
import { getVillageDescentCopy } from "./villageDescentCopy.js";
import { reunionLines, hummingbirdCall } from "./villageVoice.js";

// The lesson made from part five, opened as a review once the dog has found
// Huitzilin, and from the quest log after. It follows the conversation, one
// idea per slide: the lines themselves; Xinechtoka taken apart; xi‑, which
// turns "you follow me" into "follow me!"; nech‑ and mits‑, me and you on
// the receiving end; na and ta, I and you as words of their own;
// ¿Tlen tikchiwa nikan? word by word, then tikchiwa piece by piece; Nipaki;
// Nimitstlasotla, now said to the dog; quick check; spellings.
// Colors: subject red, verb green, object purple, nouns blue.
const xinechtoka = (
  <><span className="note-prefix">xi</span><span className="note-object">nech</span><span className="note-stem">toka</span></>
);
const tinechtoka = (
  <><span className="note-prefix">ti</span><span className="note-object">nech</span><span className="note-stem">toka</span></>
);
const nimitstlasotla = (
  <><span className="note-prefix">ni</span><span className="note-object">mits</span><span className="note-stem">tlasotla</span></>
);
const mitsyolewa = (
  <><span className="note-object">mits</span><span className="note-noun">yol</span><span className="note-stem">ewa</span></>
);
const tikchiwa = (
  <><span className="note-prefix">ti</span><span className="note-object">k</span><span className="note-stem">chiwa</span></>
);
const nipaki = <><span className="note-prefix">Ni</span><span className="note-stem">paki</span></>;

export default function VillageBirdNote({ quest, copy, locale, status, onClose }) {
  const lines = getVillageLinesCopy(locale.language);
  const [IS_IT_YOU, ITS_ME, WHAT_HERE, HAPPY, REQUEST] = reunionLines(getVillageDescentCopy(locale.language).gloss);
  const slides = [
    {
      id: "lines",
      content: (
        <QuestLines title={lines.title} lines={[
          { line: hummingbirdCall[0], meaning: lines.birdFollow },
          { line: IS_IT_YOU, meaning: lines.huitzilinIsItYou },
          { line: ITS_ME, meaning: lines.dogItsMe },
          { line: WHAT_HERE, meaning: lines.huitzilinWhatHere },
          { line: HAPPY, meaning: lines.huitzilinHappy },
          { line: REQUEST, meaning: REQUEST.gloss },
        ]} />
      ),
    },
    {
      id: "follow",
      content: (
        <section className="village-note-section">
          <h3>{quest.followTitle}</h3>
          <p className="village-slide-lead">{quest.followLead}</p>
          <Breakdown quest={quest} sentence word={<>¡{xinechtoka}!</>} meaning={quest.followMe} chips={[
            ["note-prefix", "xi‑", quest.command],
            ["note-object", "‑nech‑", quest.meObject],
            ["note-stem", "toka", quest.follow],
          ]} />
          {quest.followNote && <p>{quest.followNote}</p>}
        </section>
      ),
    },
    {
      id: "command",
      content: (
        <section className="village-note-section">
          <h3>{quest.commandTitle}</h3>
          <p className="village-slide-lead">{quest.commandLead}</p>
          <Patterns rows={[
            [<>{tinechtoka}.</>, quest.youFollowMe],
            [<>¿{tinechtoka}? ↗</>, quest.areYouFollowingMe],
            [<>¡{xinechtoka}!</>, quest.followMe],
          ]} />
          <div className="village-morphemes">
            <Chip className="note-prefix" word="ti‑" gloss={quest.you} />
            <span aria-hidden="true">→</span>
            <Chip className="note-prefix" word="xi‑" gloss={quest.command} />
          </div>
        </section>
      ),
    },
    {
      id: "receiver",
      content: (
        <section className="village-note-section">
          <h3>{quest.receiverTitle}</h3>
          <p className="village-slide-lead">{quest.receiverLead}</p>
          <Patterns rows={[
            [xinechtoka, quest.followMe],
            [nimitstlasotla, quest.iLoveYou],
            [mitsyolewa, quest.movesYourHeart],
          ]} />
          <div className="village-morphemes">
            <Chip className="note-object" word="nech‑" gloss={quest.meObj} />
            <Chip className="note-object" word="mits‑" gloss={quest.youObj} />
          </div>
        </section>
      ),
    },
    {
      id: "pronouns",
      content: (
        <section className="village-note-section">
          <h3>{quest.pronounsTitle}</h3>
          <p className="village-slide-lead">{quest.pronounsLead}</p>
          <Patterns rows={[
            [<>¿<span className="note-prefix">Ta</span>?</>, quest.isItYou],
            [<><span className="note-noun">Kena,</span> <span className="note-prefix">na</span>.</>, quest.itsMe],
          ]} />
          <div className="village-morphemes">
            <Chip className="note-prefix" word="na · ni‑" gloss={quest.I} />
            <Chip className="note-prefix" word="ta · ti‑" gloss={quest.you} />
          </div>
        </section>
      ),
    },
    {
      id: "what",
      content: (
        <section className="village-note-section">
          <h3>{quest.whatTitle}</h3>
          <p className="village-slide-lead">{quest.whatLead}</p>
          <div className="village-note-answer">
            <p className="village-note-word" lang="nah" dir="ltr">¿Tlen {tikchiwa} nikan?</p>
            <p className="village-note-meaning">{quest.whatAreYouDoingHere}</p>
          </div>
          <Patterns rows={[
            [<span key="tlen">tlen</span>, quest.what],
            [tikchiwa, quest.youDoIt],
            [<span key="nikan">nikan</span>, quest.here],
          ]} />
        </section>
      ),
    },
    {
      id: "do",
      content: (
        <section className="village-note-section">
          <h3>{quest.doTitle}</h3>
          <p className="village-slide-lead">{quest.doLead}</p>
          <Breakdown quest={quest} sentence word={tikchiwa} meaning={quest.youDoIt} chips={[
            ["note-prefix", "ti‑", quest.you],
            ["note-object", "‑k‑", quest.it],
            ["note-stem", "chiwa", quest.doMake],
          ]} />
        </section>
      ),
    },
    {
      id: "happy",
      content: (
        <section className="village-note-section">
          <h3>{quest.happyTitle}</h3>
          <p className="village-slide-lead">{quest.happyLead}</p>
          <Breakdown quest={quest} sentence word={<>¡{nipaki}!</>} meaning={quest.imHappy} chips={[
            ["note-prefix", "ni‑", quest.I],
            ["note-stem", "paki", quest.beHappy],
          ]} />
        </section>
      ),
    },
    {
      id: "love",
      content: (
        <section className="village-note-section">
          <h3>{quest.loveTitle}</h3>
          <p className="village-slide-lead">{quest.loveLead}</p>
          <Patterns rows={[
            [<>{nimitstlasotla}, <span className="note-noun">Xochi</span>.</>, quest.inHerNote],
            [<>{nimitstlasotla}, <span className="note-noun">Itskwintsin</span>.</>, quest.byTheRiver],
          ]} />
        </section>
      ),
    },
    {
      id: "check",
      content: <QuickCheck check={getLessonCheck("huitzilin", locale.language)} />,
    },
  ];

  return (
    <VillageLessonCarousel
      label={quest.lesson}
      kicker={status ? `${status} · ${quest.quest}` : quest.quest}
      title={quest.lesson}
      slides={slides}
      spellings={getLessonSpellings("huitzilin", locale.language)}
      locale={locale}
      copy={copy}
      onClose={onClose}
    />
  );
}
