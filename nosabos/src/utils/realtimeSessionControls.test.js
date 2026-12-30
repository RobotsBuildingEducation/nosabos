import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Buffer } from 'node:buffer';
import test from 'node:test';
import { parse } from '@babel/parser';
import {
  canEnableRealtimeInput, snapshotRealtimeMessages,
  buildRealtimeMemoryContext, buildRealtimeResumeContext, closeRealtimeTransport, captureRealtimeSpeech, resumeRealtimeSpeech,
} from './realtimeSessionControls.js';
import { buildVoiceAppLineResponse, buildVoicePanelQuestionResponse, detectNativeVoiceEscapeIntent, detectVoiceActivityIntent, detectVoicePanelIntent, isConversationNavigation, resolveSurfacePanelDestination, resolveVoiceDestination } from './handsFreeVoice.js';

// Execute the actual component handlers with fake media/provider transports.
// This covers the callbacks that previously overrode the user's mute state.
const componentFunctions = new Map();
function handlers(surface, names, deps) {
  if (!componentFunctions.has(surface)) {
    const source = fs.readFileSync(new URL(`../components/${surface}.jsx`, import.meta.url), 'utf8');
    const ast = parse(source, { sourceType: 'module', plugins: ['jsx'] });
    const functions = new Map();
    function visit(node) {
      if (!node || typeof node !== 'object') return;
      if (node.type === 'FunctionDeclaration') functions.set(node.id.name, source.slice(node.start, node.end));
      for (const value of Object.values(node)) {
        if (Array.isArray(value)) value.forEach(visit);
        else if (value && typeof value === 'object') visit(value);
      }
    }
    visit(ast);
    componentFunctions.set(surface, functions);
  }
  const functions = componentFunctions.get(surface);
  return new Function(...Object.keys(deps), names.map(name => {
    assert.ok(functions.has(name), `Missing ${surface}.${name}`);
    return functions.get(name);
  }).join('\n') + `\nreturn {${names.join(',')}};`)(...Object.values(deps));
}
const ref = current => ({ current });
const noop = () => {};
function environment() {
  const events = [], gates = [], state = {}, calls = [];
  const track = { kind: 'audio', enabled: true, stopped: false, stop() { this.stopped = true; } };
  const sender = { track, replaceTrack(next) { this.track = next; return Promise.resolve(); } };
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
  const channel = { readyState: 'open', send(raw) { events.push(JSON.parse(raw)); }, close() { this.readyState = 'closed'; calls.push('channel.close'); }, setInputAudioEnabled(enabled) { gates.push(enabled); } };
  const connection = { getSenders: () => [sender], getReceivers: () => [], close() { calls.push('connection.close'); } };
  const deps = {
    canEnableRealtimeInput, snapshotRealtimeMessages, buildRealtimeResumeContext, closeRealtimeTransport, captureRealtimeSpeech, resumeRealtimeSpeech,
    status: 'connected', isMutedRef: ref(false), isPausedRef: ref(false), aliveRef: ref(true),
    assistantInputLockedRef: ref(true), assistantSpeakingRef: ref(true),
    pausedMessagesRef: ref([]), pausedSpeechRef: ref(null), messagesRef: ref([{ id: 'u', role: 'user', textFinal: 'Me llamo Ana', done: true }, { id: 'a', role: 'assistant', textStream: 'Encant', done: false }]),
    streamBuffersRef: ref(new Map([['a','ada.']])),
    connectionEpochRef: ref(1), connectionTransitionRef: ref(false), micSenderRef: ref(null),
    localRef: ref(stream), dcRef: ref(channel), pcRef: ref(connection),
    audioRef: ref({ pause: noop, srcObject: null, load: noop }), audioCtxRef: ref({ close: noop }),
    pauseMsRef: ref(2000), pauseMs: 800, starterTtsDuckRef: ref(false),
    setIsMuted: value => { state.muted = value; }, setIsPaused: value => { state.paused = value; },
    setStatus: value => { state.status = value; }, setUiState: noop, setMood: noop,
    setMessages: value => { state.messages = value; }, setReplayingId: noop,
    buildEnabledTurnDetectionConfig: () => ({ type: 'server_vad' }),
    callMemoryRef: ref([]), callStartedAtRef: ref(0), restOfTurnRef: ref(false), lastUserMessageIdRef: ref(null),
    voicePicksRef: ref({}), hasUnexpectedTutorTranscriptScript: () => false, getInputLanguageCodes: () => ['es-MX', 'en-US'],
    buildRealtimeVadSession: turn_detection => ({ turn_detection }),
    clearAutoStopTimer: noop, clearTutorKickoffTimer: noop, clearAssistantUnlockTimer: noop,
    clearReplyEndTimer: noop, clearAllDebouncers: noop, stopStarterTts: noop, safeCancelActiveResponse: noop,
    stopReplayAudio: noop, stopSpeechSampling: noop,
    queueTutorConversationDraftSave: noop, flushTutorConversationDraftSave: noop,
    normalizeTutorConversationDraftMessages: messages => snapshotRealtimeMessages(messages), sanitizeTutorAssistantText: text => text,
    restoreTutorLessonAfterRepair: noop, start: options => { calls.push(options); },
    // Voice-Only Mode is inactive in these surface tests; the hands-free
    // conductor must never change classic mute/pause/resume semantics.
    useHandsFreeVoiceStore: { getState: () => ({ active: false, yieldToNativeVoiceSurface: async () => {}, resumeFromNativeVoiceSurface: noop, clearVoicePanelChoice: noop }) },
    isHandsFreeBargeInActive: () => false, getHandsFreeYieldHandlers: () => ({}),
    logVoiceRoute: noop, traceVoiceRoute: noop,
  };
  for (const name of ['tutorLessonsPickerOpenRef','tutorKickoffSentRef','tutorWelcomePendingReplyRef','tutorSessionReadyRef','pendingUserAudioCommitRef','tutorClosingActRecoveryInFlightRef','pendingTutorRepairRestoreRef','manualResponseRequestedRef','audioGraphReadyRef']) deps[name] = ref(false);
  for (const name of ['analyserRef','floatBufRef','micAnalyserRef','micFloatBufRef','captureOutRef','tutorAnalyserRef','tutorFloatBufRef','currentSpeechTurnRef','tutorClosingActRecoveryTurnRef','voicePanelQuestionRidRef','tutorLessonsVoiceRef']) deps[name] = ref(null);
  for (const name of ['tutorWelcomeRidSetRef','replayRidSetRef','ignoredRidSetRef','tutorClosingActCheckedKeysRef']) deps[name] = ref(new Set());
  for (const name of ['recMapRef','recChunksRef','recTailRef','respToMsg']) deps[name] = ref(new Map());
  deps.guardrailItemIdsRef = ref([]); deps.pendingGuardrailTextRef = ref(''); deps.isIdleRef = ref(false); deps.idleWaitersRef = ref([]);
  return { deps, events, gates, state, calls, track, sender, stream, channel, connection };
}

