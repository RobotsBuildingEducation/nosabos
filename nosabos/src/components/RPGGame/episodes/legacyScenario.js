// Adapter from the authored episode engine to the original RPG renderer's
// scenario/quest contract. This is the intended cutover seam: content changes,
// presentation does not.

import { dealRun, findCardsForConcepts } from "../content/slots";
import { buildEpisodeWorld } from "./mapRecipes";
import {
  dealCastNames,
  getEpisodeManifest,
  getEpisodeName,
  getEpisodeObjective,
} from "./manifests";
import { getItemName } from "./itemArt";
import { isTooLongForLevel, spokenLevelRule } from "./profile";
import { getLanguagePromptName } from "../../../constants/languages";
import { splitDialogueSubtext } from "../../../utils/dialogueFormatting";

// Language props can arrive empty during app hydration. Fall back to the same
// persisted settings the game component itself trusts, so a missing prop can
// never silently downgrade a run to the es/en defaults.
function resolveRuntimeLang(value, storageKey, fallback) {
  const clean = String(value || "").trim();
  if (clean) return clean;
  try {
    if (typeof window !== "undefined") {
      const stored = String(
        window.localStorage.getItem(storageKey) || "",
      ).trim();
      if (stored) return stored;
    }
  } catch {
    // Storage unavailable — use the fallback.
  }
  return fallback;
}

// Script sanity check for non-Latin languages: if the model answered in the
// wrong language entirely (the classic es/en drift), refuse to cache or apply
// the result so the next run can try again.
const SCRIPT_RANGES = {
  ja: /[぀-ヿ一-鿿]/,
  zh: /[一-鿿]/,
  ar: /[؀-ۿ]/,
  hi: /[ऀ-ॿ]/,
};

function matchesExpectedScript(lang, text) {
  const range = SCRIPT_RANGES[lang];
  if (!range) return true;
  const sample = String(text || "");
  if (!sample.trim()) return true;
  return range.test(sample);
}

function preparedStoryMatchesLanguages(prepared, targetLang, supportLang) {
  const targetSample = [
    prepared.beats[0]?.npcLine,
    prepared.beats[0]?.options?.join(" "),
    prepared.intro?.target,
  ]
    .filter(Boolean)
    .join(" ");
  const supportSample = [
    prepared.beats[0]?.sceneLine,
    prepared.beats[0]?.coverage,
    prepared.intro?.support,
    prepared.personas?.[0],
  ]
    .filter(Boolean)
    .join(" ");
  return (
    matchesExpectedScript(targetLang, targetSample) &&
    matchesExpectedScript(supportLang, supportSample)
  );
}

