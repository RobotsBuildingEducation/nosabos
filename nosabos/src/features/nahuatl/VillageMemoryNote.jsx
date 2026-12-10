import { AlternateSpellings, Breakdown, Patterns } from "./VillageLessonParts.jsx";
import VillageLessonCarousel from "./VillageLessonCarousel.jsx";
import { levelById } from "./mictlanLevels.js";
import { getVillageIntroCopy } from "./villageIntroCopy.js";
import { getMemoryLessonCopy } from "./villageMemoryLessonCopy.js";
import { getLessonSpellings } from "./villageSpellings.js";

// The Nahuatl taken apart on each level's word-by-word slide, in the order of
// `words.rows[levelId]` (villageDescentCopy.js), plus optional extra rows
// (`EXTRA_PIECES`, glossed in villageMemoryLessonCopy.js).
const PIECES = {
  tepeme: [<span key="amo" className="note-noun">amo</span>, "axkan", "mostla"],
  iztepetl: [
    <><span className="note-prefix">no</span><span className="note-stem">ma</span></>,
    <><span className="note-prefix">no</span><span className="note-stem">ma</span><span className="note-ending">wan</span></>,
    <><span className="note-object">ki</span><span className="note-stem">mati</span><span className="note-ending">j</span></>,
    <><span className="note-prefix">xi</span><span className="note-object">k</span><span className="note-stem">itta</span></>,
    <><span className="note-prefix">xi</span><span className="note-object">k</span><span className="note-stem">chiwa</span></>,
  ],
  itzehecayan: [
    <><span className="note-prefix">xi</span><span className="note-object">tla</span><span className="note-stem">kwa</span></>,
    <><span className="note-prefix">ni</span><span className="note-object">tla</span><span className="note-stem">kwa</span><span className="note-ending">s</span></>,
    "nikan nika",
  ],
  paniecatacoyan: [
    <><span className="note-prefix">xi</span><span className="note-object">k</span><span className="note-stem">toka</span></>,
    <><span className="note-prefix">xi</span><span className="note-object">kin</span><span className="note-stem">toka</span></>,
    <span key="crops" className="note-noun">sintli, etl, ayojtli, chilli</span>,
  ],
  timiminaloyan: [
    "ipan", "itlan",
    <><span className="note-prefix">ni</span><span className="note-object">mo</span><span className="note-stem">kwepa</span><span className="note-ending">s</span></>,
  ],
  teocoyocualoyan: [
    <><span className="note-prefix">ni</span><span className="note-object">mo</span><span className="note-noun">yol</span><span className="note-stem">kokoa</span></>,
    <><span className="note-prefix">ni</span><span className="note-object">k</span><span className="note-stem">machtij</span></>,
    <><span className="note-prefix">mo</span><span className="note-noun">nan</span><span className="note-ending">tsin</span></>,
    <><span className="note-prefix">xi</span><span className="note-object">mo</span><span className="note-stem">machti</span></>,
  ],
  apochcalolca: [
    <><span className="note-prefix">xi</span><span className="note-stem">kochi</span></>,
    <><span className="note-prefix">no</span><span className="note-noun">xochi</span><span className="note-ending">tsin</span></>,
    "nikan nika",
  ],
  chicunamictlan: [
    "¿Akin ta?",
    <><span className="note-prefix">mo</span><span className="note-noun">yeyan</span></>,
    <><span className="note-prefix">xi</span><span className="note-object">k</span><span className="note-stem">maka</span></>,
    "se",
  ],
};

// Extra pattern highlights that tie back to earlier lessons (glossed in
// villageMemoryLessonCopy.js as `extraGlosses`).
const EXTRA_PIECES = {
  timiminaloyan: [
    <><span className="note-prefix">ni</span><span className="note-noun">a</span><span className="note-stem">miki</span><span className="note-ending">s</span></>,
  ],
  chicunamictlan: [
    <><span className="note-prefix">ni</span><span className="note-object">mo</span><span className="note-stem">sewi</span><span className="note-ending">s</span></>,
  ],
};