for (const [name, surface] of [['Tutor', 'tutor'], ['Conversations', 'conversations'], ['RealTimeTest', 'realtime_chat']]) {
  test(`${name}: in Voice-Only Mode the guide decides first and only practice reaches the partner`, async () => {
    const env = environment();
    const asked = [];
    let claims = 0;
    env.channel.claimLearnerTurn = () => { claims += 1; };
    const decisions = {
      'pause this conversation': { ok: true, line: '' },
      'let me see the lessons': { question: 'Tutor lessons or the main Lessons skill tree?' },
      'mute': { ok: true, line: 'Microphone muted.' },
      'go to flashcards': { leftSurface: true },
    };
    const voice = {
      active: true,
      async decideLiveUtterance(activeSurface, text) {
        assert.equal(activeSurface, surface);
        asked.push(text);
        return decisions[text] || { practice: true };
      },
    };
    Object.assign(env.deps, {
      useHandsFreeVoiceStore: { getState: () => voice }, targetLangRef: ref('es'), supportLangRef: ref('en'),
      buildVoiceAppLineResponse, buildVoicePanelQuestionResponse,
      setAssistantInputLocked: noop, resumeListeningWithAutoStop: noop, resumeConversationListening: noop, scheduleAutoStop: noop,
      requestHandsFreeChatReply: () => assert.fail('The guide handled it: no partner reply'),
      requestConversationResponse: () => assert.fail('The guide handled it: no partner reply'),
      pushMessage: () => assert.fail('A command never becomes a practice answer'),
    });
    const names = name === 'Tutor' ? ['sendTutorAppLine', 'applyTutorVoiceDecision', 'handleRealtimeEvent'] : ['handleRealtimeEvent'];
    const api = handlers(name, names, env.deps);
    const say = transcript => api.handleRealtimeEvent({ data: JSON.stringify({ type: 'conversation.item.input_audio_transcription.completed', transcript }) });

    await say('pause this conversation');
    assert.equal(env.events.filter(event => event.type === 'response.create').length, 0, 'nothing to say');
    await say('let me see the lessons');
    assert.equal(env.events.at(-1).response.metadata.kind, 'voice_panel_clarification');
    assert.match(env.events.at(-1).response.instructions, /Tutor lessons or the main Lessons/);
    await say('mute');
    assert.match(env.events.at(-1).response.instructions, /Microphone muted/);
    const sent = env.events.length;
    await say('go to flashcards');
    assert.equal(env.events.length, sent, 'the call ended: nothing is said through it');
    assert.deepEqual(asked, ['pause this conversation', 'let me see the lessons', 'mute', 'go to flashcards']);
    if (name === 'Tutor') assert.ok(claims >= 4, 'the model never answers a handled utterance');
  });
}

test('SkillTree: repeated start commands launch the open lesson preview only once', async () => {
  const starts = [];
  let finishStart;
  const pendingStart = new Promise(resolve => { finishStart = resolve; });
  const lesson = { id: 'selected-lesson' };
  const api = handlers('SkillTree', ['startSelectedLesson'], {
    isOpen: true,
    isTransitioningToLesson: false,
    lesson,
    unit: { id: 'selected-unit' },
    startingLessonRef: ref(null),
    handleStartStandardLesson: () => { starts.push(lesson); return pendingStart; },
    handleStartGame: () => assert.fail('This preview is for a standard lesson'),
  });

  const started = api.startSelectedLesson();
  assert.equal(await api.startSelectedLesson(), false);
  assert.deepEqual(starts, [lesson]);
  finishStart(true);
  assert.equal(await started, true);
});