function hashSeed(value) {
  return [...String(value || "episode")].reduce(
    (hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  );
}

// Units' candidate lists are affinity-ranked, and the old "always take #1"
// rule sent ~half of all game lessons to the same episode. Spread each
// lesson evenly across its top candidates (all affinity-matched), stable per
// lesson so its prepared story cache keeps working.
function pickEpisodeId(game, lessonId) {
  const candidates = (game.episodeCandidates || []).filter(Boolean).slice(0, 4);
  if (!candidates.length) return "marketRush";
  return candidates[hashSeed(`${lessonId || "harness"}:episode-pick`) % candidates.length];
}

// The map's look (layout variant, palette, outdoor dressing) varies between
// sessions but stays fixed within one, whichever code path builds it.
const sessionWorldNonces = new Map();
function sessionWorldSeed(key) {
  if (!sessionWorldNonces.has(key)) {
    sessionWorldNonces.set(key, Math.floor(Math.random() * 2147483647));
  }
  return hashSeed(`${key}:${sessionWorldNonces.get(key)}`);
}

// A fetch beat survives the prepared-story pass as an on-foot errand: keep
// the base "gather" node (item, decoys, wrong-item line) and take only the
// story caption and the persona's success line from the prepared beat.
function keepGatherStep(scenario, beat, index, prepared) {
  const baseStep = scenario.quest.steps.find((step) => step.id === beat.id);
  const baseNode = baseStep?.nodes?.[0];
  if (baseNode?.responseMode !== "gather") return null;
  return {
    ...baseStep,
    nodes: [
      {
        ...baseNode,
        sceneLine:
          captionAbout(
            beat.sceneLine,
            scenario.npcs[baseStep.npcIdx]?.name,
            scenario.npcs,
          ) || (index === 0 ? prepared.intro?.support || "" : ""),
        gatherSuccessText: beat.right || baseNode.gatherSuccessText,
      },
    ],
  };
}

function makeRng(seed) {
  let state = seed || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function shuffled(values, rng) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function beatChoices(beat, run, targetLang, rng) {
  if (Array.isArray(beat.options)) {
    return beat.options.map((option) => ({
      text: option.label,
      correct: !!option.correct,
    }));
  }
  if (Array.isArray(beat.statements)) {
    return beat.statements.map((statement) => ({
      text: statement.text,
      correct: !!statement.wrong,
    }));
  }
  if (Array.isArray(beat.fields)) {
    const correct = beat.fields.map((field) => field.answer).join(" · ");
    const distractors = [0, 1].map((offset) =>
      beat.fields
        .map((field, fieldIndex) => {
          const wrong = field.options.filter((option) => !option.correct);
          return wrong[(fieldIndex + offset) % Math.max(wrong.length, 1)]?.label;
        })
        .filter(Boolean)
        .join(" · "),
    );
    return shuffled(
      [
        { text: correct, correct: true },
        ...distractors.filter(Boolean).map((text) => ({ text, correct: false })),
      ],
      rng,
    );
  }
  if (beat.answerItemId) {
    const otherItems = run.worldItems
      .map((entry) => entry.itemId)
      .filter((itemId) => itemId !== beat.answerItemId)
      .filter((itemId, index, items) => items.indexOf(itemId) === index)
      .slice(0, 2);
    return shuffled(
      [
        {
          text: getItemName(beat.answerItemId, targetLang),
          correct: true,
        },
        ...otherItems.map((itemId) => ({
          text: getItemName(itemId, targetLang),
          correct: false,
        })),
      ],
      rng,
    );
  }
  return [{ text: beat.expectedAnswer, correct: true }];
}

// Bump whenever the authored run structure or unit-grounding rules change so
// stale all-choice/map-themed runs cannot be reused from localStorage.
const PREPARED_BEATS_SCHEMA = "v7-level-speakers";

function preparedBeatsCacheKey({ lesson, targetLang, level, episodeId }) {
  return `rpgPreparedBeats:${PREPARED_BEATS_SCHEMA}:${targetLang}:${level}:${
    lesson?.gameReviewContext?.unitId || lesson?.id || "unit"
  }:${episodeId}`;
}

function cleanLine(value, max) {
  return String(value || "").trim().slice(0, max);
}

function cleanBilingual(raw, max = 260) {
  const target = cleanLine(raw?.target, max);
  const support = cleanLine(raw?.support, max);
  if (!target && !support) return null;
  return { target, support };
}

function validatePreparedStory(raw) {
  const beats = Array.isArray(raw?.beats) ? raw.beats : null;
  if (!beats || beats.length !== 7) return null;
  const cleaned = beats.map((beat, index) => {
    const mode = beat?.mode === "speech" ? "speech" : "choice";
    const rawNpcLine = cleanLine(beat?.npcLine, 260);
    const parsedNpc = splitDialogueSubtext(rawNpcLine);
    const npcLine = parsedNpc.spokenText || rawNpcLine;
    const sceneLine = cleanLine(beat?.sceneLine || parsedNpc.subtext, 220);
    const options = Array.isArray(beat?.options)
      ? beat.options.map((option) => String(option || "").trim()).filter(Boolean)
      : [];
    const correctIndex = Number(beat?.correctIndex);
    // Speech beats are open role-play invitations. The example answer doubles
    // as the local-matcher fallback target when the grading call is offline.
    const speechExample = cleanLine(
      beat?.speechExample || beat?.speechTarget,
      160,
    );
    const speechGoal = cleanLine(beat?.speechGoal || beat?.coverage, 200);
    if (
      !npcLine ||
      (mode === "choice" &&
        (options.length !== 3 ||
          !Number.isInteger(correctIndex) ||
          correctIndex < 0 ||
          correctIndex > 2)) ||
      (mode === "speech" && !speechExample)
    ) {
      return null;
    }
    const rawRight = cleanLine(beat?.right, 200);
    const parsedRight = splitDialogueSubtext(rawRight);
    const right = parsedRight.spokenText || rawRight;
    const rightSubtext = parsedRight.subtext || "";

    const rawWrong = cleanLine(beat?.wrong, 200);
    const parsedWrong = splitDialogueSubtext(rawWrong);
    const wrong = parsedWrong.spokenText || rawWrong;
    const wrongSubtext = parsedWrong.subtext || "";

    return {
      id: index === 6 ? "finale" : `b${index + 1}`,
      mode,
      npcLine,
      sceneLine,
      options: mode === "choice" ? options : [],
      correctIndex,
      speechExample,
      speechGoal,
      coverage: cleanLine(beat?.coverage, 180),
      concept: cleanLine(
        beat?.concept || speechExample || options[correctIndex] || "review",
        160,
      ),
      expectedAnswer: cleanLine(
        beat?.expectedAnswer || speechExample || options[correctIndex] || "",
        160,
      ),
      right,
      rightSubtext,
      wrong,
      wrongSubtext,
    };
  });
  if (!cleaned.every(Boolean)) return null;
  const speechCount = cleaned.filter((beat) => beat.mode === "speech").length;
  if (speechCount < 2 || speechCount > 3) return null;
  return {
    beats: cleaned,
    title: cleanLine(raw?.title, 90),
    intro: cleanBilingual(raw?.intro),
    epilogue: cleanBilingual(raw?.epilogue),
    personas: Array.isArray(raw?.personas)
      ? raw.personas
          .map((persona) =>
            cleanLine(
              typeof persona === "string" ? persona : persona?.vibe,
              140,
            ),
          )
          .filter(Boolean)
          .slice(0, 8)
      : [],
  };
}

function parsePreparedJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    const match = String(text || "").match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

// A caption that opens with somebody else, on a beat this character speaks,
// is about this character.
function captionAbout(caption, speaker, npcs) {
  if (!speaker || !caption || caption.includes(speaker)) return caption;
  const other = npcs.find(({ name }) => name && caption.startsWith(name));
  return other ? speaker + caption.slice(other.name.length) : caption;
}

function applyPreparedBeats(scenario, prepared) {
  const preparedBeats = prepared.beats;
  const npcCount = Math.max(scenario.npcs.length, 1);
  const personas = prepared.personas || [];
  return {
    ...scenario,
    npcs: scenario.npcs.map((npc, index) => ({
      ...npc,
      personality: personas[index % Math.max(personas.length, 1)] ||
        npc.personality,
    })),
    storyTitle: prepared.title || "",
    storyIntro: prepared.intro || null,
    storyEpilogue: prepared.epilogue || null,
    quest: {
      ...scenario.quest,
      intro: prepared.intro?.support || scenario.quest.intro,
      storySeed:
        [scenario.quest.storySeed, prepared.intro?.target]
          .filter(Boolean)
          .join(" ") || scenario.quest.storySeed,
      steps: preparedBeats.map((beat, index) => keepGatherStep(scenario, beat, index, prepared) || ({
        id: beat.id,
        npcIdx: index % npcCount,
        title: beat.concept,
        weight: index === 6 ? 2 : 1,
        conceptLabel: beat.concept,
        expectedAnswer: beat.expectedAnswer,
        primitive:
          beat.mode === "speech" ? "say-aloud" : "choice-check",
        nodes: [
          {
            id: `${beat.id}-check`,
            responseMode: beat.mode,
            npcLine: beat.npcLine,
            prompt: beat.npcLine,
            supportLine: beat.coverage,
            // Storybook caption bridging from the previous beat's outcome.
            sceneLine:
              captionAbout(
                beat.sceneLine,
                scenario.npcs[index % npcCount]?.name,
                scenario.npcs,
              ) || (index === 0 ? prepared.intro?.support || "" : ""),
            speechTarget: beat.speechExample,
            speechExample: beat.speechExample,
            speechGoal: beat.speechGoal,
            speechContinueReply: beat.right,
            speechFallbackReply: beat.wrong,
            weight: index === 6 ? 2 : 1,
            conceptLabel: beat.concept,
            expectedAnswer: beat.expectedAnswer,
            primitive:
              beat.mode === "speech" ? "say-aloud" : "choice-check",
            choices: beat.mode === "choice" ? beat.options.map((text, optionIndex) => {
              const isCorrect = optionIndex === beat.correctIndex;
              const replyText = isCorrect
                ? beat.right || scenario.quest.steps[index]?.nodes?.[0]?.choices?.find(
                    (choice) => choice.correct,
                  )?.npcReply
                : beat.wrong || scenario.quest.steps[index]?.nodes?.[0]?.choices?.find(
                    (choice) => !choice.correct,
                  )?.npcReply;
              const replySubtext = isCorrect ? (beat.rightSubtext || "") : (beat.wrongSubtext || "");
              return {
                text,
                correct: isCorrect,
                npcReply: replyText,
                sceneLine: replySubtext || null,
                nextNodeId: null,
              };
            }) : [],
          },
        ],
      })),
    },
    authoredEpisode: {
      ...scenario.authoredEpisode,
      unitGrounded: true,
      preparedWith: "constrained-content-call",
    },
  };
}

export function buildLegacyEpisodeScenario({
  lesson,
  targetLang: targetLangProp = "",
  supportLang: supportLangProp = "",
  forcedEpisodeId = null,
  seed: requestedSeed = null,
}) {
  const targetLang = resolveRuntimeLang(targetLangProp, "userTargetLang", "es");
  const supportLang = resolveRuntimeLang(supportLangProp, "appLanguage", "en");
  const game = lesson?.content?.game || {};
  const reviewTerms =
    lesson?.gameReviewContext?.reviewTerms || [
      ...(game.unitTopics || []),
      ...(game.focusPoints || []),
    ];
  const episodeId =
    forcedEpisodeId ||
    game.episodeOverride ||
    pickEpisodeId(game, lesson?.id);
  const manifest = getEpisodeManifest(episodeId);
  const level =
    lesson?.gameReviewContext?.cefrLevel || game.cefrLevel || "A1";
  const seed =
    requestedSeed ?? hashSeed(`${lesson?.id || "harness"}:${episodeId}:${targetLang}`);
  const rng = makeRng(seed);
  const world = buildEpisodeWorld(
    manifest,
    requestedSeed ?? sessionWorldSeed(`${lesson?.id || "harness"}:${episodeId}`),
  );
  const run = dealRun({
    manifest,
    targetLang,
    supportLang,
    level,
    unitConcepts: reviewTerms,
    seed,
  });
  const castNames = dealCastNames(manifest, rng);
  const mapId = `episode-${episodeId}`;

  const npcs = world.npcSpots.map((spot, index) => ({
    name: castNames[index] || `NPC ${index + 1}`,
    role: manifest.cast?.[index]?.role || "character",
    personality: manifest.cast?.[index]?.role || "friendly",
    tx: spot.tx,
    ty: spot.ty,
    mapId,
  }));

  // Fetch beats are real errands: the requested item and two decoys lie on
  // the map (revealed when that step's conversation opens) and the player
  // carries one back. Items take the world's reachable spawn cells.
  const gatherItem = (itemId, isCorrect, stepIdx) => ({
    name: getItemName(itemId, targetLang),
    supportName: getItemName(itemId, supportLang),
    episodeItemId: itemId,
    sprite: `episode:${itemId}`,
    isCorrect,
    stepIdx,
  });
  const placeRng = makeRng((seed ^ 0x9e3779b9) >>> 0);
  const spawnCells = [...(world.itemSpawnCells || [])];
  for (let i = spawnCells.length - 1; i > 0; i--) {
    const j = Math.floor(placeRng() * (i + 1));
    [spawnCells[i], spawnCells[j]] = [spawnCells[j], spawnCells[i]];
  }
  const gatherPlacements = [];
  const fetchOnFoot = new Set();
  run.beats.forEach((beat, stepIdx) => {
    if (beat.kind !== "fetch" || !beat.answerItemId) return;
    const itemIds = [beat.answerItemId, ...(beat.decoyItemIds || [])];
    if (spawnCells.length < itemIds.length) return; // falls back to choices
    itemIds.forEach((itemId) => {
      const cell = spawnCells.shift();
      gatherPlacements.push({
        ...gatherItem(itemId, itemId === beat.answerItemId, stepIdx),
        tx: cell.x,
        ty: cell.y,
        mapId,
      });
    });
    fetchOnFoot.add(stepIdx);
  });

  const steps = run.beats.map((beat, stepIdx) => {
    if (fetchOnFoot.has(stepIdx)) {
      return {
        id: beat.id,
        npcIdx: beat.npcIdx % Math.max(npcs.length, 1),
        title: beat.conceptLabel,
        weight: beat.isFinale ? 2 : 1,
        conceptLabel: beat.conceptLabel,
        expectedAnswer: beat.expectedAnswer,
        primitive: beat.primitive,
        nodes: [
          {
            id: `${beat.id}-fetch`,
            responseMode: "gather",
            npcLine: beat.promptTarget,
            prompt: beat.promptTarget,
            supportLine: beat.promptSupport,
            gatherItem: gatherItem(beat.answerItemId, true, stepIdx),
            gatherWrongItemTemplate: `${run.reactions.wrong} ${beat.promptTarget}`,
            gatherSuccessText: run.reactions.right,
            choices: [],
            nextNodeId: null,
            weight: beat.isFinale ? 2 : 1,
            conceptLabel: beat.conceptLabel,
            expectedAnswer: beat.expectedAnswer,
            primitive: beat.primitive,
          },
        ],
      };
    }
    const choices = beatChoices(beat, run, targetLang, rng).map((choice) => ({
      ...choice,
      npcReply: choice.correct ? run.reactions.right : run.reactions.wrong,
      nextNodeId: null,
    }));
    return {
      id: beat.id,
      npcIdx: beat.npcIdx % Math.max(npcs.length, 1),
      title: beat.conceptLabel,
      weight: beat.isFinale ? 2 : 1,
      conceptLabel: beat.conceptLabel,
      expectedAnswer: beat.expectedAnswer,
      primitive: beat.primitive,
      nodes: [
        {
          id: `${beat.id}-check`,
          // Preserve authored interaction types instead of flattening every
          // beat to buttons in the legacy renderer.
          responseMode: beat.kind === "listen" ? "speech" : "choice",
          npcLine: beat.promptTarget,
          prompt: beat.promptTarget,
          supportLine: beat.promptSupport,
          speechTarget: beat.kind === "listen" ? beat.expectedAnswer : "",
          choices: beat.kind === "listen" ? [] : choices,
          weight: beat.isFinale ? 2 : 1,
          conceptLabel: beat.conceptLabel,
          expectedAnswer: beat.expectedAnswer,
          primitive: beat.primitive,
        },
      ],
    };
  });

  const map = {
    id: mapId,
    artSeed: seed,
    name: manifest.copy?.name || getEpisodeName(manifest, supportLang),
    tileSize: 32,
    mapWidth: world.mapWidth,
    mapHeight: world.mapHeight,
    playerStart: world.playerStart,
    ambientColor: world.blueprint?.ambientColor || 0x1a1a2e,
    tiles: world.tileLibrary,
    environment: world.blueprint,
    objects: world.objects || [],
    portals: [],
    generate: () => [...world.map],
  };

  const questions = run.beats.map((beat) => ({
    prompt: beat.promptTarget,
    answer: beat.expectedAnswer,
  }));

  return {
    id: mapId,
    startMapId: mapId,
    name: manifest.copy?.name || getEpisodeName(manifest, supportLang),
    emoji: manifest.emoji,
    tileSize: 32,
    mapWidth: world.mapWidth,
    mapHeight: world.mapHeight,
    playerStart: world.playerStart,
    ambientColor: map.ambientColor,
    tiles: world.tileLibrary,
    environment: world.blueprint,
    objects: world.objects || [],
    gatherPlacements,
    maps: [map],
    generate: map.generate,
    npcs,
    questions: {
      [targetLang]: questions,
      en: questions,
      es: questions,
    },
    quest: {
      title: getEpisodeName(manifest, supportLang),
      intro: getEpisodeObjective(manifest, supportLang),
      storySeed: getEpisodeObjective(manifest, targetLang),
      steps,
      gatherData: { all: [], correct: [] },
    },
    greetings: manifest.copy?.objective || {},
    authoredEpisode: {
      id: episodeId,
      level,
      maxBaseScore: 800,
      unitGrounded:
        findCardsForConcepts(reviewTerms, targetLang, 20, false).length >= 3,
    },
  };
}

// Everything a prepared story says that is harder than the learner's level.
function linesAboveLevel(prepared, level, targetLang) {
  return prepared.beats
    .flatMap((beat) => [beat.npcLine, ...beat.options, beat.speechExample, beat.right, beat.wrong])
    .filter((line) => isTooLongForLevel(line, level, targetLang));
}

// Who speaks in each step, and which steps are errands, so that the captions
// tell the same story as the people in it.
function describeSteps(scenario) {
  const npcCount = Math.max(scenario.npcs.length, 1);
  return scenario.quest.steps
    .map((step, index) => {
      const node = step.nodes[0];
      const errand = node.responseMode === "gather";
      const who = scenario.npcs[errand ? step.npcIdx : index % npcCount]?.name;
      return errand
        ? `Beat ${index + 1}: ${who} speaks. This one is an errand with a fixed line, "${node.npcLine}", and the player brings back ${node.gatherItem.name}. Its sceneLine leads up to that request, its "right" is ${who}'s thanks for ${node.gatherItem.name}, and its other fields are filled in as for any choice beat.`
        : `Beat ${index + 1}: ${who} speaks.`;
    })
    .join("\n");
}

export async function prepareLegacyEpisodeScenario(args) {
  const scenario = buildLegacyEpisodeScenario(args);

  const { lesson } = args;
  const targetLang = resolveRuntimeLang(args.targetLang, "userTargetLang", "es");
  const supportLang = resolveRuntimeLang(args.supportLang, "appLanguage", "en");
  const targetLangName = getLanguagePromptName(targetLang) || targetLang;
  const supportLangName = getLanguagePromptName(supportLang) || supportLang;
  const game = lesson?.content?.game || {};
  const context = lesson?.gameReviewContext || {};
  const cacheKey = preparedBeatsCacheKey({
    lesson,
    targetLang,
    level: scenario.authoredEpisode.level,
    episodeId: scenario.authoredEpisode.id,
  });

  try {
    const cached = validatePreparedStory(
      JSON.parse(window.localStorage.getItem(cacheKey) || "null"),
    );
    if (cached && preparedStoryMatchesLanguages(cached, targetLang, supportLang)) {
      return applyPreparedBeats(scenario, cached);
    }
  } catch {
    // Continue to the constrained call.
  }

  const npcNames = scenario.npcs.map((npc) => npc.name);
  const prompt = [
    "Create one connected story episode for a language-learning RPG review. The player is the hero of a small adventure; the NPCs are characters with personalities, wants, and moods — not quiz hosts.",
    `Target language: ${targetLangName} (code: ${targetLang}). The learner is studying ${targetLangName}.`,
    `Support language: ${supportLangName} (code: ${supportLang}). This is the learner's own language, used only for narration and labels.`,
    `LANGUAGE RULES (STRICT): "title", every "npcLine", every option, "speechExample", "right", "wrong", and the "target" fields of intro/epilogue must be written ONLY in ${targetLangName}. "personas", every "sceneLine", "coverage", "concept", "speechGoal", and the "support" fields of intro/epilogue must be written ONLY in ${supportLangName}. Do not use Spanish, English, or any other language for these fields unless it IS the language just named.`,
    spokenLevelRule(scenario.authoredEpisode.level, targetLangName),
    `Unit: ${context.unitTitle || game.unitTitle || "Unit review"}.`,
    `Episode: ${scenario.quest.title}. Story objective: ${scenario.quest.intro}.`,
    `NPCs in story order (use these exact names, never invent new named characters): ${JSON.stringify(
      scenario.npcs.map((npc) => ({ name: npc.name, role: npc.role })),
    )}.`,
    "The episode setting is only the stage. NEVER test airport, café, market, luggage, food, or other setting vocabulary unless it explicitly appears in the curriculum below.",
    `Unit material: ${JSON.stringify((context.reviewTerms || game.unitTopics || []).slice(0, 35))}.`,
    context.reviewLessons?.length
      ? `Structured curriculum lessons: ${JSON.stringify(context.reviewLessons.slice(0, 10))}.`
      : "",
    context.reviewObjectives?.length
      ? `Unit objectives: ${JSON.stringify(context.reviewObjectives.slice(0, 12))}.`
      : "",
    "STORY LAYER:",
    `- "title": a short evocative story title in ${targetLangName}.`,
    `- "intro": 1-2 sentences of scene-setting narration with real stakes, tied to the story objective. Fields: "target" (${targetLangName}) and "support" (${supportLangName}).`,
    `- "personas": one vivid personality per NPC, in the same order as the NPC list (${npcNames.length} entries), written in ${supportLangName}, max 12 words each — e.g. "superstitious stallkeeper who blames the weather for everything". Every line that NPC speaks must sound like this person.`,
    `- Each beat gets "sceneLine": ONE short storybook-caption sentence in ${supportLangName} that bridges from the previous beat's outcome into this one (beat 1's sceneLine sets the opening scene). These captions, read in order, should retell the whole story.`,
    `- "epilogue": 1-2 sentences that close the story and credit what the player did, fields "target" (${targetLangName}) and "support" (${supportLangName}).`,
    "Build one continuous mini-story: arrival/setup, rising problem, cooperation between NPCs, complication, resolution, and a finale that pays off something established earlier.",
    "Every beat must advance that same story. NPCs must refer naturally to what the player or another NPC just accomplished; do not write seven isolated quiz introductions.",
    `WHO SPEAKS (fixed): npcLine, right and wrong are said by the character named here, and each sceneLine is about that same character.\n${describeSteps(scenario)}`,
    "Review depth matters: distribute the seven beats across the lessons and modes above. Include vocabulary recall, recognition in context, grammar/application, comprehension, and production when those appear in the curriculum. Do not merely repeat translations of the same three words.",
    "Write exactly 7 beats: exactly 2 or 3 speech beats and the rest choice beats. Vary the order; the finale may be either type.",
    `For choice mode: provide exactly 3 options in ${targetLangName} and correctIndex 0, 1, or 2. Distractors must diagnose a plausible misconception from this unit, not unrelated words.`,
    `For speech mode: this is FREE-FORM roleplay, never repeat-after-me. npcLine must end with an open question or invitation to the player — asking their opinion, a decision, a description, a negotiation — woven from the unit material. Provide "speechGoal": a ${supportLangName} description of what a good spoken answer does (the micro-goal a grader can check), and "speechExample": ONE natural example answer in ${targetLangName} a learner at this level could give. Do not provide options or correctIndex.`,
    "DIALOGUE FORMAT RULES (CRITICAL):",
    `- "npcLine", "right", and "wrong" must contain ONLY the character's direct spoken words in first person.`,
    `- NEVER include speaker attributions, dialogue tags, actions, or third-person narration (e.g. NEVER write "Yachiru says", "looks up and says", "*smiles*", or "she replies") inside "npcLine", "right", or "wrong". Spoken lines are read aloud by text-to-speech.`,
    `- Put ALL narrative actions, gestures, and scene-setting descriptions into "sceneLine", NEVER in "npcLine", "right", or "wrong".`,
    "right must react in character to what the player did and pull the story toward the next event. wrong must stay in character, react to the actual mistake, and give a useful hint without changing subjects.",
    `Before you answer, check every ${targetLangName} line against the LEVEL rule and make it simpler if it breaks it. The story's drama belongs in sceneLine, which is in ${supportLangName} and may be as rich as you like.`,
    'Return ONLY JSON: {"title":"...","intro":{"target":"...","support":"..."},"personas":["..."],"beats":[{"speaker":"the name WHO SPEAKS gives for this beat","mode":"choice|speech","sceneLine":"storybook caption about the speaker","coverage":"lesson detail assessed","npcLine":"in-character story line plus challenge","options":["choice only","choice only","choice only"],"correctIndex":0,"speechGoal":"speech only","speechExample":"speech only","concept":"...","expectedAnswer":"...","right":"...","wrong":"..."}],"epilogue":{"target":"...","support":"..."}}',
  ]
    .filter(Boolean)
    .join("\n");

  // One more try when the first story can't be used (a slip in its format, the
  // wrong number of spoken beats, the classic es/en drift) or is too hard. The
  // built-in run it would fall back to is only a vocabulary check.
  let prepared = null;
  try {
    const { callResponses } = await import("../../../utils/llm");
    const { level } = scenario.authoredEpisode;
    const write = async (note = "") => {
      const story = validatePreparedStory(
        parsePreparedJson(
          await callResponses({
            input: prompt + note,
            generationConfig: {
              responseMimeType: "application/json",
              thinkingConfig: { thinkingBudget: 0 },
            },
          }),
        ),
      );
      return story && preparedStoryMatchesLanguages(story, targetLang, supportLang)
        ? story
        : null;
    };
    prepared = await write();
    const hard = prepared ? linesAboveLevel(prepared, level, targetLang) : [];
    if (!prepared || hard.length) {
      const again = await write(
        hard.length
          ? `\n\nAn earlier version was too hard for this learner. These lines were too long: ${JSON.stringify(hard)}. Write the whole story again with shorter, simpler lines.`
          : "",
      ).catch(() => null);
      if (
        again &&
        (!prepared || linesAboveLevel(again, level, targetLang).length < hard.length)
      ) {
        prepared = again;
      }
    }
  } catch {
    return scenario;
  }
  // Never cached or shown, so the next run tries again.
  if (!prepared) return scenario;
  try {
    window.localStorage.setItem(cacheKey, JSON.stringify(prepared));
  } catch {
    // Cache is an optimization only.
  }
  return applyPreparedBeats(scenario, prepared);
}
