// TEMP: /voicetest — code-switching pronunciation A/B. Pick the feature
// (voice host or tutor), a language pair, a model and a voice; the model reads
// one fixed line word for word through that feature's prompt, so the only
// things that change between runs are the model and the voice.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Code,
  Collapse,
  Heading,
  HStack,
  LightMode,
  Select,
  Switch,
  Text,
  Textarea,
  VStack,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import { Schema } from "firebase/ai";

import { getLanguagePromptName } from "../../constants/languages";
import {
  buildThinkingPauseInputConfig,
  createGeminiLiveRealtimeBridge,
  getEffectiveGeminiLiveModel,
  thinkingPauseMsForLevel,
} from "../../utils/geminiLiveBridge";
import {
  GEMINI_LIVE_VOICE_OPTIONS,
  PRACTICE_LANGUAGE_VOICES,
  getGeminiLiveVoiceChoices,
  normalizeGeminiLiveVoice,
} from "../../utils/geminiLiveVoices";
import {
  buildAdapterStatePrompt,
  buildHandsFreeLiveTools,
  buildHandsFreeResponseInstructionsSuffix,
  buildHandsFreeSystemInstructions,
} from "../../utils/handsFreeVoice";
import { buildTutorCodeSwitchingAudioInstruction } from "../../utils/tutorCodeSwitchingPrompt";
import { buildTutorPersistentResponseSuffix } from "../../utils/tutorResponsePersistence";
import {
  VOICE_TEST_SUPPORT_LANGS,
  VOICE_TEST_TARGET_LANGS,
  buildStandardTestLine,
  buildVoiceTestPhrases,
  languageNameEnglish,
} from "./voiceTestPhrases";

const MODEL_OPTIONS = [
  { value: "gemini-4-live", label: "Gemini 4 Live" },
  { value: "gemini-3.1-flash-live-preview", label: "Flash 3.1 Live (preview)" },
  { value: "gemini-3.8-live", label: "Flash 3.8 Live" },
  {
    value: "gemini-3.8-live-extended-thinking",
    label: "Flash 3.8 Live · thinking low",
  },
];

const FEATURE_OPTIONS = [
  {
    value: "host",
    label: "Voice host (hands-free)",
    help: "Exact app prompt: the hands-free host's system prompt, tools and screen-update format.",
  },
  {
    value: "tutor",
    label: "Tutor (beginner)",
    help: "The tutor's beginner-level language and pronunciation rules (the parts of its prompt that control code-switching). A real lesson adds lesson content on top.",
  },
];

// Mirrors HANDS_FREE_MEMORY_WINDOW in useHandsFreeVoiceStore.js.
const HANDS_FREE_MEMORY_WINDOW = {
  conversationTriggerTokens: 3000,
  conversationTargetTokens: 1000,
};
const HANDS_FREE_LIVE_TOOLS = buildHandsFreeLiveTools(Schema);
const HOST_LEVEL = "A1";

const EXACT_HOSTING_STYLE =
  "Read the `line` from the item data aloud to the learner exactly as written — word for word, adding nothing before or after it — then stop and wait.";

const baseCode = (code = "") => String(code || "").toLowerCase().split("-")[0];

function modelLabel(value) {
  return MODEL_OPTIONS.find((m) => m.value === value)?.label || value;
}

// Same voice list as the app's picker: the practice language's Gemini 4 Live
// voices on Gemini 4 Live, the classic voices on 3.1 / 3.8.
function defaultVoiceFor(targetLang, model) {
  const choices = getGeminiLiveVoiceChoices(targetLang, model);
  return (choices.find((v) => v.isDefault) || choices[0]).value;
}

function keepOrDefaultVoice(voice, targetLang, model) {
  return getGeminiLiveVoiceChoices(targetLang, model).some((v) => v.value === voice)
    ? voice
    : defaultVoiceFor(targetLang, model);
}

