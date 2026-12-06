import VillageLessonCarousel from "./VillageLessonCarousel.jsx";

// The lesson Xolotl's quest teaches: an object outside the verb (Nikkua
// omitl) and the same object worked into the verb itself (Niomikua).
// Colors follow the word across the page: subject red, object prefix purple,
// verb stem green, the noun blue.
function Chip({ className, word, gloss }) {
  return (
    <div className={`note-chip ${className}`}>
      <b lang="nah" dir="ltr">{word}</b>
      <span>{gloss}</span>
    </div>
  );
}

export default function VillageBoneNote({ quest, copy, locale, onClose }) {
  const slides = [
    {
      id: "standard",
      content: (
        <>
          <p className="village-note-goal">{quest.goal}</p>
          <section className="village-note-section">
            <h3>{quest.standardTitle}</h3>
            <dl className="village-word-breakdown village-word-breakdown--sentence">
              <div>
                <dt>{quest.word}</dt>
                <dd className="village-note-word" lang="nah" dir="ltr">
                  <span className="note-prefix">Ni</span><span className="note-object">k</span>
                  <span className="note-stem">kua</span> <span className="note-noun">omitl</span>
                </dd>
              </div>
              <div>
                <dt>{quest.morphemes}</dt>
                <dd className="village-morphemes">
                  <Chip className="note-prefix" word="ni" gloss={quest.I} />
                  <span aria-hidden="true">+</span>
                  <Chip className="note-object" word="k" gloss={quest.it} />
                  <span aria-hidden="true">+</span>
                  <Chip className="note-stem" word="kua" gloss={quest.eat} />
                  <span aria-hidden="true">·</span>
                  <Chip className="note-noun" word="omitl" gloss={quest.bones} />
                </dd>
              </div>
              <div>
                <dt>{quest.means}</dt>
                <dd className="village-note-meaning">{quest.eatBones}</dd>
              </div>
            </dl>
            <p>{quest.standard}</p>
          </section>
        </>
      ),
    },
    {
      id: "incorporation",
      content: (
        <section className="village-note-section">
          <h3>{quest.incorporationTitle}</h3>
          <div className="village-word-steps" lang="nah" dir="ltr">
            <span className="note-chip"><span className="note-noun">omi</span><span className="note-ending">tl</span></span>
            <span aria-hidden="true">→</span>
            <span className="note-chip note-noun">omi</span>
            <span aria-hidden="true">→</span>
            <span className="note-chip">
              <span className="note-prefix">ni</span><span className="note-noun">omi</span><span className="note-stem">kua</span>
            </span>
          </div>
          <dl className="village-word-breakdown village-word-breakdown--sentence">
            <div>
              <dt>{quest.word}</dt>
              <dd className="village-note-word" lang="nah" dir="ltr">
                <span className="note-prefix">Ni</span><span className="note-noun">omi</span><span className="note-stem">kua</span>
              </dd>
            </div>
            <div>
              <dt>{quest.morphemes}</dt>
              <dd className="village-morphemes">
                <Chip className="note-prefix" word="ni" gloss={quest.I} />
                <span aria-hidden="true">+</span>
                <Chip className="note-noun" word="omi" gloss={quest.bone} />
                <span aria-hidden="true">+</span>
                <Chip className="note-stem" word="kua" gloss={quest.eat} />
              </dd>
            </div>
            <div>
              <dt>{quest.means}</dt>
              <dd className="village-note-meaning">{quest.habit}</dd>
            </div>
          </dl>
          <p>{quest.incorporation}</p>
        </section>
      ),
    },
    {
      id: "difference",
      content: (
        <section className="village-note-section">
          <h3>{quest.differenceTitle}</h3>
          <dl className="village-note-contrast">
            <div>
              <dt><b lang="nah" dir="ltr">Nikkua omitl</b> <span>{quest.separateMeaning}</span></dt>
              <dd>{quest.separate}</dd>
            </div>
            <div>
              <dt><b lang="nah" dir="ltr">Niomikua</b> <span>{quest.incorporatedMeaning}</span></dt>
              <dd>{quest.incorporated}</dd>
            </div>
          </dl>
        </section>
      ),
    },
    {
      id: "thanks",
      content: (
        <>
          <aside className="village-note-greeting">
            <div>
              <strong lang="nah" dir="ltr">Tlasokamati</strong>
              <span>{quest.thanks}</span>
            </div>
            <p>{quest.thanksNote}</p>
          </aside>
          <aside className="village-note-spellings">
            <h3>{quest.alternateSpellings}</h3>
            <p><bdi lang="nah" dir="ltr">nikkwa omitl, nicqua omitl</bdi></p>
            <p><bdi lang="nah" dir="ltr">niomikwa, niomiqua</bdi></p>
          </aside>
        </>
      ),
    },
  ];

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
