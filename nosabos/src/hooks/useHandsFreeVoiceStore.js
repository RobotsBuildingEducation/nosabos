// src/hooks/useHandsFreeVoiceStore.js
//
// Persistent Phase 1 Hands-Free ("Voice-Only") VoiceSessionConductor and
// React adapter hook. Lives above individual Daily Focus screens so a single
// tap on DailyPlateHome ("Voice-only mode" + "Start tasks") unlocks audio,
// mic, and WakeLock once and drives the entire Today's Focus flow hands-free.

import { useEffect, useRef } from "react";
import { create } from "zustand";
import { Schema } from "firebase/ai";

import {
  buildThinkingPauseInputConfig,
  createGeminiLiveRealtimeBridge,
  thinkingPauseMsForLevel,
} from "../utils/geminiLiveBridge";
import { normalizeGeminiLiveVoice } from "../utils/geminiLiveVoices";
import {
  adapterExpectsSpokenAnswer,
  CONFIRM_REQUIRED_CONTROL_ACTIONS,
  canonicalControlAction,
  describeControlActionForConfirmation,
  normalizeSpokenCefrLevel,
  isClarifyingVoiceQuestion,
  isExplicitVoiceConsent,
  isExplicitVoiceRefusal,
  buildAdapterStatePrompt,
  buildHandsFreeLiveTools,
  buildHandsFreeResponseInstructionsSuffix,
  buildHandsFreeSystemInstructions,
  buildRollingResetSummary,
  buildVoicePanelQuestionInstructions,
  detectNativeVoiceEscapeIntent,
  detectVoiceNavigationIntent,
  detectVoicePanelIntent,
  detectVoiceActivityIntent,
  isConversationNavigation,
  isSpeakingVoiceSurface,
  logVoiceRoute,
  traceVoiceRoute,
  mightBeAppRequest,
  GLOBAL_VOICE_TOOLS,
  isAffirmativeVoiceConfirmation,
  isPostAnswerAdvanceConfirmation,
  isSkipVoiceCommand,
  resolveSurfacePanelDestination,
  readLocalizedVoiceCommand,
  hasLocalizedVoiceCommands,
  localizedFlashcardRating,
  normalizeVoiceText,
  resolveVoiceDestination,
  resolveVoiceFlashcardRating,
  VOICE_PANEL_CLARIFICATION,
} from "../utils/handsFreeVoice";
import useSoundSettings from "./useSoundSettings";

const PREF_STORAGE_KEY = "nosabos_hands_free_voice_pref_v1";
const SILENCE_AUTO_DISCONNECT_MS = 45000;
const PAUSED_AUTO_DISCONNECT_MS = 180000;
const STALL_RECOVERY_TIMEOUT_MS = 8500;
const VOICE_PANEL_CHOICE_TTL_MS = 25000;
const STALL_POST_RECOVERY_CHECK_MS = 3500;
const MAX_AUTO_STALL_RECOVERIES = 1;
// Dozing: after a quiet spell the paid Live session closes, but the mic keeps
// listening LOCALLY (nothing is streamed or billed). Speaking again wakes the
// session; a long doze or repeated noise-only wakes end voice mode.
const DOZE_MAX_MS = 10 * 60 * 1000;
const DOZE_WAKE_RMS = 0.02;
const DOZE_WAKE_SUSTAIN_MS = 360;
const DOZE_TICK_MS = 60;
const MAX_IDLE_WAKES = 3;
// Cap on how long a hidden native voice surface gets to close its own session
// before the orchestrator takes the mic back anyway (its mic tracks are already
// stopped synchronously; this only waits on the transport close).
const NATIVE_SURFACE_STOP_TIMEOUT_MS = 1500;
// Hands-Free is in-the-moment navigation, so Gemini only needs the last turn
// or two of conversation (recentEvents carries older actions as short text in
// the instructions). Live re-bills the whole context every turn and this
// session never resets, so trim old turns early instead of at the model's
// context limit. Budgets are conversation tokens on top of the setup prefix;
// the wide trigger/target gap keeps trims (a brief latency bump) infrequent.
const HANDS_FREE_MEMORY_WINDOW = {
  conversationTriggerTokens: 3000,
  conversationTargetTokens: 1000,
};
const HANDS_FREE_LIVE_TOOLS = buildHandsFreeLiveTools(Schema);

// Background lobby/picker screens that can briefly peek through as the top
// adapter while a modal/overlay unmounts and the real destination mode loads.
const LOBBY_ADAPTER_IDS = new Set([
  "daily-plate-home",
  "skill-tree-map",
  "flashcard-browser",
]);

const LOBBY_DESTINATIONS = new Set(["home", "lessons", "flashcards", "back"]);
const OVERLAY_DESTINATIONS = new Set([
  "menu",
  "modes",
  "teams",
  "settings",
  "settings_account",
  "settings_subscription",
  "tutor_lessons",
  "conversation_settings",
  "notes",
  "repairs",
  "goals",
  "journey",
  "activity",
  "companion",
  "edit_companion",
  "achievements",
  "help",
  "daily_goal",
  "session_timer",
  "close_overlays",
]);

function readStoredPreference() {
  try {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(PREF_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeStoredPreference(enabled) {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(PREF_STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // ignore storage errors
  }
}

// ---------------------------------------------------------------------------
// Module-level conductor runtime (non-reactive refs / live handles)
// ---------------------------------------------------------------------------
const runtime = {
  bridge: null,
  audioContext: null,
  wakeLock: null,
  abortController: null,
  sessionConfig: null,
  adapters: new Map(), // id -> { id, courseKind, priority, itemKey, hostingStyle, snapshot, allowedTools, handlers }
  activityControls: new Map(),
  // Speaking surfaces whose own call is connected right now (any mode).
  liveSurfaceCalls: new Set(),
  // Screen-level voice commands for pickers the guide has no adapter for
  // (e.g. the Tutor lessons list): name -> (transcript) => result | null.
  screenCommands: new Map(),
  globalHandlers: {},
  activeAdapterId: null,
  lastPromptedKey: "",
  lastCourseKind: "",
  recentEvents: [],
  turnsSinceReset: 0,
  yieldingSurface: null,
  yieldingSurfaceHandlers: null,
  reclaimedSurface: null,
  micMutedDepth: 0,
  paused: false,
  epoch: 0,
  pendingPromptTimer: null,
  resumeTimer: null,
  silenceDisconnectTimer: null,
  reconnectTimer: null,
  reconnectAttempts: 0,
  // Tutor voice/personality changed mid-session: reopen the Live session (the
  // only way to switch either) at the next quiet moment.
  voiceRefreshPending: false,
  voiceRefreshTimer: null,
  visibilityListenerAttached: false,
  toolCallInFlight: false,
  needsPromptAfterTool: false,
  activeResponseInFlight: false,
  // The screen changed while the voice was mid-sentence: host it once that
  // sentence ends (never cut the voice off). See scheduleAdapterPrompt.
  promptDeferredForSpeech: false,
  deferredPromptTimer: null,
  // `${adapterKey}|${result}` of the last answer graded through a voice tool,
  // so the re-render it causes isn't mistaken for a hand-submitted answer.
  voiceResultSig: "",
  // When the learner last tapped Next/Skip by hand: the next screen that
  // settles is hosted as their tap (at once), not as a deferred continuation.
  handActionAt: 0,
  transition: null,
  transitionWaiter: null,
  lastFastTransitionAt: 0,
  awaitingPostSubmitConfirmationKey: "",
  pendingTimerNotice: null, // { minutes, announced }
  audioGraph: null,
  feedbackSeq: 0,
  // Destructive control_app action waiting for the learner's spoken yes/no:
  // { key, args, question, createdAt } | null. Executed by the APP on consent
  // (never by a repeated model tool call), so a hallucinated "confirmed"
  // retry can't delete anything.
  pendingConfirmation: null,
  pendingPanelChoice: null,
  // Local-only wake listener while dozing: { stream, source, analyser, timer, maxTimer }.
  doze: null,
  // Wakes in a row that produced no learner transcript (cooking noise, a TV).
  idleWakes: 0,
  // One-shot companion-memory cue for the first prompt of a session.
  memoryHighlightPending: null,
  // Blank/stalled screen self-correction watchdog state.
  awaitingNextScreenSince: 0,
  stallWatchdogTimer: null,
  stallRecoveryAttempts: 0,
};

const CONFIRM_REQUIRED_SET = new Set(CONFIRM_REQUIRED_CONTROL_ACTIONS);
// Read-only tools the model may use while answering a clarifying question
// about a pending confirmation; any other tool means the learner moved on.
const CONFIRMATION_SAFE_TOOLS = new Set([
  "control_app",
  "list_saved_notes",
  "get_progress_summary",
]);
const CONFIRMATION_TTL_MS = 60000;

function controlConfirmationKey(args = {}) {
  const { action = "", noteIndex, noteQuery, targetLang, supportLang, level } = args || {};
  return JSON.stringify([
    String(action).toLowerCase(),
    Number.isInteger(Number(noteIndex)) ? Number(noteIndex) : null,
    String(noteQuery || "").trim().toLowerCase(),
    String(targetLang || "").trim().toLowerCase(),
    String(supportLang || "").trim().toLowerCase(),
    String(level || "").trim().toLowerCase(),
  ]);
}

let pendingConfirmationSeq = 0;
let pendingConfirmationTimer = null;

/**
 * Single writer for the pending destructive action. Mirrors a UI-safe summary
 * into the store so the on-screen Confirm/Cancel card shows exactly while the
 * spoken yes/no is armed, and clears itself when the TTL runs out.
 */
function setPendingConfirmation(value) {
  if (pendingConfirmationTimer) {
    clearTimeout(pendingConfirmationTimer);
    pendingConfirmationTimer = null;
  }
  if (!value) {
    if (!runtime.pendingConfirmation) return;
    runtime.pendingConfirmation = null;
    useHandsFreeVoiceStore.setState({ pendingConfirmation: null });
    return;
  }
  pendingConfirmationSeq += 1;
  const id = pendingConfirmationSeq;
  runtime.pendingConfirmation = { ...value, id };
  useHandsFreeVoiceStore.setState({
    pendingConfirmation: {
      id,
      action: String(value.args?.action || "").toLowerCase(),
      targetLang: value.args?.targetLang || "",
      supportLang: value.args?.supportLang || "",
      level: value.args?.level || "",
      noteLabel:
        value.preview?.deletedExample ||
        value.preview?.deletedTitle ||
        value.args?.noteQuery ||
        "",
    },
  });
  pendingConfirmationTimer = setTimeout(() => {
    pendingConfirmationTimer = null;
    if (runtime.pendingConfirmation?.id === id) setPendingConfirmation(null);
  }, CONFIRMATION_TTL_MS);
}

function getFreshPendingConfirmation() {
  const pending = runtime.pendingConfirmation;
  if (!pending) return null;
  if (Date.now() - pending.createdAt > CONFIRMATION_TTL_MS) {
    setPendingConfirmation(null);
    return null;
  }
  return pending;
}

/**
 * Confirm or cancel the pending destructive action. Shared by the spoken
 * yes/no and the on-screen buttons, so both behave identically and the APP
 * (never a repeated model tool call) performs the change.
 */
async function resolvePendingConfirmation(decision, { source = "voice" } = {}) {
  const pending = getFreshPendingConfirmation();
  if (!pending) return { ok: false, error: "Nothing is waiting for confirmation." };
  setPendingConfirmation(null);
  cancelActiveSpeech();
  const action = pending.args?.action || "";
  if (decision === "confirm") {
    let result;
    try {
      result = await runControlApp(pending.args);
    } catch (error) {
      result = { ok: false, error: error?.message || "That didn't work." };
    }
    const how = source === "tap" ? "tapped Confirm on screen" : "confirmed";
    sendPromptToBridge(
      result?.ok
        ? `The learner ${how} and the app already completed it: ${result.message || action}. Confirm in one short friendly sentence. Do NOT call control_app again for this.`
        : `The learner ${how}, but it failed: ${result?.error || "unknown error"}. Explain briefly and offer an alternative. Do NOT retry automatically.`,
      { kind: "confirmation_done", action, source },
    );
    return result || { ok: false };
  }
  pushRecentEvent(`Declined (${source}): ${action}`);
  sendPromptToBridge(
    source === "tap"
      ? "The learner tapped Cancel on screen, so nothing was changed. Acknowledge in one short sentence and ask what they'd like to do instead. Do NOT call control_app for that action."
      : "The learner said no, so nothing was changed. Acknowledge in one short sentence and ask what they'd like to do instead. Do NOT call control_app for that action.",
    { kind: "confirmation_declined", action, source },
  );
  return { ok: true, canceled: true };
}

// Beat between the voice's last word and app audio it hands over to (a story
// character, a reference clip), like a presenter pausing before a clip.
const SPEECH_HANDOVER_BEAT_MS = 180;

/**
 * Resolves once the voice's current sentence has finished playing out (or
 * right away when it is silent). App audio started by a VOICE tool waits on
 * this so it never clips the voice mid-sentence ("Listen to part two—").
 * Hand taps don't wait: they cut the voice at once (noteHandsFreeAudioTap).
 */
export function waitForHandsFreeSpeechToFinish({ maxMs = 8000 } = {}) {
  const startedAt = Date.now();
  const pendingMs = () => {
    const bridge = runtime.bridge;
    if (!bridge || bridge.closed || runtime.paused) return 0;
    if (!useHandsFreeVoiceStore.getState().active) return 0;
    const ms = Number(bridge.pendingOutputMs?.() || 0);
    return Number.isFinite(ms) ? ms : 0;
  };
  if (pendingMs() <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    const check = () => {
      const left = pendingMs();
      const waited = Date.now() - startedAt;
      if (left <= 0 || waited >= maxMs) {
        setTimeout(resolve, left <= 0 ? SPEECH_HANDOVER_BEAT_MS : 0);
        return;
      }
      setTimeout(check, Math.min(250, Math.max(30, left + 20)));
    };
    check();
  });
}

function cancelActiveSpeech() {
  if (runtime.bridge && !runtime.bridge.closed && runtime.bridge.readyState === "open") {
    try {
      runtime.bridge.send(JSON.stringify({ type: "response.cancel" }));
      runtime.bridge.interruptPlayback?.();
    } catch {
      // ignore if nothing is playing
    }
  }
}

async function runControlApp(args = {}) {
  const fn = runtime.globalHandlers?.controlApp;
  if (!fn) {
    return { ok: false, error: "App control is unavailable right now." };
  }
  const controlRes = (await fn(args)) || { ok: true };
  if (
    args?.action === "set_volume" &&
    runtime.bridge &&
    !runtime.bridge.closed
  ) {
    runtime.bridge.setOutputGain?.(
      useSoundSettings.getState?.().tutorVolume ?? 1,
    );
  }
  pushRecentEvent(`App control: ${args?.action || "updated"}`);
  return controlRes;
}

function consumePendingTimerNotice() {
  const notice = runtime.pendingTimerNotice;
  if (!notice || notice.announced) return null;
  runtime.pendingTimerNotice = { ...notice, announced: true };
  return { minutes: notice.minutes };
}

function clearSilenceDisconnectTimer() {
  if (runtime.silenceDisconnectTimer) {
    clearTimeout(runtime.silenceDisconnectTimer);
    runtime.silenceDisconnectTimer = null;
  }
}

function scheduleSilenceDisconnect(
  timeoutMs = SILENCE_AUTO_DISCONNECT_MS,
  { allowWhilePaused = false } = {},
) {
  clearSilenceDisconnectTimer();
  const state = useHandsFreeVoiceStore.getState();
  if (!state.active || runtime.yieldingSurface) return;
  if (runtime.paused && !allowWhilePaused) return;
  if (!allowWhilePaused && (runtime.activeResponseInFlight || runtime.toolCallInFlight)) {
    return;
  }
  const scheduledEpoch = runtime.epoch;
  runtime.silenceDisconnectTimer = setTimeout(() => {
    runtime.silenceDisconnectTimer = null;
    if (scheduledEpoch !== runtime.epoch) return;
    const latest = useHandsFreeVoiceStore.getState();
    if (!latest.active || runtime.yieldingSurface) return;
    if (!allowWhilePaused && (runtime.paused || runtime.activeResponseInFlight || runtime.toolCallInFlight)) {
      return;
    }
    if (allowWhilePaused) {
      console.info(
        `[hands-free-voice] auto-disconnecting after ${Math.round(timeoutMs / 1000)}s of paused inactivity`,
      );
      playSoftSleepChime();
      void latest.stopSession();
      return;
    }
    console.info(
      `[hands-free-voice] dozing after ${Math.round(timeoutMs / 1000)}s of silence (local wake listener on, Live session closed)`,
    );
    void enterDoze();
  }, timeoutMs);
}

function stopDozeListener() {
  const doze = runtime.doze;
  runtime.doze = null;
  if (!doze) return;
  if (doze.timer) clearInterval(doze.timer);
  if (doze.maxTimer) clearTimeout(doze.maxTimer);
  try {
    doze.source?.disconnect?.();
  } catch {
    // ignore
  }
  try {
    doze.stream?.getTracks?.().forEach((track) => track.stop());
  } catch {
    // ignore
  }
}

function isDozing() {
  return useHandsFreeVoiceStore.getState().status === "dozing";
}

async function enterDoze() {
  const state = useHandsFreeVoiceStore.getState();
  if (!state.active || runtime.paused || runtime.yieldingSurface || isDozing()) return;
  if (runtime.idleWakes >= MAX_IDLE_WAKES) {
    // Background noise keeps waking us with nobody talking: stop for real.
    playSoftSleepChime();
    await state.stopSession();
    return;
  }
  runtime.epoch += 1; // late events from the closing session are ignored
  const epoch = runtime.epoch;
  await closeLiveBridge();
  if (
    epoch !== runtime.epoch ||
    !useHandsFreeVoiceStore.getState().active ||
    runtime.paused ||
    runtime.yieldingSurface
  ) {
    return;
  }
  playSoftSleepChime();
  useHandsFreeVoiceStore.setState({ status: "dozing", lastCaption: "" });
  try {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      throw new Error("Microphone unavailable for doze wake");
    }
    const ctx = ensureAudioContextUnlocked();
    if (!ctx) throw new Error("Web Audio unavailable for doze wake");
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    if (epoch !== runtime.epoch || !isDozing()) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    if (runtime.micMutedDepth > 0) {
      stream.getTracks().forEach((track) => {
        track.enabled = false;
      });
    }
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser); // analysis only — never routed to speakers or the network
    const buffer = new Float32Array(analyser.fftSize);
    let speechMs = 0;
    const timer = setInterval(() => {
      if (!isDozing()) return;
      if (runtime.micMutedDepth > 0) {
        speechMs = 0;
        return;
      }
      analyser.getFloatTimeDomainData(buffer);
      let sum = 0;
      for (let i = 0; i < buffer.length; i += 1) sum += buffer[i] * buffer[i];
      const rms = Math.sqrt(sum / buffer.length);
      if (rms >= DOZE_WAKE_RMS) {
        speechMs += DOZE_TICK_MS;
        if (speechMs >= DOZE_WAKE_SUSTAIN_MS) void wakeFromDoze("speech");
      } else {
        speechMs = Math.max(0, speechMs - DOZE_TICK_MS / 2);
      }
    }, DOZE_TICK_MS);
    const maxTimer = setTimeout(() => {
      if (!isDozing()) return;
      console.info("[hands-free-voice] ending voice mode after a long doze");
      void useHandsFreeVoiceStore.getState().stopSession();
    }, DOZE_MAX_MS);
    runtime.doze = { stream, source, analyser, timer, maxTimer };
  } catch (error) {
    console.warn("[hands-free-voice] doze wake listener unavailable; ending voice mode:", error);
    if (isDozing()) await useHandsFreeVoiceStore.getState().stopSession();
  }
}