for (const surface of ['Tutor','ProficiencyTest','RealTimeTest','Conversations']) {
  test(`${surface}: reply completion cannot reopen muted microphone or VAD`, async () => {
    const env = environment();
    const api = handlers(surface, ['buildTurnDetectionConfig','setLocalMicEnabled','setAssistantInputLocked','enableVAD','toggleMute'], env.deps);
    api.toggleMute();
    assert.equal(env.track.enabled, false);
    assert.equal(env.sender.track, null);
    api.setAssistantInputLocked(false);
    api.enableVAD();
    assert.equal(env.track.enabled, false);
    assert.equal(env.sender.track, null);
    assert.equal(api.buildTurnDetectionConfig(), null);
    if (surface === 'Tutor') assert.ok(env.gates.every(enabled => !enabled));
    assert.ok(!env.events.some(event => event.type === 'response.cancel'));
    api.toggleMute();
    assert.equal(env.track.enabled, true);
    assert.equal(env.sender.track, env.track);
    assert.equal(api.buildTurnDetectionConfig().type, 'server_vad');
  });
  test(`${surface}: unmuting mid-reply waits for the playback lock`, () => {
    const env = environment();
    const api = handlers(surface, ['buildTurnDetectionConfig','setLocalMicEnabled','setAssistantInputLocked','enableVAD','toggleMute'], env.deps);
    api.toggleMute(); api.toggleMute();
    assert.equal(env.deps.isMutedRef.current, false);
    assert.equal(env.track.enabled, false);
    assert.equal(env.sender.track, null);
    assert.equal(api.buildTurnDetectionConfig(), null);
    api.setAssistantInputLocked(false);
    assert.equal(env.track.enabled, true);
    assert.equal(env.sender.track, env.track);
  });
  test(`${surface}: pause closes transports, freezes partial text, and Resume reconnects`, async () => {
    const env = environment();
    env.deps.isMutedRef.current = true;
    const api = handlers(surface, ['buildTurnDetectionConfig','setLocalMicEnabled','stop','togglePause'], env.deps);
    await api.togglePause();
    assert.equal(env.state.status, 'paused');
    assert.equal(env.state.paused, true);
    assert.equal(env.state.muted, true);
    assert.equal(env.deps.aliveRef.current, false);
    assert.equal(env.track.stopped, true);
    assert.equal(env.deps.pcRef.current, null);
    assert.equal(env.deps.dcRef.current, null);
    assert.ok(env.calls.includes('channel.close'));
    assert.ok(env.calls.includes('connection.close'));
    assert.ok(env.events.some(event => event.type === 'response.cancel'));
    assert.equal(env.deps.pausedMessagesRef.current[1].textFinal, 'Encantada.');
    assert.equal(env.deps.pausedMessagesRef.current[1].interrupted, true);
    await api.togglePause();
    assert.deepEqual(env.calls.at(-1), { resume: true });
  });
  test(`${surface}: End clears the saved pause and mute state`, async () => {
    const env = environment();
    env.deps.isMutedRef.current = true; env.deps.isPausedRef.current = true;
    env.deps.pausedMessagesRef.current = env.deps.messagesRef.current;
    const api = handlers(surface, ['buildTurnDetectionConfig','setLocalMicEnabled','stop'], env.deps);
    await api.stop();
    assert.equal(env.state.status, 'disconnected');
    assert.equal(env.state.muted, false);
    assert.equal(env.state.paused, false);
    assert.deepEqual(env.deps.pausedMessagesRef.current, []);
  });
}

test('restored context retains question order, excludes unrelated roles, and bounds older turns', () => {
  const snapshot = snapshotRealtimeMessages([
    { role: 'system', text: 'not transcript' },
    ...Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', text: `turn ${i}` })),
  ]);
  const context = buildRealtimeResumeContext(snapshot);
  const turns = JSON.parse(context.split('\n').at(-1));
  assert.equal(turns.length, 24);
  assert.equal(turns[0].text, 'turn 6');
  assert.equal(turns.at(-1).text, 'turn 29');
  assert.match(context, /do not restart/);
  assert.equal(buildRealtimeResumeContext([]), '');
});

test('a call that carries on in a fresh session keeps its turns without sounding resumed', () => {
  const context = buildRealtimeMemoryContext([
    { role: 'user', textFinal: 'Me llamo Ana' },
    { role: 'assistant', textFinal: 'Encantada, Ana.' },
  ]);
  assert.match(context, /Me llamo Ana/);
  assert.match(context, /Encantada, Ana/);
  assert.ok(!/resum|paus/i.test(context));
  assert.equal(buildRealtimeMemoryContext([]), '');
});

test('pause awaits the Gemini socket close and closes a shared bridge only once', async () => {
  let finishClose;
  let closeCount = 0;
  const calls = [];
  const bridge = { readyState: 'open', send: raw => calls.push(JSON.parse(raw).type), close() { closeCount++; return new Promise(resolve => { finishClose = resolve; }); } };
  const track = { enabled: true, stop() { calls.push('track.stop'); } };
  let finished = false;
  const closing = closeRealtimeTransport({ channel: bridge, connection: bridge, stream: { getTracks: () => [track] } }).then(() => { finished = true; });
  assert.equal(track.enabled, false);
  assert.equal(calls[0], 'track.stop');
  assert.ok(calls.includes('response.cancel'));
  assert.equal(closeCount, 1);
  assert.equal(finished, false);
  finishClose(); await closing;
  assert.equal(finished, true);
});

// Every call goes through a bridge. Only the Tutor can still switch to OpenAI.
const PROVIDERS = { Tutor: ['gemini', 'openai'], Conversations: ['gemini'], RealTimeTest: ['gemini'], ProficiencyTest: ['gemini'] };

