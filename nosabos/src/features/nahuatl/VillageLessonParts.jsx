import { Fragment, useState } from "react";
import { cue } from "./villageAudio.js";
import SayButton from "./VillageSay.jsx";

// Pieces the lessons share. Colors: subject/possessor red (note-prefix),
// verb stem green (note-stem), object/reflexive purple (note-object),
// noun stems blue (note-noun), endings/suffixes underlined (note-ending).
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
            <Fragment key={`${i}:${chip}`}>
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

// A list of Nahuatl phrases and what each means, with an optional voice line
// (3rd tuple element) that renders a Listen button beside the Nahuatl.
export function Patterns({ rows, className = "", readBy }) {
  return (
    <ul className={`village-note-patterns ${className}`}>
      {rows.map(([phrase, meaning, voiceLine], index) => (
        <li key={`${index}:${meaning}`}>
          {readBy && voiceLine && <small className="village-reader">{readBy} <bdi>{voiceLine.speaker}</bdi></small>}
          <b lang="nah" dir="ltr">
            {phrase}
            {voiceLine && <SayButton line={voiceLine} />}
          </b>
          <span>{meaning}</span>
        </li>
      ))}
    </ul>
  );
}

// Active-recall multiple-choice check at the end of a lesson.
export function QuickCheck({ check }) {
  const [picked, setPicked] = useState(null);
  if (!check) return null;
  const solved = picked === check.correct;

  function choose(index) {
    setPicked(index);
    cue(index === check.correct ? "interact" : "select");
  }

  return (
    <section className="village-note-section">
      <h3>{check.title}</h3>
      <div className="village-note-check">
        <p>{check.prompt}</p>
        <div className="village-choices village-check-options">
          {check.options.map((option, i) => {
            const state = picked === i ? (i === check.correct ? " is-correct" : " is-wrong") : "";
            return (
              <button
                key={option}
                type="button"
                className={`codex-action village-choice${state}`}
                lang="nah"
                dir="ltr"
                aria-pressed={picked === i}
                onClick={() => choose(i)}
              >
                {option}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <p className={`village-check-feedback${solved ? " is-correct" : " is-wrong"}`} aria-live="polite">
            {solved ? check.right : check.hints?.[picked] || check.tryAgain}
          </p>
        )}
      </div>
    </section>
  );
}

// Dedicated end-of-lesson reference slide: the Chicontepec course spelling pair
// followed by categorized Classical Nahuatl bridge notes, other modern
// spellings, and regional / everyday variants.
export function AlternateSpellings({ title, pairTitle, lead, pair, categories, groups = [] }) {
  const active = groups.filter((group) => group.items?.length);
  return (
    <section className="village-note-section village-note-spellings--slide">
      <h3>{title}</h3>
      {pair && (
        <div className="village-spellings-pair">
          {pairTitle && <p className="village-spellings-kicker">{pairTitle}</p>}
          <p className="village-spellings-forms">
            <bdi lang="nah" dir="ltr">{pair}</bdi>
          </p>
          {lead && <p className="village-spellings-note">{lead}</p>}
        </div>
      )}
      {active.length > 0 && (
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
      )}
    </section>
  );
}
