import VillageScroll from "./VillageScroll.jsx";

// A question someone asks in Nahuatl, answered by choosing one of the lines
// the player has learned. `answers` are Nahuatl; onAnswer gets the index.
export default function VillageChoice({ title, question, answers, dir, onAnswer, onClose }) {
  return (
    <VillageScroll label={title} dir={dir} className="village-scroll--under-hud" tone="jade" onClose={onClose}>
      <header className="village-quest-header">
        <p className="codex-kicker">{title}</p>
        <h2 lang="nah" dir="ltr">{question}</h2>
      </header>
      <div className="village-choices">
        {answers.map((answer, i) => (
          <button key={answer} type="button" className="codex-action village-choice" lang="nah" dir="ltr"
            data-scroll-focus={i === 0 ? true : undefined} onClick={() => onAnswer(i)}>
            {answer}
          </button>
        ))}
      </div>
    </VillageScroll>
  );
}