function prepareStart(env, surface, { provider = 'gemini', fail = false } = {}) {
  const { deps } = env;
  const resetCalls = [];
  const connectionOptions = [];
  const bridge = {
    ...env.channel, mediaStream: env.stream,
    getSenders: () => [], getReceivers: () => [], setOutputGain: noop,
  };
  Object.assign(deps, {
    playSound: noop, submitActionSound: null, setErr: value => { env.state.error = value; },
    closeSummary: noop, ensureUserDoc: async () => {}, currentNpub: '',
    setSessionXp: value => resetCalls.push(['xp',value]), setSessionTurns: value => resetCalls.push(['turns',value]),
    setGoalsCompleted: value => resetCalls.push(['goals',value]),
    setShowResult: value => resetCalls.push(['result',value]), setAssessedLevel: noop,
    setAssessmentSummary: noop, setAssessmentScores: value => resetCalls.push(['scores',value]),
    assessmentDoneRef: ref(false), speechTurnsRef: ref([{ text: 'Me llamo Ana', durationMs: 500 }]), streamFlushTimerRef: ref(null),
    window: { AudioContext: class { close() { env.calls.push('audio.close'); } } }, getReportedMicIssue: () => null,
    trackEvent: (name, fields) => env.calls.push([name, fields.problem]),
    getMicAccessInlineText: () => null, uiLang: 'en',
    buildLanguageInstructions: () => 'lesson instructions', buildProficiencyInstructions: () => 'assessment instructions',
    LANGUAGE_LOCALES: { es: 'es-MX', en: 'en-US' }, user: { progress: {} }, buildTurnNotes: () => 'saved lesson policy', buildTurnNotesRef: ref(() => 'saved lesson policy'), cefrLevelRef: ref('A1'),
    scheduleAutoStop: noop, handleRealtimeEvent: () => { env.calls.push('event'); },
    handleRealtimeEventRef: ref(() => { env.calls.push('event'); }),
    applyLanguagePolicyNow: noop,
    applyLanguagePropOverrides: value => value, primeRefsFromPrefs: noop,
    voiceRef: ref('marin'), targetLangRef: ref('es'),
    startFreshTutorConversationSession: () => resetCalls.push(['fresh tutor']),
    ensureSelectedTutorLessonStarted: async () => {}, hasStartedTutorLessonConversation: () => true,
    getCurrentTutorInputLanguageCodes: () => ['es','en'], getCurrentTutorTranscriptionKeywords: () => ['Ana'],
    normalizePracticeLanguage: value => value, normalizeSupportLanguage: value => value,
    supportLangRef: ref('en'), targetLang: 'es', supportLang: 'en',
    resolveTutorRealtimeProvider: () => provider, resolveTutorRealtimeModel: () => 'fake-model',
    normalizeOpenAITutorVoice: value => value, normalizeGeminiLiveVoice: value => value, resolveGeminiLiveSessionVoices: ({ classicVoice }) => ({ voice: classicVoice, classicVoice }), voiceByLangRef: { current: null },
    resolveConversationVoices: () => ({ voice: 'Puck', classicVoice: 'Puck' }),
    buildThinkingPauseInputConfig: () => null, thinkingPauseMsForLevel: () => null,
    practiceLevelForElo: () => 'A1', eloForUser: () => 0, useUserStore: { getState: () => ({ user: {} }) },
    buildConversationTurnRules: () => 'saved lesson policy', getTurnRules: () => ({}),
    buildOpenAIResponseInstructionsPrefix: () => 'lesson instructions', buildTutorResponseInstructionsSuffix: () => '',
    TUTOR_TOOL_GRADING_ENABLED: false, useSoundSettings: { getState: () => ({ tutorVolume: 1 }) },
    createOpenAIRealtimeBridge: async options => { connectionOptions.push(options); if (fail) throw new Error('fake connection failure'); return bridge; },
    createGeminiLiveRealtimeBridge: async options => { connectionOptions.push(options); if (fail) throw new Error('fake connection failure'); return bridge; },
    openGeminiCall: async options => { connectionOptions.push(options); if (fail) throw new Error('fake connection failure'); return bridge; },
    watchForWords: () => noop,
    console: { info: noop, error: noop },
    setTimeout: noop,
  });
  for (const name of ['tutorKickoffRetryCountRef','tutorWelcomePendingReplyRef','openaiTranscriptionSignatureRef','realtimeProviderRef']) deps[name] = ref(0);
  deps.audioGraphReadyRef.current = true;
  return { resetCalls, connectionOptions, bridge };
}

for (const surface of ['Tutor','ProficiencyTest','RealTimeTest','Conversations']) {
  for (const provider of PROVIDERS[surface]) {
    test(`${surface} (${provider}): actual Resume preserves transcript/progress and starts muted`, async () => {
      const env = environment();
      env.deps.isMutedRef.current = true; env.deps.isPausedRef.current = true;
      env.deps.pausedMessagesRef.current = snapshotRealtimeMessages(env.deps.messagesRef.current);
      const snapshot = env.deps.pausedMessagesRef.current;
      const originalMessages = env.deps.messagesRef.current;
      const config = prepareStart(env, surface, { provider });
      const api = handlers(surface, ['buildTurnDetectionConfig','setLocalMicEnabled','start','stop'], env.deps);
      await api.start({ resume: true });
      assert.equal(env.state.status, 'connected');
      assert.equal(env.deps.isPausedRef.current, false);
      assert.equal(env.deps.isMutedRef.current, true);
      assert.equal(env.track.enabled, false);
      assert.equal(env.deps.messagesRef.current, originalMessages);
      assert.equal(env.deps.pausedMessagesRef.current, snapshot);
      assert.deepEqual(config.resetCalls, []);
      if (surface === 'ProficiencyTest') assert.equal(env.deps.speechTurnsRef.current.length, 1);
      assert.equal(config.connectionOptions[0].inputAudioEnabled, false);
      const oldEvent = config.connectionOptions[0].onEvent;
      oldEvent({ data: '{}' });
      assert.equal(env.calls.at(-1), 'event');
      await api.stop({ preservePause: true });
      const eventCount = env.calls.filter(call => call === 'event').length;
      oldEvent({ data: '{}' });
      assert.equal(env.calls.filter(call => call === 'event').length, eventCount);
    });
    test(`${surface} (${provider}): failed Resume remains paused and can be retried`, async () => {
      const env = environment();
      env.deps.isPausedRef.current = true;
      env.deps.pausedMessagesRef.current = snapshotRealtimeMessages(env.deps.messagesRef.current);
      const snapshot = env.deps.pausedMessagesRef.current;
      prepareStart(env, surface, { provider, fail: true });
      const api = handlers(surface, ['buildTurnDetectionConfig','setLocalMicEnabled','start','stop'], env.deps);
      await api.start({ resume: true });
      assert.equal(env.state.status, 'paused');
      assert.equal(env.deps.isPausedRef.current, true);
      assert.equal(env.deps.connectionTransitionRef.current, false);
      assert.equal(env.deps.aliveRef.current, false);
      assert.equal(env.deps.pausedMessagesRef.current, snapshot);
      assert.match(env.state.error, /fake connection failure/);
      assert.equal(env.deps.pcRef.current, null);
      // The placement test's calls are not counted.
      if (surface !== 'ProficiencyTest')
        assert.deepEqual(env.calls.filter(call => call[0] === 'voice_problem'), [['voice_problem', 'connect_failed']]);
    });
  }
}

