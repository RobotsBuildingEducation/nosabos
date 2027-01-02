import { fill, pick, sentence } from "./cards.js";
import { grammarTips } from "./copy.js";
import { gapCard as gap } from "./formats.js";

// Cards written one by one, in place of the shared formats in formats.js. They
// follow the same rules. `focus` tells the grader what has to be right.
const one = (made) => made.sentences[0];
const parts = (marked, from) => sentence("order", marked, { from });
const before = (place) =>
  sentence("change", `I [used to work] ${place}.`, { instruction: "usedBefore", from: `I work ${place}.` });
const yours = (marked) => {
  const made = gap(marked);
  return { ...made, instruction: "usedFinish", example: made.answer, open: true };
};

const used = [
  {
    ...sentence("choose", "No, I [used to] work at the station.", { instruction: "usedStill" }),
    from: "I used to work at the station.", fromOffsets: [[2, 9]], options: ["Yes", "No"], correct: "No", wrong: "Yes",
  },
  parts("I [used to work] at the market.", "at the market · I · used to work"),
  gap("I [used to] work at the library."),
  before("at the museum"),
  one(pick("I used to [work/working] at school.")),
  { ...one(fill("I used to [worked>work] at the airport.")), instruction: "correct" },
  yours("I used to [play soccer]."),
  parts("I [used to work] at the hospital.", "used to work · at the hospital · I"),
  one(pick("I [used to work/work] at the bank, but now I don't.")),
  before("at the café"),
  one(pick("I [used to work/am working] at the office. Now I work at home.")),
  { ...one(fill("I used [work>to work] at the theater.")), instruction: "correct" },
  parts("I [used to work] at the park.", "to work · at the park · I · used"),
  before("at the beach"),
  {
    ...sentence("respond", "No, but I [used to] work there.", { instruction: "usedReply", from: "Do you work at the restaurant?" }, [
      "No, but I used to.", "No, but I used to work at the restaurant.", "No, I used to work there.", "No, I used to.",
    ]),
    open: true,
  },
  yours("When I was a child, I used to [climb trees]."),
];

const guided = {
  "grammar:en:used": {
    tip: "used",
    focus: "The learner says “used to” followed by the plain form of a verb, as in “I used to work”.",
    cards: used,
  },
};

export function guide(card, supportLang) {
  const pattern = guided[card.patternId];
  if (!pattern) return card;
  const made = pattern.cards[Number(card.id.split(":").at(-1)) - 1];
  // The saved translation still fits when the finished sentence is the same.
  const meaning = made.answer === card.sentence.answer ? card.sentence.meaning : undefined;
  const rule = supportLang && grammarTips[pattern.tip][supportLang];
  return {
    ...card,
    kind: made.task === "choose" ? "choose" : "build",
    sentence: { ...made, id: card.id, focus: pattern.focus, meaning },
    ...(rule && { tip: { rule }, why: rule }),
  };
}
