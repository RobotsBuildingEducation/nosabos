// The dog's name and the expression of thanks heard in the first two quests.
import SayButton from "./VillageSay.jsx";

function Chip({ className, word, gloss }) {
  return (
    <div className={`note-chip ${className}`}>
      <b lang="nah" dir="ltr">{word}</b>
      <span>{gloss}</span>
    </div>
  );
}

export function DogNameSlide({ quest, lines, stem = "itskwin" }) {
  const capital = (word) => word[0].toUpperCase() + word.slice(1);
  const name = `${capital(stem)}tsin`;
  return (
    <section className="village-note-section">
      <h3>{lines.itskwintsinTitle.replace("Itskwintsin", name)}</h3>
      <p className="village-slide-lead">{lines.itskwintsinLead.replace("Itskwintli", `${capital(stem)}tli`)}</p>
      <div className="village-word-steps village-word-steps--hero" lang="nah" dir="ltr">
        <span className="note-chip"><span className="note-noun">{stem}</span><span className="note-ending">tli</span></span>
        <span aria-hidden="true">→</span>
        <span className="note-chip note-noun">{stem}</span>
        <span aria-hidden="true">→</span>
        <span className="note-chip"><span className="note-noun">{stem}</span><span className="note-ending">tsin</span></span>
      </div>
      <dl className="village-word-breakdown">
        <div>
          <dt>{quest.word}</dt>
          <dd className="village-note-word" lang="nah" dir="ltr">
            <span className="note-noun">{capital(stem)}</span><span className="note-ending">tsin</span>
          </dd>
        </div>
        <div>
          <dt>{quest.morphemes}</dt>
          <dd className="village-morphemes">
            <Chip className="note-noun" word={stem} gloss={lines.dog} />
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

// Teach the local expression as a whole and let players add a name.
export function ThanksSlide({ line, lines }) {
  return (
    <section className="village-note-section">
      <h3>{lines.tlaskamatiTitle}</h3>
      <p className="village-slide-lead">{lines.tlaskamatiLead}</p>
      <p className="village-note-word" lang="nah" dir="ltr">{line.text}<SayButton line={line} /></p>
      <p className="village-note-word" lang="nah" dir="ltr">Tlaskamati, Xolotl.</p>
    </section>
  );
}
