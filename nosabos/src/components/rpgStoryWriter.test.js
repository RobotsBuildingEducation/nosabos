import assert from "node:assert/strict";
import test from "node:test";
import {
  cleanStory,
  markStoryPlayed,
  pickMemoryStep,
  planSteps,
  readStoredStory,
  rememberAnswer,
  storeStory,
  storyMatchesLanguages,
  withMemory,
  writeStory,
} from "./RPGGame/episodes/storyWriter.js";
import { isWrongLanguage } from "./RPGGame/episodes/languageCheck.js";

const NPCS = [{ name: "Dana" }, { name: "Iris" }];
const scenarioWith = (errands = []) => ({
  npcs: NPCS,
  quest: {
    steps: Array.from({ length: 7 }, (_, index) => ({
      npcIdx: errands.includes(index) ? 0 : index % 2,
      nodes: [
        errands.includes(index)
          ? { responseMode: "gather", npcLine: "¿Me traes el pan?", gatherItem: { name: "el pan" } }
          : { responseMode: "choice" },
      ],
    })),
  },
});
const PLAN = ["choice", "speech", "choice", "speech", "choice", "errand", "choice"].map((kind, index) => ({
  kind,
  who: NPCS[index % 2].name,
}));

const choice = (n, extra = {}) => ({
  clue: `clue ${n}`,
  sceneLine: `Scene ${n}`,
  npcLine: `¿Pregunta ${n}?`,
  reply: `Respuesta buena ${n}`,
  traps: [
    { say: `Trampa uno ${n}`, npcReply: `Reacción uno ${n}` },
    { say: `Trampa dos ${n}`, npcReply: `Reacción dos ${n}` },
  ],
  right: `Bien ${n}`,
  ...extra,
});
const speech = (n) => ({
  sceneLine: `Scene ${n}`,
  npcLine: `¿Y tú ${n}?`,
  speechGoal: "say something",
  speechExample: `Yo hablo ${n}`,
  right: `Bien ${n}`,
  wrong: `¿Cómo ${n}?`,
});
const written = (changes = {}) => ({
  title: "El pan",
  intro: { target: "Hola.", support: "Hello." },
  personas: ["calm", "loud"],
  beats: Object.fromEntries(
    PLAN.map(({ kind }, index) => [
      `b${index + 1}`,
      changes[index] ||
        (kind === "speech" ? speech(index) : kind === "errand" ? { sceneLine: "Go", right: "¡Gracias!" } : choice(index)),
    ]),
  ),
  epilogue: { target: "Fin.", support: "The end." },
});
const LESSONS = [{ title: "One" }, { title: "Two" }];

test("every plan keeps the errands and has two or three spoken steps", () => {
  for (let seed = 0; seed < 40; seed++) {
    for (const errands of [[], [2], [1, 4]]) {
      const kinds = planSteps(scenarioWith(errands), seed).map(({ kind }) => kind);
      assert.equal(kinds.length, 7);
      assert.deepEqual(kinds.flatMap((kind, i) => (kind === "errand" ? [i] : [])), errands);
      const spoken = kinds.filter((kind) => kind === "speech").length;
      assert.ok(spoken >= 2 && spoken <= 3, `${spoken} spoken`);
      // Somebody has to be left to bring it up again
      assert.ok(kinds.indexOf("speech") <= 3);
    }
  }
});

test("each wrong answer keeps its own reaction, and the right one moves about", () => {
  const story = cleanStory(written(), PLAN);
  const places = new Set();
  for (const beat of story.beats.filter(({ mode }) => mode === "choice")) {
    assert.equal(beat.options.length, 3);
    assert.match(beat.options[beat.correctIndex], /buena/);
    assert.equal(beat.expectedAnswer, beat.options[beat.correctIndex]);
    beat.options.forEach((option, index) => {
      if (index === beat.correctIndex) return;
      assert.equal(beat.reactions[index], option.replace("Trampa", "Reacción"));
    });
    places.add(beat.correctIndex);
  }
  assert.ok(places.size > 1);
});

test("a story survives being stored", () => {
  const story = cleanStory(written(), PLAN);
  assert.deepEqual(cleanStory(JSON.parse(JSON.stringify(story)), PLAN), story);
});

test("a story with a step nobody can play is refused", () => {
  assert.equal(cleanStory(null, PLAN), null);
  assert.equal(cleanStory({ beats: [choice(1)] }, PLAN), null);
  assert.equal(cleanStory(written({ 0: choice(0, { traps: [{ say: "Una" }] }) }), PLAN), null);
  assert.equal(cleanStory(written({ 1: { ...speech(1), speechExample: "" } }), PLAN), null);
});