// One signature morpheme breakdown per level, matching Act 1's color coding:
// subject/possessor red (note-prefix), object/reflexive purple (note-object),
// noun/root blue (note-noun), verb stem green (note-stem), endings underlined
// (note-ending).
const SPOTLIGHTS = {
  tepeme: {
    sentence: true,
    word: <><span className="note-prefix">ni</span><span className="note-object">k</span><span className="note-stem">chiwa</span><span className="note-ending">ya</span></>,
    chips: [["note-prefix", "ni‑"], ["note-object", "‑k‑"], ["note-stem", "chiwa"], ["note-ending", "‑ya"]],
  },
  iztepetl: {
    sentence: false,
    word: <><span className="note-prefix">no</span><span className="note-stem">ma</span><span className="note-ending">wan</span></>,
    chips: [["note-prefix", "no‑"], ["note-stem", "ma(itl)"], ["note-ending", "‑wan"]],
  },
  itzehecayan: {
    sentence: true,
    word: <><span className="note-prefix">ni</span><span className="note-object">tla</span><span className="note-stem">kwa</span><span className="note-ending">s</span></>,
    chips: [["note-prefix", "ni‑"], ["note-object", "‑tla‑"], ["note-stem", "kwa"], ["note-ending", "‑s"]],
  },
  paniecatacoyan: {
    sentence: true,
    word: <><span className="note-prefix">xi</span><span className="note-object">kin</span><span className="note-stem">toka</span></>,
    chips: [["note-prefix", "xi‑"], ["note-object", "‑kin‑"], ["note-stem", "toka"]],
  },
  timiminaloyan: {
    sentence: true,
    word: <><span className="note-prefix">ni</span><span className="note-object">mo</span><span className="note-stem">kwepa</span><span className="note-ending">s</span></>,
    chips: [["note-prefix", "ni‑"], ["note-object", "‑mo‑"], ["note-stem", "kwepa"], ["note-ending", "‑s"]],
  },
  teocoyocualoyan: {
    sentence: true,
    word: <><span className="note-prefix">ni</span><span className="note-object">mo</span><span className="note-noun">yol</span><span className="note-stem">kokoa</span></>,
    chips: [["note-prefix", "ni‑"], ["note-object", "‑mo‑"], ["note-noun", "yol(lotl)"], ["note-stem", "kokoa"]],
  },
  apochcalolca: {
    sentence: false,
    word: <><span className="note-prefix">no</span><span className="note-noun">xochi</span><span className="note-ending">tsin</span></>,
    chips: [["note-prefix", "no‑"], ["note-noun", "xochi(tl)"], ["note-ending", "‑tsin"]],
  },
  chicunamictlan: {
    sentence: true,
    word: <><span className="note-prefix">xi</span><span className="note-object">k</span><span className="note-stem">maka</span></>,
    chips: [["note-prefix", "xi‑"], ["note-object", "‑k‑"], ["note-stem", "maka"]],
  },
};

// A level's lesson, opened as a review once its note is home:
//   1. Her note (full standardized Nahuatl + meanings)
//   2. Spotlight breakdown (morpheme chips matching Act 1)
//   3. Word by word (key patterns + contextual callback note)
//   4. Categorized alternate spellings & varieties
export default function VillageMemoryNote({ levelId, words, quest, copy, locale, status, onClose }) {
  const level = levelById[levelId];
  const meanings = words.notes[levelId];
  const title = words.quests[levelId];
  const labels = quest || getVillageIntroCopy(locale.language);
  const extra = getMemoryLessonCopy(locale.language)[levelId];
  const spotlight = SPOTLIGHTS[levelId];
  const patternRows = [
    ...PIECES[levelId].map((piece, i) => [piece, words.rows[levelId][i]]),
    ...(EXTRA_PIECES[levelId] || []).map((piece, i) => [piece, extra?.extraGlosses?.[i] || ""]),
  ];

  const slides = [
    {
      id: "note",
      content: (
        <section className="village-note-section">
          <h3>{words.lesson.note}</h3>
          <Patterns className="village-note-patterns--letter"
            rows={level.note.map((line, i) => [line, meanings[i]])} />
        </section>
      ),
    },
    ...(spotlight && extra ? [{
      id: "spotlight",
      content: (
        <section className="village-note-section">
          <h3>{extra.title}</h3>
          <p className="village-slide-lead">{extra.lead}</p>
          <Breakdown
            quest={labels}
            sentence={spotlight.sentence}
            word={spotlight.word}
            meaning={extra.meaning}
            chips={spotlight.chips.map(([className, chip], i) => [className, chip, extra.chips[i]])}
          />
        </section>
      ),
    }] : []),
    {
      id: "words",
      content: (
        <section className="village-note-section">
          <h3>{words.lesson.words}</h3>
          <p className="village-slide-lead">{words.leads[levelId]}</p>
          <Patterns rows={patternRows} />
          {extra?.context && <p className="village-context-note">{extra.context}</p>}
        </section>
      ),
    },
    {
      id: "spellings",
      content: <AlternateSpellings {...getLessonSpellings(levelId, locale.language)} />,
    },
  ];

  return (
    <VillageLessonCarousel
      label={title}
      kicker={status ? `${status} · ${title}` : level.name}
      title={title}
      slides={slides}
      locale={locale}
      copy={copy}
      onClose={onClose}
    />
  );
}