async function wakeFromDoze(reason = "speech") {
  if (!isDozing()) return;
  stopDozeListener();
  if (reason === "speech") runtime.idleWakes += 1; // reset by a real transcript
  runtime.epoch += 1;
  const epoch = runtime.epoch;
  playSoftWakeChime();
  useHandsFreeVoiceStore.setState({ status: "connecting" });
  try {
    const bridge = await openLiveBridge(epoch);
    if (!bridge || epoch !== runtime.epoch || runtime.paused) return;
    const adapter = getTopAdapter();
    if (adapter && !isUnsettledAdapter(adapter)) {
      runtime.lastPromptedKey = adapterKey(adapter);
      runtime.lastCourseKind = adapter.courseKind || runtime.lastCourseKind;
      useHandsFreeVoiceStore.setState({ activeAdapterId: adapter.id });
    }
    sendPromptToBridge(
      adapter
        ? buildAdapterStatePrompt(adapter, {
            reason: reason === "speech" ? "woke_from_doze" : "resumed_after_doze",
            targetLang: runtime.sessionConfig?.targetLang,
            supportLang: runtime.sessionConfig?.supportLang,
          })
        : "The learner is back after a quiet pause. Welcome them back in one short sentence and ask what they'd like to do next.",
      { kind: "doze_wake", reason },
    );
  } catch (error) {
    console.warn("[hands-free-voice] wake from doze failed:", error);
    if (epoch === runtime.epoch) {
      runtime.reconnectAttempts = 0;
      scheduleSilentReconnect("doze_wake_failed");
    }
  }
}

function emitOrbFeedback(result) {
  if (result !== "correct" && result !== "wrong") return;
  runtime.feedbackSeq += 1;
  useHandsFreeVoiceStore.setState({
    orbFeedback: { id: runtime.feedbackSeq, result },
  });
}

/**
 * Returns the live Gemini Live Web Audio graph ({ analyser, floatBuffer,
 * micAnalyser, micFloatBuffer }) so the live 3D orb and menu border glow can
 * track speech and listening amplitude with zero React re-renders.
 */
export function getHandsFreeAudioGraph() {
  if (runtime.paused || runtime.yieldingSurface) return null;
  return runtime.audioGraph;
}

// A screen that is still visibly loading (spinner/skeleton) registers with
// `ready: false`. Its key carries a loading marker so the flip to ready is a
// key change that prompts exactly once — the voice never describes a screen
// the learner can't see yet.
function adapterKey(adapter) {
  if (!adapter) return "";
  return `${adapter.id}::${adapter.itemKey || ""}${adapter.ready === false ? "::loading" : ""}`;
}

function isStalledAdapter(adapter) {
  const status = adapter?.snapshot?.screenStatus;
  return status === "blank_or_stalled" || status === "generation_failed";
}

function clearStallWatchdog({ resetAttempts = false } = {}) {
  if (runtime.stallWatchdogTimer) {
    clearTimeout(runtime.stallWatchdogTimer);
    runtime.stallWatchdogTimer = null;
  }
  runtime.awaitingNextScreenSince = 0;
  if (resetAttempts) {
    runtime.stallRecoveryAttempts = 0;
  }
}

function describeCurrentAppContext() {
  const top = getTopAdapter();
  let appContext = {};
  try {
    const raw = runtime.globalHandlers?.getScreenContext?.();
    if (raw && typeof raw === "object") {
      appContext = raw;
    }
  } catch {
    // best-effort context snapshot
  }
  return {
    ...appContext,
    hasActiveAdapter: Boolean(top),
    activeAdapterId: top?.id || null,
    screenStatus: top?.snapshot?.screenStatus || (top ? "ready" : "blank_or_loading"),
    waitingMs: runtime.awaitingNextScreenSince
      ? Math.max(0, Date.now() - runtime.awaitingNextScreenSince)
      : 0,
    recoveryAttempts: runtime.stallRecoveryAttempts,
  };
}

function getVoicePanelSurface() {
  const context = describeCurrentAppContext();
  return context.viewMode === "skillTree" ? context.pathMode : "";
}

function voiceCommandLanguages() {
  return {
    targetLang: runtime.sessionConfig?.targetLang,
    supportLang: runtime.sessionConfig?.supportLang,
  };
}

function sameBaseLanguage(a = "", b = "") {
  const baseA = String(a || "").trim().toLowerCase().split(/[-_]/)[0];
  const baseB = String(b || "").trim().toLowerCase().split(/[-_]/)[0];
  return Boolean(baseA && baseB && baseA === baseB);
}

function getVoiceActivityIntent(transcript) {
  const { voiceActivity } = describeCurrentAppContext();
  return detectVoiceActivityIntent(transcript, {
    ...voiceCommandLanguages(),
    surface: voiceActivity,
    guideOwnsMic: true,
  });
}

async function controlVoiceActivity(action, activity = describeCurrentAppContext().voiceActivity) {
  if (action === "start_conversation") {
    if (isSpeakingVoiceSurface(activity)) return controlVoiceActivity("start", activity);
    setVoicePanelChoice(null);
    setPendingConfirmation(null);
    const from = getTopAdapter();
    beginModeTransition({ fromAdapterId: from?.id || "", fromKey: adapterKey(from), allowLobby: false });
    try {
      const result = await runtime.globalHandlers?.navigateApp?.("start_conversation");
      if (result?.ok) return { ...result, handingOff: true, instruction: "Conversations is opening and the call is starting." };
    } catch (error) {
      console.warn("[hands-free-voice] Conversations could not open:", error);
    }
    clearModeTransition();
    return { ok: false, message: "Conversations could not open. Try again in a moment." };
  }
  const control = runtime.activityControls.get(activity);
  if (!control) {
    traceVoiceRoute(`no call controls registered for "${activity || "this screen"}" (registered: ${[...runtime.activityControls.keys()].join(", ") || "none"})`);
    const isStart = action === "start" || action === "resume";
    return {
      ok: false,
      message: isStart
        ? "No lesson or call is open on this screen. Ask which lesson they mean, or use navigate_app('next_lesson') if they want their next lesson."
        : "There is no live call to control here.",
    };
  }
  setVoicePanelChoice(null);
  setPendingConfirmation(null);
  try {
    const result = await control(action);
    if (action === "end" && result.ok && runtime.reclaimedSurface?.surfaceName === activity) {
      runtime.reclaimedSurface = null;
    }
    return result;
  } catch (error) {
    console.warn("[hands-free-voice] activity control failed:", error);
    return { ok: false, message: "That activity could not respond. Please try again." };
  }
}

function isAwaitingVoicePanelChoice(surface) {
  const pending = runtime.pendingPanelChoice;
  return pending?.surface === surface && Date.now() < pending.expiresAt;
}

function routeVoicePanelTurn(transcript, surface, targetLang = runtime.sessionConfig?.targetLang) {
  const intent = detectVoicePanelIntent(transcript, {
    ...voiceCommandLanguages(),
    surface,
    targetLang,
    awaitingChoice: isAwaitingVoicePanelChoice(surface),
  });
  setVoicePanelChoice(intent?.question ? surface : null);
  return intent;
}

// The pending "which one?" choice is shown on screen (VoicePanelChoiceCard)
// so it can be answered by tap or by voice, and expires on its own.
function setVoicePanelChoice(surface) {
  if (runtime.panelChoiceTimer) {
    clearTimeout(runtime.panelChoiceTimer);
    runtime.panelChoiceTimer = null;
  }
  if (!surface) {
    runtime.pendingPanelChoice = null;
    if (useHandsFreeVoiceStore.getState().panelChoice) {
      useHandsFreeVoiceStore.setState({ panelChoice: null });
    }
    return;
  }
  runtime.pendingPanelChoice = { surface, expiresAt: Date.now() + VOICE_PANEL_CHOICE_TTL_MS };
  runtime.panelChoiceSeq = (runtime.panelChoiceSeq || 0) + 1;
  useHandsFreeVoiceStore.setState({ panelChoice: { id: runtime.panelChoiceSeq, surface } });
  runtime.panelChoiceTimer = setTimeout(() => setVoicePanelChoice(null), VOICE_PANEL_CHOICE_TTL_MS);
}

// Voice-Only Mode on Tutor, Conversations and Chat: the guide decides what
// every learner utterance means BEFORE the speaking partner may answer it.
// The surface hands over the final transcript and lets its partner reply only
// on { practice: true }. Otherwise the app already acted, and the surface
// speaks `question` or `line` (if any) and keeps listening, unless the call
// ended (`handingOff` / `leftSurface`).
async function decideLiveUtterance(surface, transcript) {
  const text = String(transcript || "").trim();
  if (!text || !useHandsFreeVoiceStore.getState().active) return { practice: true };
  const languages = voiceCommandLanguages();
  const decided = (decision, why) => {
    traceVoiceRoute(`${surface} heard "${text}" -> guide: ${why}`);
    return decision;
  };

  // Voice mode itself ("stop voice mode", "pause voice mode").
  const guideAction = detectNativeVoiceEscapeIntent(text, languages)?.action;
  if (guideAction === "stop_voice" || guideAction === "pause_voice") {
    await controlVoiceActivity("end", surface);
    const voice = useHandsFreeVoiceStore.getState();
    if (guideAction === "stop_voice") await voice.stopSession();
    else voice.setPaused(true);
    return decided({ leftSurface: true }, guideAction);
  }

  const localized = readLocalizedVoiceCommand(text, languages.supportLang);
  if (localized?.kind === "timer") {
    const result = await executeToolCall({
      name: "manage_session_timer",
      args: { action: localized.action },
    });
    return decided({ line: result.message || result.error || "The session timer was updated." }, "session timer");
  }

  // A picker open over the call (the Tutor lessons list).
  const screen = await runVoiceScreenCommands(text);
  if (screen) return decided(screen, `screen: ${screen.line || "handled"}`);

  if (localized?.kind === "browse_level") {
    const result = await executeToolCall({ name: "control_app", args: { action: "browse_level", level: localized.level } });
    return decided({ line: result.message || result.error || "The level view changed." }, "browse level");
  }

  // Call controls: start, pause, resume, end, mute, unmute.
  const action = detectVoiceActivityIntent(text, { ...languages, surface });
  if (action) {
    const result = await controlVoiceActivity(action, surface);
    if (result.unhandled) return decided({ practice: true }, `practice (${action} while connected)`);
    return decided({ ...result, line: result.handingOff ? "" : result.message || "" }, `call control ${action}`);
  }

  // Panels and screen changes.
  const route = await routeLiveNavigation(surface, text, languages);
  if (route) return decided(route, route.why);

  // Phrasing the patterns don't cover: the guide's model decides.
  if (mightBeAppRequest(text, languages)) {
    const intent = await classifyLiveIntent(surface, text);
    if (intent && intent.intent !== "practice") {
      const result = await applyLiveIntent(surface, intent, text);
      if (result) return decided(result, `model ${intent.intent}${intent.destination ? ` ${intent.destination}` : ""}`);
    }
  }

  // A picker that only expects picks: ask again rather than let the partner
  // improvise ("I've opened it").
  for (const entry of runtime.screenCommands.values()) {
    if (entry.fallbackLine) return decided({ line: entry.fallbackLine }, "not a list command, asked again");
  }
  return decided({ practice: true }, "practice");
}

async function routeLiveNavigation(surface, text, languages) {
  const panel = routeVoicePanelTurn(text, surface, languages.targetLang);
  if (panel?.question) return { question: panel.question, why: "ask which panel" };
  if (panel?.dismissed) return { why: "panel choice cancelled" };
  let destination = panel?.destination || "";
  if (!destination) {
    const escape = detectNativeVoiceEscapeIntent(text, languages);
    if (!escape?.destination) return null;
    const resolved = resolveSurfacePanelDestination(escape.destination, text, { ...languages, surface });
    if (resolved.question) {
      setVoicePanelChoice(surface);
      return { question: resolved.question, why: "ask which panel" };
    }
    destination = resolved.destination;
  }
  return openFromLiveSurface(surface, destination);
}

async function openFromLiveSurface(surface, destination) {
  const dest = resolveVoiceDestination(destination);
  if (!dest) return null;
  if (SURFACE_TO_DEST[surface] === dest) {
    return { line: `You're already in ${SURFACE_LABELS[surface] || "this activity"}.`, why: `already on ${dest}` };
  }
  if (OVERLAY_DESTINATIONS.has(dest)) {
    // Panels open over the call, which keeps going underneath.
    const result = await runtime.globalHandlers?.navigateApp?.(dest);
    return { line: result?.message || `Opened ${dest.replace(/_/g, " ")}.`, why: `open ${dest}` };
  }
  // Leaving the screen ends this call first; the guide takes over there.
  await controlVoiceActivity("end", surface);
  void useHandsFreeVoiceStore.getState().resumeAndNavigate(dest);
  return { leftSurface: true, why: `leave for ${dest}` };
}

const LIVE_PANEL_INTENTS = {
  open_lessons: "lessons",
  open_tutor_lessons: "tutor_lessons",
  open_main_lessons: "lessons",
  open_settings: "settings",
  open_conversation_settings: "conversation_settings",
  open_app_settings: "settings",
};

