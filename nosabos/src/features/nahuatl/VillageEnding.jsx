import { useEffect, useRef } from "react";
import { paintCodexIcon } from "./villageIcons.js";
import VillageScroll from "./VillageScroll.jsx";

function Glyph({ kind }) {
  const canvas = useRef(null);
  useEffect(() => {
    paintCodexIcon(canvas.current, kind, false);
  }, [kind]);
  return <canvas ref={canvas} className="village-speaker-portrait" aria-hidden="true" />;
}

// The end card, after he crosses the river with her.
export default function VillageEnding({ words, dir, onReview, onClose }) {
  return (
    <VillageScroll label={words.kicker} dir={dir} className="village-ending" tone="gold" onClose={onClose}>
      <header className="village-quest-header">
        <p className="codex-kicker">{words.kicker}</p>
        <h2 lang="nah" dir="ltr">{words.title}</h2>
      </header>
      <div className="village-ending-portraits" aria-hidden="true">
        <Glyph kind="huitzilin" />
        <Glyph kind="hummingbird" />
        <Glyph kind="itskwintsin" />
      </div>
      <p className="village-ending-body" dir="auto">{words.body}</p>
      <div className="village-quest-footer">
        {onReview && words.review && (
          <button type="button" className="village-back" onClick={onReview}>{words.review}</button>
        )}
        <button type="button" className="codex-action" data-scroll-focus onClick={onClose}>{words.next}</button>
      </div>
    </VillageScroll>
  );
}
