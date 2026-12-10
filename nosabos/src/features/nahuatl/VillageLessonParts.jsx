import { Fragment } from "react";

// Pieces the lessons share. Colors: subject red (note-prefix), verb green
// (note-stem), the object purple (note-object), nouns blue (note-noun); a
// chip with no class is a small word that's none of those.
export function Chip({ className = "", word, gloss }) {
  return (
    <div className={`note-chip ${className}`}>
      <b lang="nah" dir="ltr">{word}</b>
      <span>{gloss}</span>
    </div>
  );
}

// Word, its pieces, and what it means. `chips` are [className, word, gloss].
export function Breakdown({ quest, word, chips, meaning, sentence = false }) {
  return (
    <dl className={`village-word-breakdown${sentence ? " village-word-breakdown--sentence" : ""}`}>
      <div>
        <dt>{quest.word}</dt>
        <dd className="village-note-word" lang="nah" dir="ltr">{word}</dd>
      </div>
      <div>
        <dt>{quest.morphemes}</dt>
        <dd className="village-morphemes">
          {chips.map(([className, chip, gloss], i) => (
            <Fragment key={chip}>
              {i > 0 && <span aria-hidden="true">+</span>}
              <Chip className={className} word={chip} gloss={gloss} />
            </Fragment>
          ))}
        </dd>
      </div>
      <div>
        <dt>{quest.means}</dt>
        <dd className="village-note-meaning">{meaning}</dd>
      </div>
    </dl>
  );
}

// A list of Nahuatl phrases and what each means.
export function Patterns({ rows, className = "" }) {
  return (
    <ul className={`village-note-patterns ${className}`}>
      {rows.map(([phrase, meaning]) => (
        <li key={meaning}>
          <b lang="nah" dir="ltr">{phrase}</b>
          <span>{meaning}</span>
        </li>
      ))}
    </ul>
  );
}

// Categorized alternate spellings and regional/everyday variants, with context.
// `groups`: [{ category: "classical" | "modern" | "regional", items: string[], note?: string }]
export function AlternateSpellings({ title, categories, lead, groups, standalone = true }) {
  const active = groups.filter((group) => group.items?.length);
  const body = (
    <>
      <h3>{title}</h3>
      {lead && <p className="village-slide-lead">{lead}</p>}
      <dl className="village-spellings-groups">
        {active.map((group) => (
          <div key={group.category} className={`village-spellings-group village-spellings-group--${group.category}`}>
            <dt>{categories?.[group.category] || group.category}</dt>
            <dd>
              <p className="village-spellings-forms">
                <bdi lang="nah" dir="ltr">{group.items.join(" · ")}</bdi>
              </p>
              {group.note && <p className="village-spellings-note">{group.note}</p>}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
  if (standalone) return <section className="village-note-section village-note-spellings--slide">{body}</section>;
  return <aside className="village-note-spellings">{body}</aside>;
}