async function classifyLiveIntent(surface, text) {
  const classify = runtime.globalHandlers?.classifyLiveIntent;
  if (typeof classify !== "function") return null;
  let timer = null;
  try {
    return await Promise.race([
      Promise.resolve(classify({
        surface,
        transcript: text,
        targetLang: runtime.sessionConfig?.targetLang,
        supportLang: runtime.sessionConfig?.supportLang,
      })),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve(null), 3000);
      }),
    ]);
  } catch (error) {
    console.warn("[hands-free-voice] live intent check failed:", error);
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function applyLiveIntent(surface, intent, text) {
  if (["pause", "resume", "end", "mute", "unmute", "start"].includes(intent.intent)) {
    const result = await controlVoiceActivity(intent.intent, surface);
    if (result.unhandled) return null;
    return { ...result, line: result.handingOff ? "" : result.message || "" };
  }
  const destination = intent.intent === "navigate" ? intent.destination : LIVE_PANEL_INTENTS[intent.intent];
  if (!destination) return null;
  // "Lessons" in Tutor / "settings" in Conversations still need the
  // learner's pick unless the model heard which one.
  if (intent.intent === "open_lessons" || intent.intent === "open_settings" || intent.intent === "navigate") {
    const resolved = resolveSurfacePanelDestination(destination, text, {
      ...voiceCommandLanguages(),
      surface,
    });
    if (resolved.question) {
      setVoicePanelChoice(surface);
      return { question: resolved.question };
    }
  }
  return openFromLiveSurface(surface, destination);
}

async function runVoiceScreenCommands(transcript) {
  const adapter = getTopAdapter();
  const handlers = [...runtime.screenCommands.values()];
  if (adapter?.handlers?.voiceCommand && !isUnsettledAdapter(adapter)) handlers.push(adapter.handlers.voiceCommand);
  for (const handler of handlers) {
    try {
      const result = await handler(transcript, claimLearnerTurn);
      if (result) return result;
    } catch (error) {
      console.warn("[hands-free-voice] screen command failed:", error);
    }
  }
  return null;
}

// The app took the learner's last utterance as a command: the model's own
// navigation/call-control tool calls for it are answered by the bridge.
function claimLearnerTurn() {
  try {
    runtime.bridge?.claimLearnerTurn?.();
  } catch {
    // The bridge may be closing.
  }
}

// Screen switches and call controls the model picks must match what the
// learner said on this screen. Returns { response } to answer the call
// without running it, or { call } (possibly with a corrected destination).
function screenModelIntentCall(call, transcript, { surface, inCall }) {
  const wait = (instruction) => ({ response: { ok: false, instruction } });
  const languages = voiceCommandLanguages();
  if (call.name === "navigate_app") {
    const dest = resolveVoiceDestination(call.args?.destination);
    // The Tutor lessons list is already up: "lessons" means this list.
    if (surface === "tutor" && runtime.screenCommands.has("tutor_lessons") && (dest === "tutor_lessons" || dest === "lessons")
      && resolveSurfacePanelDestination(dest, transcript, { ...languages, surface }).destination !== "lessons") {
      return wait("The Tutor lessons list is already open on screen. Do not open anything; ask which lesson they want, or tell them to say start if a lesson preview is open.");
    }
    if (dest === "conversations" && !isConversationNavigation(transcript, languages)) {
      return wait("Wait for the learner's request. 'This conversation' means the current activity; open Conversations only when the learner asks to go there.");
    }
    const panel = resolveSurfacePanelDestination(dest, transcript, { ...languages, surface });
    if (panel.question) {
      setVoicePanelChoice(surface);
      return {
        response: {
          ok: false,
          needsClarification: true,
          instruction: buildVoicePanelQuestionInstructions(panel.question, runtime.sessionConfig?.supportLang),
        },
      };
    }
    if (panel.destination !== dest) {
      return { call: { ...call, args: { ...call.args, destination: panel.destination } } };
    }
    return { call };
  }
  if (call.name === "control_activity" && !transcript) {
    return wait("Wait for the learner's request before using call controls.");
  }
  if (call.name === "pause_or_end_voice_mode" && inCall) {
    // On Tutor, Conversations and Chat, "pause"/"stop" mean the call. Only
    // "pause/stop voice mode" changes the guide itself.
    const guideAction = detectNativeVoiceEscapeIntent(transcript, { supportLang: languages.supportLang })?.action;
    if (guideAction === "stop_voice") return { call: { ...call, args: { action: "end" } } };
    if (guideAction === "pause_voice") return { call: { ...call, args: { action: "pause" } } };
    return wait("On this screen, pause, play, stop and mute control the call: use control_activity. Only 'pause voice mode' or 'stop voice mode' changes the voice guide.");
  }
  return { call };
}

async function attemptScreenSelfRecovery(reason = "stalled") {
  const state = useHandsFreeVoiceStore.getState();
  if (!state.active || runtime.paused || runtime.yieldingSurface || isDozing()) {
    return { recovered: false, reason: "inactive" };
  }
  const top = getTopAdapter();
  const epoch = runtime.epoch;
  const canAutoRecover = runtime.stallRecoveryAttempts < MAX_AUTO_STALL_RECOVERIES;
  const recoverFn =
    (isStalledAdapter(top) && typeof top?.handlers?.recover === "function"
      ? top.handlers.recover
      : null) ||
    (typeof runtime.globalHandlers?.recoverStalledScreen === "function"
      ? runtime.globalHandlers.recoverStalledScreen
      : null);

  if (canAutoRecover && recoverFn) {
    runtime.stallRecoveryAttempts += 1;
    let recovered = false;
    try {
      const result = await recoverFn();
      recovered = result?.ok !== false && result?.recovered !== false;
      if (recovered) pushRecentEvent(`Requested screen recovery (${reason})`);
    } catch (error) {
      console.warn("[hands-free-voice] screen self-recovery failed:", error);
    }
    if (epoch !== runtime.epoch || !useHandsFreeVoiceStore.getState().active) {
      return { recovered: false, reason: "superseded" };
    }
    if (runtime.stallWatchdogTimer) {
      clearTimeout(runtime.stallWatchdogTimer);
    }
    runtime.stallWatchdogTimer = setTimeout(() => {
      runtime.stallWatchdogTimer = null;
      if (epoch !== runtime.epoch) return;
      const latest = useHandsFreeVoiceStore.getState();
      if (!latest.active || runtime.paused || runtime.yieldingSurface || isDozing()) return;
      const latestTop = getTopAdapter();
      if (latestTop && !isStalledAdapter(latestTop)) {
        clearStallWatchdog({ resetAttempts: true });
        return;
      }
      const ctx = describeCurrentAppContext();
      sendPromptToBridge(
        `[SCREEN HEALTH ALERT — ${ctx.screenStatus}]\nApp context: ${JSON.stringify(ctx)}\nAutomatic reload did not produce a visible question yet. Do NOT say "just a moment" — briefly tell the learner the question didn't load and offer to try again (next_item) or jump to another mode (navigate_app).`,
        { kind: "screen_health_alert", reason },
      );
    }, STALL_POST_RECOVERY_CHECK_MS);
    return { recovered };
  }

  const ctx = describeCurrentAppContext();
  sendPromptToBridge(
    `[SCREEN HEALTH ALERT — ${ctx.screenStatus}]\nApp context: ${JSON.stringify(ctx)}\nThe screen appears blank or stuck without a question. Do NOT say "just a moment" — briefly tell the learner the question didn't load and offer to try again (next_item) or switch to another mode (navigate_app).`,
    { kind: "screen_health_alert", reason },
  );
  return { recovered: false };
}

function armStallWatchdog(fromKey = "", timeoutMs = STALL_RECOVERY_TIMEOUT_MS) {
  if (runtime.stallWatchdogTimer) {
    clearTimeout(runtime.stallWatchdogTimer);
    runtime.stallWatchdogTimer = null;
  }
  runtime.awaitingNextScreenSince = Date.now();
  const scheduledEpoch = runtime.epoch;
  runtime.stallWatchdogTimer = setTimeout(() => {
    runtime.stallWatchdogTimer = null;
    if (scheduledEpoch !== runtime.epoch) return;
    const state = useHandsFreeVoiceStore.getState();
    if (!state.active || runtime.paused || runtime.yieldingSurface || isDozing()) {
      return;
    }
    const top = getTopAdapter();
    const stillStuck =
      !top ||
      isStalledAdapter(top) ||
      (fromKey && adapterKey(top) === fromKey);
    if (!stillStuck) {
      clearStallWatchdog({ resetAttempts: true });
      return;
    }
    void attemptScreenSelfRecovery("load_timeout");
  }, timeoutMs);
}

// Not hostable yet: still loading, or the outgoing/lobby screen lingering
// behind a mode transition.
function isUnsettledAdapter(adapter) {
  if (!adapter) return false;
  if (adapter.ready === false) return true;
  const tr = runtime.transition;
  if (!tr) return false;
  if (tr.fromAdapterId && adapter.id === tr.fromAdapterId) return true;
  if (!tr.allowLobby && LOBBY_ADAPTER_IDS.has(adapter.id)) return true;
  return false;
}

function clearTransitionWaiter(result = null) {
  const waiter = runtime.transitionWaiter;
  if (!waiter) return;
  runtime.transitionWaiter = null;
  if (waiter.settleTimer) clearTimeout(waiter.settleTimer);
  if (waiter.timeoutTimer) clearTimeout(waiter.timeoutTimer);
  waiter.resolve(result);
}

function clearModeTransition() {
  if (runtime.transition?.timer) {
    clearTimeout(runtime.transition.timer);
  }
  runtime.transition = null;
}

function beginModeTransition({
  fromAdapterId = "",
  fromKey = "",
  allowLobby = false,
  timeoutMs = 4500,
} = {}) {
  clearModeTransition();
  if (runtime.pendingPromptTimer) {
    clearTimeout(runtime.pendingPromptTimer);
    runtime.pendingPromptTimer = null;
  }
  const transitionObj = {
    fromAdapterId,
    fromKey,
    allowLobby: Boolean(allowLobby),
    startedAt: Date.now(),
    timer: null,
  };
  transitionObj.timer = setTimeout(() => {
    if (runtime.transition !== transitionObj) return;
    runtime.transition = null;
    if (!runtime.transitionWaiter && !runtime.toolCallInFlight && !runtime.yieldingSurface) {
      const top = getTopAdapter();
      // A destination still loading prompts itself from registerAdapter the
      // moment it turns ready; until then, settle instead of "thinking".
      if (top && !isUnsettledAdapter(top) && adapterKey(top) !== runtime.lastPromptedKey) {
        scheduleAdapterPrompt("item_changed", 80);
      } else {
        // Already on that screen (nothing new to host): don't stay "thinking".
        settleAfterSilentVoiceCommand();
      }
    }
  }, timeoutMs);
  runtime.transition = transitionObj;
}

function resolveTransitionWaiterIfReady() {
  const waiter = runtime.transitionWaiter;
  if (!waiter) return;
  if (runtime.yieldingSurface || !useHandsFreeVoiceStore.getState().active) {
    clearTransitionWaiter(null);
    return;
  }
  const top = getTopAdapter();
  if (!top || isUnsettledAdapter(top)) return;
  if (waiter.predicate && !waiter.predicate(top)) return;

  if (waiter.settleTimer) clearTimeout(waiter.settleTimer);
  waiter.settleTimer = setTimeout(() => {
    if (runtime.transitionWaiter !== waiter) return;
    if (runtime.yieldingSurface || !useHandsFreeVoiceStore.getState().active) {
      clearTransitionWaiter(null);
      return;
    }
    const settled = getTopAdapter();
    if (!settled || isUnsettledAdapter(settled)) return;
    if (waiter.predicate && !waiter.predicate(settled)) return;
    clearModeTransition();
    clearTransitionWaiter(settled);
  }, waiter.settleMs);
}

function waitForSettledAdapter(
  predicate,
  { timeoutMs = 2400, settleMs = 110 } = {},
) {
  return new Promise((resolve) => {
    clearTransitionWaiter(null);
    if (runtime.yieldingSurface || !useHandsFreeVoiceStore.getState().active) {
      resolve(null);
      return;
    }
    const waiter = {
      predicate,
      settleMs,
      resolve,
      settleTimer: null,
      timeoutTimer: null,
    };
    waiter.timeoutTimer = setTimeout(() => {
      if (runtime.transitionWaiter !== waiter) return;
      const top = getTopAdapter();
      const matched =
        top && !isUnsettledAdapter(top) && (!predicate || predicate(top))
          ? top
          : null;
      clearTransitionWaiter(matched);
    }, timeoutMs);
    runtime.transitionWaiter = waiter;
    resolveTransitionWaiterIfReady();
  });
}

function commitUnifiedHandoffResult(baseResult, destAdapter) {
  if (!destAdapter) return baseResult;
  const key = adapterKey(destAdapter);
  runtime.lastPromptedKey = key;
  runtime.lastCourseKind = destAdapter.courseKind || runtime.lastCourseKind;
  runtime.awaitingPostSubmitConfirmationKey = "";
  runtime.needsPromptAfterTool = false;
  clearDeferredSpeechPrompt();
  if (runtime.pendingPromptTimer) {
    clearTimeout(runtime.pendingPromptTimer);
    runtime.pendingPromptTimer = null;
  }
  useHandsFreeVoiceStore.setState({ activeAdapterId: destAdapter.id });
  const timerNotice =
    destAdapter.id === "session-timer-complete"
      ? null
      : consumePendingTimerNotice();
  return {
    ...baseResult,
    destinationReady: true,
    nextScreenPrompt: buildAdapterStatePrompt(destAdapter, {
      reason: "item_changed",
      timerNotice,
      targetLang: runtime.sessionConfig?.targetLang,
      supportLang: runtime.sessionConfig?.supportLang,
    }),
    instruction:
      (baseResult?.relay
        ? "First relay what the screen just showed (`relay`) in 1 short spoken sentence. Then "
        : "") +
      "The next screen is already loaded right now. Smoothly transition in 1 brief phrase straight into hosting this new screen immediately (do not say you are loading or repeat the previous screen).",
  };
}

function getTopAdapter() {
  let best = null;
  for (const adapter of runtime.adapters.values()) {
    if (!best || (adapter.priority || 0) >= (best.priority || 0)) {
      best = adapter;
    }
  }
  return best;
}

function pushRecentEvent(summary) {
  if (!summary) return;
  runtime.recentEvents.push(String(summary).slice(0, 140));
  if (runtime.recentEvents.length > 8) {
    runtime.recentEvents.shift();
  }
}

function playSoftListeningChime() {
  try {
    const soundSettings = useSoundSettings.getState?.();
    if (soundSettings?.soundEffectsEnabled === false) return;
    const ctx = runtime.audioContext;
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  } catch {
    // Earcon is best-effort only.
  }
}

function playSoftWakeChime() {
  try {
    const soundSettings = useSoundSettings.getState?.();
    if (soundSettings?.soundEffectsEnabled === false) return;
    const ctx = ensureAudioContextUnlocked();
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25]; // warm C5 -> E5
    notes.forEach((freq, idx) => {
      const startAt = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.04, startAt + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.14);
    });
  } catch {
    // Earcon is best-effort only.
  }
}

function playSoftSleepChime() {
  try {
    const soundSettings = useSoundSettings.getState?.();
    if (soundSettings?.soundEffectsEnabled === false) return;
    const ctx = ensureAudioContextUnlocked();
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const notes = [587.33, 440.0]; // gentle descending D5 -> A4
    notes.forEach((freq, idx) => {
      const startAt = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.042, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.18);
    });
  } catch {
    // Earcon is best-effort only.
  }
}

async function acquireWakeLock() {
  try {
    if (typeof navigator !== "undefined" && navigator.wakeLock?.request) {
      if (runtime.wakeLock) return;
      runtime.wakeLock = await navigator.wakeLock.request("screen");
      runtime.wakeLock.addEventListener?.("release", () => {
        runtime.wakeLock = null;
      });
    }
  } catch {
    // WakeLock may be unavailable or rejected on some devices.
  }
}

async function releaseWakeLock() {
  try {
    if (runtime.wakeLock) {
      const lock = runtime.wakeLock;
      runtime.wakeLock = null;
      await lock.release?.();
    }
  } catch {
    runtime.wakeLock = null;
  }
}

function applyMicGate() {
  if (runtime.doze?.stream) {
    const allowDozeMic = !runtime.paused && !runtime.yieldingSurface && runtime.micMutedDepth === 0;
    runtime.doze.stream.getTracks?.().forEach((track) => {
      track.enabled = allowDozeMic;
    });
  }
  const bridge = runtime.bridge;
  if (!bridge || bridge.closed) return;
  const shouldListen =
    !runtime.paused &&
    !runtime.yieldingSurface &&
    runtime.micMutedDepth === 0 &&
    !runtime.toolCallInFlight;
  bridge.setInputAudioEnabled?.(shouldListen);
}

function ensureAudioContextUnlocked() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!runtime.audioContext || runtime.audioContext.state === "closed") {
    runtime.audioContext = new Ctx();
  }
  if (runtime.audioContext.state === "suspended") {
    runtime.audioContext.resume().catch(() => {});
  }
  return runtime.audioContext;
}

function sendPromptToBridge(instructions, metadata = {}) {
  const bridge = runtime.bridge;
  if (
    !bridge ||
    bridge.closed ||
    bridge.readyState !== "open" ||
    runtime.paused ||
    runtime.yieldingSurface
  ) {
    return false;
  }
  try {
    bridge.send(
      JSON.stringify({
        type: "response.create",
        response: {
          instructions,
          metadata,
        },
      }),
    );
    return true;
  } catch (error) {
    console.warn("[hands-free-voice] failed to dispatch prompt:", error);
    return false;
  }
}

// A voice command that changed nothing on screen must not leave the orb on
// "thinking" with the idle auto-sleep timer cleared (a silent, billed session).
function settleAfterSilentVoiceCommand() {
  const state = useHandsFreeVoiceStore.getState();
  if (!state.active || runtime.paused || runtime.yieldingSurface) return;
  if (state.status === "thinking") {
    useHandsFreeVoiceStore.setState({ status: "listening" });
  }
  scheduleSilenceDisconnect(SILENCE_AUTO_DISCONNECT_MS);
}

async function maybeRotateSessionAtSeam(nextAdapter) {
  const bridge = runtime.bridge;
  if (!bridge || bridge.closed || bridge.readyState !== "open") return;
  const courseChanged =
    nextAdapter?.courseKind &&
    runtime.lastCourseKind &&
    nextAdapter.courseKind !== runtime.lastCourseKind;
  const shouldRotate =
    (courseChanged && runtime.turnsSinceReset >= 10) ||
    runtime.turnsSinceReset >= 20;
  if (!shouldRotate) return;

  const baseInstructions = buildHandsFreeSystemInstructions(
    runtime.sessionConfig || {},
  );
  const summary = buildRollingResetSummary({
    courses: runtime.sessionConfig?.courses || [],
    activeAdapter: nextAdapter,
    recentEvents: runtime.recentEvents,
  });
  try {
    bridge.send(
      JSON.stringify({
        type: "session.update",
        session: {
          instructions: `${baseInstructions}\n\n${summary}`,
        },
      }),
    );
    await bridge.resetLiveSession();
    runtime.turnsSinceReset = 0;
  } catch (error) {
    console.warn("[hands-free-voice] seam reset skipped:", error);
  }
}

const GRADED_RESULTS = new Set(["correct", "incorrect"]);

function wasAnsweredOnScreen(prevAdapter, nextAdapter) {
  const prevResult = prevAdapter?.snapshot?.result;
  const nextResult = nextAdapter?.snapshot?.result;
  if (!GRADED_RESULTS.has(nextResult) || prevResult === nextResult) return false;
  if (runtime.toolCallInFlight) return false;
  return `${adapterKey(nextAdapter)}|${nextResult}` !== runtime.voiceResultSig;
}

// The learner pressed Submit on screen (the screen now shows "checking…")
// while no voice tool is grading it.
function wasSubmittedOnScreen(prevAdapter, nextAdapter) {
  if (!nextAdapter?.snapshot?.checking || prevAdapter?.snapshot?.checking) return false;
  return !runtime.toolCallInFlight;
}

// How long a hand tap on Next/Skip claims the next screen that settles (it
// may take a few seconds to generate).
const HAND_ACTION_TTL_MS = 15000;

function hasFreshHandAction() {
  return (
    runtime.handActionAt > 0 && Date.now() - runtime.handActionAt < HAND_ACTION_TTL_MS
  );
}

// The learner's own hand moved the screen on (Next, Skip, Submit): whatever
// the voice was saying is about the screen they just left, so it stops now —
// the same instant the screen changed — instead of finishing its sentence.
function stopSpeechForHandAction() {
  clearDeferredSpeechPrompt();
  if (runtime.activeResponseInFlight) cancelActiveSpeech();
}

// Reasons that host the screen as it is: re-hosting the key that was just
// hosted is a no-op.
const DEDUPED_PROMPT_REASONS = new Set(["item_changed", "after_speech"]);
// The learner acted on the screen by hand: the voice follows at once, the
// same way the screen did (these never wait behind speech).
const HAND_PROMPT_REASONS = new Set(["user_tapped", "answered_on_screen"]);
// Safety net if a response.done never arrives for the speech a screen prompt
// is waiting behind (dropped event): host the new screen anyway.
const SPEECH_DEFER_FALLBACK_MS = 9000;

function clearDeferredSpeechPrompt() {
  runtime.promptDeferredForSpeech = false;
  if (runtime.deferredPromptTimer) {
    clearTimeout(runtime.deferredPromptTimer);
    runtime.deferredPromptTimer = null;
  }
}

function flushDeferredSpeechPrompt(delayMs = 80) {
  if (!runtime.promptDeferredForSpeech) return;
  clearDeferredSpeechPrompt();
  scheduleAdapterPrompt("after_speech", delayMs);
}

function deferPromptUntilSpeechEnds() {
  runtime.promptDeferredForSpeech = true;
  if (runtime.deferredPromptTimer) return;
  const epoch = runtime.epoch;
  runtime.deferredPromptTimer = setTimeout(() => {
    runtime.deferredPromptTimer = null;
    if (epoch !== runtime.epoch || !runtime.promptDeferredForSpeech) return;
    runtime.activeResponseInFlight = false;
    flushDeferredSpeechPrompt(0);
  }, SPEECH_DEFER_FALLBACK_MS);
}

function scheduleAdapterPrompt(reason = "item_changed", delayMs = 110) {
  if (runtime.pendingPromptTimer) {
    clearTimeout(runtime.pendingPromptTimer);
    runtime.pendingPromptTimer = null;
  }
  runtime.pendingPromptTimer = setTimeout(async () => {
    runtime.pendingPromptTimer = null;
    const state = useHandsFreeVoiceStore.getState();
    if (!state.active || runtime.paused || runtime.yieldingSurface || isDozing()) return;
    if (runtime.transitionWaiter) return;
    if (runtime.toolCallInFlight) {
      runtime.needsPromptAfterTool = true;
      return;
    }

    const adapter = getTopAdapter();
    if (!adapter || isUnsettledAdapter(adapter)) return;
    const compositeKey = adapterKey(adapter);
    if (DEDUPED_PROMPT_REASONS.has(reason) && compositeKey === runtime.lastPromptedKey) {
      return;
    }

    // A screen the learner reached with their own Next/Skip tap is hosted as
    // that tap: right away, never as a continuation of the old sentence.
    const byHand = DEDUPED_PROMPT_REASONS.has(reason) && hasFreshHandAction();
    const hostReason = byHand ? "user_tapped" : reason;

    // Speech is a transition like any visual one: a screen that changes on
    // its own (a load finishing, an async item swap) never cuts the voice off
    // mid-sentence. The new state waits for the sentence to end and is then
    // voiced as a continuation of it. Only the learner's own tap supersedes
    // speech immediately, the same way it supersedes the screen.
    if (runtime.activeResponseInFlight && !HAND_PROMPT_REASONS.has(hostReason)) {
      deferPromptUntilSpeechEnds();
      return;
    }

    await maybeRotateSessionAtSeam(adapter);
    // Re-check adapter after async seam rotation
    const latestAdapter = getTopAdapter();
    if (
      !latestAdapter ||
      runtime.paused ||
      runtime.yieldingSurface ||
      isDozing() ||
      runtime.transitionWaiter ||
      isUnsettledAdapter(latestAdapter)
    ) {
      return;
    }
    const latestKey = adapterKey(latestAdapter);
    if (DEDUPED_PROMPT_REASONS.has(reason) && latestKey === runtime.lastPromptedKey) {
      return;
    }
    if (runtime.activeResponseInFlight && !HAND_PROMPT_REASONS.has(hostReason)) {
      deferPromptUntilSpeechEnds();
      return;
    }
    clearDeferredSpeechPrompt();
    if (byHand) runtime.handActionAt = 0;
    runtime.lastPromptedKey = latestKey;
    runtime.lastCourseKind = latestAdapter.courseKind || runtime.lastCourseKind;
    runtime.awaitingPostSubmitConfirmationKey = "";
    useHandsFreeVoiceStore.setState({ activeAdapterId: latestAdapter.id });

    const timerNotice =
      latestAdapter.id === "session-timer-complete"
        ? null
        : consumePendingTimerNotice();
    // The companion's memory cue rides the first prompt of the session only.
    const memoryHighlight = runtime.memoryHighlightPending;
    runtime.memoryHighlightPending = null;
    const prompt = buildAdapterStatePrompt(latestAdapter, {
      reason: hostReason,
      timerNotice,
      memoryHighlight,
      targetLang: runtime.sessionConfig?.targetLang,
      supportLang: runtime.sessionConfig?.supportLang,
    });
    // A tap made the speech in flight outdated: cut it, as the screen did.
    if (
      HAND_PROMPT_REASONS.has(hostReason) &&
      runtime.activeResponseInFlight &&
      runtime.bridge &&
      !runtime.bridge.closed &&
      runtime.bridge.readyState === "open"
    ) {
      try {
        runtime.bridge.send(JSON.stringify({ type: "response.cancel" }));
      } catch {
        // ignore if nothing is playing
      }
    }
    const sent = sendPromptToBridge(prompt, {
      kind: "screen_state",
      adapterId: latestAdapter.id,
      itemKey: latestAdapter.itemKey || "",
    });
    // Same rule as a voice-submitted answer: react, then wait for the learner
    // before advancing (the guard lifts when this turn's speech ends).
    if (sent && reason === "answered_on_screen") {
      runtime.awaitingPostSubmitConfirmationKey = latestKey;
    }
  }, delayMs);
}