test("only lines in the learner's own language are called wrong", () => {
  assert.equal(isWrongLanguage("Night? Look, the sun is up!", "es", "en"), true);
  assert.equal(isWrongLanguage("¿Noche? ¡Mira el sol!", "es", "en"), false);
  assert.equal(isWrongLanguage("Lunes.", "es", "en"), false);
  assert.equal(isWrongLanguage("No, at two o'clock.", "en", "es"), false);
  assert.equal(isWrongLanguage("Diz que está tudo bem.", "pt", "es"), false);
  assert.equal(isWrongLanguage("Look at the calendar!", "ja", "en"), true);
  assert.equal(isWrongLanguage("今日は月曜日です。", "ja", "en"), false);
  assert.equal(isWrongLanguage("Hello", "en", "en"), false);
});

// A stand-in for the AI: the readers' answers are given per round.
function studio({ drafts = [written()], rounds = [], rewrites = [], delay = 0 } = {}) {
  const log = { writes: 0, checks: 0, rewrites: [] };
  const ask = async (prompt) => {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    if (prompt.includes("Some beats have problems")) {
      log.rewrites.push(prompt.slice(prompt.indexOf("Some beats have problems"), prompt.indexOf("Rewrite only")));
      const next = rewrites[log.rewrites.length - 1];
      if (next instanceof Error) throw next;
      return JSON.stringify({ beats: next || {} });
    }
    if (prompt.startsWith("Judge as")) {
      const answers = prompt.includes('"fits"');
      if (answers) log.checks += 1;
      const round = rounds[log.checks - 1] || {};
      const beats = [...prompt.matchAll(/^Beat (\d+)\. Scene/gm)].map((match) => Number(match[1]));
      if (!answers) {
        return JSON.stringify(
          beats.map((beat) => ({ beat, repeats: false, odd: "", lessons: [1, 2], ...round.flow?.[beat] })),
        );
      }
      return JSON.stringify(
        beats.map((beat) => {
          const block = prompt.split(`Beat ${beat}. Scene`)[1].split("Return ONLY")[0].split(/^Beat \d/m)[0];
          return { beat, fits: round.fits?.[beat] || [block.match(/([ABC])\. .*buena/)[1]] };
        }),
      );
    }
    log.writes += 1;
    const draft = drafts[log.writes - 1];
    if (draft instanceof Error) throw draft;
    return typeof draft === "string" ? draft : JSON.stringify(draft);
  };
  const write = (extra = {}) =>
    writeStory({
      ask,
      plan: PLAN,
      lessons: LESSONS,
      targetLang: "es",
      supportLang: "en",
      targetLangName: "Spanish",
      supportLangName: "English",
      level: "A1",
      episodeTitle: "Bread",
      objective: "Bake",
      npcs: NPCS,
      ...extra,
    });
  return { log, write };
}

test("a clear story is written once and checked once", async () => {
  const { log, write } = studio();
  assert.equal((await write()).title, "El pan");
  assert.deepEqual([log.writes, log.checks, log.rewrites.length], [1, 1, 0]);
});

test("a story that can't be used is asked for once more", async () => {
  const slip = studio({ drafts: ["{oops", written()] });
  assert.equal((await slip.write()).title, "El pan");
  assert.equal(slip.log.writes, 2);
  const twice = studio({ drafts: ["{oops", "{oops"] });
  assert.equal(await twice.write(), null);
  await assert.rejects(studio({ drafts: [new Error("offline")] }).write());
});

test("a question with two good answers is rewritten, and only that one", async () => {
  const { log, write } = studio({
    rounds: [{ fits: { 3: ["A", "B"] } }],
    rewrites: [{ b3: choice(2, { sceneLine: "The clock says three." }), b1: choice(0, { sceneLine: "Not asked for" }) }],
  });
  const story = await write();
  assert.equal(story.beats[2].sceneLine, "The clock says three. clue 2");
  assert.equal(story.beats[0].sceneLine, "Scene 0 clue 0");
  assert.equal(log.rewrites.length, 1);
  assert.match(log.rewrites[0], /b3: a native speaker .*accepted/);
  assert.doesNotMatch(log.rewrites[0], /b1:|b5:/);
});

test("a lesson nobody practises is given to a step that can take it", async () => {
  const flow = Object.fromEntries([1, 2, 3, 4, 5, 7].map((beat) => [beat, { lessons: [1] }]));
  const { log, write } = studio({ rounds: [{ flow }], rewrites: [{ b1: choice(0, { sceneLine: "Now lesson two." }) }] });
  assert.equal((await write()).beats[0].sceneLine, "Now lesson two. clue 0");
  assert.match(log.rewrites[0], /no beat practises lesson 2, "Two"/);
});

