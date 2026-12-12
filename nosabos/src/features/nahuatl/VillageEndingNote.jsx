import { QuestLines } from "./VillageSay.jsx";
import { Breakdown, Patterns, QuickCheck } from "./VillageLessonParts.jsx";
import VillageLessonCarousel from "./VillageLessonCarousel.jsx";
import { getLessonCheck } from "./villageCheckCopy.js";
import { getVillageIntroCopy } from "./villageIntroCopy.js";
import { getVillageLinesCopy } from "./villageLinesCopy.js";
import { getMemoryLessonCopy } from "./villageMemoryLessonCopy.js";
import { getLessonSpellings } from "./villageSpellings.js";
import { finaleLines } from "./villageVoice.js";

// The review lesson for Act 3 ("The crossing"), opened from the end card or
// from the quest log once the crossing is complete. Covers the final scene's
// lines with audio, breaks down Nimitschiyaya, highlights noijki, Noijki
// nimitstlasotla, Tiawij, and Tlami, and closes with a QuickCheck and spellings.
export default function VillageEndingNote({ words, quest, copy, locale, status, onClose }) {
  const labels = quest || getVillageIntroCopy(locale.language);
  const linesCopy = getVillageLinesCopy(locale.language);
  const extra = getMemoryLessonCopy(locale.language).ending;
  const spoken = finaleLines(words.gloss);
  const meanings = [
    words.gloss.waiting,
    words.gloss.meToo,
    words.gloss.love,
    words.gloss.loveToo,
    words.gloss.go,
  ];
  const questLines = spoken.map((line, i) => ({ line, meaning: meanings[i] }));

  const slides = [
    {
      id: "lines",
      content: <QuestLines title={linesCopy.title} lines={questLines} />,
    },
    {
      id: "spotlight",
      content: (
        <section className="village-note-section">
          <h3>{extra.title}</h3>
          <p className="village-slide-lead">{extra.lead}</p>
          <Breakdown
            quest={labels}
            sentence
            word={(
              <>
                <span className="note-prefix">ni</span>
                <span className="note-object">mits</span>
                <span className="note-stem">chi</span>
                <span className="note-ending">yaya</span>
              </>
            )}
            meaning={extra.meaning}
            chips={[
              ["note-prefix", "ni‑", extra.chips[0]],
              ["note-object", "‑mits‑", extra.chips[1]],
              ["note-stem", "chi‑", extra.chips[2]],
              ["note-ending", "‑yaya", extra.chips[3]],
            ]}
          />
        </section>
      ),
    },
    {
      id: "words",
      content: (
        <section className="village-note-section">
          <h3>{words.lesson.words}</h3>
          <p className="village-slide-lead">{extra.wordsLead}</p>
          <Patterns rows={[
            ["noijki", extra.rows[0]],
            [
              <>
                noijki <span className="note-prefix">ni</span>
                <span className="note-object">mits</span>
                <span className="note-stem">tlasotla</span>
              </>,
              extra.rows[1],
            ],
            [
              <>
                ¡<span className="note-prefix">Ti</span>
                <span className="note-stem">awi</span>
                <span className="note-ending">j</span>!
              </>,
              extra.rows[2],
            ],
            [<span key="tlami" className="note-stem">Tlami</span>, extra.rows[3]],
          ]} />
          {extra.context && <p className="village-context-note">{extra.context}</p>}
        </section>
      ),
    },
    {
      id: "check",
      content: <QuickCheck check={getLessonCheck("ending", locale.language)} />,
    },
  ];

  return (
    <VillageLessonCarousel
      label={words.quests.ending}
      kicker={status ? `${status} · ${words.quests.ending}` : "Apanohuayan"}
      title={words.quests.ending}
      slides={slides}
      spellings={getLessonSpellings("ending", locale.language)}
      locale={locale}
      copy={copy}
      onClose={onClose}
    />
  );
}
