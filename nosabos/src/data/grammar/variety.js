// Assign formats within one level, before scheduling. The authored rows remain
// the source for every prompt, and the same ID gets the same task on reload.
const formats = ["ask", "respond", "order", "answer", "join", "compose", "change", "complete"];
const reported = new Set(["B1", "B2", "C1", "C2"]);
const spanishLimits = {
  // Choices and corrections require real authored distractors or inflections.
  "Pre-A1": [4, 0], A1: [18, 14], A2: [20, 16], B1: [16, 15],
  B2: [15, 14], C1: [4, 16], C2: [8, 10],
};
const kinds = { choose: "choose", respond: "meet", join: "mix" };

function replace(card, sentence) {
  return { ...card, kind: kinds[sentence.task] ?? "build", sentence: { id: card.id, ...sentence } };
}

// Use an authored incorrect option as an error to fix, without showing the
// correct option alongside it. Keep the same answer, offsets and translation.
function correction(card) {
  const { before, after, wrong, correct, answer, offsets, highlight, start, meaning, alsoRight } = card.sentence;
  return replace(card, {
    task: "form", instruction: "correct", from: before + wrong + after,
    fromOffsets: [[before.length, before.length + wrong.length]], change: wrong,
    slot: correct, answer, offsets, highlight, start, meaning, alsoRight,
  });
}

// A statement becomes the other speaker's turn. It must never be accepted as
// the learner's answer or displayed as the assistant's example.
function conversation(card, task, instruction) {
  return replace(card, {
    task, instruction, dialogue: true,
    from: card.sentence.answer,
    answer: "", offsets: [], highlight: [], alsoRight: [],
  });
}

function spanishBuild(card, task) {
  const { answer, offsets, highlight, alsoRight, start, meaning } = card.sentence;
  if (answer.includes("—") && task !== "complete") return;
  const words = [...answer.matchAll(/[\p{L}\p{M}\d]+/gu)];
  const parts = words.map(m => m[0]);
  if (parts.length < 2) return;
  const base = { task, answer, offsets, highlight, alsoRight, start, meaning };
  if (task === "complete") {
    const word = words.find(m => m.index <= offsets[0][0] && m.index + m[0].length > offsets[0][0]) ?? words[0];
    const before = answer.slice(0, word.index);
    const after = answer.slice(word.index + word[0].length);
    return replace(card, { ...base, before, after,
      ...(!/[.?!]$/.test(answer) && { instruction: "finishPhrase" }), from: before + "___" + after,
      offsets: [[word.index, word.index + word[0].length]], highlight: [word[0]] });
  }
  if (task === "compose") {
    if (parts.length < 3) return;
    // Prefer two content words over an isolated article or clitic.
    const useful = parts.filter(word => !/^(el|las?|los|una?|unos|unas|de|en|a|y|o|que|se|me|te|lo|le|su|mi|tu|por|con)$/iu.test(word));
    if (useful.length < 2) return;
    const left = useful[0];
    const right = useful.length > 2 && Number(card.id.split(":").at(-1)) % 2 === 0
      ? useful[1] : useful.at(-1);
    if (left === right) return;
    return replace(card, { ...base, left, right, from: left + " + " + right });
  }
  const pivot = 1 + (Number(card.id.split(":").at(-1)) % (parts.length - 1));
  const shuffled = [...parts.slice(pivot), ...parts.slice(0, pivot)];
  if (shuffled.join(" ") === parts.join(" ")) return;
  return replace(card, { ...base, from: shuffled.join(" · ") });
}

const isQuestion = text => /[?？;]$/u.test(text);
const isStatement = card => /[.。!]$/u.test(card.sentence.answer) && !card.sentence.answer.includes("¿");