for (const surface of ['Tutor','ProficiencyTest','RealTimeTest','Conversations']) {
  const builders = surface === 'Tutor' ? ['buildLanguageInstructions','buildOpenAIResponseInstructionsPrefix']
    : [surface === 'ProficiencyTest' ? 'buildProficiencyInstructions' : 'buildLanguageInstructions'];
  test(`${surface}: every resumed instruction update keeps the saved conversation context`, () => {
    const deps = { buildRealtimeResumeContext, callMemoryRef: ref([]), pausedMessagesRef: ref([{ role: 'user', textFinal: 'Me llamo Ana' }]) };
    for (const builder of builders) deps[`${builder}Base`] = () => 'original lesson policy';
    const api = handlers(surface, builders, deps);
    for (const builder of builders) {
      const instructions = api[builder]();
      assert.match(instructions, /original lesson policy/);
      assert.match(instructions, /Me llamo Ana/);
      assert.match(instructions, /do not restart/);
    }
  });
}

test('RealTimeTest: a late starter-audio ended callback cannot unmute the learner', () => {
  const env = environment();
  env.track.readyState = 'live';
  env.deps.assistantInputLockedRef.current = false;
  env.deps.isMutedRef.current = true;
  env.deps.starterTtsRequestRef = ref(0);
  env.deps.starterTtsAudioRef = ref(null);
  env.deps.starterTtsCleanupRef = ref(null);
  env.deps.starterTtsDuckRef.current = { micTracks: [env.track] };
  env.deps.setStarterTts = noop;
  const api = handlers('RealTimeTest', ['stopStarterTts'], env.deps);
  api.stopStarterTts();
  assert.equal(env.track.enabled, false);
});

function bridgeClass(filename, name, overrides) {
  const deps = { SESSION_RESPONSE_LIMIT: 4, ...overrides };
  const source = fs.readFileSync(new URL(filename, import.meta.url), 'utf8');
  const ast = parse(source, { sourceType: 'module' });
  const declaration = ast.program.body.find(node => node.type === 'ClassDeclaration' && node.id.name === name);
  assert.ok(declaration);
  return new Function(...Object.keys(deps), source.slice(declaration.start, declaration.end) + `;return ${name};`)(...Object.values(deps));
}

test('Gemini: a muted connection never forwards worklet PCM, including after a session reset', () => {
  let sent = 0;
  const Class = bridgeClass('./geminiLiveBridge.js', 'GeminiLiveRealtimeBridge', {
    normalizeGeminiLiveVoice: value => value, INPUT_SPEECH_HOLD_MS: 1200,
    INPUT_SAMPLE_RATE: 16000, toBase64: () => 'audio',
  });
  const bridge = new Class({ inputAudioEnabled: false, voice: 'Aoede' });
  const track = { enabled: true };
  bridge.mediaStream = { getAudioTracks: () => [track] };
  bridge.readyState = 'open';
  bridge.session = { sendAudioRealtime() { sent++; return Promise.resolve(); } };
  bridge.applyInputAudioEnabled();
  assert.equal(track.enabled, false);
  bridge.handleInputAudioBuffer(new ArrayBuffer(320));
  bridge.sendInputAudioBuffer(new ArrayBuffer(320));
  assert.equal(sent, 0);
  bridge.resettingSession = true; bridge.applyInputAudioEnabled();
  bridge.resettingSession = false; bridge.applyInputAudioEnabled();
  bridge.sendInputAudioBuffer(new ArrayBuffer(320));
  assert.equal(sent, 0);
  bridge.setInputAudioEnabled(true);
  bridge.sendInputAudioBuffer(new ArrayBuffer(320));
  assert.equal(sent, 1);
});

test('OpenAI Tutor: a muted reconnect starts with VAD and its microphone disabled', () => {
  const Class = bridgeClass('./openaiRealtimeBridge.js', 'OpenAIRealtimeBridge', {
    DEFAULT_OPENAI_TUTOR_VOICE: 'marin', DEFAULT_PAUSE_MS: 1200, DEFAULT_REALTIME_MODEL: 'fake',
    DEFAULT_TURN_DETECTION: { type: 'server_vad' }, normalizePauseMs: value => value,
    buildTutorInputTranscription: () => ({ model: 'gpt-4o-mini-transcribe' }),
  });
  const bridge = new Class({ inputAudioEnabled: false });
  const track = { enabled: true };
  bridge.localStream = { getAudioTracks: () => [track] };
  bridge.setInputAudioEnabled(bridge.inputAudioEnabled);
  assert.equal(track.enabled, false);
  assert.equal(bridge.buildInitialSession().turn_detection, null);
  bridge.setInputAudioEnabled(true);
  assert.equal(bridge.buildInitialSession().turn_detection.type, 'server_vad');
});

for (const surface of ['Tutor','ProficiencyTest','RealTimeTest','Conversations']) {
  test(`${surface}: reopening the mic never attaches input to a recvonly sender`, () => {
    const env = environment();
    env.deps.assistantInputLockedRef.current = false;
    const recvonly = { track: null, replaceTrack() { assert.fail('recvonly sender must stay detached'); } };
    env.connection.getSenders = () => [recvonly, env.sender];
    const api = handlers(surface, ['setLocalMicEnabled'], env.deps);
    api.setLocalMicEnabled(true);
    api.setLocalMicEnabled(false);
    assert.equal(env.sender.track, null);
    api.setLocalMicEnabled(true);
    assert.equal(env.sender.track, env.track);
    assert.equal(recvonly.track, null);
  });
}

