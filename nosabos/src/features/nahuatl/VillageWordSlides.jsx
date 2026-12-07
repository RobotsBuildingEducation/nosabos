// Slides for words the quests' lines use again and again: the dog's name and
// Tlasokamati. Each lesson that hears them takes them apart the same way as
// its other words. `quest` gives the breakdown's headings; `lines` is the
// lines copy (villageLinesCopy.js). Colors follow the other lessons.
function Chip({ className, word, gloss }) {
  return (
    <div className={`note-chip ${className}`}>
      <b lang="nah" dir="ltr">{word}</b>
      <span>{gloss}</span>
    </div>
  );
}

// The dog's name: itskwin(tli), "dog", loses its ‑tli the way tokatl lost
// its ending, and takes ‑tsin, "dear, little". Abuelo spells it with ‑kui‑
// (stem "itskuin").
export function DogNameSlide({ quest, lines, stem = "itskwin" }) {
  const capital = (word) => word[0].toUpperCase() + word.slice(1);
  const name = `${capital(stem)}tsin`;
  return (
    <section className="village-note-section">
      <h3>{lines.itskwintsinTitle.replace("Itskwintsin", name)}</h3>
      <p className="village-slide-lead">{lines.itskwintsinLead.replace("Itskwintli", `${capital(stem)}tli`)}</p>
      <div className="village-word-steps village-word-steps--hero" lang="nah" dir="ltr">
        <span className="note-chip"><span className="note-stem">{stem}</span><span className="note-ending">tli</span></span>
        <span aria-hidden="true">→</span>
        <span className="note-chip note-stem">{stem}</span>
        <span aria-hidden="true">→</span>
        <span className="note-chip"><span className="note-stem">{stem}</span><span className="note-ending">tsin</span></span>
      </div>
      <dl className="village-word-breakdown">
        <div>
          <dt>{quest.word}</dt>
          <dd className="village-note-word" lang="nah" dir="ltr">
            <span className="note-stem">{capital(stem)}</span><span className="note-ending">tsin</span>
          </dd>
        </div>
        <div>
          <dt>{quest.morphemes}</dt>
          <dd className="village-morphemes">
            <Chip className="note-stem" word={stem} gloss={lines.dog} />
            <span aria-hidden="true">+</span>
            <Chip className="note-ending" word="‑tsin" gloss={lines.tsin} />
          </dd>
        </div>
        <div>
          <dt>{quest.means}</dt>
          <dd className="village-note-meaning">{lines.itskwintsin}</dd>
        </div>
      </dl>
      <p>{lines.tsinNote}</p>
    </section>
  );
}

// Tlasokamati, thank you: tlaso‑ "precious, dear", ‑ka‑ joining it to
// mati "know, feel". tlaso‑ comes back in the story's last line.
export function ThanksSlide({ quest, lines }) {
  return (
    <section className="village-note-section">
      <h3>{lines.tlasokamatiTitle}</h3>
      <p className="village-slide-lead">{lines.tlasokamatiLead}</p>
      <dl className="village-word-breakdown">
        <div>
          <dt>{quest.word}</dt>
          <dd className="village-note-word" lang="nah" dir="ltr">
            <span className="note-noun">Tlaso</span><span className="note-ending">ka</span><span className="note-stem">mati</span>
          </dd>
        </div>
        <div>
          <dt>{quest.morphemes}</dt>
          <dd className="village-morphemes">
            <Chip className="note-noun" word="tlaso‑" gloss={lines.tlaso} />
            <span aria-hidden="true">+</span>
            <Chip className="note-ending" word="‑ka‑" gloss={lines.ka} />
            <span aria-hidden="true">+</span>
            <Chip className="note-stem" word="mati" gloss={lines.mati} />
          </dd>
        </div>
        <div>
          <dt>{quest.means}</dt>
          <dd className="village-note-meaning">{lines.tlasokamati}</dd>
        </div>
      </dl>
      <p>{lines.tlasoNote}</p>
    </section>
  );
}
