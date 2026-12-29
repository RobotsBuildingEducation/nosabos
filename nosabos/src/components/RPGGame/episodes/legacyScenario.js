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
import {
  cleanStory,
  planSteps,
  readStoredStory,
  storeStory,
  storyMatchesLanguages,
  writeStory,
} from "./storyWriter";
import { getLanguagePromptName } from "../../../constants/languages";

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

// Bump whenever the story prompt or its shape changes, so older stories are
// not reused from localStorage.
const STORY_SCHEMA = "v11-one-errand";

function storyKeyFor({ lesson, targetLang, supportLang, level, episodeId }) {
  return `rpgPreparedBeats:${STORY_SCHEMA}:${targetLang}:${supportLang}:${level}:${
    lesson?.gameReviewContext?.unitId || lesson?.id || "unit"
  }:${episodeId}`;
}

// A caption that opens with somebody else, on a beat this character speaks,
// is about this character.
function captionAbout(caption, speaker, npcs) {
  if (!speaker || !caption || caption.includes(speaker)) return caption;
  const other = npcs.find(({ name }) => name && caption.startsWith(name));
  return other ? speaker + caption.slice(other.name.length) : caption;
}

function applyPreparedBeats(scenario, prepared, storyKey) {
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
            choices: beat.options.map((text, optionIndex) => {
              const correct = optionIndex === beat.correctIndex;
              return {
                text,
                correct,
                npcReply:
                  (correct ? beat.right : beat.reactions[optionIndex]) ||
                  scenario.quest.steps[index]?.nodes?.[0]?.choices?.find(
                    (choice) => choice.correct === correct,
                  )?.npcReply,
                sceneLine: (correct && beat.rightSubtext) || null,
                nextNodeId: null,
              };
            }),
          },
        ],
      })),
    },
    authoredEpisode: {
      ...scenario.authoredEpisode,
      unitGrounded: true,
      preparedWith: "constrained-content-call",
      storyKey,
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
    chapterWords: [
      ...reviewTerms,
      ...(lesson?.gameReviewContext?.agendaItems || []).map((item) => item.targetConcept),
    ],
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
          speechContinueReply: run.reactions.right,
          speechFallbackReply: run.reactions.wrong,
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

// Stories being written right now, so a game started while its story is still
// being prepared in the background waits for that one.
const storiesInProgress = new Map();

export async function prepareLegacyEpisodeScenario(args) {
  const scenario = buildLegacyEpisodeScenario(args);

  const { lesson } = args;
  const targetLang = resolveRuntimeLang(args.targetLang, "userTargetLang", "es");
  const supportLang = resolveRuntimeLang(args.supportLang, "appLanguage", "en");
  const game = lesson?.content?.game || {};
  const context = lesson?.gameReviewContext || {};
  const { level, id: episodeId } = scenario.authoredEpisode;
  const storyKey = storyKeyFor({ lesson, targetLang, supportLang, level, episodeId });
  const planFor = (number) => planSteps(scenario, hashSeed(`${storyKey}:${number}`));

  // A story is written ahead once and kept until it is played.
  const stored = readStoredStory(storyKey);
  const kept = stored && cleanStory(stored.story, planFor(stored.number));
  const usable = kept && storyMatchesLanguages(kept, targetLang, supportLang) ? kept : null;
  if (usable && !stored.played) return applyPreparedBeats(scenario, usable, storyKey);

  const number = stored ? stored.number + 1 : 0;
  if (!storiesInProgress.has(storyKey)) {
    const writing = (async () => {
      const { callResponses } = await import("../../../utils/llm");
      const story = await writeStory({
        ask: (input, generationConfig) => callResponses({ input, generationConfig }),
        targetLang,
        supportLang,
        targetLangName: getLanguagePromptName(targetLang) || targetLang,
        supportLangName: getLanguagePromptName(supportLang) || supportLang,
        level,
        unitTitle: context.unitTitle || game.unitTitle,
        episodeTitle: scenario.quest.title,
        objective: scenario.quest.intro,
        npcs: scenario.npcs.map(({ name, role }) => ({ name, role })),
        plan: planFor(number),
        terms: context.reviewTerms || game.unitTopics || [],
        lessons: (context.reviewLessons || []).slice(0, 10),
        objectives: context.reviewObjectives || [],
        played: usable,
      });
      // Never stored when it couldn't be used, so the next game tries again.
      if (story) storeStory(storyKey, { number, played: false, story });
      return story;
    })().finally(() => storiesInProgress.delete(storyKey));
    storiesInProgress.set(storyKey, writing);
  }
  const story = await storiesInProgress.get(storyKey).catch(() => null);
  // Without a new one, the last story beats the built-in vocabulary check.
  return story || usable
    ? applyPreparedBeats(scenario, story || usable, storyKey)
    : scenario;
}