for (const surface of ['Tutor', 'ProficiencyTest', 'RealTimeTest', 'Conversations']) {
  for (const provider of PROVIDERS[surface]) {
    test(`${surface} (${provider}): Resume requests interrupted speech before opening the mic`, async () => {
      const env = environment();
      const config = prepareStart(env, surface, { provider });
      Object.assign(env.deps, {
        setTimeout: fn => { fn(); return 1; },
        finishAssistantOutput: noop,
      });
      env.deps.pausedSpeechRef.current = { text: 'Ahora vamos a practicar' };
      if (surface === 'Tutor') {
        env.deps.pausedSpeechRef.current.cached = { chunks: ['saved-pcm'], complete: true };
        config.bridge.playSavedOutput = () => assert.fail('Tutor must generate a fresh contextual reply instead of replaying PCM');
      }
      env.deps.isPausedRef.current = true;
      const api = handlers(surface, ['buildTurnDetectionConfig', 'setLocalMicEnabled', 'setAssistantInputLocked', 'enableVAD', 'resumePausedSpeech', 'start'], env.deps);
      await api.start({ resume: true });
      assert.equal(env.track.enabled, false);
      assert.equal(env.deps.assistantInputLockedRef.current, true);
      const request = env.events.find(event => event.type === 'response.create');
      assert.ok(request);
      assert.equal(request.response.metadata.kind, 'pause_resume');
      assert.match(request.response.instructions, /Ahora vamos a practicar/);
      if (surface === 'Tutor') {
        assert.equal(config.connectionOptions[0].inputAudioEnabled, false);
        assert.match(request.response.instructions, /Start a NEW spoken reply/);
        assert.match(request.response.instructions, /So, as I was saying/);
        assert.match(request.response.instructions, /appropriate speaking language/);
        assert.match(request.response.instructions, /lesson instructions/);
        assert.ok(!request.response.instructions.includes('audio has just been replayed'));
        assert.equal(request.response.tool_choice, 'none');
      }
    });
  }
  test(`${surface}: pausing during the learner's turn does not generate a new AI reply`, async () => {
    const env = environment();
    env.deps.assistantInputLockedRef.current = false;
    env.deps.isIdleRef.current = true;
    const api = handlers(surface, ['setLocalMicEnabled', 'stop', 'togglePause'], env.deps);
    await api.togglePause();
    assert.equal(env.deps.pausedSpeechRef.current, null);
  });
}

test('cached completed speech replays locally without requesting generation', () => {
  const requests = [];
  let finishReplay, finished = false;
  const channel = { readyState: 'open', send: request => requests.push(request), playSavedOutput(snapshot, callback) { finishReplay = callback; } };
  resumeRealtimeSpeech({ channel, speech: { text: 'Your question', cached: { chunks: ['pcm'], complete: true } }, onComplete: () => { finished = true; } });
  assert.equal(finished, false);
  assert.deepEqual(requests, []);
  finishReplay();
  assert.equal(finished, true);
  assert.deepEqual(requests, []);
});

test('an unfinished Gemini turn waits for cached audio before generating its missing remainder', () => {
  const requests = [];
  let finishReplay;
  const channel = { readyState: 'open', send: raw => requests.push(JSON.parse(raw)), playSavedOutput(snapshot, callback) { finishReplay = callback; } };
  resumeRealtimeSpeech({ channel, speech: { text: 'Saved partial reply', cached: { chunks: ['pcm'], complete: false } }, instructions: 'Lesson policy', onComplete: () => assert.fail('not finished') });
  assert.deepEqual(requests, []);
  finishReplay();
  assert.equal(requests.length, 1);
  assert.match(requests[0].response.instructions, /Continue directly AFTER/);
  assert.match(requests[0].response.instructions, /Saved partial reply/);
});

test('Gemini snapshots trim played samples and retain queued chunks across repeated pauses', () => {
  const toBase64 = bytes => Buffer.from(bytes).toString('base64');
  const fromBase64 = raw => Uint8Array.from(Buffer.from(raw, 'base64')).buffer;
  const Class = bridgeClass('./geminiLiveBridge.js', 'GeminiLiveRealtimeBridge', {
    normalizeGeminiLiveVoice: value => value, INPUT_SPEECH_HOLD_MS: 1200,
    OUTPUT_SAMPLE_RATE: 24000, toBase64, fromBase64,
  });
  function freshBridge() {
    const bridge = new Class({ inputAudioEnabled: false });
    bridge.playbackAnalyser = {};
    bridge.audioContext = {
      currentTime: 0, state: 'running',
      createBuffer(channels, length, rate) { return { getChannelData: () => new Float32Array(length), duration: length / rate }; },
      createBufferSource() { return { connect() {}, start(at) { this.at = at; }, stop() {} }; },
    };
    return bridge;
  }
  const bridge = freshBridge();
  bridge.activeResponse = { text: 'Received reply' };
  bridge.serverTurnComplete = true;
  const pcm = new Int16Array(24000); pcm.fill(100);
  bridge.playAudio(toBase64(pcm.buffer));
  bridge.playAudio(toBase64(pcm.buffer));
  bridge.audioContext.currentTime = 0.52;
  const snapshot = bridge.capturePausedOutput();
  assert.equal(fromBase64(snapshot.chunks[0]).byteLength, 24000); // half-second remains
  assert.equal(fromBase64(snapshot.chunks[1]).byteLength, 48000); // future chunk untouched
  assert.equal(snapshot.complete, true);
  bridge.interruptPlayback();
  const resumed = freshBridge();
  let finishes = 0;
  resumed.playSavedOutput(snapshot, () => { finishes++; });
  resumed.audioContext.currentTime = 0.27;
  const pausedAgain = resumed.capturePausedOutput();
  assert.equal(fromBase64(pausedAgain.chunks[0]).byteLength, 12000);
  assert.equal(pausedAgain.text, snapshot.text);
  assert.equal(pausedAgain.complete, true);
  assert.equal(finishes, 0);
  const sources = [...resumed.scheduledSources];
  sources.forEach(source => source.onended());
  assert.equal(finishes, 1);
});