export function balanceLevel(cards) {
  if (!cards.length) return cards;
  const { level, language } = cards[0];
  const spanish = language === "es";
  const assigned = new Map();
  // Take one row from each pattern before taking a second sibling.
  const round = c => Number(c.id.split(":").at(-1));
  const rows = [...cards].sort((a, b) => round(a) - round(b));
  const available = task => rows.filter(c => !assigned.has(c.id) && c.sentence.task === task);
  const keep = (task, count) => {
    const candidates = available(task);
    if (task === "change") {
      // A blank alone cannot specify the requested quantity or color.
      const needsInstruction = c => ["plural", "colors"].includes(c.slug);
      candidates.sort((a, b) => Number(needsInstruction(b)) - Number(needsInstruction(a)));
    }
    if (task === "respond") {
      const first = c => c.slug === "home" || ["name", "have", "origin", "going"].includes(c.slug) && round(c) === 1;
      candidates.sort((a, b) => Number(first(b)) - Number(first(a)));
    }
    if (["order", "compose", "complete"].includes(task) && candidates.length > count) {
      // Sample throughout the pattern, including the later rounds.
      for (let i = 0; i < count; i++) {
        const c = candidates[Math.floor(i * candidates.length / count)];
        assigned.set(c.id, c);
      }
    } else {
      for (const c of candidates.slice(0, count)) assigned.set(c.id, c);
    }
  };
  const choices = available("choose").length;
  const forms = available("form").length;
  // Polish has fewer authored distractors than corrections in later levels.
  const reserve = language === "pl" ? 2 : 0;
  const [choiceLimit, formLimit] = spanish ? spanishLimits[level]
    : [Math.ceil((choices + forms) / 2) + reserve, choices + forms];
  keep("choose", choiceLimit);
  keep("form", formLimit);
  for (const c of available("choose").slice(0, Math.max(0, formLimit - forms))) {
    assigned.set(c.id, correction(c));
  }

  // Indirect speech starts at B1. Spread its course share over the advanced
  // levels, leaving beginner cards for simpler interactions.
  const reports = reported.has(level) ? Math.round(cards.length / 6) : 0;
  const remaining = cards.length - assigned.size - reports;
  const target = { report: reports };
  formats.forEach((task, i) => { target[task] = Math.floor((remaining + i) / formats.length); });
  for (const task of [...formats, "report"]) {
    const before = assigned.size;
    keep(task, target[task]);
    target[task] -= assigned.size - before;
  }
  // Stagger later siblings across patterns so that a whole review round
  // never turns into a block of the same task.
  const pool = cards.filter(c => !assigned.has(c.id));
  const poolIndex = new Map(pool.map((c, i) => [c, i]));
  // Golden-ratio spacing keeps the selection deterministic across locales.
  const step = (Math.sqrt(5) - 1) / 2;
  const rank = c => (poolIndex.get(c) * step) % 1;
  pool.sort((a, b) => rank(a) - rank(b));
  // Noun phrases work for word order but are not conversation turns.
  if (spanish) pool.sort((a, b) => Number(/[.?!]$/.test(a.sentence.answer)) - Number(/[.?!]$/.test(b.sentence.answer)));
  const prompts = new Set([...assigned.values()].map(c => c.sentence.from));
  const take = (task, make) => {
    for (const c of pool) {
      if (!target[task]) break;
      if (assigned.has(c.id)) continue;
      const next = make(c);
      if (!next || prompts.has(next.sentence.from)) continue;
      assigned.set(c.id, next);
      prompts.add(next.sentence.from);
      target[task]--;
    }
  };
  if (spanish) {
    for (const task of ["complete", "compose", "order"]) {
      if (task === "complete") pool.sort((a, b) => Number(b.sentence.answer.includes("—")) - Number(a.sentence.answer.includes("—")));
      take(task, c => spanishBuild(c, task));
    }
  }
  const beginner = level === "Pre-A1";
  take("join", c => {
    if (!isStatement(c) || ["maybe", "please"].includes(c.slug)) return;
    const instruction = beginner ? "addIdea" : round(c) % 2 ? "linkReason" : "contrast";
    return conversation(c, "join", instruction);
  });
  take("ask", c => isStatement(c) && conversation(c, "ask", "followUp"));
  take("report", c => conversation(c, "report", "indirect"));
  take("answer", c => conversation(c, "answer",
    beginner ? (isQuestion(c.sentence.answer) ? "fullReply" : "yourTurn") : "reasonReply"));
  take("respond", c => conversation(c, "respond", "respond"));
  take("change", c => conversation(c, "change", "detail"));
  return cards.map(c => assigned.get(c.id) ?? c);
}
