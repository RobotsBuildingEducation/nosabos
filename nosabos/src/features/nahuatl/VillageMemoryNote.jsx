import { Breakdown, Patterns, QuickCheck } from "./VillageLessonParts.jsx";
import VillageLessonCarousel from "./VillageLessonCarousel.jsx";
import { QuestLines } from "./VillageSay.jsx";
import { getVillageLinesCopy } from "./villageLinesCopy.js";
import { levelById } from "./mictlanLevels.js";
import { getLessonCheck } from "./villageCheckCopy.js";
import { getVillageIntroCopy } from "./villageIntroCopy.js";
import { getMemoryLessonCopy } from "./villageMemoryLessonCopy.js";
import { getLessonSpellings } from "./villageSpellings.js";
import { hummingbirdCall, memoryNoteVoiceLines, memorySceneLines } from "./villageVoice.js";

// The Nahuatl taken apart on each level's word-by-word slide, in the order of
// `words.rows[levelId]` (villageDescentCopy.js), plus optional extra rows
// (`EXTRA_PIECES`, glossed in villageMemoryLessonCopy.js).
// Colors: subject/possessor red (note-prefix), object/reflexive purple
// (note-object), noun stems blue (note-noun), verb stems green (note-stem),
// endings underlined (note-ending). Particles/adverbs stay uncolored.
const PIECES = {
  tepeme: [
    "amo",
    "axkan",
    "mostla",
    "wan",
    "se",
  ],
  iztepetl: [
    <><span className="note-prefix">no</span><span className="note-noun">maj</span></>,
    <><span className="note-object">ki</span><span className="note-stem">mati</span><span className="note-ending">j</span></>,
    <><span className="note-object">kin</span><span className="note-stem">machti</span><span className="note-ending">jkej</span></>,
    <><span className="note-prefix">xi</span><span className="note-object">k</span><span className="note-stem">itta</span></>,
    <><span className="note-prefix">xi</span><span className="note-object">k</span><span className="note-stem">chiwa</span></>,
  ],
  itzehecayan: [
    <><span className="note-prefix">xi</span><span className="note-object">tla</span><span className="note-stem">kwa</span></>,
    <><span className="note-prefix">ni</span><span className="note-stem">ya</span><span className="note-ending">jki</span></>,
    <>nikan <span className="note-prefix">ni</span><span className="note-stem">its</span><span className="note-ending">tok</span></>,
  ],
  paniecatacoyan: [
    <><span className="note-prefix">to</span><span className="note-noun">mil</span></>,
    <><span className="note-prefix">inin</span><span className="note-noun">tokaj</span></>,
    <span key="crops" className="note-noun">sintli, etl, ayojtli, chilli</span>,
  ],
  timiminaloyan: [
    <><span className="note-prefix">i</span><span className="note-noun">pan</span></>,
    <><span className="note-prefix">i</span><span className="note-noun">tlan</span></>,
    <><span className="note-prefix">ni</span><span className="note-object">k</span><span className="note-stem">asi</span><span className="note-ending">s</span></>,
  ],
  teocoyocualoyan: [
    <><span className="note-prefix">ni</span><span className="note-object">k</span><span className="note-stem">machti</span><span className="note-ending">j</span></>,
    <><span className="note-prefix">mo</span><span className="note-noun">nan</span><span className="note-ending">tsin</span></>,
    <><span className="note-prefix">to</span><span className="note-noun">tlajtol</span></>,
    <><span className="note-prefix">xi</span><span className="note-object">mo</span><span className="note-stem">machti</span></>,
  ],
  apochcalolca: [
    <><span className="note-prefix">xi</span><span className="note-stem">kochi</span></>,
    <><span className="note-prefix">ti</span><span className="note-noun">kone</span><span className="note-ending">tsin</span> katka</>,
    <>nikan <span className="note-prefix">ni</span><span className="note-stem">its</span><span className="note-ending">tok</span></>,
  ],
  chicunamictlan: [
    "¿Akin ta?",
    <><span className="note-prefix">mo</span><span className="note-noun">yeyan</span></>,
    "sejse",
    <><span className="note-stem">siaj</span><span className="note-ending">ki</span></>,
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

// Recurring high-frequency vocabulary from each Act 2 note, taught on its own
// slide so learners don't miss glue words (noijki, ijkwak, ya, ojtli, etc.)
// that reappear across later levels and the untranslated finale.
const MORE_PIECES = {
  tepeme: [
    "nochipa",
    <span key="yowalli" className="note-noun">yowalli</span>,
    <><span className="note-object">ki</span><span className="note-stem">neki</span></>,
    "noijki",
    "ijkon",
  ],
  iztepetl: [
    <span key="ya" className="note-prefix">ya</span>,
    <span key="ojtli" className="note-noun">ojtli</span>,
    <span key="witsilin" className="note-noun">witsilin</span>,
    "amo keman",
    "san",
  ],
  itzehecayan: [
    <><span className="note-prefix">no</span><span className="note-noun">wewen</span><span className="note-ending">tsin</span></>,
    "ijkwak",
    <><span className="note-prefix">ni</span><span className="note-object">mits</span><span className="note-stem">ixmati</span></>,
    "nochi",
    <><span className="note-prefix">mo</span><span className="note-noun">tlakwal</span></>,
  ],
  paniecatacoyan: [
    <>ye <span className="note-stem">walaw</span></>,
    <span key="kiawitl" className="note-noun">kiawitl</span>,
    "sansejko",
    <><span className="note-object">mo</span><span className="note-stem">palewiya</span><span className="note-ending">j</span></>,
    <><span className="note-prefix">xi</span><span className="note-object">k</span><span className="note-stem">machti</span></>,
  ],
  timiminaloyan: [
    <><span className="note-prefix">no</span><span className="note-noun">chan</span> · <span className="note-prefix">to</span><span className="note-noun">chan</span></>,
    "kampa",
    <><span className="note-prefix">xi</span><span className="note-object">k</span><span className="note-stem">tlali</span></>,
    <span key="tlawilli" className="note-noun">tlawilli</span>,
    "weyak",
  ],
  teocoyocualoyan: [
    <><span className="note-prefix">ni</span><span className="note-object">k</span><span className="note-stem">neki</span></>,
    <>se <span className="note-noun">tlamantli</span></>,
    "pampa",
    <><span className="note-stem">tlajto</span><span className="note-ending">yaya</span></>,
    <><span className="note-prefix">mo</span><span className="note-noun">axka</span></>,
  ],
  apochcalolca: [
    "maski",
    <span key="wejkawa" className="note-stem">wejkawa</span>,
    <><span className="note-prefix">ni</span><span className="note-stem">kwika</span><span className="note-ending">yaya</span></>,
    <><span className="note-prefix">mo</span><span className="note-noun">kone</span><span className="note-ending">wan</span></>,
    <>makamo <span className="note-stem">poliwi</span></>,
  ],
  chicunamictlan: [
    <><span className="note-prefix">ni</span><span className="note-stem">weli</span></>,
    <><span className="note-object">mits</span><span className="note-stem">asi</span><span className="note-ending">k</span></>,
    <><span className="note-object">kin</span><span className="note-stem">walika</span><span className="note-ending">k</span></>,
    "teipan",
    <><span className="note-prefix">no</span><span className="note-noun">wan</span></>,
  ],
};

// One signature morpheme breakdown per level, matching Act 1's color coding.
const SPOTLIGHTS = {
  tepeme: {
    sentence: true,
    word: <><span className="note-prefix">ni</span><span className="note-object">k</span><span className="note-stem">chiwa</span><span className="note-ending">yaya</span></>,
    chips: [["note-prefix", "ni‑"], ["note-object", "‑k‑"], ["note-stem", "chiwa"], ["note-ending", "‑yaya"]],
  },
  iztepetl: {
    sentence: false,
    word: <><span className="note-prefix">no</span><span className="note-noun">maj</span><span className="note-ending">wan</span></>,
    chips: [["note-prefix", "no‑"], ["note-noun", "maj"], ["note-ending", "‑wan"]],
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
    word: <><span className="note-prefix">ni</span><span className="note-object">mo</span><span className="note-noun">yol</span><span className="note-stem">kokowa</span></>,
    chips: [["note-prefix", "ni‑"], ["note-object", "‑mo‑"], ["note-noun", "yol(lotl)"], ["note-stem", "kokowa"]],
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
//   1. Her note (full Eastern Huasteca Nahuatl + audio + meanings, plus any key scene replies)
//   2. Spotlight breakdown (morpheme chips matching Act 1)
//   3. Word by word (key grammar patterns + contextual callback note)
//   4. More words in her note (high-frequency vocabulary carried across Act 2)
//   5. Quick check (active recall)
export default function VillageMemoryNote({ levelId, words, quest, copy, locale, status, onClose }) {
  const level = levelById[levelId];
  const meanings = words.notes[levelId];
  const title = words.quests[levelId];
  const labels = quest || getVillageIntroCopy(locale.language);
  const extra = getMemoryLessonCopy(locale.language)[levelId];
  const spotlight = SPOTLIGHTS[levelId];
  const noteVoices = memoryNoteVoiceLines(level);
  const noteRows = level.note.map((line, i) => [line, meanings[i], noteVoices[i]]);
  const lines = getVillageLinesCopy(locale.language);
  const planting = levelId === "paniecatacoyan" && noteVoices.find(({ text }) => text === "Xikintoka.");
  const dialogue = memorySceneLines(levelId, words.gloss);
  const scene = dialogue.length > 0 && (
    <QuestLines title={lines.title} lines={dialogue} />
  );
  const patternRows = [
    ...PIECES[levelId].map((piece, i) => [piece, words.rows[levelId][i]]),
    ...(EXTRA_PIECES[levelId] || []).map((piece, i) => [piece, extra?.extraGlosses?.[i] || ""]),
  ];
  const moreRows = (MORE_PIECES[levelId] || []).map((piece, i) => [piece, extra?.moreGlosses?.[i] || ""]);

  const slides = [
    {
      id: "note",
      content: (
        <section className="village-note-section">
          {level.n === 9 && scene}
          <h3>{words.lesson.note} · <bdi>Huitzilin</bdi></h3>
          <Patterns className="village-note-patterns--letter" readBy={words.lesson.readBy} rows={noteRows} />
          {level.n !== 9 && scene}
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
          {planting && (
            <Patterns rows={[
              [hummingbirdCall[0].text, lines.birdFollow, hummingbirdCall[0]],
              [planting.text, extra.meaning, planting],
            ]} />
          )}
        </section>
      ),
    },
    ...(moreRows.length > 0 ? [{
      id: "moreWords",
      content: (
        <section className="village-note-section">
          <h3>{words.lesson.moreWords}</h3>
          {extra?.moreLead && <p className="village-slide-lead">{extra.moreLead}</p>}
          <Patterns rows={moreRows} />
        </section>
      ),
    }] : []),
    {
      id: "check",
      content: <QuickCheck check={getLessonCheck(levelId, locale.language)} />,
    },
  ];

  return (
    <VillageLessonCarousel
      label={title}
      kicker={status ? `${status} · ${title}` : level.name}
      title={title}
      slides={slides}
      spellings={getLessonSpellings(levelId, locale.language)}
      locale={locale}
      copy={copy}
      onClose={onClose}
    />
  );
}