test('ProficiencyTest: generation completion keeps the mic locked until audio playback stops', async () => {
  const env = environment();
  env.track.enabled = false;
  env.deps.scheduleAutoStop = noop;
  const api = handlers('ProficiencyTest', ['buildTurnDetectionConfig','setLocalMicEnabled','setAssistantInputLocked','enableVAD','handleRealtimeEvent'], env.deps);
  await api.handleRealtimeEvent({ data: JSON.stringify({ type: 'response.done', response: { id: 'resume-response' } }) });
  assert.equal(env.deps.assistantInputLockedRef.current, true);
  assert.equal(env.track.enabled, false);
  await api.handleRealtimeEvent({ data: JSON.stringify({ type: 'output_audio_buffer.stopped' }) });
  assert.equal(env.deps.assistantInputLockedRef.current, false);
  assert.equal(env.track.enabled, true);
});

test('Gemini: speech continuation cannot execute progress/XP tools', async () => {
  const responses = [];
  const Class = bridgeClass('./geminiLiveBridge.js', 'GeminiLiveRealtimeBridge', {
    normalizeGeminiLiveVoice: value => value, INPUT_SPEECH_HOLD_MS: 1200,
  });
  const bridge = new Class({ inputAudioEnabled: false });
  bridge.session = { sendFunctionResponses: async calls => responses.push(...calls) };
  bridge.activeResponse = { metadata: { kind: 'pause_resume' } };
  bridge.onEvent = () => assert.fail('must not execute resumed grading calls');
  await bridge.handleServerMessage({ type: 'toolCall', functionCalls: [{ id: 'grade', name: 'markTurnSuccessful', args: { correct: true } }] });
  assert.equal(responses.length, 1);
  assert.equal(responses[0].response.allowed, false);
});

test('pause while waiting for a reply uses the latest learner turn rather than repeating an earlier tutor turn', () => {
  const speech = captureRealtimeSpeech({ pending: true, messages: [
    { role: 'assistant', textFinal: 'Say hola' },
    { role: 'user', textFinal: 'What does hola mean?' },
  ] });
  assert.equal(speech.text, '');
  const events = [];
  resumeRealtimeSpeech({ channel: { readyState: 'open', send: raw => events.push(JSON.parse(raw)) }, speech });
  assert.match(events[0].response.instructions, /Answer the latest learner turn/);
});

// One Conversations call against a pretend Gemini: the component's own
// handlers, with the messages and timers held by the test.
function conversation({ voice = null, script = () => false } = {}) {
  const env = environment();
  const timers = new Map();
  const turns = [];
  let id = 0;
  let stopped = 0;
  const { deps } = env;
  deps.messagesRef.current = [];
  deps.streamBuffersRef.current = new Map();
  deps.assistantInputLockedRef.current = false;
  deps.isIdleRef.current = true;
  Object.assign(deps, {
    LISTEN_AFTER_REPLY_MS: 250, AUTO_DISCONNECT_MS: 30000,
    setTimeout: (fn, delay) => { timers.set(++id, { fn, delay }); return id; },
    clearTimeout: timer => timers.delete(timer),
    replyEndTimerRef: ref(null), autoStopTimerRef: ref(null), responseStartTimeRef: ref(0),
    lastTranscriptRef: ref({ text: '', ts: 0 }), lastUserMessageRef: ref(''), turnCountRef: ref(0),
    targetLangRef: ref('es'), supportLangRef: ref('en'), uid: () => `m${++id}`,
    buildRealtimeMemoryContext,
    buildLanguageInstructionsBase: () => 'policy',
    resolveConversationVoices: () => ({ voice: 'V', classicVoice: 'C' }),
    buildConversationResponseCreateEvent: rules => ({ type: 'response.create', response: { instructions: 'answer', metadata: { kind: 'conversation' }, rules } }),
    buildVoiceAppLineResponse, buildVoicePanelQuestionResponse, VOICE_PANEL_CLARIFICATION: 'voice_panel_clarification',
    getTurnRules: () => ({ level: 'A1' }),
    hasUnexpectedTutorTranscriptScript: script,
    startRecordingForRid: noop, finishRecordingForRid: noop, scheduleStreamFlush: noop, logAnalyticsEvent: noop, trackEvent: noop,
    awardTurnXp: (text, line) => turns.push([text, line]),
    setMessages: change => { deps.messagesRef.current = change(deps.messagesRef.current); },
    setUiState: value => { env.state.ui = value; }, setErr: noop,
    stop: () => { stopped += 1; }, console: { warn: noop },
  });
  if (voice) {
    deps.useHandsFreeVoiceStore = { getState: () => voice };
    deps.isHandsFreeBargeInActive = () => true;
  }
  const api = handlers('Conversations', [
    'handleRealtimeEvent', 'ensureMessageForResponse', 'pushMessage', 'updateMessage', 'extractResponseOutputText',
    'requestConversationResponse', 'clearReplyEndTimer', 'listenAfterReply', 'resumeConversationListening',
    'rememberCallSoFar', 'buildLanguageInstructions', 'buildSessionPolicy', 'pushInstructionsNow',
    'disableVAD', 'enableVAD', 'buildTurnDetectionConfig', 'setLocalMicEnabled', 'setAssistantInputLocked',
    'scheduleAutoStop', 'clearAutoStopTimer', 'toggleMute',
  ].filter(name => name !== 'clearReplyEndTimer' || delete deps.clearReplyEndTimer)
    .filter(name => name !== 'clearAutoStopTimer' || delete deps.clearAutoStopTimer), deps);
  const send = data => api.handleRealtimeEvent({ data: JSON.stringify(data) });
  return {
    env, api, send, turns, stopped: () => stopped,
    requests: () => env.events.filter(event => event.type === 'response.create'),
    said: () => deps.messagesRef.current.map(m => [m.role, m.textFinal]),
    has: delay => [...timers.values()].some(timer => timer.delay === delay),
    tick(delay) {
      for (const [key, timer] of [...timers]) if (timer.delay === delay) { timers.delete(key); timer.fn(); }
    },
    async learnerSays(transcript) {
      await send({ type: 'input_audio_buffer.speech_stopped' });
      await send({ type: 'input_audio_buffer.committed' });
      await send({ type: 'conversation.item.input_audio_transcription.completed', transcript });
    },
    async partnerSays(rid, text) {
      await send({ type: 'response.created', response: { id: rid, metadata: { kind: 'conversation' } } });
      await send({ type: 'response.audio_transcript.delta', response_id: rid, delta: text });
    },
    async partnerFinishes(rid) {
      await send({ type: 'response.output_audio.done', response_id: rid });
      await send({ type: 'response.done', response: { id: rid, status: 'completed' } });
    },
  };
}

