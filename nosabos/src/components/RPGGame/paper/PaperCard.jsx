import { useEffect, useLayoutEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { P } from "./brush";
import { dirOf, paintPicture } from "./dom";
import { SLIPS } from "./forms";
import { paperFrame } from "./frame";
import { cross, mic, stamp, tick } from "./marks";
import { paintFace } from "./world";

// The card somebody's question is on. Everything on it belongs to the game
// (index.jsx): it says what is asked, what was answered and how that went, and
// voice mode may answer as well. This only shows it and passes on the taps.
// How it looks is in ask.js, except for what only this card has:
export const MORE_CSS = `
.pq p { margin: 0; }
.pq-scene { margin-top: 7px !important; font-size: 16px; line-height: 1.35; font-style: italic; opacity: 0.85; }
.pq-line p + p, .pq-reply p + p { margin-top: 5px; font-weight: 500; font-size: 16px; }
.pq-reply p { margin: 0; }
.pq-heard { margin-top: 9px !important; font-size: 16px; line-height: 1.35; } .pq-heard b { font-size: 17px; }
.pq-lead { margin-bottom: 9px !important; font-size: 16px; line-height: 1.35; }
.pq-mic > .icon { flex: none; } .pq-slip > span.words { flex: 1; }
.pq-foot > .pq-link:disabled { text-decoration: none; opacity: 0.7; }
`;

// Any element with a sheet of paper behind it. Its writing has to be in an
// element of its own, or new words would wipe the paper away.
function Sheet({ as: Tag = "div", look, tint, sheetRef, ...rest }) {
  const el = useRef(null), frame = useRef(null), first = useRef(look);
  useLayoutEffect(() => {
    if (sheetRef) sheetRef.current = el.current;
    const f = (frame.current = paperFrame(el.current, first.current));
    return () => { f.stop(); if (sheetRef) sheetRef.current = null; };
  }, [sheetRef]);
  useLayoutEffect(() => { frame.current?.tint(tint ?? first.current.fill ?? P.cream); }, [tint]);
  return <Tag ref={el} {...(Tag === "button" ? { type: "button" } : {})} {...rest} />;
}
function Drawn({ paint, className }) {
  const c = useRef(null), how = useRef(paint);
  useLayoutEffect(() => { how.current(c.current); }, []);
  return <canvas ref={c} className={className} aria-hidden="true" />;
}
const Sign = ({ drawing, size = 96, className }) => <Drawn key={drawing.name} className={className} paint={(c) => stamp(c, drawing, size)} />;
const Said = ({ children }) => <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>;
const joined = (lines) => (lines ?? []).filter(Boolean).join(" ");

// What the answers are written on: cards at the fortune teller's, the side of a
// box on moving day, and what two people said is taped up side by side
function lookOf(place, node, texts) {
  if (node.primitive === "spot-the-mismatch") return "taped";
  if (place === "fortuneTeller" && texts.length === 3 && texts.every((t) => t.length < 34)) return "fate";
  return place === "movingDay" ? "carton" : "plain";
}

export default function PaperCard({ game, place, who, words: W, touch, sheetRef }) {
  const { dialogue, feedback, picks, inventory, translations, heard, voice, support, lang, dir, ui } = game;
  const { node } = dialogue, mode = node?.responseMode, right = feedback === "correct", reply = game.reply;
  // Once it has gone one way or the other there is nothing left to tap: the
  // game is a moment away from its next step
  const [shut, setShut] = useState(false);
  const texts = mode === "choice" ? game.choices : [], look = lookOf(place, node, texts), brief = look === "plain" && texts.length === 3 && texts.every((t) => t.length < 11);
  const own = { lang, dir: dirOf(lang) }, theirs = { lang: support, dir: dirOf(support) }, body = useRef(null), go = useRef(null);
  // They think for a moment about what they heard. Should that go wrong, the
  // microphone comes back and it can be said again.
  const [slow, setSlow] = useState(false);
  useEffect(() => { setSlow(false); const timer = heard && setTimeout(() => setSlow(true), 12000); return () => clearTimeout(timer); }, [heard]);
  const thinking = mode === "speech" && Boolean(heard) && !right && !reply && !slow, waiting = voice.connecting || voice.judging || thinking;
  const last = game.attempts + 1 >= 3;
  const answer = (i) => { if (shut || right) return; if (last && !node.choices?.[i]?.correct) setShut(true); game.onAnswer(i); };
  const hand = (i) => { if (shut) return; if (last || inventory[i]?.isCorrect) setShut(true); game.onGive(i); };
  const onward = () => { if (shut) return; setShut(true); game.onNext(); };
  const goes = right && mode !== "gather" ? onward : mode === "gather" && !right ? game.onClose : mode === "none" ? onward : null;

  const away = right && mode !== "gather" ? onward : game.onClose, leave = useRef(away);
  leave.current = away;
  // Up and down through whatever can be chosen, 1 to 9 for the answers, and
  // Escape to walk off
  useEffect(() => {
    const keys = (e) => {
      if (e.target?.closest?.("input, textarea, select, [contenteditable]") || document.querySelector(".pg-back, .chakra-modal__content")) return;
      if (e.key === "Escape") { e.preventDefault(); return leave.current(); }
      const all = [...(sheetRef.current?.querySelectorAll(".pq-body button:not(:disabled), .pq-go") ?? [])], by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], n = Number(e.key);
      if (by && all.length) { e.preventDefault(); all[(all.indexOf(document.activeElement) + by + all.length) % all.length].focus(); }
      if (n && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) body.current?.querySelectorAll(".pq-slip")[n - 1]?.click();
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  }, [sheetRef]);
  useEffect(() => {
    if (touch) return;
    (right ? go.current : body.current?.querySelector("button:not(:disabled)"))?.focus?.({ preventScroll: true });
  }, [touch, right]);
  // What they say to it comes into view, however long the card is
  const answered = useRef(null);
  useEffect(() => { answered.current?.scrollIntoView({ block: "nearest" }); }, [reply]);

  const told = joined(translations.lines);
  return (
    <Sheet as="section" className="pq" look={{}} sheetRef={sheetRef} role="dialog" aria-label={dialogue.npcName} lang={support} dir={dir}>
      <div className="pq-who">
        <Drawn key={who} paint={(c) => { c.width = c.height = 186; paintFace(c, who); }} />
        <span>{dialogue.npcName}</span>
        <button type="button" className="pq-shut" aria-label={ui.closeDialogue} onClick={away}>✕</button>
      </div>
      <div className="pq-in">
        {game.scene ? <p className="pq-scene" {...theirs}>{game.scene}</p> : null}
        <div className="pq-ask">
          <div className="pq-line" aria-live="polite" {...own}>{right && reply ? <Said>{reply}</Said> : <p>{game.asked}</p>}</div>
        </div>
        {told && (right || !reply) ? <p className="pq-help" {...theirs}>{told}</p> : null}
        {reply && !right ? (
          <Sheet key={reply} className="pq-reply" look={{ fill: "#ffe3dc", line: 3, seed: 17, shadow: false }} role="status">
            <div ref={answered} {...own}><Said>{reply}</Said></div>
            {told ? <small {...theirs}>{told}</small> : null}
          </Sheet>
        ) : null}
        {heard && mode === "speech" ? <p className="pq-heard">{W.heard}: <b {...own}>{heard}</b></p> : null}
        <div className="pq-body" ref={body}>
          {mode === "choice" ? (
            <div className={`pq-slips ${look}${brief ? " brief" : ""}`}>
              {texts.map((text, i) => {
                const out = picks.wrong.includes(i), best = right && picks.right === i, style = SLIPS[look];
                return (
                  <Sheet
                    as="button" key={i} onClick={() => answer(i)}
                    disabled={shut || right || voice.recording || voice.connecting}
                    className={`pq-slip${out ? " marked no" : ""}${best ? " right marked yes" : ""}${right ? " done" : ""}`}
                    look={{ fill: style.fill, line: 3.6, seed: 9 + i * 7, shadow: false, trim: style.trim && ((b, w, h) => style.trim(b, w, h, i)), over: style.over }}
                    tint={best ? "#dcebc6" : style.fill}
                  >
                    <span {...own}>{text}</span>
                    {translations.choices?.[i] ? <small {...theirs}>{translations.choices[i]}</small> : null}
                    {out || best ? <Sign key={best ? "yes" : "no"} drawing={best ? tick : cross} size={80} className="mark" /> : null}
                  </Sheet>
                );
              })}
            </div>
          ) : null}
          {mode === "speech" && !right ? (
            <>
              {node.speechExample && !reply ? <p className="pq-eg">{W.example} <b {...own}>«{node.speechExample}»</b></p> : null}
              <div className="pq-talk">
                <Sheet as="button" className={`pq-mic${voice.recording ? " on" : ""}`} look={{ fill: P.mustard, line: 4.4, seed: 25 }} disabled={waiting} onClick={game.onMic} aria-label={voice.recording ? ui.micStop : ui.micStart}>
                  <Sign drawing={mic} className="icon" />
                  <span>{waiting ? W.wait : voice.recording ? W.listening : reply ? W.retry : W.speak}</span>
                </Sheet>
              </div>
            </>
          ) : null}
          {mode === "gather" && !right && inventory.length ? (
            <>
              <p className="pq-lead">{game.labels.submitPrompt}</p>
              <div className="pq-slips pics">
                {inventory.map((item, i) => (
                  <Sheet as="button" key={`${item.name}-${item.stepIdx}`} className="pq-slip" look={{ ...SLIPS.plain, line: 3.6, seed: 9 + i * 7, shadow: false }} disabled={shut} aria-label={item.name} onClick={() => hand(i)}>
                    <Drawn className="pic" paint={(c) => paintPicture(c, item.episodeItemId)} />
                  </Sheet>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>
      <div className="pq-foot">
        <button type="button" className="pq-link" disabled={game.translating} onClick={game.onTranslate}>{game.translating ? W.wait : game.translated ? W.hide : W.english}</button>
        {goes ? (
          <Sheet as="button" key={right ? "on" : "off"} sheetRef={go} className="pq-go" look={{ fill: P.mustard, line: 4.4, seed: 9 }} onClick={goes}>
            <span>{mode === "gather" ? game.labels.continue : W.go}</span>
          </Sheet>
        ) : null}
      </div>
    </Sheet>
  );
}