const SURFACE_TO_DEST = {
  tutor: "tutor",
  conversations: "conversations",
  realtime_chat: "chat",
  proficiency_test: "proficiency",
};

const SURFACE_LABELS = {
  tutor: "Tutor",
  conversations: "Conversations",
  realtime_chat: "Chat",
  proficiency_test: "Proficiency Test",
};

async function resumeReclaimedNativeSurface() {
  const reclaimed = runtime.reclaimedSurface;
  if (!reclaimed?.onResume) return null;
  runtime.reclaimedSurface = null;
  const { surfaceName, onReclaim, onResume } = reclaimed;
  await useHandsFreeVoiceStore
    .getState()
    .yieldToNativeVoiceSurface(surfaceName, { onReclaim, onResume });
  void Promise.resolve(onResume()).catch((err) => {
    console.warn("[hands-free-voice] resume reclaimed surface failed:", err);
  });
  return {
    ok: true,
    yieldedToNativeVoice: true,
    resumedSurface: surfaceName,
  };
}

function reportLocalizedVoiceResult(result) {
  if (runtime.yieldingSurface || result.yieldedToNativeVoice || result.loadingNext) return;
  if (result.destinationReady && result.nextScreenPrompt) {
    const prompted = sendPromptToBridge(result.nextScreenPrompt, { kind: "localized_tool_handoff" });
    if (!prompted) settleAfterSilentVoiceCommand();
    return;
  }
  const prompted = sendPromptToBridge(
    `The app has processed the request. Briefly tell the learner the result in their support language. Read any hint or explanation in the result. Do not call tools. Result: ${JSON.stringify(result)}`,
    { kind: "localized_tool_result" },
  );
  if (!prompted) settleAfterSilentVoiceCommand();
}

async function runLocalizedGuideTool(call) {
  claimLearnerTurn();
  cancelActiveSpeech();
  runtime.toolCallInFlight = true;
  applyMicGate();
  try {
    reportLocalizedVoiceResult(await executeToolCall(call));
  } catch (error) {
    console.warn("[hands-free-voice] localized command failed:", error);
    reportLocalizedVoiceResult({ ok: false, message: "The app couldn't complete that request." });
  } finally {
    runtime.toolCallInFlight = false;
    applyMicGate();
  }
}

async function executeToolCall(call) {
  const name = call?.name || "";
  const args = call?.args || {};
  const adapter = getTopAdapter();
  const handlers = adapter?.handlers || {};

  // The lesson moved on (an answer was submitted, a card graded, a screen
  // changed): a destructive action asked about earlier must not stay armed.
  if (!CONFIRMATION_SAFE_TOOLS.has(name)) setPendingConfirmation(null);

  if (name === "control_activity") return controlVoiceActivity(args.action);

  if (name === "pause_or_end_voice_mode") {
    const action = String(args.action || "pause").toLowerCase();
    if (action === "end" || action === "stop") {
      setTimeout(() => {
        useHandsFreeVoiceStore.getState().stopSession();
      }, 650);
      return {
        ok: true,
        action: "end",
        message: "Voice-only mode is ending cleanly. Say a quick goodbye.",
      };
    }
    setTimeout(() => {
      useHandsFreeVoiceStore.getState().setPaused(true);
    }, 650);
    return {
      ok: true,
      action: "pause",
      message: "Voice guide paused. Tell the learner they can tap Resume whenever ready.",
    };
  }

  if (name === "navigate_app") {
    const dest = resolveVoiceDestination(args.destination || "");
    if (!dest) {
      return {
        ok: false,
        error: `Unknown destination '${args.destination || ""}'. Valid destinations: next_task, home, start_daily_focus, start_repair, start_goal, activity, companion, edit_companion, achievements, repairs, goals, notes, journey, lessons, next_lesson, flashcards, tutor, tutor_lessons, conversations, conversation_settings, phonics, vocabulary, grammar, reading, stories, chat, game, teams, settings, settings_account, settings_subscription, help, daily_goal, session_timer, menu, modes, close_overlays, proficiency, citizenship, back.`,
      };
    }
    const nav = runtime.globalHandlers?.navigateApp;
    if (!nav) {
      return { ok: false, error: "App navigation is not ready right now." };
    }
    const overlay = OVERLAY_DESTINATIONS.has(dest);
    if (overlay || dest === "conversations") {
      if (!overlay && runtime.reclaimedSurface?.surfaceName !== dest) runtime.reclaimedSurface = null;
      const navRes = (await nav(dest)) || { ok: true, destination: dest };
      pushRecentEvent(overlay ? `Overlay action: ${dest}` : `Navigated to ${dest}`);
      return {
        ...navRes,
        overlayAction: overlay,
        instruction:
          navRes.instruction ||
          (dest === "close_overlays"
            ? "Briefly confirm in 1 short phrase (e.g. 'Closed it.') and stay ready."
            : "Briefly confirm in 1 short phrase that you opened it and ask what they'd like to do next."),
      };
    }
    if (
      runtime.reclaimedSurface?.onResume &&
      SURFACE_TO_DEST[runtime.reclaimedSurface.surfaceName] === dest
    ) {
      pushRecentEvent(`Resumed ${runtime.reclaimedSurface.surfaceName}`);
      return (
        (await resumeReclaimedNativeSurface()) || {
          ok: true,
          yieldedToNativeVoice: true,
        }
      );
    }
    runtime.reclaimedSurface = null;
    const fromKey = adapterKey(adapter);
    const allowLobby = LOBBY_DESTINATIONS.has(dest);
    beginModeTransition({
      fromAdapterId: adapter?.id || "",
      fromKey,
      allowLobby,
    });
    const navRes = (await nav(dest)) || { ok: true, destination: dest };
    pushRecentEvent(`Navigated to ${dest}`);
    if (navRes.ok === false) {
      clearModeTransition();
      return navRes;
    }
    const destAdapter = await waitForSettledAdapter(
      (top) => adapterKey(top) !== fromKey,
      { timeoutMs: 2400, settleMs: 110 },
    );
    if (runtime.yieldingSurface) {
      return { ...navRes, yieldedToNativeVoice: true };
    }
    if (destAdapter) {
      return commitUnifiedHandoffResult(navRes, destAdapter);
    }
    return {
      ...navRes,
      loadingNext: true,
      instruction:
        "Stay completely silent or say at most 1-2 quiet words — the new screen is still loading and you will be prompted automatically as soon as it is ready.",
    };
  }

  if (name === "control_app") {
    // Old action names (set_cefr_level / set_proficiency_level) map to the
    // intent-named ones, so the confirmation rule can't be dodged by an alias.
    const action = canonicalControlAction(args?.action);
    const controlArgs = { ...args, action };
    if (action === "change_proficiency_level") {
      const level = normalizeSpokenCefrLevel(args?.level);
      if (!level) {
        return { ok: false, error: "Which level? Choose one of: Pre-A1, A1, A2, B1, B2, C1, C2." };
      }
      controlArgs.level = level;
    }
    if (!CONFIRM_REQUIRED_SET.has(action)) {
      return runControlApp(controlArgs);
    }
    const key = controlConfirmationKey(controlArgs);
    const pending = getFreshPendingConfirmation();
    // One confirmation at a time: a second destructive request in the same
    // turn must never silently replace the first (the learner would confirm
    // one and lose the other). Ask about the first; the model retries after.
    if (pending && pending.key !== key) {
      return {
        ok: false,
        needsConfirmation: true,
        awaitingLearner: true,
        question: pending.question,
        message: `Another change is already waiting for the learner's answer: "${pending.question}" Nothing was done for this request yet. Ask about that one first; once it's answered, call control_app again for this one.`,
      };
    }
    if (pending && pending.key === key) {
      return {
        ok: false,
        needsConfirmation: true,
        awaitingLearner: true,
        question: pending.question,
        message:
          "Still waiting for the learner's spoken yes or no. Do not call control_app again; the app completes or cancels it automatically when they answer.",
      };
    }
    // Resolve exactly which note would be deleted first, so the learner
    // confirms the real target (and a non-matching request fails up front).
    let preview = null;
    if (action === "delete_note") {
      const fn = runtime.globalHandlers?.controlApp;
      preview = fn ? await fn({ ...controlArgs, dryRun: true }) : null;
      if (!preview?.ok) {
        return preview || { ok: false, error: "App control is unavailable right now." };
      }
    }
    const question = describeControlActionForConfirmation(controlArgs, preview);
    setPendingConfirmation({
      key,
      args: { ...controlArgs },
      preview,
      question,
      createdAt: Date.now(),
    });
    pushRecentEvent(`Asked to confirm: ${action}`);
    return {
      ok: false,
      needsConfirmation: true,
      question,
      message: `Nothing has changed yet. Ask the learner this yes/no question in one short sentence in their support language: "${question}" Then stop and wait. Confirm and Cancel buttons are also on screen. The app performs the action itself if they say yes or tap Confirm, and cancels it if they say no or tap Cancel — do not call control_app again for this.`,
    };
  }

  if (name === "manage_session_timer") {
    const fn = runtime.globalHandlers?.manageSessionTimer;
    if (!fn) {
      return { ok: false, error: "Session timer control is unavailable right now." };
    }
    const timerRes = (await fn(args)) || { ok: true };
    runtime.pendingTimerNotice = null;
    pushRecentEvent(`Session timer: ${args.action || "updated"}`);
    return timerRes;
  }

  if (name === "manage_immersion_tasks") {
    const fn = runtime.globalHandlers?.manageImmersionTasks;
    if (!fn) {
      return {
        ok: false,
        error: "Daily immersion tasks are unavailable right now.",
      };
    }
    const immersionRes = (await fn(args)) || { ok: true };
    if (
      immersionRes.ok !== false &&
      (immersionRes.changedCount > 0 || immersionRes.allCompleted)
    ) {
      emitOrbFeedback("correct");
    }
    pushRecentEvent(`Immersion tasks: ${args?.action || "updated"}`);
    return immersionRes;
  }

  if (name === "get_progress_summary") {
    const fn = runtime.globalHandlers?.getProgressSummary;
    if (!fn) {
      return { ok: false, error: "Progress summary is unavailable right now." };
    }
    const summary = await fn();
    return { ok: true, ...(summary || {}) };
  }

  if (name === "list_saved_notes") {
    const fn = runtime.globalHandlers?.listSavedNotes;
    if (!fn) {
      return { ok: false, error: "Saved notes are unavailable right now." };
    }
    const notes = await fn();
    return { ok: true, notes: Array.isArray(notes) ? notes : [] };
  }

  if (!adapter) {
    if (name === "next_item" && runtime.reclaimedSurface?.onResume) {
      pushRecentEvent(`Resumed ${runtime.reclaimedSurface.surfaceName}`);
      return (
        (await resumeReclaimedNativeSurface()) || {
          ok: true,
          yieldedToNativeVoice: true,
        }
      );
    }
    if (name === "skip_item" && runtime.reclaimedSurface) {
      runtime.reclaimedSurface = null;
      const nav = runtime.globalHandlers?.navigateApp;
      if (nav) {
        return await executeToolCall({
          name: "navigate_app",
          args: { destination: "next_task" },
        });
      }
    }
    if (
      (name === "next_item" || name === "skip_item") &&
      typeof runtime.globalHandlers?.recoverStalledScreen === "function"
    ) {
      pushRecentEvent(`Recovered blank screen via ${name}`);
      const recoverRes =
        (await runtime.globalHandlers.recoverStalledScreen()) || { ok: true };
      const recovered = await waitForSettledAdapter(
        (top) => Boolean(top) && !isStalledAdapter(top),
        { timeoutMs: 1200, settleMs: 60 },
      );
      if (recovered) {
        clearStallWatchdog({ resetAttempts: true });
        return commitUnifiedHandoffResult(recoverRes, recovered);
      }
      armStallWatchdog("");
      return {
        ...recoverRes,
        loadingNext: true,
        instruction:
          "Briefly tell the learner you're reloading a fresh question now — you'll be prompted as soon as it appears on screen.",
      };
    }
    return { ok: false, error: "No active screen adapter is ready right now." };
  }

  try {
    let result;
    switch (name) {
      case "start_daily_focus": {
        const recentlyStartedByFastPath =
          Date.now() - runtime.lastFastTransitionAt < 2500;
        if (handlers.startFlow) {
          const fromKey = adapterKey(adapter);
          beginModeTransition({
            fromAdapterId: adapter.id,
            fromKey,
            allowLobby: false,
          });
          await handlers.startFlow();
          pushRecentEvent("Started Today's Focus");
          const destAdapter = await waitForSettledAdapter(
            (top) => adapterKey(top) !== fromKey,
            { timeoutMs: 2400, settleMs: 110 },
          );
          if (runtime.yieldingSurface) {
            result = { ok: true, yieldedToNativeVoice: true };
          } else if (destAdapter) {
            result = commitUnifiedHandoffResult(
              { ok: true, message: "Started Today's Focus." },
              destAdapter,
            );
          } else {
            result = {
              ok: true,
              loadingNext: true,
              instruction:
                "Stay completely silent — the first exercise is loading and you will be prompted the moment it is ready.",
            };
          }
        } else if (recentlyStartedByFastPath) {
          const destAdapter = await waitForSettledAdapter(
            (top) => top.id !== "daily-plate-home",
            { timeoutMs: 1800, settleMs: 110 },
          );
          result = destAdapter
            ? commitUnifiedHandoffResult({ ok: true }, destAdapter)
            : { ok: true, loadingNext: true, instruction: "Stay silent; loading next screen." };
        } else {
          result = { ok: false, error: "Daily Focus is already running." };
        }
        break;
      }

      case "submit_answer":
        if (handlers.submitAnswer) {
          result = (await handlers.submitAnswer({ ...args, supportLang: runtime.sessionConfig?.supportLang })) || { ok: true };
          if (result.correct === true || result.correct === false) {
            runtime.voiceResultSig = `${adapterKey(adapter)}|${
              result.correct ? "correct" : "incorrect"
            }`;
          }
          if (result.correct === true) {
            emitOrbFeedback("correct");
          } else if (result.correct === false) {
            emitOrbFeedback("wrong");
          }
          if (result.ok !== false && !result.partial) {
            runtime.awaitingPostSubmitConfirmationKey = adapterKey(adapter);
            const timerCue = consumePendingTimerNotice();
            const timerNote = timerCue?.minutes
              ? ` Also mention warmly in one short phrase that their ${timerCue.minutes}-minute focus timer just finished and ask if they want to keep going, add another timer, or wrap up (call manage_session_timer if they respond about it).`
              : "";
            if (!result.instruction) {
              // `relay`: what the screen now shows beyond right/wrong (a
              // feedback card, a score). The voice says it first so nothing
              // on screen is lost.
              const relayLead = result.relay
                ? "First relay the on-screen feedback in `relay` in 1-2 short spoken sentences (no markdown, no reading of labels). "
                : "";
              result = {
                ...result,
                awaitingConfirmation: true,
                instruction: relayLead + (
                  result.correct === true
                    ? `Celebrate warmly in 1 brief sentence, then ask if they are ready for the next question. DO NOT call next_item yet — stop speaking and wait for the learner to confirm. When they confirm (e.g. 'yes', 'sure', 'ready', 'next'), you MUST call next_item to load the next screen — NEVER invent a question yourself.${timerNote}`
                    : result.correct === false
                      ? `Give brief, warm feedback in 1 sentence and offer to explain why, try again, or move on. DO NOT call next_item yet — stop speaking and wait for the learner.${timerNote}`
                      : `Acknowledge their submission briefly and wait for the learner before calling next_item.${timerNote}`
                ),
              };
            }
          }
          pushRecentEvent(
            `Answered (${adapter.id}): ${
              result.correct === true
                ? "correct"
                : result.correct === false
                  ? "incorrect"
                  : result.partial
                    ? "partial step"
                    : "submitted"
            }`,
          );
        } else {
          result = {
            ok: false,
            error: "Current screen does not accept answer submissions right now.",
          };
        }
        break;

      case "reveal_answer":
        if (handlers.reveal) {
          result = (await handlers.reveal()) || { ok: true };
          pushRecentEvent(`Revealed answer/clue (${adapter.id})`);
        } else {
          result = { ok: false, error: "Nothing to reveal on this screen." };
        }
        break;

      case "grade_flashcard":
        if (
          runtime.awaitingPostSubmitConfirmationKey &&
          runtime.awaitingPostSubmitConfirmationKey === adapterKey(adapter)
        ) {
          result = {
            ok: false,
            blocked: true,
            error:
              "Wait for the learner to tell you how the flashcard felt before grading it. Ask naturally how that one felt (do NOT read out the four button names), then stop speaking and wait for their reply.",
          };
          break;
        }
        if (handlers.gradeCard) {
          const fallbackRating =
            adapter?.snapshot?.suggestedRating ||
            adapter?.snapshot?.aiSuggestedRating ||
            (adapter?.snapshot?.isCorrect === false ? "again" : "good");
          const rating = resolveVoiceFlashcardRating(
            args.rating || "",
            fallbackRating,
            runtime.sessionConfig?.supportLang,
          );
          const fromKey = adapterKey(adapter);
          const gradeRes = (await handlers.gradeCard(rating)) || {
            ok: true,
            rating,
          };
          if (rating === "good" || rating === "easy") {
            emitOrbFeedback("correct");
          } else if (rating === "again") {
            emitOrbFeedback("wrong");
          }
          pushRecentEvent(`Graded flashcard: ${rating}`);
          const nextAdapter = await waitForSettledAdapter(
            (top) => adapterKey(top) !== fromKey,
            { timeoutMs: 750, settleMs: 60 },
          );
          if (runtime.yieldingSurface) {
            result = { ...gradeRes, yieldedToNativeVoice: true };
          } else if (nextAdapter) {
            result = commitUnifiedHandoffResult(gradeRes, nextAdapter);
          } else {
            result = gradeRes;
          }
        } else {
          result = { ok: false, error: "Not currently on a flashcard." };
        }
        break;

      case "request_hint":
        if (handlers.requestHint) {
          result = (await handlers.requestHint()) || { ok: true };
          if (result.ok !== false && result.hint && !result.instruction) {
            result = {
              ...result,
              instruction:
                "Read the on-screen assistant's generated `hint` aloud naturally and clearly (skip markdown symbols like asterisks or bullet dashes). Do NOT invent separate advice — just voice what the assistant generated.",
            };
          }
          pushRecentEvent(`Requested hint (${adapter.id})`);
        } else {
          result = { ok: false, error: "No hint available on this screen." };
        }
        break;

      case "request_explanation":
        if (handlers.requestExplanation) {
          result = (await handlers.requestExplanation()) || { ok: true };
          if (
            result.ok !== false &&
            result.explanation &&
            !result.instruction
          ) {
            result = {
              ...result,
              instruction:
                "Read the on-screen assistant's generated `explanation` aloud naturally and clearly (skip markdown symbols like asterisks or bullet dashes). Do NOT invent a separate explanation — just voice what the assistant generated.",
            };
          }
          pushRecentEvent(`Requested explanation (${adapter.id})`);
        } else {
          result = { ok: false, error: "No explanation available right now." };
        }
        break;

      case "bookmark_current_item":
        if (handlers.bookmarkNote) {
          result = (await handlers.bookmarkNote()) || { ok: true };
          pushRecentEvent(`Bookmarked note (${adapter.id})`);
        } else {
          result = { ok: false, error: "Bookmarking is not available right now." };
        }
        break;

      case "play_reference_audio":
        if (handlers.playReferenceClip) {
          const fromKey = adapterKey(adapter);
          // The voice usually leads in ("Listen:") and calls this in the same
          // turn: let that sentence finish before the app's audio starts.
          await waitForHandsFreeSpeechToFinish();
          result =
            (await useHandsFreeVoiceStore
              .getState()
              .runWithMicMuted(() => handlers.playReferenceClip())) || {
              ok: true,
            };
          // The clip moved the screen on (a story scene ends and its question
          // appears): hand the voice that screen in this same reply so it
          // speaks once, without a gap or a second start.
          if (result.ok !== false && result.screenAdvanced) {
            const nextAdapter = await waitForSettledAdapter(
              (top) => adapterKey(top) !== fromKey,
              { timeoutMs: 900, settleMs: 60 },
            );
            if (runtime.yieldingSurface) {
              result = { ...result, yieldedToNativeVoice: true };
            } else if (nextAdapter && !isStalledAdapter(nextAdapter)) {
              result = commitUnifiedHandoffResult(result, nextAdapter);
            }
          }
        } else {
          result = { ok: false, error: "No reference clip available for this item." };
        }
        break;

      case "next_item":
        if (
          runtime.awaitingPostSubmitConfirmationKey &&
          runtime.awaitingPostSubmitConfirmationKey === adapterKey(adapter)
        ) {
          result = {
            ok: false,
            blocked: true,
            error:
              "Wait for the learner to speak and confirm before advancing. Celebrate or review their answer briefly and ask if they are ready for the next question.",
          };
          break;
        }
        if (handlers.nextItem) {
          const fromKey = adapterKey(adapter);
          const nextRes = (await handlers.nextItem()) || { ok: true };
          pushRecentEvent(`Advanced item (${adapter.id})`);
          const nextAdapter = await waitForSettledAdapter(
            (top) => adapterKey(top) !== fromKey,
            { timeoutMs: 750, settleMs: 60 },
          );
          if (runtime.yieldingSurface) {
            result = { ...nextRes, yieldedToNativeVoice: true };
          } else if (nextAdapter && !isStalledAdapter(nextAdapter)) {
            clearStallWatchdog({ resetAttempts: true });
            result = commitUnifiedHandoffResult(nextRes, nextAdapter);
          } else {
            armStallWatchdog(fromKey);
            result = {
              ...nextRes,
              loadingNext: true,
              instruction:
                "Stay completely silent or say at most 1-2 quiet words — the next item is loading now and you will be prompted automatically as soon as it appears on screen. NEVER invent or guess a question while waiting.",
            };
          }
        } else {
          result = { ok: false, error: "Cannot advance to next item yet." };
        }
        break;

      case "skip_item":
        if (handlers.skipItem) {
          const fromKey = adapterKey(adapter);
          const skipRes = (await handlers.skipItem()) || { ok: true };
          pushRecentEvent(`Skipped item (${adapter.id})`);
          const nextAdapter = await waitForSettledAdapter(
            (top) => adapterKey(top) !== fromKey,
            { timeoutMs: 750, settleMs: 60 },
          );
          if (runtime.yieldingSurface) {
            result = { ...skipRes, yieldedToNativeVoice: true };
          } else if (nextAdapter && !isStalledAdapter(nextAdapter)) {
            clearStallWatchdog({ resetAttempts: true });
            result = commitUnifiedHandoffResult(skipRes, nextAdapter);
          } else {
            armStallWatchdog(fromKey);
            result = {
              ...skipRes,
              loadingNext: true,
              instruction:
                "Stay completely silent or say at most 1-2 quiet words — the next item is loading now and you will be prompted automatically as soon as it appears on screen. NEVER invent or guess a question while waiting.",
            };
          }
        } else {
          result = { ok: false, error: "Skipping is not available on this item." };
        }
        break;

      case "advance_to_next_course": {
        const recentlyTransitionedByFastPath =
          Date.now() - runtime.lastFastTransitionAt < 2500;
        if (handlers.advanceCourse || handlers.nextItem) {
          const fromKey = adapterKey(adapter);
          const allowLobby = Boolean(adapter?.snapshot?.isCleared);
          beginModeTransition({
            fromAdapterId: adapter.id,
            fromKey,
            allowLobby,
          });
          const advanceFn = handlers.advanceCourse || handlers.nextItem;
          const advanceRes = (await advanceFn()) || { ok: true };
          pushRecentEvent("Advanced to next Focus course");
          if (advanceRes.isCleared) {
            result = advanceRes;
          } else {
            const destAdapter = await waitForSettledAdapter(
              (top) => adapterKey(top) !== fromKey,
              { timeoutMs: 2600, settleMs: 110 },
            );
            if (runtime.yieldingSurface) {
              result = { ...advanceRes, yieldedToNativeVoice: true };
            } else if (destAdapter) {
              result = commitUnifiedHandoffResult(advanceRes, destAdapter);
            } else {
              result = {
                ...advanceRes,
                loadingNext: true,
                instruction:
                  "Stay completely silent — the next course is loading now and you will be prompted the moment the first exercise is ready.",
              };
            }
          }
        } else if (recentlyTransitionedByFastPath) {
          const destAdapter = await waitForSettledAdapter(
            (top) => top.id !== "focus-transition-overlay",
            { timeoutMs: 2000, settleMs: 110 },
          );
          result = destAdapter
            ? commitUnifiedHandoffResult({ ok: true }, destAdapter)
            : { ok: true, loadingNext: true, instruction: "Stay silent; loading next screen." };
        } else {
          result = { ok: false, error: "Not currently on a course transition." };
        }
        break;
      }

      default:
        result = { ok: false, error: `Unknown tool: ${name}` };
    }

    return result;
  } catch (error) {
    console.warn(`[hands-free-voice] tool ${name} failed:`, error);
    return { ok: false, error: error?.message || "Action failed." };
  }
}