function voiceLabel(value, targetLang) {
  const options = [
    ...(PRACTICE_LANGUAGE_VOICES[targetLang] || []),
    ...GEMINI_LIVE_VOICE_OPTIONS,
  ];
  return options.find((v) => v.value === value)?.label || value;
}

function featureLabel(value) {
  return FEATURE_OPTIONS.find((f) => f.value === value)?.label || value;
}

// System prompt per feature.
function buildSessionPrompts({ feature, supportLang, targetLang }) {
  if (feature === "tutor") {
    const targetName = getLanguagePromptName(targetLang) || "the target language";
    const supportName = getLanguagePromptName(supportLang) || "the support language";
    // Mirrors Tutor.jsx buildLanguageInstructionsBase at Pre-A1/A1 on Gemini:
    // the "strict" language-mode line plus the shared code-switching rule.
    const modeLine =
      baseCode(supportLang) === baseCode(targetLang)
        ? `LOCALIZED TUTOR MODE: The support language and target language are both ${targetName}. Teach in level-appropriate ${targetName}.`
        : `BEGINNER BILINGUAL MODE: Use ${supportName} for ALL teacher talk: narration, explanations, encouragement, corrections, transitions, and questions. Use ${targetName} only for exact model phrases, examples, and the learner's practice text.`;
    return {
      system: [
        modeLine,
        buildTutorCodeSwitchingAudioInstruction(targetName, supportName),
      ].join("\n\n"),
      suffix: buildTutorPersistentResponseSuffix({
        supportLanguageCode: supportLang,
        targetLanguageCode: targetLang,
        isEarlyLevel: true,
      }),
    };
  }
  return {
    system: buildHandsFreeSystemInstructions({
      targetLang,
      supportLang,
      cefrLevel: HOST_LEVEL,
      courses: [],
    }),
    suffix: buildHandsFreeResponseInstructionsSuffix({ targetLang, supportLang }),
  };
}

// Per-turn prompt: always "read this line exactly", in each feature's format.
function buildTurnPrompt(line, cfg) {
  if (cfg.feature === "tutor") {
    // The real tutor repeats its code-switching rule in every turn's
    // instructions (Tutor.jsx kickoff/follow-up builders), so this does too.
    const targetName = getLanguagePromptName(cfg.targetLang) || "the target language";
    const supportName = getLanguagePromptName(cfg.supportLang) || "the support language";
    return [
      buildTutorCodeSwitchingAudioInstruction(targetName, supportName),
      `Say this line to the learner exactly as written, word for word, adding nothing before or after it, then stop:\n${line}`,
    ].join("\n\n");
  }
  return buildAdapterStatePrompt(
    {
      id: "voice-test",
      courseKind: "voice_test",
      hostingStyle: EXACT_HOSTING_STYLE,
      snapshot: { line },
      allowedTools: [],
    },
    {
      reason: "item_changed",
      targetLang: cfg.targetLang,
      supportLang: cfg.supportLang,
    },
  );
}

let nextLocalId = 1;
const localId = () => `vt_${nextLocalId++}`;

function Field({ label, children }) {
  return (
    <WrapItem flexDir="column">
      <Text fontSize="xs" color="gray.500" mb={1}>{label}</Text>
      {children}
    </WrapItem>
  );
}