test("English reactions, long lines and give-aways are sent back", async () => {
  const { log, write } = studio({
    drafts: [
      written({
        0: choice(0, { traps: [{ say: "Trampa uno 0", npcReply: "Look, the sun is up!" }, { say: "Trampa dos 0", npcReply: "No" }] }),
        2: choice(2, { right: "Necesito saber cuándo dejé mi bolso azul en la sala de espera." }),
        6: choice(6, { clue: "Hoy es el día de la fiesta." }),
        4: choice(4, { traps: [{ say: "Trampa uno 4", npcReply: "No, es respuesta buena" }, { say: "Trampa dos 4", npcReply: "¿Sí?" }] }),
      }),
    ],
    rewrites: [{ b1: choice(0), b3: choice(2), b5: choice(4), b7: choice(6) }],
  });
  await write();
  assert.match(log.rewrites[0], /b1: not written in Spanish: \["Look, the sun is up!"\]/);
  assert.match(log.rewrites[0], /b3: too long for this learner/);
  assert.match(log.rewrites[0], /b7: sceneLine and clue are captions, so write them only in English/);
  assert.match(log.rewrites[0], /b5: the npcReply .* gives the answer away/);
});

test("one quoted word doesn't make a story foreign, a story in English does", () => {
  const story = (captions) => ({
    beats: captions.map((sceneLine) => ({ sceneLine, npcLine: "これはだれですか。", options: ["母です。", "父です。", "兄です。"] })),
  });
  const captions = ["Pia走到前台。", "Pia说「母」はどこ。", "Faro拿着照片。"];
  assert.equal(storyMatchesLanguages(story(captions), "ja", "zh"), true);
  assert.equal(storyMatchesLanguages(story(["Pia walks in.", "She has a photo.", "Faro拿着照片。"]), "ja", "zh"), false);
  assert.equal(storyMatchesLanguages(story(captions), "ru", "zh"), false);
});

test("a caption that spells a name in other letters is sent back", async () => {
  const beats = Object.fromEntries(PLAN.map(({ kind, who }, i) => [i, {
    ...(kind === "speech" ? speech(i) : kind === "errand" ? { right: "¡Gracias!" } : choice(i, { clue: `现在是${i}点。` })),
    sceneLine: i === 2 ? "达娜走到前台。" : `${who}走到前台。`,
  }]));
  const { write, log } = studio({ drafts: [{ ...written(beats), intro: { target: "Hola.", support: "你好。" } }] });
  await write({ supportLang: "zh", supportLangName: "Chinese" });
  assert.match(log.rewrites[0], /b3: sceneLine has to call the character Dana, spelled exactly like that/);
  assert.doesNotMatch(log.rewrites[0], /b1:|b2:|b6:/);
});

test("a last rewrite that breaks a step is not used", async () => {
  const { write } = studio({
    rounds: [{ flow: { 1: { repeats: true } } }, { flow: { 1: { repeats: true } } }, { fits: { 1: ["A", "B"] } }],
    rewrites: [{ b1: choice(0, { sceneLine: "Second" }) }, { b1: choice(0, { sceneLine: "Third" }) }],
  });
  assert.equal((await write()).beats[0].sceneLine, "Second clue 0");
});

test("a story is played as it is when checking fails or takes too long", async () => {
  const failed = studio({ rounds: [{ fits: { 1: [] } }], rewrites: [new Error("offline")] });
  assert.equal((await failed.write()).title, "El pan");
  const slow = studio({ rounds: [{ fits: { 1: [] } }], delay: 40 });
  assert.equal((await slow.write({ limitMs: 20 })).title, "El pan");
  assert.equal(slow.log.rewrites.length, 0);
});