function parseBridgeEvent(rawEvent) {
  if (!rawEvent) return null;
  if (typeof rawEvent.data === "string") {
    try {
      return JSON.parse(rawEvent.data);
    } catch {
      return null;
    }
  }
  if (typeof rawEvent.type === "string") {
    return rawEvent;
  }
  return null;
}

async function handleBridgeEvent(epoch, rawEvent) {
  if (epoch !== runtime.epoch || !useHandsFreeVoiceStore.getState().active) {
    return;
  }

  const event = parseBridgeEvent(rawEvent);
  if (!event?.type) return;

  switch (event.type) {
    case "response.created": {
      clearSilenceDisconnectTimer();
      runtime.activeResponseInFlight = true;
      useHandsFreeVoiceStore.setState({ status: "speaking", lastCaption: "" });
      break;
    }

    case "response.audio_transcript.delta": {
      const delta = event.delta || "";
      if (delta) {
        useHandsFreeVoiceStore.setState((prev) => ({
          status: "speaking",
          lastCaption: `${prev.lastCaption || ""}${delta}`.slice(-220),
        }));
      }
      break;
    }

    case "input_audio_buffer.speech_started":
    case "input_audio_buffer.local_speech_started":
    case "input_audio_buffer.local_speech_active": {
      clearSilenceDisconnectTimer();
      break;
    }

    case "input_audio_buffer.speech_stopped": {
      if (!runtime.paused && !runtime.yieldingSurface && !runtime.activeResponseInFlight && !runtime.toolCallInFlight) {
        scheduleSilenceDisconnect(SILENCE_AUTO_DISCONNECT_MS);
      }
      break;
    }

    case "input_audio_buffer.barge_in": {
      clearSilenceDisconnectTimer();
      runtime.activeResponseInFlight = false;
      runtime.awaitingPostSubmitConfirmationKey = "";
      if (!runtime.paused && !runtime.yieldingSurface) {
        useHandsFreeVoiceStore.setState({ status: "listening" });
      }
      break;
    }

    case "response.done":
    case "response.canceled": {
      const wasActiveResponse = runtime.activeResponseInFlight;
      runtime.activeResponseInFlight = false;
      if (event.type === "response.done") {
        runtime.turnsSinceReset += 1;
        // Once the host finishes speaking its post-submit celebration/question
        // turn, the next turn belongs to the learner — allow direct tool calls
        // (next_item / grade_flashcard) when the learner confirms ("yes", etc.).
        if (wasActiveResponse && !runtime.toolCallInFlight) {
          runtime.awaitingPostSubmitConfirmationKey = "";
        }
      }
      if (!runtime.paused && !runtime.yieldingSurface) {
        useHandsFreeVoiceStore.setState({ status: "listening" });
        applyMicGate();
        if (event.type === "response.done") {
          playSoftListeningChime();
        }
        scheduleSilenceDisconnect(SILENCE_AUTO_DISCONNECT_MS);
      }
      // Speech that just finished on its own (not a learner barge-in, which
      // already reset the flag) hands over to any screen change that waited
      // behind it, voiced as a continuation rather than a fresh start.
      if (runtime.needsPromptAfterTool && !runtime.transitionWaiter) {
        runtime.needsPromptAfterTool = false;
        clearDeferredSpeechPrompt();
        scheduleAdapterPrompt(wasActiveResponse ? "after_speech" : "item_changed", 80);
      } else if (
        runtime.promptDeferredForSpeech &&
        wasActiveResponse &&
        !runtime.transitionWaiter &&
        !runtime.toolCallInFlight
      ) {
        flushDeferredSpeechPrompt(80);
      }
      applyPendingVoiceRefresh();
      break;
    }

    case "conversation.item.input_audio_transcription.completed": {
      const transcript = String(event.transcript || "").trim();
      if (!transcript || runtime.paused || runtime.yieldingSurface) return;
      clearSilenceDisconnectTimer();
      runtime.idleWakes = 0;
      runtime.awaitingPostSubmitConfirmationKey = "";
      useHandsFreeVoiceStore.setState({ status: "thinking" });

      const languages = voiceCommandLanguages();
      const localized = readLocalizedVoiceCommand(transcript, languages.supportLang);
      const guideAction = detectNativeVoiceEscapeIntent(transcript, { supportLang: languages.supportLang })?.action;
      const sameLanguage = sameBaseLanguage(languages.targetLang, languages.supportLang);
      if (guideAction === "stop_voice" || guideAction === "pause_voice" ||
          (localized?.kind === "pause" && !getVoiceActivityIntent(transcript) && !sameLanguage)) {
        claimLearnerTurn();
        cancelActiveSpeech();
        const voice = useHandsFreeVoiceStore.getState();
        if (guideAction === "stop_voice") await voice.stopSession();
        else voice.setPaused(true);
        return;
      }

      if (localized?.kind === "timer") {
        await runLocalizedGuideTool({ name: "manage_session_timer", args: { action: localized.action } });
        return;
      }

      const screenResult = await runVoiceScreenCommands(transcript);
      if (screenResult) {
        logVoiceRoute("guide (screen)", transcript, screenResult.line || "handled");
        claimLearnerTurn();
        cancelActiveSpeech();
        if (runtime.yieldingSurface || screenResult.handingOff) {
          if (!runtime.yieldingSurface) settleAfterSilentVoiceCommand();
          return;
        }
        const prompted = sendPromptToBridge(
          `The app did this on screen: ${screenResult.line} Tell the learner in one short sentence in their support language, then wait. Do not call a tool for this.`,
          { kind: "screen_command" },
        );
        if (!prompted) settleAfterSilentVoiceCommand();
        return;
      }

      if (localized?.kind === "browse_level") {
        await runLocalizedGuideTool({ name: "control_app", args: { action: "browse_level", level: localized.level } });
        return;
      }

      const activityIntent = getVoiceActivityIntent(transcript);
      logVoiceRoute(`guide (${describeCurrentAppContext().voiceActivity || getVoicePanelSurface() || "screen"})`, transcript,
        activityIntent ? `call control ${activityIntent}` : "panels/navigation, else the guide's model");
      if (activityIntent) {
        claimLearnerTurn();
        cancelActiveSpeech();
        const result = await controlVoiceActivity(activityIntent);
        if (!runtime.yieldingSurface && result.handingOff) {
          settleAfterSilentVoiceCommand();
        } else if (!runtime.yieldingSurface) {
          const prompted = sendPromptToBridge(
            `The app handled the activity request. Say this result briefly in the learner's support language and wait: ${result.message} Do not call a tool again for this request.`,
            { kind: "activity_control", action: activityIntent },
          );
          if (!prompted) settleAfterSilentVoiceCommand();
        }
        return;
      }

      // A destructive action is waiting on the learner's answer: the APP acts
      // on an explicit yes/no. Clarifying questions ("which note?", "wait, what?")
      // keep the confirmation armed until TTL expires or they answer/navigate.
      const pendingConfirm = getFreshPendingConfirmation();
      if (pendingConfirm) {
        if (isExplicitVoiceConsent(transcript, languages)) {
          await resolvePendingConfirmation("confirm", { source: "voice" });
          return;
        }
        // Check clarifying questions BEFORE refusal so "wait, which note?"
        // clarifies instead of canceling via the "wait" refusal token.
        if (!isClarifyingVoiceQuestion(transcript, languages)) {
          if (isExplicitVoiceRefusal(transcript, languages)) {
            await resolvePendingConfirmation("cancel", { source: "voice" });
            return;
          }
          // Anything else (a lesson answer, a new request) drops it so a later
          // "sí"/"yes" meant for the lesson can never confirm a deletion.
          setPendingConfirmation(null);
          pushRecentEvent(`Confirmation dropped (moved on): ${pendingConfirm.args.action}`);
        }
      }

      const adapter = getTopAdapter();
      const panelSurface = getVoicePanelSurface();
      let panel = routeVoicePanelTurn(transcript, panelSurface);
      // Low-latency deterministic app-navigation / overlay / task-switch fast-path:
      // handles "open the menu then open the teams drawer", "open settings",
      // "let's skip this and go to the next task", "skip to flashcards", etc.
      // On Tutor/Conversations a loose phrase for the screen's own panel pair
      // ("show me my lessons", "take me to settings") asks which one.
      let navDest = panel?.destination || "";
      const advanceTask = localized?.name === "advance_to_next_course" && adapter?.id !== "focus-transition-overlay";
      if (!panel) {
        const detected = advanceTask ? "next_task" : detectVoiceNavigationIntent(transcript, {
          ...languages,
          expectingAnswer: adapterExpectsSpokenAnswer(adapter),
        });
        const resolved = detected
          ? resolveSurfacePanelDestination(detected, transcript, {
              ...languages,
              surface: panelSurface,
            })
          : null;
        if (resolved?.question) {
          panel = resolved;
          setVoicePanelChoice(panelSurface);
        }
        navDest = resolved?.destination || "";
      }
      if (panel?.question) {
        claimLearnerTurn();
        cancelActiveSpeech();
        const prompted = sendPromptToBridge(
          buildVoicePanelQuestionInstructions(panel.question, runtime.sessionConfig?.supportLang),
          { kind: VOICE_PANEL_CLARIFICATION },
        );
        if (!prompted) settleAfterSilentVoiceCommand();
        return;
      }
      if (panel?.dismissed) {
        claimLearnerTurn();
        cancelActiveSpeech();
        settleAfterSilentVoiceCommand();
        return;
      }

      if (navDest && typeof runtime.globalHandlers?.navigateApp === "function") {
        claimLearnerTurn();
        setPendingConfirmation(null);
        pushRecentEvent(`Voice nav -> ${navDest}: "${transcript}"`);
        if (
          runtime.bridge &&
          !runtime.bridge.closed &&
          runtime.bridge.readyState === "open"
        ) {
          try {
            runtime.bridge.send(JSON.stringify({ type: "response.cancel" }));
            runtime.bridge.interruptPlayback?.();
          } catch {
            // ignore
          }
        }
        const overlay = OVERLAY_DESTINATIONS.has(navDest);
        if (overlay || navDest === "conversations") {
          if (!overlay && runtime.reclaimedSurface?.surfaceName !== navDest) runtime.reclaimedSurface = null;
          const navRes = await Promise.resolve(
            runtime.globalHandlers.navigateApp(navDest),
          );
          if (navRes?.ok === false) {
            reportLocalizedVoiceResult(navRes);
            return;
          }
          const summary =
            navRes?.message ||
            (navDest === "close_overlays"
              ? "Closed the open panel."
              : `Opened ${navDest.replace(/_/g, " ")}.`);
          sendPromptToBridge(
            `The learner said: "${transcript}". Action already completed on screen: ${summary}. Confirm briefly in 1 friendly sentence and ask what they'd like to do next (do NOT call navigate_app again).`,
            { kind: overlay ? "overlay_confirmed" : "navigation_confirmed", destination: navDest },
          );
          return;
        }
        // "Go back to tutor" after the orchestrator reclaimed the mic from
        // that surface: restart it in place (same as the navigate_app tool).
        if (
          runtime.reclaimedSurface?.onResume &&
          SURFACE_TO_DEST[runtime.reclaimedSurface.surfaceName] === navDest
        ) {
          pushRecentEvent(`Resumed ${runtime.reclaimedSurface.surfaceName}`);
          await resumeReclaimedNativeSurface();
          return;
        }
        runtime.reclaimedSurface = null;
        const fromKey = adapterKey(adapter);
        const allowLobby = LOBBY_DESTINATIONS.has(navDest);
        runtime.lastFastTransitionAt = Date.now();
        beginModeTransition({
          fromAdapterId: adapter?.id || "",
          fromKey,
          allowLobby,
        });
        const navRes = await Promise.resolve(
          runtime.globalHandlers.navigateApp(navDest),
        );
        if (navRes?.ok === false) {
          clearModeTransition();
          // Nothing changed (e.g. "start repair" with no repairs due): say why
          // instead of going silent on "thinking".
          const reason =
            navRes.message || navRes.error || "it isn't available right now";
          const prompted = sendPromptToBridge(
            `The learner said: "${transcript}". That couldn't be done: ${reason}. Explain briefly in 1 friendly sentence in their support language and ask what they'd like to do instead (do NOT call navigate_app for it again).`,
            { kind: "navigation_unavailable", destination: navDest },
          );
          if (!prompted) settleAfterSilentVoiceCommand();
        } else if (!runtime.yieldingSurface) {
          const top = getTopAdapter();
          if (
            top &&
            !isUnsettledAdapter(top) &&
            adapterKey(top) !== fromKey &&
            adapterKey(top) !== runtime.lastPromptedKey &&
            !runtime.pendingPromptTimer &&
            !runtime.transitionWaiter
          ) {
            clearModeTransition();
            scheduleAdapterPrompt("item_changed", 110);
          }
        }
        return;
      }

      // Low-latency deterministic skip fast-path: whenever the learner says
      // "skip" / "skip this" / "saltar" on a skippable screen, immediately
      // advance to the next exercise in line without waiting on a tool turn.
      if (
        adapter &&
        Array.isArray(adapter.allowedTools) &&
        adapter.allowedTools.includes("skip_item") &&
        typeof adapter.handlers?.skipItem === "function" &&
        isSkipVoiceCommand(transcript, languages)
      ) {
        claimLearnerTurn();
        setPendingConfirmation(null);
        pushRecentEvent(`Skipped (${adapter.id}): "${transcript}"`);
        if (runtime.bridge && !runtime.bridge.closed && runtime.bridge.readyState === "open") {
          try {
            runtime.bridge.send(JSON.stringify({ type: "response.cancel" }));
          } catch {
            // ignore
          }
        }
        await Promise.resolve(adapter.handlers.skipItem());
        return;
      }

      // Low-latency deterministic fast-path on transition, start overlays, and
      // already-completed/correct questions: when the learner clearly confirms
      // ("yes", "next", "ready", "let's go", "siguiente", "listo"), advance
      // immediately with zero awkward filler speech.
      const isAdvanceablePostCorrect =
        adapter &&
        (adapter.snapshot?.result === "correct" ||
          (adapter.id === "flashcard-practice" &&
            adapter.snapshot?.showResult &&
            adapter.snapshot?.isCorrect)) &&
        typeof adapter.handlers?.nextItem === "function";

      const isHomeBubbleLocked = Boolean(
        adapter?.id === "daily-plate-home" && adapter.snapshot?.tasksLocked,
      );
      const isSimpleHomeConfirm =
        adapter?.id !== "daily-plate-home" ||
        !/\b(immersion|check|uncheck|mark|goal|setting|settings|note|notes|repair|repairs|journey|voice|language|level|volume|theme|timer|account|subscription|achievement|achievements|companion|pet|tutor)\b/i.test(
          transcript,
        );

      const matchesFastConfirm = isAdvanceablePostCorrect
        ? isPostAnswerAdvanceConfirmation(transcript, {
            ...languages,
            isFlashcard: adapter?.id === "flashcard-practice",
          })
        : isAffirmativeVoiceConfirmation(transcript, languages);

      if (
        adapter &&
        (adapter.id === "focus-transition-overlay" ||
          (adapter.id === "daily-plate-home" &&
            (isHomeBubbleLocked || !adapter.snapshot?.isCleared) &&
            isSimpleHomeConfirm) ||
          isAdvanceablePostCorrect) &&
        matchesFastConfirm
      ) {
        const fastAction =
          adapter.id === "focus-transition-overlay"
            ? adapter.handlers?.advanceCourse || adapter.handlers?.nextItem
            : adapter.id === "daily-plate-home"
              ? isHomeBubbleLocked
                ? adapter.handlers?.nextItem
                : adapter.handlers?.startFlow
              : adapter.handlers?.nextItem;
        if (fastAction) {
          claimLearnerTurn();
          pushRecentEvent(`Confirmed (${adapter.id}): "${transcript}"`);
          const isModeTransition =
            adapter.id === "focus-transition-overlay" ||
            (adapter.id === "daily-plate-home" && !isHomeBubbleLocked);
          const fromKey = adapterKey(adapter);
          if (isModeTransition) {
            runtime.lastFastTransitionAt = Date.now();
            beginModeTransition({
              fromAdapterId: adapter.id,
              fromKey,
              allowLobby: Boolean(adapter.snapshot?.isCleared),
            });
          }
          if (
            runtime.bridge &&
            !runtime.bridge.closed &&
            runtime.bridge.readyState === "open"
          ) {
            try {
              runtime.bridge.send(JSON.stringify({ type: "response.cancel" }));
              runtime.bridge.interruptPlayback?.();
            } catch {
              // ignore
            }
          }
          await Promise.resolve(fastAction());
          // Arm stall watchdog if advancing an exercise did not immediately settle a new healthy item.
          if (!isModeTransition && !runtime.yieldingSurface) {
            const topAfter = getTopAdapter();
            if (!topAfter || isStalledAdapter(topAfter) || adapterKey(topAfter) === fromKey) {
              armStallWatchdog(fromKey);
            }
          }
          // If the destination adapter was already mounted before fastAction
          // resolved (e.g. instant preloaded lesson), settle and prompt once.
          if (isModeTransition && !runtime.yieldingSurface) {
            const top = getTopAdapter();
            if (
              top &&
              !isUnsettledAdapter(top) &&
              adapterKey(top) !== fromKey &&
              adapterKey(top) !== runtime.lastPromptedKey &&
              !runtime.pendingPromptTimer &&
              !runtime.transitionWaiter
            ) {
              clearModeTransition();
              scheduleAdapterPrompt("item_changed", 110);
            }
          }
          return;
        }
      }

      // Self-correct if the learner speaks while the screen is blank/stalled
      // (e.g. "I see nothing on the screen, what's happening?"). Cancel any
      // generic "just a moment" auto-turn, trigger recovery if available, and
      // give Gemini the honest live app context.
      const waitingMs = runtime.awaitingNextScreenSince
        ? Date.now() - runtime.awaitingNextScreenSince
        : 0;
      const isScreenBlankOrStalled =
        isStalledAdapter(adapter) || (!adapter && waitingMs >= 2500);
      if (isScreenBlankOrStalled) {
        cancelActiveSpeech();
        const canAutoRecoverNow =
          runtime.stallRecoveryAttempts < MAX_AUTO_STALL_RECOVERIES &&
          Boolean(
            (isStalledAdapter(adapter) &&
              typeof adapter?.handlers?.recover === "function") ||
              typeof runtime.globalHandlers?.recoverStalledScreen === "function",
          );
        const recovery = canAutoRecoverNow
          ? await attemptScreenSelfRecovery("learner_reported_blank")
          : { recovered: false };
        const ctx = describeCurrentAppContext();
        sendPromptToBridge(
          recovery?.recovered
            ? `Learner said: "${transcript}"\n[APP CONTEXT]: ${JSON.stringify(ctx)}\nThe screen was blank/stalled and the app just triggered an automatic reload to grab a fresh question. Briefly explain in 1 friendly sentence that the last question didn't load so you're reloading a fresh one now (do NOT say "just a moment" without explaining).`
            : `Learner said: "${transcript}"\n[APP CONTEXT]: ${JSON.stringify(ctx)}\nThe screen is currently blank or failed to load a question. Do NOT say "just a moment" — be honest in 1 short sentence that the question failed to load, and offer to try again (next_item) or jump to another mode (navigate_app).`,
          { kind: "screen_health_learner_turn", transcript },
        );
        return;
      }

      if (adapter?.id === "flashcard-practice" && adapter.allowedTools?.includes("grade_flashcard")) {
        const rating = localizedFlashcardRating(normalizeVoiceText(transcript), languages.supportLang);
        if (rating) {
          await runLocalizedGuideTool({ name: "grade_flashcard", args: { rating } });
          return;
        }
      }

      if (localized?.kind === "tool" && adapter && !isUnsettledAdapter(adapter) &&
          !(sameLanguage && adapterExpectsSpokenAnswer(adapter))) {
        const name = localized.name === "retry_item" && adapter.snapshot?.screenStatus === "generation_failed"
          ? "next_item"
          : localized.name;
        if (name !== "retry_item") {
          if (adapter.allowedTools?.includes(name)) await runLocalizedGuideTool({ name });
          else {
            claimLearnerTurn();
            cancelActiveSpeech();
            reportLocalizedVoiceResult({ ok: false, message: "That action is unavailable at this step." });
          }
          return;
        }
      }

      if (localized?.kind === "repeat" && !(sameLanguage && adapterExpectsSpokenAnswer(adapter))) {
        claimLearnerTurn();
        cancelActiveSpeech();
        const prompted = sendPromptToBridge(
          `Repeat the most recent spoken prompt or explanation in the same language${localized.slower ? " at a slower pace" : ""}. Do not change the screen or call a tool.`,
          { kind: "repeat_learner_turn" },
        );
        if (!prompted) settleAfterSilentVoiceCommand();
        return;
      }

      // Native low-latency path: when Gemini Live is already streaming its own
      // Pass-1 response to the learner's spoken audio (`hasModelOutput: true`)
      // and no local fast-path matched, let that live response play directly
      // instead of canceling it and paying a second LLM round-trip!
      if (event.hasModelOutput) {
        break;
      }

      const mergedValidTools = [
        ...new Set([
          ...(Array.isArray(adapter?.allowedTools) ? adapter.allowedTools : []),
          ...GLOBAL_VOICE_TOOLS,
        ]),
      ];

      const promptLines = [
        `Learner said: "${transcript}"`,
        adapter
          ? `Active screen: ${adapter.id} (${adapter.courseKind}). Valid tools: ${mergedValidTools.join(", ")}.`
          : `Valid tools: ${mergedValidTools.join(", ")}.`,
        "Respond concisely in 1-2 sentences and call the matching tool(s) if needed. Never call next_item in the same turn as submit_answer.",
      ];
      sendPromptToBridge(promptLines.join("\n"), {
        kind: "learner_turn",
        transcript,
      });
      break;
    }

    case "tool.call": {
      const calls = Array.isArray(event.functionCalls)
        ? event.functionCalls
        : [];
      if (!calls.length) return;
      clearSilenceDisconnectTimer();
      if (typeof event.learnerTranscript === "string" && event.learnerTranscript.trim()) {
        runtime.idleWakes = 0;
        runtime.awaitingPostSubmitConfirmationKey = "";
      }
      runtime.toolCallInFlight = true;
      // The voice is driving now; an earlier hand tap no longer owns the
      // next screen.
      runtime.handActionAt = 0;
      applyMicGate();
      useHandsFreeVoiceStore.setState({ status: "thinking" });
      try {
        // Navigation and call-control calls reach here only after the bridge
        // has the learner's final words and the app did not already act on
        // them. Other calls can still beat the transcript event, so a panel
        // answer is resolved here too.
        const surface = getVoicePanelSurface();
        const transcript = event.learnerTranscript?.trim() || "";
        // An open picker (the Tutor lessons list) gets the words first, as
        // on the spoken path.
        const screenResult = transcript ? await runVoiceScreenCommands(transcript) : null;
        const activityIntent = transcript && !screenResult ? getVoiceActivityIntent(transcript) : "";
        const panel = transcript && !screenResult && !activityIntent ? routeVoicePanelTurn(transcript, surface) : null;
        if (screenResult || activityIntent || panel) claimLearnerTurn();
        if (panel) setPendingConfirmation(null);
        let routedResult = null;
        if (screenResult) {
          routedResult = {
            ok: screenResult.ok !== false,
            handledByApp: true,
            instruction: `The app did this on screen: ${screenResult.line || "done"} Tell the learner in one short sentence; do not call a tool for it.`,
          };
        } else if (activityIntent) {
          routedResult = await controlVoiceActivity(activityIntent);
        } else if (panel?.question) {
          routedResult = {
            ok: false,
            needsClarification: true,
            instruction: buildVoicePanelQuestionInstructions(panel.question, runtime.sessionConfig?.supportLang),
          };
        } else if (panel?.destination) {
          routedResult = await executeToolCall({ name: "navigate_app", args: { destination: panel.destination } });
        } else if (panel?.dismissed) {
          routedResult = { ok: true, instruction: "Acknowledge the learner's cancellation briefly. Leave the current screen as it is." };
        } else if (!transcript && isAwaitingVoicePanelChoice(surface)) {
          routedResult = { ok: false, needsClarification: true, instruction: "Wait for the learner to name a panel before navigating or continuing the activity." };
        }
        const responses = [];
        const inCall = isSpeakingVoiceSurface(describeCurrentAppContext().voiceActivity);
        for (const call of calls) {
          let response = routedResult;
          if (!response) {
            const screened = screenModelIntentCall(call, transcript, { surface, inCall });
            response = screened.response || await executeToolCall(screened.call);
          }
          responses.push({
            id: call.id,
            name: call.name,
            response,
          });
        }
        if (
          epoch === runtime.epoch &&
          !runtime.yieldingSurface &&
          runtime.bridge &&
          !runtime.bridge.closed
        ) {
          await runtime.bridge.sendToolResponses(responses);
        }
      } finally {
        runtime.toolCallInFlight = false;
        applyMicGate();
      }
      break;
    }

    case "session.closed": {
      if (!runtime.yieldingSurface && useHandsFreeVoiceStore.getState().active) {
        if (runtime.paused) {
          runtime.bridge = null;
          return;
        }
        scheduleSilentReconnect("session_closed");
      }
      break;
    }

    case "error": {
      const message = event?.error?.message || "Live voice error.";
      console.warn("[hands-free-voice] bridge error:", message);
      break;
    }

    default:
      break;
  }
}