export default function VoiceTestPage() {
  const [feature, setFeature] = useState("host");
  const [supportLang, setSupportLang] = useState("en");
  const [targetLang, setTargetLang] = useState("es");
  const [model, setModel] = useState(MODEL_OPTIONS[0].value);
  // Defaults to the practice language's mapped voice (what the app uses).
  const [voice, setVoice] = useState(() =>
    defaultVoiceFor("es", MODEL_OPTIONS[0].value),
  );
  const [micOn, setMicOn] = useState(false);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(null);
  const [log, setLog] = useState([]);
  const [clips, setClips] = useState([]);
  const [line, setLine] = useState(() => buildStandardTestLine("en", "es"));
  const [lastTurnPrompt, setLastTurnPrompt] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const bridgeRef = useRef(null);
  const audioCtxRef = useRef(null);
  const abortRef = useRef(null);
  const graphRef = useRef(null);
  const connectedCfgRef = useRef(null);
  const recorderRef = useRef(null);
  const responseLabelsRef = useRef(new Map());
  const responseTextRef = useRef(new Map());
  const clipUrlsRef = useRef([]);
  const handleEventRef = useRef(() => {});

  const isLive = Boolean(connected);
  const standardLine = useMemo(
    () => buildStandardTestLine(supportLang, targetLang),
    [supportLang, targetLang],
  );
  const phrases = useMemo(
    () => buildVoiceTestPhrases(supportLang, targetLang),
    [supportLang, targetLang],
  );
  const prompts = useMemo(
    () => buildSessionPrompts({ feature, supportLang, targetLang }),
    [feature, supportLang, targetLang],
  );

  // A new pair gets its own standard line.
  useEffect(() => {
    setLine(standardLine);
  }, [standardLine]);

  const startClip = (responseId) => {
    const stream = graphRef.current?.stream;
    if (!stream || typeof MediaRecorder === "undefined") return;
    try {
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data?.size) chunks.push(e.data);
      };
      recorder.onstop = () => {
        if (!chunks.length) return;
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        const url = URL.createObjectURL(blob);
        clipUrlsRef.current.push(url);
        setClips((prev) => [
          {
            id: responseId,
            url,
            label: responseLabelsRef.current.get(responseId) || "Free talk",
            text: responseTextRef.current.get(responseId) || "",
          },
          ...prev,
        ]);
      };
      recorder.start();
      recorderRef.current = { recorder, responseId };
    } catch (err) {
      console.warn("[voicetest] clip recording unavailable:", err);
    }
  };

  const stopClip = (responseId = null) => {
    const current = recorderRef.current;
    if (!current) return;
    if (responseId && current.responseId !== responseId) return;
    recorderRef.current = null;
    try {
      if (current.recorder.state !== "inactive") current.recorder.stop();
    } catch {
      // Recorder already stopped.
    }
  };

  const sessionLabel = (cfg, extra = "") =>
    [
      featureLabel(cfg.feature),
      modelLabel(cfg.model),
      voiceLabel(cfg.voice, cfg.targetLang),
      `${cfg.supportLang}→${cfg.targetLang}`,
      extra,
    ]
      .filter(Boolean)
      .join(" · ");

  handleEventRef.current = (raw) => {
    let event;
    try {
      event = JSON.parse(raw?.data || "{}");
    } catch {
      return;
    }
    const cfg = connectedCfgRef.current;
    switch (event.type) {
      case "response.created": {
        const id = event.response?.id;
        const label =
          event.response?.metadata?.label ||
          (cfg ? sessionLabel(cfg, "free talk") : "Free talk");
        responseLabelsRef.current.set(id, label);
        responseTextRef.current.set(id, "");
        setStatus("speaking");
        setLog((prev) => [...prev, { id, role: "model", label, text: "" }]);
        startClip(id);
        break;
      }
      case "response.audio_transcript.delta": {
        const id = event.response_id;
        const delta = event.delta || "";
        responseTextRef.current.set(id, `${responseTextRef.current.get(id) || ""}${delta}`);
        setLog((prev) =>
          prev.map((entry) =>
            entry.id === id && entry.role === "model"
              ? { ...entry, text: entry.text + delta }
              : entry,
          ),
        );
        break;
      }
      case "response.done":
      case "response.canceled": {
        stopClip(event.response_id);
        if (bridgeRef.current) setStatus("ready");
        break;
      }
      case "conversation.item.input_audio_transcription.completed": {
        const text = String(event.transcript || "").trim();
        if (text) setLog((prev) => [...prev, { id: localId(), role: "you", text }]);
        break;
      }
      case "tool.call": {
        const calls = Array.isArray(event.functionCalls) ? event.functionCalls : [];
        setLog((prev) => [
          ...prev,
          ...calls.map((call) => ({
            id: localId(),
            role: "tool",
            text: `${call.name}(${JSON.stringify(call.args || {})})`,
          })),
        ]);
        bridgeRef.current?.sendToolResponses(
          calls.map((call) => ({
            id: call.id,
            name: call.name,
            response: {
              ok: false,
              note: "Voice test scene: app actions are disabled here. Keep talking with the learner.",
            },
          })),
        );
        break;
      }
      case "error":
        setError(event.error?.message || "Unknown error");
        break;
      case "session.closed":
        if (bridgeRef.current) setError("The Live session closed.");
        break;
      default:
        break;
    }
  };

  const teardown = async () => {
    abortRef.current?.abort();
    abortRef.current = null;
    stopClip();
    const bridge = bridgeRef.current;
    bridgeRef.current = null;
    connectedCfgRef.current = null;
    graphRef.current = null;
    try {
      await bridge?.close();
    } catch {
      // Already closed.
    }
    const ctx = audioCtxRef.current;
    audioCtxRef.current = null;
    try {
      if (ctx && ctx.state !== "closed") await ctx.close();
    } catch {
      // Already closed.
    }
  };

  const disconnect = async () => {
    await teardown();
    setConnected(null);
    setStatus("idle");
  };

  const connect = async () => {
    if (bridgeRef.current || status === "connecting") return;
    setError("");
    setStatus("connecting");
    // Create the AudioContext inside the click so autoplay rules allow it.
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    audioCtxRef.current = ctx;
    ctx.resume?.().catch?.(() => {});
    const abort = new AbortController();
    abortRef.current = abort;
    const cfg = { feature, supportLang, targetLang, model, voice };
    const { system, suffix } = buildSessionPrompts(cfg);
    const isHost = feature === "host";
    try {
      const bridge = await createGeminiLiveRealtimeBridge({
        signal: abort.signal,
        audioContext: ctx,
        inputAudioEnabled: micOn,
        allowBargeIn: isHost,
        allowAutoTurns: isHost,
        ...(isHost
          ? {
              sessionResponseLimit: 0,
              enableContextCompression: HANDS_FREE_MEMORY_WINDOW,
              realtimeInputConfig: buildThinkingPauseInputConfig(
                thinkingPauseMsForLevel(HOST_LEVEL),
              ),
              tools: [HANDS_FREE_LIVE_TOOLS],
            }
          : {}),
        minimizeThinking: true,
        initialInstructions: system,
        responseInstructionsSuffix: suffix,
        voice: normalizeGeminiLiveVoice(voice),
        inputLanguageCodes: [...new Set([supportLang, targetLang])],
        model,
        // A/B must test the picked model; never silently fall back.
        allowModelFallback: false,
        onAudioGraph: (graph) => {
          graphRef.current = graph || null;
        },
        onEvent: (event) => handleEventRef.current(event),
        onError: (message) => setError(String(message || "")),
      });
      if (abort.signal.aborted) {
        await bridge.close();
        return;
      }
      bridgeRef.current = bridge;
      const live = {
        ...cfg,
        model: bridge.connectedModel || getEffectiveGeminiLiveModel(model),
        requestedModel: model,
      };
      connectedCfgRef.current = live;
      setConnected(live);
      setStatus("ready");
    } catch (err) {
      await teardown();
      setConnected(null);
      setStatus("idle");
      if (err?.name !== "AbortError") setError(err?.message || String(err));
    }
  };

  const speak = (text, tag = "") => {
    const bridge = bridgeRef.current;
    const cfg = connectedCfgRef.current;
    const value = String(text || "").trim();
    if (!bridge || !cfg || !value) return;
    const prompt = buildTurnPrompt(value, cfg);
    setLastTurnPrompt(prompt);
    try {
      bridge.send(
        JSON.stringify({
          type: "response.create",
          response: { instructions: prompt, metadata: { label: sessionLabel(cfg, tag) } },
        }),
      );
      setStatus("thinking");
    } catch (err) {
      setError(err?.message || String(err));
    }
  };

  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    bridgeRef.current?.setInputAudioEnabled?.(next);
  };

  useEffect(() => {
    const urls = clipUrlsRef.current;
    return () => {
      void teardown();
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
    // teardown only touches refs; run once on unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groups = useMemo(() => {
    const map = new Map();
    for (const item of phrases) {
      if (!map.has(item.group)) map.set(item.group, []);
      map.get(item.group).push(item);
    }
    return [...map.entries()];
  }, [phrases]);

  const featureHelp = FEATURE_OPTIONS.find((f) => f.value === feature)?.help;
  const modelMismatch = connected && connected.requestedModel !== connected.model;

  return (
    <LightMode>
      <Box h="100vh" overflowY="auto" bg="gray.50" color="gray.800" px={{ base: 4, md: 8 }} py={6}>
        <VStack align="stretch" spacing={5} maxW="960px" mx="auto">
          <Box>
            <Heading size="lg">Voice test</Heading>
            <Text fontSize="sm" color="gray.600" mt={1}>
              The model reads one fixed line, word for word, through the prompt the app uses.
              Only the model and voice change between runs, so you can compare how naturally it switches
              between the two languages.
            </Text>
            <Button size="xs" variant="link" colorScheme="teal" mt={1}
              onClick={() => setShowHelp((v) => !v)}>
              {showHelp ? "Hide" : "What affects the result?"}
            </Button>
            <Collapse in={showHelp} animateOpacity>
              <Box mt={2} p={3} bg="white" borderWidth="1px" borderRadius="md" fontSize="sm">
                <Text><b>Model and voice:</b> what you are comparing. Like the app, the voice list follows the model: Gemini 4 Live offers the practice language&apos;s voices, 3.1 and 3.8 offer the classic voices.</Text>
                <Text mt={1}><b>Feature:</b> the voice host and the tutor use different prompts, including different code-switching rules, so test both.</Text>
                <Text mt={1}><b>Level:</b> not a setting here. In the app, the tutor speaks the support language only at Pre-A1/A1; from A2 it mostly speaks the target language. The voice host&apos;s level only changes how long it waits for you to finish talking.</Text>
                <Text mt={1}><b>Line:</b> keep the same line when comparing models. Each language pair has its own standard line.</Text>
                <Text mt={1}><b>Mic:</b> off by default so background noise can&apos;t interrupt the reply.</Text>
              </Box>
            </Collapse>
          </Box>

          {/* Setup */}
          <Box bg="white" borderWidth="1px" borderRadius="lg" p={4}>
            <Wrap spacing={4} align="flex-end">
              <Field label="Feature">
                <Select size="sm" value={feature} isDisabled={isLive}
                  onChange={(e) => setFeature(e.target.value)}>
                  {FEATURE_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Support (spoken)">
                <Select size="sm" value={supportLang} isDisabled={isLive}
                  onChange={(e) => setSupportLang(e.target.value)}>
                  {VOICE_TEST_SUPPORT_LANGS.map((code) => (
                    <option key={code} value={code}>{languageNameEnglish(code)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Target (practice)">
                <Select size="sm" value={targetLang} isDisabled={isLive}
                  onChange={(e) => {
                    setTargetLang(e.target.value);
                    setVoice(defaultVoiceFor(e.target.value, model));
                  }}>
                  {VOICE_TEST_TARGET_LANGS.map((code) => (
                    <option key={code} value={code}>{languageNameEnglish(code)}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Model">
                <Select size="sm" value={model} isDisabled={isLive}
                  onChange={(e) => {
                    setModel(e.target.value);
                    setVoice(keepOrDefaultVoice(voice, targetLang, e.target.value));
                  }}>
                  {MODEL_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Voice">
                <Select size="sm" value={voice} isDisabled={isLive}
                  onChange={(e) => setVoice(e.target.value)}>
                  {getGeminiLiveVoiceChoices(targetLang, model).map((v) => (
                    <option key={v.value} value={v.value}>
                      {v.label}{v.isDefault ? " (default)" : ""}
                    </option>
                  ))}
                </Select>
              </Field>
            </Wrap>
            <Text fontSize="xs" color="gray.500" mt={2}>{featureHelp}</Text>

            <HStack mt={4} spacing={3} wrap="wrap">
              {isLive ? (
                <Button colorScheme="red" onClick={disconnect}>Disconnect</Button>
              ) : (
                <Button colorScheme="teal" onClick={connect}
                  isLoading={status === "connecting"} loadingText="Connecting">
                  Connect
                </Button>
              )}
              {status === "connecting" && (
                <Button variant="outline" onClick={disconnect}>Cancel</Button>
              )}
              <HStack spacing={2}>
                <Switch isChecked={micOn} onChange={toggleMic} colorScheme="teal" />
                <Text fontSize="sm">Mic {micOn ? "on" : "off"}</Text>
              </HStack>
              <Badge colorScheme={
                status === "speaking" ? "purple"
                  : status === "ready" ? "green"
                    : status === "thinking" || status === "connecting" ? "yellow"
                      : "gray"
              }>
                {status}
              </Badge>
            </HStack>
            {isLive && (
              <Text mt={2} fontSize="xs" color="gray.500">
                Connected: {sessionLabel(connected)}. Disconnect to change settings.
              </Text>
            )}
            {modelMismatch && (
              <Text mt={2} fontSize="sm" color="orange.600">
                Requested {connected.requestedModel}, but connected to {connected.model}.
              </Text>
            )}
            {supportLang === targetLang && (
              <Text mt={2} fontSize="sm" color="orange.600">
                Support and target are the same language, so there is no switch to test.
              </Text>
            )}
            {error && <Text mt={2} fontSize="sm" color="red.600">{error}</Text>}
          </Box>

          {/* Test line */}
          <Box bg="white" borderWidth="1px" borderRadius="lg" p={4}>
            <Text fontSize="sm" fontWeight="semibold" mb={2}>Test line</Text>
            <Textarea size="sm" rows={3} dir="auto" value={line}
              onChange={(e) => setLine(e.target.value)} />
            <HStack mt={3} spacing={3}>
              <Button colorScheme="teal" isDisabled={!isLive || !line.trim()}
                onClick={() => speak(line, line === standardLine ? "standard line" : "custom line")}>
                Speak line
              </Button>
              <Button variant="ghost" size="sm" isDisabled={line === standardLine}
                onClick={() => setLine(standardLine)}>
                Reset to standard line
              </Button>
            </HStack>
          </Box>

          {/* Recorded replies */}
          <Box bg="white" borderWidth="1px" borderRadius="lg" p={4}>
            <HStack justify="space-between" mb={3}>
              <Text fontSize="sm" fontWeight="semibold">Recorded replies ({clips.length})</Text>
              {clips.length > 0 && (
                <Button size="xs" variant="ghost" onClick={() => setClips([])}>Clear</Button>
              )}
            </HStack>
            {clips.length === 0 ? (
              <Text fontSize="sm" color="gray.500">
                Each reply is saved here, labeled with its feature, model, voice and language pair, so you can replay them side by side.
              </Text>
            ) : (
              <VStack align="stretch" spacing={3}>
                {clips.map((clip) => (
                  <Box key={clip.id} borderWidth="1px" borderRadius="md" p={3}>
                    <Text fontSize="xs" color="gray.500">{clip.label}</Text>
                    {clip.text && <Text fontSize="sm" mt={1} dir="auto">{clip.text}</Text>}
                    <audio controls src={clip.url} style={{ width: "100%", marginTop: 8 }} />
                  </Box>
                ))}
              </VStack>
            )}
          </Box>

          {/* More lines */}
          <Box bg="white" borderWidth="1px" borderRadius="lg" p={4}>
            <Button size="xs" variant="outline" onClick={() => setShowMore((v) => !v)}>
              {showMore ? "Hide" : "Show"} more test lines (words, phrases, hard sounds)
            </Button>
            <Collapse in={showMore} animateOpacity>
              <VStack align="stretch" spacing={4} mt={3}>
                {groups.map(([group, items]) => (
                  <Box key={group}>
                    <Text fontSize="xs" textTransform="uppercase" letterSpacing="wider" color="gray.500" mb={2}>
                      {group}
                    </Text>
                    <VStack align="stretch" spacing={2}>
                      {items.map((item) => (
                        <HStack key={item.id} borderWidth="1px" borderRadius="md" px={3} py={2} spacing={3}>
                          <Box flex="1" minW={0}>
                            <Text fontSize="sm" dir="auto">{item.line}</Text>
                            {item.hint && <Text fontSize="xs" color="gray.500">{item.hint}</Text>}
                          </Box>
                          <Button size="xs" variant="ghost" onClick={() => setLine(item.line)}>Use</Button>
                          <Button size="xs" colorScheme="teal" isDisabled={!isLive}
                            onClick={() => speak(item.line, item.target)}>
                            Speak
                          </Button>
                        </HStack>
                      ))}
                    </VStack>
                  </Box>
                ))}
              </VStack>
            </Collapse>
          </Box>

          {/* Transcript (mainly useful with the mic on) */}
          {log.length > 0 && (
            <Box bg="white" borderWidth="1px" borderRadius="lg" p={4}>
              <HStack justify="space-between" mb={3}>
                <Text fontSize="sm" fontWeight="semibold">Transcript</Text>
                <Button size="xs" variant="ghost" onClick={() => setLog([])}>Clear</Button>
              </HStack>
              <VStack align="stretch" spacing={2}>
                {log.map((entry) => (
                  <Box key={`${entry.role}:${entry.id}`}>
                    <Text fontSize="xs" color={
                      entry.role === "model" ? "purple.600" : entry.role === "tool" ? "orange.600" : "teal.600"
                    }>
                      {entry.role === "model" ? entry.label : entry.role}
                    </Text>
                    <Text fontSize="sm" dir="auto">{entry.text || "…"}</Text>
                  </Box>
                ))}
              </VStack>
            </Box>
          )}

          {/* Prompt inspector */}
          <Box bg="white" borderWidth="1px" borderRadius="lg" p={4}>
            <Button size="xs" variant="outline" onClick={() => setShowPrompt((v) => !v)}>
              {showPrompt ? "Hide" : "Show"} what&apos;s sent to the model
            </Button>
            <Collapse in={showPrompt} animateOpacity>
              <VStack align="stretch" spacing={3} mt={3}>
                <Text fontSize="xs" color="gray.500">
                  System prompt ({featureLabel(feature)}){feature === "host" ? ", plus the voice host's tool list" : ""}
                </Text>
                <Code whiteSpace="pre-wrap" fontSize="xs" p={3} display="block">
                  {[prompts.system, prompts.suffix].filter(Boolean).join("\n\n")}
                </Code>
                <Text fontSize="xs" color="gray.500">Last line request</Text>
                <Code whiteSpace="pre-wrap" fontSize="xs" p={3} display="block">
                  {lastTurnPrompt || "(nothing sent yet)"}
                </Code>
              </VStack>
            </Collapse>
          </Box>
        </VStack>
      </Box>
    </LightMode>
  );
}
