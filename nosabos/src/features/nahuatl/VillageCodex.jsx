import { useEffect, useRef } from "react";
import { codexEntries } from "./villageCodex.js";
import { paintCodexIcon } from "./villageIcons.js";
import VillageScroll, { ScrollClose } from "./VillageScroll.jsx";

function Glyph({ kind, locked }) {
  const canvas = useRef(null);
  useEffect(() => {
    paintCodexIcon(canvas.current, kind, locked);
  }, [kind, locked]);
  return <canvas ref={canvas} className="codex-glyph" aria-hidden="true" />;
}

// An amate-paper scroll listing what the walk has taught so far.
// `quests` maps an entry id to its status and title; carrying the bone counts
// as in progress, and so does following the hummingbird (awake, open). A
// quest marked `review` only offers its lesson once learned; `action`
// replaces the "Learn" label (the note is read, not learned); one with
// `lesson: false` has no lesson to open yet. `onSkip` (local testing only)
// finishes a quest and the ones before it.
export default function VillageCodex({ onClose, onLearn, onSkip, onSkipAll, copy, locale, quests, learnLabel }) {
  const entries = codexEntries.map((entry) => {
    const quest = quests[entry.id];
    const status = quest?.status || "locked";
    return {
      ...entry, title: quest?.title, review: quest?.review, action: quest?.action, lesson: quest?.lesson,
      status: ["carrying", "awake", "open"].includes(status) ? "active" : status,
      skippable: Boolean(onSkip && quest && status !== "learned"),
    };
  });
  const learned = entries.filter((entry) => entry.status === "learned").length;
  const unfinished = entries.some((entry) => entry.skippable);

  return (
    <VillageScroll label={copy.log} dir={locale.pageDirection} tone="gold" onClose={onClose}>
      <header>
        <p className="codex-kicker" lang="nah">Amoxtli</p>
        <h2>{copy.log}</h2>
        <p className="codex-count">
          {learned} / {entries.length}
          <span className="codex-pips" aria-hidden="true">
            {entries.map((entry) => <i key={entry.id} className={`is-${entry.status}`} />)}
          </span>
        </p>
        {/* TEMPORARY, for testing quests: remove before release. */}
        {onSkipAll && unfinished && (
          <button className="codex-text-action codex-skip codex-skip-all" type="button" onClick={() => {
            if (window.confirm("Finish every quest? (Testing only.)")) onSkipAll();
          }}>
            Skip all quests (testing)
          </button>
        )}
        <ScrollClose label={locale.translations.close} onClose={onClose} />
      </header>
      <ol className="codex-list" tabIndex={0} aria-label={copy.log}>
        {entries.map((entry) => {
          const locked = entry.status === "locked";
          return (
            <li key={entry.id} className={`codex-entry is-${entry.status}`}>
              <Glyph kind={entry.icon} locked={locked} />
              <div className="codex-text">
                {locked ? (
                  <strong className="codex-word" aria-label="…">· · ·</strong>
                ) : (
                  <>
                    <strong className="codex-word">{entry.title}</strong>
                    {entry.lesson !== false && (!entry.review || entry.status === "learned") && (
                      <button className="codex-text-action" type="button" onClick={() => onLearn(entry.id)}>
                        {entry.action || learnLabel}
                      </button>
                    )}
                  </>
                )}
                {/* TEMPORARY, for testing quests: remove before release. */}
                {entry.skippable && (
                  <button className="codex-text-action codex-skip" type="button" title="Finish this quest and the ones before it (testing)"
                    onClick={() => onSkip(entry.id)}>
                    Skip (testing)
                  </button>
                )}
              </div>
              {entry.status === "active" && <span className="codex-tag">{copy.active}</span>}
              {entry.status === "learned" && <span className="codex-seal">{copy.learned}</span>}
            </li>
          );
        })}
      </ol>
    </VillageScroll>
  );
}