function clearReconnectTimer() {
  if (runtime.reconnectTimer) {
    clearTimeout(runtime.reconnectTimer);
    runtime.reconnectTimer = null;
  }
}

const MAX_SILENT_RECONNECT_ATTEMPTS = 2;

function scheduleSilentReconnect(reason = "session_closed") {
  clearReconnectTimer();
  const state = useHandsFreeVoiceStore.getState();
  if (!state.active || runtime.yieldingSurface || runtime.paused) return;
  if (state.status === "dozing") return; // the local wake listener owns this

  if (runtime.reconnectAttempts >= MAX_SILENT_RECONNECT_ATTEMPTS) {
    playSoftSleepChime();
    useHandsFreeVoiceStore.setState({
      status: "error",
      error: "Live voice connection closed.",
    });
    return;
  }

  const attempt = runtime.reconnectAttempts + 1;
  runtime.reconnectAttempts = attempt;
  const delayMs = attempt === 1 ? 800 : 2000;
  console.info(
    `[hands-free-voice] ${reason}; scheduling silent reconnect attempt ${attempt}/${MAX_SILENT_RECONNECT_ATTEMPTS} in ${delayMs}ms`,
  );
  useHandsFreeVoiceStore.setState({ status: "connecting", error: "" });

  runtime.reconnectTimer = setTimeout(async () => {
    runtime.reconnectTimer = null;
    const latest = useHandsFreeVoiceStore.getState();
    if (!latest.active || runtime.yieldingSurface || runtime.paused) return;
    if (
      runtime.bridge &&
      !runtime.bridge.closed &&
      runtime.bridge.readyState === "open"
    ) {
      return;
    }
    runtime.epoch += 1;
    const epoch = runtime.epoch;
    await closeLiveBridge();
    if (epoch !== runtime.epoch || !useHandsFreeVoiceStore.getState().active) {
      return;
    }
    try {
      const bridge = await openLiveBridge(epoch);
      if (!bridge && epoch === runtime.epoch) {
        scheduleSilentReconnect("reconnect_empty");
      }
    } catch (error) {
      console.warn("[hands-free-voice] silent reconnect failed:", error);
      if (epoch === runtime.epoch) {
        scheduleSilentReconnect("reconnect_error");
      }
    }
  }, delayMs);
}

function attachVisibilityRecovery() {
  if (
    runtime.visibilityListenerAttached ||
    typeof document === "undefined"
  ) {
    return;
  }
  runtime.visibilityListenerAttached = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    const state = useHandsFreeVoiceStore.getState();
    // Browsers drop screen wake locks whenever the page is hidden (app
    // switch, notification shade, screen off). Re-take it on return so a
    // hands-free session doesn't let the phone sleep halfway through.
    if (state.active) void acquireWakeLock();
    if (
      !state.active ||
      state.status === "connecting" ||
      runtime.yieldingSurface ||
      runtime.paused
    ) {
      return;
    }
    if (state.status === "dozing") {
      // Keep dozing (no billed reconnect just for looking at the screen), but
      // revive the wake listener's audio context if the OS suspended it.
      try {
        if (runtime.audioContext?.state === "suspended") {
          runtime.audioContext.resume().catch(() => {});
        }
      } catch {
        // ignore
      }
      return;
    }
    try {
      if (runtime.audioContext?.state === "suspended") {
        runtime.audioContext.resume().catch(() => {});
      }
    } catch {
      // ignore resume errors
    }
    if (
      !runtime.bridge ||
      runtime.bridge.closed ||
      runtime.bridge.readyState !== "open"
    ) {
      runtime.reconnectAttempts = 0;
      scheduleSilentReconnect("visibility_return");
    }
  });
}