test('Conversations: one reply per turn, with the mic shut until the partner has been heard', async () => {
  const call = conversation();
  await call.learnerSays('Me llamo Ana');
  assert.equal(call.requests().length, 1);
  assert.equal(call.env.track.enabled, false);
  assert.deepEqual(call.turns, [['Me llamo Ana', '']]);
  await call.partnerSays('r1', 'Encantada, Ana.');
  assert.equal(call.env.state.ui, 'speaking');
  assert.equal(call.env.track.enabled, false);
  await call.partnerFinishes('r1');
  assert.equal(call.env.track.enabled, false);
  call.tick(250);
  assert.equal(call.env.track.enabled, true);
  assert.equal(call.env.state.ui, 'listening');
  assert.ok(call.has(30000), 'a silent call hangs up on its own');
  assert.deepEqual(call.said(), [['user', 'Me llamo Ana'], ['assistant', 'Encantada, Ana.']]);
  await call.learnerSays('¿Y tú?');
  assert.equal(call.requests().length, 2);
  assert.deepEqual(call.turns.at(-1), ['¿Y tú?', 'Encantada, Ana.']);
});

test('Conversations: the next Gemini session already knows the whole call', async () => {
  const call = conversation();
  await call.learnerSays('Me llamo Ana');
  await call.partnerSays('r1', 'Encantada, Ana.');
  await call.partnerFinishes('r1');
  const { session } = call.env.events.filter(event => event.session?.instructions).at(-1);
  assert.match(session.instructions, /policy/);
  assert.match(session.instructions, /Me llamo Ana/);
  assert.match(session.instructions, /Encantada, Ana\./);
  assert.ok(!/interrupted":true/.test(session.instructions));
  assert.equal(session.voice, 'V');
  assert.equal(session.classic_voice, 'C');
});

test('Conversations: muting during a reply keeps the mic shut when it ends', async () => {
  const call = conversation();
  await call.learnerSays('Hola');
  await call.partnerSays('r1', '¡Hola!');
  call.api.toggleMute();
  await call.partnerFinishes('r1');
  call.tick(250);
  assert.equal(call.env.track.enabled, false);
  call.api.toggleMute();
  assert.equal(call.env.track.enabled, true);
});

test('Conversations: a reply that never comes hands the turn back', async () => {
  const call = conversation();
  await call.learnerSays('Hola');
  await call.send({ type: 'response.canceled', response: { id: 'r1' } });
  assert.equal(call.env.track.enabled, true);
  assert.equal(call.env.state.ui, 'listening');
  await call.learnerSays('¿Me oyes?');
  assert.equal(call.requests().length, 2);
});

test('Conversations: the late end of a sentence joins its bubble and is graded once', async () => {
  const call = conversation();
  await call.learnerSays('Quiero un café');
  await call.send({ type: 'input_audio_buffer.speech_stopped' });
  await call.send({ type: 'input_audio_buffer.committed' });
  await call.send({ type: 'conversation.item.input_audio_transcription.completed', transcript: 'con leche' });
  assert.deepEqual(call.said(), [['user', 'Quiero un café con leche']]);
  assert.equal(call.requests().length, 1);
  assert.equal(call.turns.length, 1);
});

test('Conversations: a transcript in a foreign alphabet is neither shown nor graded', async () => {
  const call = conversation({ script: () => true });
  await call.learnerSays('Меня зовут');
  assert.deepEqual(call.said(), []);
  assert.deepEqual(call.turns, []);
  assert.equal(call.requests().length, 1, 'the partner still answers what it heard');
});

test('Conversations: in Voice-Only Mode the learner can talk over the partner', async () => {
  const voice = { active: true, decideLiveUtterance: async () => ({ practice: true }) };
  const call = conversation({ voice });
  await call.learnerSays('Hola');
  assert.equal(call.requests().length, 1);
  await call.partnerSays('r1', 'Hola, ¿cómo');
  assert.ok(call.env.events.filter(event => 'turn_detection' in (event.session || {})).at(-1).session.turn_detection, 'the bridge keeps its mic open');
  await call.send({ type: 'input_audio_buffer.barge_in' });
  assert.equal(call.env.state.ui, 'listening');
  await call.send({ type: 'response.canceled', response: { id: 'r1' } });
  const { session } = call.env.events.filter(event => event.session?.instructions).at(-1);
  assert.match(session.instructions, /"interrupted":true/);
  await call.learnerSays('Espera');
  assert.equal(call.requests().length, 2);
});

test('Conversations: when Gemini closes the call, the screen hangs up', async () => {
  const call = conversation();
  await call.send({ type: 'session.closed' });
  assert.equal(call.stopped(), 1);
});