test("a replay is told what was already played, and doesn't ask it again", async () => {
  const played = cleanStory(written({ 2: choice(2, { npcLine: "¿Dónde está mi bolso?" }) }), PLAN);
  let first = "";
  const once = studio();
  await once.write({ played, ask: async (prompt) => { first ||= prompt; return JSON.stringify(written()); } });
  assert.match(first, /already played the story below.*\n\{"title":"El pan".*¿Dónde está mi bolso\?/);
  const { log, write } = studio({
    drafts: [written({ 0: choice(0, { npcLine: "¿Dónde está mi bolso?" }) })],
    rewrites: [{ b1: choice(0, { npcLine: "¿Quieres pan?" }) }],
  });
  assert.equal((await write({ played: { ...played, beats: [{ npcLine: "¿Dónde está mi bolso?" }] } })).beats[0].npcLine, "¿Quieres pan?");
  assert.match(log.rewrites[0], /b1: the player already heard this exact line/);
});

test("the third question that begins the same way is changed", async () => {
  const color = (n, thing) => choice(n, { npcLine: `Hola. ¿De qué color es ${thing}?` });
  const { log, write } = studio({
    drafts: [written({ 0: color(0, "la mesa"), 2: color(2, "el plato"), 4: color(4, "tu casa") })],
    rewrites: [{ b5: choice(4, { npcLine: "¿Me ayudas con la mesa?" }) }],
  });
  assert.equal((await write()).beats[4].npcLine, "¿Me ayudas con la mesa?");
  assert.match(log.rewrites[0], /b5: too many beats begin with "de qué color"/);
  assert.doesNotMatch(log.rewrites[0], /b1:|b3:/);
});

test("a stored story is new until its first step is done", (t) => {
  const kept = new Map();
  globalThis.localStorage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
  t.after(() => delete globalThis.localStorage);
  storeStory("k", { number: 2, played: false, story: { title: "x" } });
  assert.equal(readStoredStory("k").played, false);
  markStoryPlayed({ authoredEpisode: {} });
  markStoryPlayed({ authoredEpisode: { storyKey: "other" } });
  assert.equal(readStoredStory("k").played, false);
  markStoryPlayed({ authoredEpisode: { storyKey: "k" } });
  assert.deepEqual(readStoredStory("k"), { number: 2, played: true, story: { title: "x" } });
  kept.set("k", "{broken");
  assert.equal(readStoredStory("k"), null);
});

const step = (npcIdx, responseMode = "choice") => ({ npcIdx, nodes: [{ responseMode }] });

test("somebody else brings it up, two steps later when that works", () => {
  const steps = [step(0), step(1), step(0), step(1), step(0), step(1), step(0)];
  assert.equal(pickMemoryStep(steps, 1), 4);
  assert.equal(pickMemoryStep(steps, 1, { 4: "" }), 6);
  assert.equal(pickMemoryStep(steps, 5), 6);
  assert.equal(pickMemoryStep(steps, 6), -1);
  assert.equal(pickMemoryStep([step(0), step(1, "gather"), step(0)], 0), 2);
  assert.equal(pickMemoryStep([step(0), step(1, "gather")], 0), -1);
});

test("what they remember goes in front of the question, which stays", () => {
  const node = { npcLine: "¿Qué hora es?", choices: [1] };
  assert.deepEqual(withMemory(node, "¡Estás cansado!"), { npcLine: "¡Estás cansado! ¿Qué hora es?", choices: [1] });
  assert.equal(withMemory(node, ""), node);
  assert.equal(withMemory(node, undefined), node);
  assert.equal(withMemory(undefined, "x"), undefined);
  assert.equal(withMemory({ npcLine: "何時ですか。" }, "疲れていますね。").npcLine, "疲れていますね。何時ですか。");
});

const remember = (reply, { fits = ["A"], next, ...extra } = {}) =>
  rememberAnswer({
    ask: async (prompt) => JSON.stringify(prompt.startsWith("Judge as") ? [{ beat: 1, fits }] : reply),
    level: "A1",
    targetLang: "es",
    supportLang: "en",
    targetLangName: "Spanish",
    supportLangName: "English",
    said: [{ who: "Dana", asked: "¿Cómo estás?", heard: "Estoy cansado" }],
    next: next === undefined ? { who: "Iris", line: "¿Qué hora es?", options: ["Son las tres.", "x", "y"], correctIndex: 0 } : next,
    ending: { target: "Fin.", support: "The end." },
    ...extra,
  });

test("a remembered line is used only when the question stays clear", async () => {
  const ending = { target: "Fin. Y ya no estás cansado.", support: "The end, and you are not tired now." };
  assert.deepEqual(await remember({ line: "¡Estás cansado!", ending }), { line: "¡Estás cansado!", ending });
  assert.equal((await remember({ line: "¡Estás cansado!", ending }, { fits: ["A", "B"] })).line, "");
  assert.equal((await remember({ line: "¿Estás cansado?", ending })).line, "");
  assert.equal((await remember({ line: "¡Estás cansado! ¿Qué hora es?", ending })).line, "¡Estás cansado!");
  assert.equal((await remember({ line: "You are tired and that is not good!", ending })).line, "");
  assert.equal((await remember({ line: "Dana dice que tú estás muy cansado hoy porque trabajaste toda la noche.", ending })).line, "");
  assert.deepEqual(await remember({ line: "", ending: null }), { line: "", ending: null });
  assert.equal((await remember({ line: "¡Hola!", ending: { target: "The end of the story.", support: "x" } })).ending, null);
  assert.equal((await remember({ line: "¡Hola!", ending }, { next: null })).line, "");
});