async function openLiveBridge(epoch) {
  // Any (re)connect reads the latest sessionConfig, so it already carries a
  // pending voice/personality change.
  runtime.voiceRefreshPending = false;
  if (runtime.voiceRefreshTimer) {
    clearTimeout(runtime.voiceRefreshTimer);
    runtime.voiceRefreshTimer = null;
  }
  attachVisibilityRecovery();
  clearReconnectTimer();
  const cfg = runtime.sessionConfig || {};
  const audioContext = ensureAudioContextUnlocked();
  const abortController = new AbortController();
  runtime.abortController = abortController;

  const instructions = [
    buildHandsFreeSystemInstructions(cfg),
    runtime.recentEvents.length
      ? buildRollingResetSummary({
          courses: cfg.courses || [],
          activeAdapter: getTopAdapter(),
          recentEvents: runtime.recentEvents,
        })
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const inputLanguageCodes = [cfg.supportLang, cfg.targetLang]
    .filter((code) => typeof code === "string" && code.trim())
    .map((code) => code.trim().toLowerCase());

  const bridge = await createGeminiLiveRealtimeBridge({
    signal: abortController.signal,
    audioContext,
    inputAudioEnabled: true,
    allowBargeIn: true,
    allowAutoTurns: true,
    settleExerciseToolsWithTranscript: hasLocalizedVoiceCommands(cfg.supportLang),
    sessionResponseLimit: 0,
    minimizeThinking: true,
    enableContextCompression: HANDS_FREE_MEMORY_WINDOW,
    initialInstructions: instructions,
    responseInstructionsSuffix: buildHandsFreeResponseInstructionsSuffix({
      targetLang: cfg.targetLang,
      supportLang: cfg.supportLang,
    }),
    // Gemini 4 Live voice for the practice language, plus the backup voice
    // 3.1 / 3.8 use (both resolved by the app from the learner's settings).
    voice: normalizeGeminiLiveVoice(cfg.voice),
    classicVoice: cfg.classicVoice,
    inputLanguageCodes: inputLanguageCodes.length
      ? [...new Set(inputLanguageCodes)]
      : null,
    // Beginners pause mid-sentence while finding words; give them a longer
    // end-of-turn silence so the host doesn't jump in.
    realtimeInputConfig: buildThinkingPauseInputConfig(
      thinkingPauseMsForLevel(cfg.cefrLevel, cfg.pauseMs),
    ),
    tools: [HANDS_FREE_LIVE_TOOLS],
    onAudioGraph: (graph) => {
      if (epoch !== runtime.epoch) return;
      runtime.audioGraph = graph || null;
    },
    onEvent: (event) => handleBridgeEvent(epoch, event),
    onError: (message) => {
      console.warn("[hands-free-voice] error:", message);
    },
  });

  if (epoch !== runtime.epoch || !useHandsFreeVoiceStore.getState().active) {
    await bridge.close();
    return null;
  }

  bridge.setOutputGain?.(useSoundSettings.getState?.().tutorVolume ?? 1);
  runtime.bridge = bridge;
  runtime.turnsSinceReset = 0;
  runtime.reconnectAttempts = 0;
  applyMicGate();
  // The learner may have tapped Pause while this (re)connect was in flight;
  // keep the pill honest and keep the paused auto-disconnect timer alive.
  if (runtime.paused) {
    useHandsFreeVoiceStore.setState({ status: "paused", error: "" });
    scheduleSilenceDisconnect(PAUSED_AUTO_DISCONNECT_MS, { allowWhilePaused: true });
  } else {
    useHandsFreeVoiceStore.setState({ status: "listening", error: "" });
    scheduleSilenceDisconnect(SILENCE_AUTO_DISCONNECT_MS);
  }
  return bridge;
}

// Voice and personality are fixed when a Live session opens, so a change only
// takes effect on a fresh session. Swap at a quiet moment — never mid-reply,
// mid-tool-call, or with a follow-up prompt queued — so nothing gets cut off.
function applyPendingVoiceRefresh() {
  if (!runtime.voiceRefreshPending) return;
  const state = useHandsFreeVoiceStore.getState();
  if (
    !state.active ||
    state.status !== "listening" ||
    runtime.paused ||
    runtime.yieldingSurface ||
    runtime.activeResponseInFlight ||
    runtime.toolCallInFlight ||
    runtime.needsPromptAfterTool ||
    runtime.pendingPromptTimer ||
    runtime.transitionWaiter ||
    !runtime.bridge ||
    runtime.bridge.closed
  ) {
    return;
  }
  runtime.voiceRefreshPending = false;
  console.info(
    "[hands-free-voice] tutor voice/personality changed; reopening the live session",
  );
  runtime.epoch += 1;
  const epoch = runtime.epoch;
  useHandsFreeVoiceStore.setState({ status: "connecting", error: "" });
  void (async () => {
    await closeLiveBridge();
    if (epoch !== runtime.epoch || !useHandsFreeVoiceStore.getState().active) {
      return;
    }
    try {
      const bridge = await openLiveBridge(epoch);
      if (!bridge && epoch === runtime.epoch) {
        scheduleSilentReconnect("voice_refresh_empty");
      }
    } catch (error) {
      console.warn("[hands-free-voice] voice refresh reconnect failed:", error);
      if (epoch === runtime.epoch) {
        scheduleSilentReconnect("voice_refresh_error");
      }
    }
  })();
}

// Give a host reply that follows the change (e.g. "Done, switched your
// voice") a moment to start, so the swap waits for its response.done instead.
function scheduleVoiceRefresh() {
  runtime.voiceRefreshPending = true;
  if (runtime.voiceRefreshTimer) clearTimeout(runtime.voiceRefreshTimer);
  runtime.voiceRefreshTimer = setTimeout(() => {
    runtime.voiceRefreshTimer = null;
    applyPendingVoiceRefresh();
  }, 1500);
}

async function closeLiveBridge() {
  clearSilenceDisconnectTimer();
  clearReconnectTimer();
  if (runtime.pendingPromptTimer) {
    clearTimeout(runtime.pendingPromptTimer);
    runtime.pendingPromptTimer = null;
  }
  runtime.abortController?.abort?.();
  runtime.abortController = null;
  runtime.audioGraph = null;
  const bridge = runtime.bridge;
  runtime.bridge = null;
  if (bridge) {
    try {
      await bridge.close();
    } catch {
      // ignore cleanup errors
    }
  }
}

// ---------------------------------------------------------------------------
// Zustand Store
// ---------------------------------------------------------------------------
const useHandsFreeVoiceStore = create((set, get) => ({
  preferenceEnabled: readStoredPreference(),
  active: false,
  status: "idle", // idle | connecting | listening | speaking | thinking | paused | yielding | error
  lastCaption: "",
  error: "",
  activeAdapterId: null,
  yieldingSurface: null,
  orbFeedback: null,
  // UI-safe summary of a destructive action awaiting confirmation (see
  // setPendingConfirmation): { id, action, targetLang, supportLang, level, noteLabel }.
  pendingConfirmation: null,
  panelChoice: null,

  confirmPendingAction: () => resolvePendingConfirmation("confirm", { source: "tap" }),
  cancelPendingAction: () => resolvePendingConfirmation("cancel", { source: "tap" }),
  controlVoiceActivity,
  registerVoiceScreenCommand: (name, handler, { fallbackLine = "" } = {}) => {
    const entry = Object.assign((...args) => handler(...args), { fallbackLine });
    runtime.screenCommands.set(name, entry);
    return () => {
      if (runtime.screenCommands.get(name) === entry) runtime.screenCommands.delete(name);
    };
  },
  decideLiveUtterance,
  reportSurfaceCall: (surface, live) => {
    if (live) runtime.liveSurfaceCalls.add(surface);
    else runtime.liveSurfaceCalls.delete(surface);
  },
  isSurfaceCallLive: (surface) => runtime.liveSurfaceCalls.has(surface),
  registerVoiceActivity: (activity, control) => {
    runtime.activityControls.set(activity, control);
    return () => {
      if (runtime.activityControls.get(activity) === control) runtime.activityControls.delete(activity);
    };
  },
  routeVoicePanelTurn,
  isAwaitingVoicePanelChoice,
  awaitVoicePanelChoice: (surface) => setVoicePanelChoice(surface),
  clearVoicePanelChoice: (surface) => {
    if (runtime.pendingPanelChoice?.surface === surface) setVoicePanelChoice(null);
  },
  dismissVoicePanelChoice: () => setVoicePanelChoice(null),
  // The learner tapped one of the two panels on the choice card.
  chooseVoicePanel: async (destination) => {
    const choice = get().panelChoice;
    if (!choice || (!OVERLAY_DESTINATIONS.has(destination) && destination !== "lessons")) return { ok: false };
    setVoicePanelChoice(null);
    pushRecentEvent(`Panel tap -> ${destination}`);
    // A live call has the mic: open it the way the on-screen button would.
    // Leaving Tutor for the main Lessons stops the call through the usual
    // hidden-surface hand-back.
    if (runtime.yieldingSurface || !runtime.bridge || runtime.bridge.closed) {
      return runtime.globalHandlers?.navigateApp?.(destination);
    }
    cancelActiveSpeech();
    const result = await executeToolCall({ name: "navigate_app", args: { destination } });
    if (OVERLAY_DESTINATIONS.has(destination)) {
      sendPromptToBridge(
        `The learner tapped "${destination.replace(/_/g, " ")}" on screen and it is open now. Confirm in one short sentence in their support language and wait.`,
        { kind: "panel_choice_tap", destination },
      );
    }
    return result;
  },
  navigateVoiceOverlay: (destination) => {
    if (!OVERLAY_DESTINATIONS.has(destination)) return;
    return runtime.globalHandlers?.navigateApp?.(destination);
  },

  setPreferenceEnabled: (enabled) => {
    const next = Boolean(enabled);
    writeStoredPreference(next);
    set({ preferenceEnabled: next });
  },

  updateSessionContext: (partial = {}) => {
    const prevTarget = runtime.sessionConfig?.targetLang;
    const prevSupport = runtime.sessionConfig?.supportLang;
    const voicesKey = (cfg) =>
      `${normalizeGeminiLiveVoice(cfg?.voice)}|${normalizeGeminiLiveVoice(cfg?.classicVoice)}`;
    const prevVoice = voicesKey(runtime.sessionConfig);
    const prevPersona = String(runtime.sessionConfig?.persona || "").trim();
    runtime.sessionConfig = {
      ...(runtime.sessionConfig || {}),
      ...partial,
    };
    if (
      runtime.bridge &&
      !runtime.bridge.closed &&
      (voicesKey(runtime.sessionConfig) !== prevVoice ||
        String(runtime.sessionConfig.persona || "").trim() !== prevPersona)
    ) {
      scheduleVoiceRefresh();
    }
    if (
      runtime.bridge &&
      !runtime.bridge.closed &&
      (runtime.sessionConfig.targetLang !== prevTarget ||
        runtime.sessionConfig.supportLang !== prevSupport)
    ) {
      runtime.bridge.setResponseInstructionsSuffix?.(
        buildHandsFreeResponseInstructionsSuffix({
          targetLang: runtime.sessionConfig.targetLang,
          supportLang: runtime.sessionConfig.supportLang,
        }),
      );
    }
  },

  registerGlobalHandlers: (handlers = {}) => {
    runtime.globalHandlers = {
      ...(runtime.globalHandlers || {}),
      ...handlers,
    };
  },

  startSession: async (config = {}) => {
    // Unlock audio synchronously within the user tap gesture and play the
    // gentle wake chime immediately before the mic opens so the chime can
    // never bleed into Gemini Live's VAD.
    ensureAudioContextUnlocked();
    playSoftWakeChime();
    void acquireWakeLock();

    runtime.epoch += 1;
    const epoch = runtime.epoch;
    stopDozeListener();
    runtime.idleWakes = 0;
    runtime.paused = false;
    runtime.yieldingSurface = null;
    runtime.yieldingSurfaceHandlers = null;
    runtime.reclaimedSurface = null;
    runtime.micMutedDepth = 0;
    runtime.toolCallInFlight = false;
    runtime.needsPromptAfterTool = false;
    runtime.activeResponseInFlight = false;
    runtime.lastFastTransitionAt = 0;
    clearDeferredSpeechPrompt();
    runtime.voiceResultSig = "";
    runtime.handActionAt = 0;
    runtime.awaitingPostSubmitConfirmationKey = "";
    runtime.pendingTimerNotice = null;
    setVoicePanelChoice(null);
    setPendingConfirmation(null);
    clearModeTransition();
    clearTransitionWaiter(null);
    clearStallWatchdog({ resetAttempts: true });
    runtime.lastPromptedKey = "";
    runtime.lastCourseKind = "";
    runtime.recentEvents = [];
    runtime.sessionConfig = {
      targetLang: config.targetLang || "es",
      supportLang: config.supportLang || "en",
      cefrLevel: config.cefrLevel || "A1",
      voice: config.voice,
      persona: String(config.persona || "").trim(),
      petName: config.petName || "",
      courses: Array.isArray(config.courses) ? config.courses : [],
      pauseMs: Number.isFinite(Number(config.pauseMs)) ? Number(config.pauseMs) : null,
    };
    runtime.memoryHighlightPending =
      config.memoryHighlight && typeof config.memoryHighlight === "object"
        ? config.memoryHighlight
        : null;

    runtime.yieldingSurface = config.deferBridgeOpen
      ? config.initialYieldSurface || "native_voice"
      : null;

    set({
      active: true,
      status: config.deferBridgeOpen ? "yielding" : "connecting",
      lastCaption: "",
      error: "",
      yieldingSurface: runtime.yieldingSurface,
    });

    await closeLiveBridge();
    if (epoch !== runtime.epoch) {
      if (runtime.yieldingSurface && get().active) return true;
      console.warn("[hands-free-voice] startSession superseded before connect", {
        epoch,
        currentEpoch: runtime.epoch,
      });
      return false;
    }

    if (config.deferBridgeOpen) {
      runtime.yieldingSurface = config.initialYieldSurface || "native_voice";
      return true;
    }

    try {
      const bridge = await openLiveBridge(epoch);
      if (!bridge) {
        if (runtime.yieldingSurface && get().active) return true;
        console.warn("[hands-free-voice] startSession openLiveBridge returned null", {
          epoch,
          currentEpoch: runtime.epoch,
          active: get().active,
        });
        return false;
      }
      scheduleAdapterPrompt("session_started", 90);
      return true;
    } catch (error) {
      if (runtime.yieldingSurface && get().active) {
        return true;
      }
      if (epoch !== runtime.epoch) return false;
      console.error("[hands-free-voice] startSession failed:", error);
      await releaseWakeLock();
      set({
        active: false,
        status: "error",
        error: error?.message || "Could not start voice-only mode.",
      });
      return false;
    }
  },

  stopSession: async () => {
    runtime.epoch += 1;
    stopDozeListener();
    runtime.idleWakes = 0;
    runtime.memoryHighlightPending = null;
    if (runtime.resumeTimer) {
      clearTimeout(runtime.resumeTimer);
      runtime.resumeTimer = null;
    }
    runtime.paused = false;
    runtime.yieldingSurface = null;
    runtime.yieldingSurfaceHandlers = null;
    runtime.reclaimedSurface = null;
    runtime.micMutedDepth = 0;
    runtime.toolCallInFlight = false;
    runtime.needsPromptAfterTool = false;
    runtime.activeResponseInFlight = false;
    runtime.lastFastTransitionAt = 0;
    clearDeferredSpeechPrompt();
    runtime.voiceResultSig = "";
    runtime.handActionAt = 0;
    runtime.awaitingPostSubmitConfirmationKey = "";
    runtime.pendingTimerNotice = null;
    setVoicePanelChoice(null);
    setPendingConfirmation(null);
    clearModeTransition();
    clearTransitionWaiter(null);
    clearStallWatchdog({ resetAttempts: true });
    runtime.lastPromptedKey = "";
    runtime.lastCourseKind = "";
    await closeLiveBridge();
    await releaseWakeLock();
    set({
      active: false,
      status: "idle",
      lastCaption: "",
      error: "",
      yieldingSurface: null,
      orbFeedback: null,
    });
  },

  setPaused: (paused) => {
    if (!get().active) return;
    if (!paused && isDozing()) {
      void wakeFromDoze("tap");
      return;
    }
    stopDozeListener();
    runtime.paused = Boolean(paused);
    if (runtime.paused) setVoicePanelChoice(null);
    if (runtime.paused && runtime.bridge && !runtime.bridge.closed) {
      try {
        runtime.bridge.send(JSON.stringify({ type: "response.cancel" }));
      } catch {
        // ignore if bridge isn't open yet
      }
    }
    applyMicGate();
    set({
      status: runtime.paused
        ? "paused"
        : runtime.yieldingSurface
          ? "yielding"
          : "listening",
    });
    if (runtime.paused) {
      clearReconnectTimer();
      scheduleSilenceDisconnect(PAUSED_AUTO_DISCONNECT_MS, {
        allowWhilePaused: true,
      });
    } else if (!runtime.yieldingSurface) {
      if (
        !runtime.bridge ||
        runtime.bridge.closed ||
        runtime.bridge.readyState !== "open"
      ) {
        runtime.reconnectAttempts = 0;
        scheduleSilentReconnect("unpaused");
      } else {
        scheduleSilenceDisconnect(SILENCE_AUTO_DISCONNECT_MS);
      }
    } else {
      // A native surface (Tutor, Conversations, RealTimeTest, proficiency test)
      // stops its own session before a spoken "pause", so Resume must restart
      // it. Without a restart handler the orchestrator takes the mic back
      // instead of idling in "yielding" with no live session.
      const handlers =
        runtime.yieldingSurfaceHandlers?.surfaceName === runtime.yieldingSurface
          ? runtime.yieldingSurfaceHandlers
          : null;
      if (typeof handlers?.onResume === "function") {
        Promise.resolve()
          .then(() => handlers.onResume())
          .catch((error) => {
            console.warn("[hands-free-voice] resuming native surface failed:", error);
          });
      } else {
        void get().reclaimFromNativeVoiceSurface();
      }
    }
  },

  togglePause: () => {
    const state = get();
    if (!state.active || state.status === "yielding") return;
    if (state.status === "dozing") {
      void wakeFromDoze("tap");
      return;
    }
    state.setPaused(!runtime.paused);
  },

  /**
   * Yields mic ownership cleanly when entering Tutor (`speak`) or
   * Conversations (`conversation`), which run their own dedicated Gemini Live /
   * OpenAI Realtime lesson engines.
   */
  yieldToNativeVoiceSurface: async (surfaceName, handlers = null) => {
    if (!get().active) return;
    runtime.epoch += 1;
    stopDozeListener();
    if (runtime.resumeTimer) {
      clearTimeout(runtime.resumeTimer);
      runtime.resumeTimer = null;
    }
    runtime.yieldingSurface = surfaceName || "native_voice";
    runtime.yieldingSurfaceHandlers =
      handlers && typeof handlers === "object"
        ? {
            surfaceName: runtime.yieldingSurface,
            onReclaim: handlers.onReclaim || null,
            onResume: handlers.onResume || null,
          }
        : runtime.yieldingSurfaceHandlers?.surfaceName ===
            runtime.yieldingSurface
          ? runtime.yieldingSurfaceHandlers
          : null;
    runtime.reclaimedSurface = null;
    runtime.activeResponseInFlight = false;
    setVoicePanelChoice(null);
    setPendingConfirmation(null);
    clearDeferredSpeechPrompt();
    clearModeTransition();
    clearTransitionWaiter(null);
    clearStallWatchdog({ resetAttempts: true });
    set({ status: "yielding", yieldingSurface: runtime.yieldingSurface });
    // Speech is a transition like any visual one: the voice stops listening
    // now but finishes the sentence it's on ("Connecting you now") before the
    // live surface (which awaits this) takes the mic. A fresh hand tap cut it
    // already, so that path doesn't wait.
    applyMicGate();
    const yieldedBridge = runtime.bridge;
    if (hasFreshHandAction()) cancelActiveSpeech();
    else await waitForHandsFreeSpeechToFinish({ maxMs: 6000 });
    if (runtime.bridge === yieldedBridge) {
      await closeLiveBridge();
    } else if (yieldedBridge && !yieldedBridge.closed) {
      try {
        await yieldedBridge.close();
      } catch {
        // already closing
      }
    }
    // The surface handed the mic back while that sentence finished: the
    // yielded bridge is gone, so reconnect fresh.
    if (get().active && !runtime.yieldingSurface && !runtime.bridge) {
      get().resumeFromNativeVoiceSurface();
    }
  },

  /**
   * Immediately interrupts a yielded native speech surface (Tutor,
   * Conversations, RealTimeTest) when the learner taps the top-bar Voice icon
   * so the global orchestrator takes over cleanly with strictly 1 live
   * connection open at a time (zero double billing).
   */
  reclaimFromNativeVoiceSurface: async () => {
    if (!get().active || !runtime.yieldingSurface) return false;
    if (runtime.resumeTimer) {
      clearTimeout(runtime.resumeTimer);
      runtime.resumeTimer = null;
    }
    const surfaceName = runtime.yieldingSurface;
    const handlers =
      runtime.yieldingSurfaceHandlers?.surfaceName === surfaceName
        ? runtime.yieldingSurfaceHandlers
        : null;
    runtime.yieldingSurface = null;
    runtime.yieldingSurfaceHandlers = null;
    runtime.reclaimedSurface =
      handlers?.onResume
        ? {
            surfaceName,
            onReclaim: handlers.onReclaim || null,
            onResume: handlers.onResume,
          }
        : { surfaceName, onReclaim: null, onResume: null };
    runtime.paused = false;
    runtime.activeResponseInFlight = false;
    runtime.lastPromptedKey = "";
    clearDeferredSpeechPrompt();
    clearModeTransition();
    clearTransitionWaiter(null);
    set({ status: "connecting", yieldingSurface: null });
    playSoftWakeChime();

    try {
      await handlers?.onReclaim?.();
    } catch (error) {
      console.warn(
        "[hands-free-voice] native surface reclaim stop failed:",
        error,
      );
    }

    if (!get().active || runtime.yieldingSurface) return false;
    runtime.epoch += 1;
    const epoch = runtime.epoch;
    try {
      const bridge = await openLiveBridge(epoch);
      if (!bridge || epoch !== runtime.epoch || !get().active) return false;
      const surfaceLabel = SURFACE_LABELS[surfaceName] || "live speaking";
      sendPromptToBridge(
        `You just paused the live ${surfaceLabel} session because the learner tapped to speak directly with you. Reply with a brief 2-4 word cue in their support language (e.g. "I'm listening." or "Go ahead.") and wait for their instruction. They can ask to skip to the next task (navigate_app "next_task"), switch modes, change timer/goals/settings, ask the help assistant, or say "resume" / "continue" (next_item) to jump right back into ${surfaceLabel}.`,
        {
          kind: "reclaimed_native_surface",
          surfaceName,
        },
      );
      return true;
    } catch (error) {
      // Superseded mid-connect (a surface yielded again or voice mode ended).
      if (epoch !== runtime.epoch || runtime.yieldingSurface || !get().active) {
        return false;
      }
      console.warn("[hands-free-voice] reclaim from native voice failed:", error);
      await get().stopSession();
      set({
        status: "error",
        error: error?.message || "Could not resume voice guide.",
      });
      return false;
    }
  },

  /**
   * Tutor, Conversations and RealTimeTest stay mounted (hidden) when the
   * learner taps over to another mode, so their own live session would keep
   * running while the orchestrator reconnects: two paid sessions on one mic.
   * Stop the surface's session FIRST, then hand the mic back. If something
   * else claimed the mic meanwhile (another live surface, a reclaim, voice mode
   * ending), the epoch has moved and we leave the orchestrator alone.
   */
  leaveNativeVoiceSurface: async (surfaceName, stopSurface) => {
    if (!get().active) return;
    const epoch = runtime.epoch;
    if (typeof stopSurface === "function") {
      let timer = null;
      try {
        await Promise.race([
          (async () => stopSurface())(),
          new Promise((resolve) => {
            timer = setTimeout(resolve, NATIVE_SURFACE_STOP_TIMEOUT_MS);
          }),
        ]);
      } catch (error) {
        console.warn(
          `[hands-free-voice] stopping hidden ${surfaceName || "native voice"} session failed:`,
          error,
        );
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    if (epoch !== runtime.epoch || !get().active) return;
    get().resumeFromNativeVoiceSurface(surfaceName);
  },

  resumeFromNativeVoiceSurface: (surfaceName, { immediate = false, notice = "" } = {}) => {
    if (!get().active) return;
    if (
      !surfaceName ||
      runtime.reclaimedSurface?.surfaceName === surfaceName
    ) {
      runtime.reclaimedSurface = null;
    }
    if (
      !surfaceName ||
      runtime.yieldingSurfaceHandlers?.surfaceName === surfaceName
    ) {
      runtime.yieldingSurfaceHandlers = null;
    }
    // Already resumed and bridge is open (or currently connecting) — don't
    // tear down or duplicate the active bridge when Tutor/Conversations unmounts.
    if (
      !runtime.yieldingSurface &&
      ((runtime.bridge && !runtime.bridge.closed) ||
        get().status === "connecting")
    ) {
      return;
    }
    if (
      surfaceName &&
      runtime.yieldingSurface &&
      runtime.yieldingSurface !== surfaceName
    ) {
      return;
    }
    runtime.yieldingSurface = null;
    if (runtime.resumeTimer) clearTimeout(runtime.resumeTimer);
    runtime.resumeTimer = setTimeout(async () => {
      runtime.resumeTimer = null;
      if (!get().active || runtime.yieldingSurface) return;
      if (runtime.bridge && !runtime.bridge.closed) return;
      runtime.epoch += 1;
      const epoch = runtime.epoch;
      runtime.lastPromptedKey = "";
      set({ status: "connecting", yieldingSurface: null });
    playSoftWakeChime();
      try {
        const bridge = await openLiveBridge(epoch);
        if (bridge) {
          if (notice) reportLocalizedVoiceResult({ ok: false, message: notice });
          else scheduleAdapterPrompt("resumed_after_course", 20);
        }
      } catch (error) {
        // Superseded mid-connect (another surface took the mic, or voice mode
        // was exited): the abort is expected, so don't end voice mode.
        if (epoch !== runtime.epoch || runtime.yieldingSurface || !get().active) {
          return;
        }
        console.warn("[hands-free-voice] resume after native voice failed:", error);
        await get().stopSession();
        set({
          status: "error",
          error: error?.message || "Could not resume voice guide.",
        });
      }
    }, immediate ? 20 : 80);
  },

  setPendingTimerNotice: (notice) => {
    if (!notice || !notice.minutes) {
      runtime.pendingTimerNotice = null;
      return;
    }
    runtime.pendingTimerNotice = {
      minutes: Math.max(1, Math.round(Number(notice.minutes) || 1)),
      announced: false,
    };
  },

  clearPendingTimerNotice: () => {
    runtime.pendingTimerNotice = null;
  },

  /**
   * Used by native realtime speech surfaces (Tutor, Conversations,
   * RealTimeTest) when the learner speaks an explicit navigation or skip-task
   * command (e.g. "let's skip this and go to the next task"). Exits yield,
   * navigates cleanly, and resumes the orchestrator if the destination is not
   * another native speech surface — keeping strictly 1 connection open at all
   * times (zero double billing).
   */
  resumeAndNavigate: async (destination) => {
    const dest = resolveVoiceDestination(destination || "");
    if (!dest) return { ok: false, error: "Unknown destination." };
    const nav = runtime.globalHandlers?.navigateApp;
    if (!nav) return { ok: false, error: "Navigation unavailable." };

    const active = get().active;
    if (runtime.resumeTimer) {
      clearTimeout(runtime.resumeTimer);
      runtime.resumeTimer = null;
    }
    runtime.yieldingSurface = null;
    runtime.yieldingSurfaceHandlers = null;
    runtime.reclaimedSurface = null;
    runtime.awaitingPostSubmitConfirmationKey = "";
    const allowLobby = LOBBY_DESTINATIONS.has(dest);
    if (active && dest !== "conversations") {
      beginModeTransition({
        fromAdapterId: "",
        fromKey: "",
        allowLobby,
      });
    } else clearModeTransition();
    const navRes = (await nav(dest)) || { ok: true, destination: dest };
    if (navRes?.ok === false) {
      clearModeTransition();
      if (active && !runtime.yieldingSurface) {
        get().resumeFromNativeVoiceSurface(null, {
          immediate: true,
          notice: navRes.message || navRes.error || "That destination is unavailable right now.",
        });
      }
      return navRes;
    }
    if (active && !runtime.yieldingSurface) {
      get().resumeFromNativeVoiceSurface(null, { immediate: true });
    }
    return navRes;
  },

  runWithMicMuted: async (fn) => {
    runtime.micMutedDepth += 1;
    applyMicGate();
    // Stop any currently playing Gemini audio so external reference TTS never
    // overlaps with the live voice tutor.
    if (runtime.bridge && !runtime.bridge.closed) {
      try {
        runtime.bridge.interruptPlayback?.();
      } catch {
        // ignore
      }
    }
    try {
      return await fn();
    } finally {
      runtime.micMutedDepth = Math.max(0, runtime.micMutedDepth - 1);
      applyMicGate();
    }
  },

  registerAdapter: (adapter) => {
    if (!adapter?.id) return;
    const prevTop = getTopAdapter();
    const prevKey = adapterKey(prevTop);
    const prevSame = runtime.adapters.get(adapter.id);
    runtime.adapters.set(adapter.id, adapter);
    const nextTop = getTopAdapter();
    const nextKey = adapterKey(nextTop);

    if (!get().active || !nextTop) return;

    // Ignore outgoing or transient background lobby adapters while a mode
    // transition is actively loading the real destination screen.
    if (isUnsettledAdapter(nextTop)) {
      return;
    }

    // If a tool call is actively waiting for this destination screen to settle,
    // let the waiter resolve and embed the screen directly into the tool
    // response so Gemini speaks once with zero self-interruption.
    if (runtime.transitionWaiter) {
      resolveTransitionWaiterIfReady();
      return;
    }

    if (runtime.transition) {
      clearModeTransition();
    }

    // Same question, Submit pressed on screen (now "checking…"): the learner
    // answered by hand, so the voice stops talking about the open question.
    // The verdict that follows is voiced as answered_on_screen.
    if (
      nextKey === prevKey &&
      nextTop.id === adapter.id &&
      wasSubmittedOnScreen(prevSame, adapter)
    ) {
      pushRecentEvent(`Submitted on screen (${adapter.id}); checking`);
      stopSpeechForHandAction();
      return;
    }

    // Same question, new verdict, and no voice tool graded it: the learner
    // answered on screen by hand. The voice reacts to that result right away,
    // as the screen did.
    if (
      nextKey === prevKey &&
      nextTop.id === adapter.id &&
      wasAnsweredOnScreen(prevSame, adapter)
    ) {
      pushRecentEvent(`Answered on screen (${adapter.id}): ${adapter.snapshot.result}`);
      scheduleAdapterPrompt("answered_on_screen", 90);
      return;
    }

    // If a mounted screen reports a blank/failed generation state, attempt
    // bounded automatic self-recovery before prompting the learner with an error.
    if (isStalledAdapter(nextTop)) {
      if (runtime.stallRecoveryAttempts < MAX_AUTO_STALL_RECOVERIES) {
        void attemptScreenSelfRecovery("adapter_stalled");
        return;
      }
    } else {
      clearStallWatchdog({ resetAttempts: true });
    }

    if (nextKey !== prevKey && nextKey !== runtime.lastPromptedKey) {
      if (nextTop.id === "focus-transition-overlay") {
        emitOrbFeedback("correct");
      }
      const delayMs = (nextTop.priority || 0) >= 100 ? 40 : 110;
      scheduleAdapterPrompt("item_changed", delayMs);
    }
  },

  unregisterAdapter: (id) => {
    if (!id) return;
    const wasTop = getTopAdapter()?.id === id;
    runtime.adapters.delete(id);
    if (wasTop && get().active) {
      const nextTop = getTopAdapter();
      if (!nextTop || isUnsettledAdapter(nextTop)) {
        return;
      }
      if (runtime.transitionWaiter) {
        resolveTransitionWaiterIfReady();
        return;
      }
      if (adapterKey(nextTop) !== runtime.lastPromptedKey) {
        scheduleAdapterPrompt("item_changed", 110);
      }
    }
  },

  notifyUserManualAction: (adapterId, note = "") => {
    if (!get().active || runtime.paused || runtime.yieldingSurface || isDozing()) return;
    scheduleSilenceDisconnect(SILENCE_AUTO_DISCONNECT_MS);
    if (note) pushRecentEvent(`User tapped: ${note}`);
    const top = getTopAdapter();
    if (top && (!adapterId || top.id === adapterId)) {
      scheduleAdapterPrompt("user_tapped", 90);
    }
  },

  // The learner tapped Next/Skip (or a similar screen-moving control) by
  // hand: stop the outdated sentence now, and host whatever screen settles
  // next as their tap. Never call this from a voice tool's path.
  noteHandAction: (note = "") => {
    setVoicePanelChoice(null);
    if (!get().active || runtime.paused || runtime.yieldingSurface || isDozing()) return;
    scheduleSilenceDisconnect(SILENCE_AUTO_DISCONNECT_MS);
    if (note) pushRecentEvent(`User tapped: ${note}`);
    runtime.handActionAt = Date.now();
    runtime.awaitingPostSubmitConfirmationKey = "";
    stopSpeechForHandAction();
  },

  getSharedAudioContext: () => runtime.audioContext,
}));

/** On-screen Next/Skip buttons call this (see noteHandAction). */
export function noteHandsFreeHandAction(note = "") {
  useHandsFreeVoiceStore.getState().noteHandAction(note);
}

export function useHandsFreeActivityControl(activity, control) {
  const controlRef = useRef(control);
  controlRef.current = control;
  useEffect(() => {
    if (!activity) return undefined;
    return useHandsFreeVoiceStore.getState().registerVoiceActivity(activity, (action) => controlRef.current(action));
  }, [activity]);
}

// Tutor/Conversations tell the store when their own call is connected, so
// turning voice mode on only stands the guide back for a call that's live.
export function useHandsFreeSurfaceCallReport(surface, live) {
  useEffect(() => {
    useHandsFreeVoiceStore.getState().reportSurfaceCall(surface, Boolean(live));
    return () => useHandsFreeVoiceStore.getState().reportSurfaceCall(surface, false);
  }, [surface, live]);
}

// A picker screen's own voice commands while the guide has the mic. Pass a
// falsy name when the screen isn't showing.
export function useHandsFreeScreenCommand(name, handler, { fallbackLine = "" } = {}) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  useEffect(() => {
    if (!name) return undefined;
    return useHandsFreeVoiceStore
      .getState()
      .registerVoiceScreenCommand(name, (...args) => handlerRef.current(...args), { fallbackLine });
  }, [name, fallbackLine]);
}

export function useHandsFreeCallControls({ surface, isActive, status, isMutedRef, start, stop, togglePause, toggleMute, startSelected, switching = false }) {
  const active = useHandsFreeVoiceStore((s) => s.active);
  useHandsFreeActivityControl(active && isActive ? surface : "", async (action) => {
    if (action === "start" || action === "resume") {
      if (action === "start" && startSelected) {
        const selected = await startSelected();
        if (selected) return selected;
      }
      // Mid-call, "continue" or "start the lesson" is something to say to the
      // speaking partner, not a control.
      if (status === "connected") return { ok: true, unhandled: true, message: "The call is already connected." };
      if (status !== "disconnected" && status !== "paused") {
        return { ok: false, message: "The call is still changing. Try again in a moment." };
      }
      void start({ resume: status === "paused" });
      return { ok: true, handingOff: true, instruction: "The call is connecting. Leave the audio to the speaking partner." };
    }
    if (action === "end" && (status === "connected" || status === "paused")) {
      await stop();
      return { ok: true, message: "The call ended." };
    }
    if (action === "pause" && status === "connected") {
      await togglePause();
      return { ok: true, message: "The call is paused." };
    }
    if (action === "pause" && status === "paused") return { ok: true, message: "The call is already paused." };
    if ((action === "mute" || action === "unmute") && status === "connected") {
      if (isMutedRef.current !== (action === "mute")) toggleMute();
      return { ok: true, message: action === "mute" ? "Microphone muted." : "Microphone unmuted." };
    }
    return { ok: false, message: "That control is unavailable while the call is closed." };
  });

  useEffect(() => {
    if (!active || !isActive || switching || (status !== "disconnected" && status !== "paused")) return;
    const voice = useHandsFreeVoiceStore.getState();
    if (voice.yieldingSurface === surface) voice.resumeFromNativeVoiceSurface(surface);
  }, [active, isActive, status, surface, switching]);
}

/**
 * The learner tapped an on-screen control that starts the app's own audio or
 * recorder (Read all, a sentence, Start mic) while the screen stays where it
 * is: the voice stops its sentence now so two voices never overlap, and
 * nothing new is hosted (unlike noteHandsFreeHandAction).
 */
export function noteHandsFreeAudioTap(note = "") {
  const state = useHandsFreeVoiceStore.getState();
  if (!state.active || runtime.paused || runtime.yieldingSurface || isDozing()) return;
  scheduleSilenceDisconnect(SILENCE_AUTO_DISCONNECT_MS);
  if (note) pushRecentEvent(`User tapped: ${note}`);
  if (runtime.activeResponseInFlight) cancelActiveSpeech();
}

/**
 * Keep the voice's mic muted while the screen records the learner itself
 * (e.g. Reading's on-screen mic), so the voice never treats that as talk
 * meant for it. Returns a release function (idempotent).
 */
export function holdHandsFreeMic({ maxMs = 190000 } = {}) {
  const store = useHandsFreeVoiceStore.getState();
  if (!store.active) return () => {};
  let release = () => {};
  const done = new Promise((resolve) => {
    release = resolve;
  });
  const timer = setTimeout(release, maxMs);
  void store.runWithMicMuted(() => done).finally(() => clearTimeout(timer));
  return release;
}

/**
 * A screen plays its own audio (question TTS, a reference clip) while voice
 * mode is on: mute the voice's mic until that audio ends, pauses, or errors,
 * so the voice never "hears" the app as the learner. Call before play();
 * returns a release function (also safe to never call). Pass the TTS
 * player's `finalize` promise as `until`: streamed (WebRTC) audio may never
 * fire "ended".
 */
export function holdHandsFreeMicForAudio(audio, { maxMs = 30000, until = null } = {}) {
  const store = useHandsFreeVoiceStore.getState();
  if (!store.active || !audio?.addEventListener) return () => {};
  const events = ["ended", "pause", "error", "abort", "emptied"];
  let release = () => {};
  const done = new Promise((resolve) => {
    release = resolve;
  });
  events.forEach((type) => audio.addEventListener(type, release, { once: true }));
  if (until && typeof until.then === "function") until.then(release, release);
  const timer = setTimeout(release, maxMs);
  void store
    .runWithMicMuted(() => done)
    .finally(() => {
      clearTimeout(timer);
      events.forEach((type) => audio.removeEventListener?.(type, release));
    });
  return release;
}

/**
 * React hook for screens/components to register their VoiceAdapter while mounted.
 * Pass `null` / `undefined` when the screen is not active or Voice-Only Mode is off.
 */
export function useHandsFreeVoiceAdapter(adapterConfig) {
  const active = useHandsFreeVoiceStore((s) => s.active);
  const handlersRef = useRef(adapterConfig?.handlers || {});
  handlersRef.current = adapterConfig?.handlers || {};

  const id = adapterConfig?.id || "";
  const courseKind = adapterConfig?.courseKind || "";
  const priority = adapterConfig?.priority ?? 40;
  const itemKey = adapterConfig?.itemKey || "";
  // false while the screen still shows its loading state (spinner/skeleton).
  const ready = adapterConfig ? adapterConfig.ready !== false : true;
  const hostingStyle = adapterConfig?.hostingStyle || "";
  const snapshotJson = adapterConfig ? JSON.stringify(adapterConfig.snapshot || {}) : "";
  const allowedToolsJson = adapterConfig
    ? JSON.stringify(adapterConfig.allowedTools || [])
    : "";

  useEffect(() => {
    if (!active || !id) return undefined;
    const stableHandlers = {
      voiceCommand: (...a) => handlersRef.current?.voiceCommand?.(...a),
      startFlow: (...a) => handlersRef.current?.startFlow?.(...a),
      submitAnswer: (...a) => handlersRef.current?.submitAnswer?.(...a),
      reveal: (...a) => handlersRef.current?.reveal?.(...a),
      gradeCard: (...a) => handlersRef.current?.gradeCard?.(...a),
      requestHint: (...a) => handlersRef.current?.requestHint?.(...a),
      requestExplanation: (...a) => handlersRef.current?.requestExplanation?.(...a),
      bookmarkNote: (...a) => handlersRef.current?.bookmarkNote?.(...a),
      playReferenceClip: (...a) => handlersRef.current?.playReferenceClip?.(...a),
      skipItem: (...a) => handlersRef.current?.skipItem?.(...a),
      nextItem: (...a) => handlersRef.current?.nextItem?.(...a),
      advanceCourse: (...a) => handlersRef.current?.advanceCourse?.(...a),
      recover: (...a) => handlersRef.current?.recover?.(...a),
    };

    useHandsFreeVoiceStore.getState().registerAdapter({
      id,
      courseKind,
      priority,
      itemKey,
      ready,
      hostingStyle,
      snapshot: snapshotJson ? JSON.parse(snapshotJson) : {},
      allowedTools: allowedToolsJson ? JSON.parse(allowedToolsJson) : [],
      handlers: stableHandlers,
    });
  }, [active, id, courseKind, priority, itemKey, ready, hostingStyle, snapshotJson, allowedToolsJson]);

  useEffect(() => {
    if (!id) return undefined;
    return () => {
      useHandsFreeVoiceStore.getState().unregisterAdapter(id);
    };
  }, [id]);
}

export default useHandsFreeVoiceStore;
