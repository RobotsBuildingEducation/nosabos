// TEMP: /voicetest — code-switching pronunciation A/B for the hands-free
// voice host. Opens a Gemini Live session with the SAME system prompt, tools,
// memory window and per-turn screen prompt shape the orchestrator uses
// (useHandsFreeVoiceStore → openLiveBridge), with a selectable model.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Code,
  Heading,
  HStack,
  Input,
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

import {
  buildThinkingPauseInputConfig,
  createGeminiLiveRealtimeBridge,
  getEffectiveGeminiLiveModel,
  thinkingPauseMsForLevel,
} from "../../utils/geminiLiveBridge";
import {
  GEMINI_LIVE_VOICE_OPTIONS,
  normalizeGeminiLiveVoice,
} from "../../utils/geminiLiveVoices";
import {
  buildAdapterStatePrompt,
  buildHandsFreeLiveTools,
  buildHandsFreeResponseInstructionsSuffix,
  buildHandsFreeSystemInstructions,
} from "../../utils/handsFreeVoice";
import {
  VOICE_TEST_SUPPORT_LANGS,
  VOICE_TEST_TARGET_LANGS,
  buildVoiceTestPhrases,
  languageNameEnglish,
} from "./voiceTestPhrases";

const MODEL_OPTIONS = [
  { value: "gemini-3.8-live", label: "Flash 3.8 Live" },
  {
    value: "gemini-3.8-live-extended-thinking",
    label: "Flash 3.8 Live · thinking low",
  },
  { value: "gemini-3.1-flash-live-preview", label: "Flash 3.1 Live (preview)" },
];

const LEVELS = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"];

// Mirrors HANDS_FREE_MEMORY_WINDOW in useHandsFreeVoiceStore.js.
const HANDS_FREE_MEMORY_WINDOW = {
  conversationTriggerTokens: 3000,
  conversationTargetTokens: 1000,
};

const HANDS_FREE_LIVE_TOOLS = buildHandsFreeLiveTools(Schema);

const EXACT_HOSTING_STYLE =
  "Read the `line` from the item data aloud to the learner exactly as written — word for word, adding nothing before or after it — then stop and wait.";
const TEACH_HOSTING_STYLE =
  "Teach this item: tell the learner what it means, model the target-language pronunciation, and invite them to repeat it aloud. Keep it to 1-2 short sentences.";

function modelLabel(value) {
  return MODEL_OPTIONS.find((m) => m.value === value)?.label || value;
}

function voiceLabel(value) {
  return (
    GEMINI_LIVE_VOICE_OPTIONS.find((v) => v.value === value)?.label || value
  );
}

function buildSessionPrompts(cfg) {
  return {
    system: buildHandsFreeSystemInstructions({
      targetLang: cfg.targetLang,
      supportLang: cfg.supportLang,
      cefrLevel: cfg.level,
      persona: cfg.persona,
      courses: [],
    }),
    suffix: buildHandsFreeResponseInstructionsSuffix({
      targetLang: cfg.targetLang,
      supportLang: cfg.supportLang,
    }),
  };
}

function buildTurnPrompt(item, mode, cfg) {
  const adapter =
    mode === "exact"
      ? {
          id: "voice-test",
          courseKind: "voice_test",
          hostingStyle: EXACT_HOSTING_STYLE,
          snapshot: { line: item.line },
          allowedTools: [],
        }
      : {
          id: "vocabulary-intro",
          courseKind: "lesson",
          hostingStyle: TEACH_HOSTING_STYLE,
          snapshot: {
            targetText: item.target,
            meaning: item.gloss || undefined,
            cefrLevel: cfg.level,
          },
          allowedTools: [],
        };
  return buildAdapterStatePrompt(adapter, {
    reason: "item_changed",
    targetLang: cfg.targetLang,
    supportLang: cfg.supportLang,
  });
}

let nextLocalId = 1;
const localId = () => `vt_${nextLocalId++}`;

export default function VoiceTestPage() {
  const [supportLang, setSupportLang] = useState("en");
  const [targetLang, setTargetLang] = useState("es");
  const [model, setModel] = useState(MODEL_OPTIONS[0].value);
  const [voice, setVoice] = useState(GEMINI_LIVE_VOICE_OPTIONS[0].value);
  const [level, setLevel] = useState("A1");
  const [persona, setPersona] = useState("");
  const [mode, setMode] = useState("exact");
  const [micOn, setMicOn] = useState(true);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(null);
  const [log, setLog] = useState([]);
  const [clips, setClips] = useState([]);
  const [customLine, setCustomLine] = useState("");
  const [lastTurnPrompt, setLastTurnPrompt] = useState("");
  const [showPrompt, setShowPrompt] = useState(false);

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
  const phrases = useMemo(
    () => buildVoiceTestPhrases(supportLang, targetLang),
    [supportLang, targetLang],
  );
  const prompts = useMemo(
    () => buildSessionPrompts({ supportLang, targetLang, level, persona }),
    [supportLang, targetLang, level, persona],
  );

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
          (cfg
            ? `${modelLabel(cfg.model)} · ${voiceLabel(cfg.voice)} · ${cfg.supportLang}→${cfg.targetLang} · free talk`
            : "Free talk");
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
        responseTextRef.current.set(
          id,
          `${responseTextRef.current.get(id) || ""}${delta}`,
        );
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
        if (bridgeRef.current) setStatus("listening");
        break;
      }
      case "conversation.item.input_audio_transcription.completed": {
        const text = String(event.transcript || "").trim();
        if (text) {
          setLog((prev) => [...prev, { id: localId(), role: "you", text }]);
        }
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
      case "error": {
        setError(event.error?.message || "Unknown error");
        break;
      }
      case "session.closed": {
        if (bridgeRef.current) setError("The Live session closed.");
        break;
      }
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
    const cfg = { supportLang, targetLang, model, voice, level, persona };
    const { system, suffix } = buildSessionPrompts(cfg);
    try {
      const bridge = await createGeminiLiveRealtimeBridge({
        signal: abort.signal,
        audioContext: ctx,
        inputAudioEnabled: micOn,
        allowBargeIn: true,
        allowAutoTurns: true,
        sessionResponseLimit: 0,
        minimizeThinking: true,
        enableContextCompression: HANDS_FREE_MEMORY_WINDOW,
        initialInstructions: system,
        responseInstructionsSuffix: suffix,
        voice: normalizeGeminiLiveVoice(voice),
        inputLanguageCodes: [...new Set([supportLang, targetLang])],
        realtimeInputConfig: buildThinkingPauseInputConfig(
          thinkingPauseMsForLevel(level),
        ),
        tools: [HANDS_FREE_LIVE_TOOLS],
        model,
        // A/B must test the picked model; never silently fall back to 3.8.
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
      setStatus("listening");
    } catch (err) {
      await teardown();
      setConnected(null);
      setStatus("idle");
      if (err?.name !== "AbortError") {
        setError(err?.message || String(err));
      }
    }
  };

  const speak = (item) => {
    const bridge = bridgeRef.current;
    const cfg = connectedCfgRef.current;
    if (!bridge || !cfg) return;
    const prompt = buildTurnPrompt(item, mode, cfg);
    const label = `${modelLabel(cfg.model)} · ${voiceLabel(cfg.voice)} · ${cfg.supportLang}→${cfg.targetLang} · ${mode} · ${item.target}`;
    setLastTurnPrompt(prompt);
    try {
      bridge.send(
        JSON.stringify({
          type: "response.create",
          response: { instructions: prompt, metadata: { label } },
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

  const modelMismatch =
    connected && connected.requestedModel !== connected.model;

  return (
    <LightMode>
      <Box
        h="100vh"
        overflowY="auto"
        bg="gray.50"
        color="gray.800"
        px={{ base: 4, md: 8 }}
        py={6}
      >
        <VStack align="stretch" spacing={5} maxW="1100px" mx="auto">
          <HStack justify="space-between" align="baseline" wrap="wrap">
            <Heading size="lg">Voice test</Heading>
            <Text fontSize="sm" color="gray.500">
              Temporary · hands-free host prompt · code-switching A/B
            </Text>
          </HStack>

          {/* Session config */}
          <Box bg="white" borderWidth="1px" borderRadius="lg" p={4}>
            <Wrap spacing={4} align="flex-end">
              <WrapItem flexDir="column">
                <Text fontSize="xs" color="gray.500" mb={1}>Support (spoken)</Text>
                <Select size="sm" value={supportLang} isDisabled={isLive}
                  onChange={(e) => setSupportLang(e.target.value)}>
                  {VOICE_TEST_SUPPORT_LANGS.map((code) => (
                    <option key={code} value={code}>
                      {languageNameEnglish(code)} ({code})
                    </option>
                  ))}
                </Select>
              </WrapItem>
              <WrapItem flexDir="column">
                <Text fontSize="xs" color="gray.500" mb={1}>Target (practice)</Text>
                <Select size="sm" value={targetLang} isDisabled={isLive}
                  onChange={(e) => setTargetLang(e.target.value)}>
                  {VOICE_TEST_TARGET_LANGS.map((code) => (
                    <option key={code} value={code}>
                      {languageNameEnglish(code)} ({code})
                    </option>
                  ))}
                </Select>
              </WrapItem>
              <WrapItem flexDir="column">
                <Text fontSize="xs" color="gray.500" mb={1}>Model</Text>
                <Select size="sm" value={model} isDisabled={isLive}
                  onChange={(e) => setModel(e.target.value)}>
                  {MODEL_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </Select>
              </WrapItem>
              <WrapItem flexDir="column">
                <Text fontSize="xs" color="gray.500" mb={1}>Voice</Text>
                <Select size="sm" value={voice} isDisabled={isLive}
                  onChange={(e) => setVoice(e.target.value)}>
                  {GEMINI_LIVE_VOICE_OPTIONS.map((v) => (
                    <option key={v.value} value={v.value}>
                      {v.label} ({v.value})
                    </option>
                  ))}
                </Select>
              </WrapItem>
              <WrapItem flexDir="column">
                <Text fontSize="xs" color="gray.500" mb={1}>Level</Text>
                <Select size="sm" value={level} isDisabled={isLive}
                  onChange={(e) => setLevel(e.target.value)}>
                  {LEVELS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </Select>
              </WrapItem>
              <WrapItem flexDir="column" flex="1" minW="200px">
                <Text fontSize="xs" color="gray.500" mb={1}>Persona (optional)</Text>
                <Input size="sm" value={persona} isDisabled={isLive}
                  placeholder="Same text as the tutor personality setting"
                  onChange={(e) => setPersona(e.target.value)} />
              </WrapItem>
            </Wrap>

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
                  : status === "listening" ? "green"
                    : status === "thinking" || status === "connecting" ? "yellow"
                      : "gray"
              }>
                {status}
              </Badge>
              {connected && (
                <Text fontSize="sm" color="gray.600">
                  {modelLabel(connected.model)} · {voiceLabel(connected.voice)} ·{" "}
                  {connected.supportLang}→{connected.targetLang} · {connected.level}
                </Text>
              )}
            </HStack>
            {isLive && (
              <Text mt={2} fontSize="xs" color="gray.500">
                Settings are fixed for a Live session. Disconnect to change them.
              </Text>
            )}
            {modelMismatch && (
              <Text mt={2} fontSize="sm" color="orange.600">
                Requested {connected.requestedModel}, but the backend resolved{" "}
                {connected.model}.
              </Text>
            )}
            {supportLang === targetLang && (
              <Text mt={2} fontSize="sm" color="orange.600">
                Support and target are the same language, so there is no switch to test.
              </Text>
            )}
            {error && (
              <Text mt={2} fontSize="sm" color="red.600">{error}</Text>
            )}
          </Box>

          {/* Prompt mode + custom line */}
          <Box bg="white" borderWidth="1px" borderRadius="lg" p={4}>
            <HStack spacing={2} mb={3} wrap="wrap">
              <Text fontSize="sm" fontWeight="semibold">Turn style:</Text>
              <Button size="xs" variant={mode === "exact" ? "solid" : "outline"}
                colorScheme="teal" onClick={() => setMode("exact")}>
                Say the line exactly
              </Button>
              <Button size="xs" variant={mode === "host" ? "solid" : "outline"}
                colorScheme="teal" onClick={() => setMode("host")}>
                Teach it naturally
              </Button>
              <Text fontSize="xs" color="gray.500">
                {mode === "exact"
                  ? "Reads each line word for word (fixed A/B)."
                  : "Host words it itself from the item (real-use feel)."}
              </Text>
            </HStack>
            <Text fontSize="xs" color="gray.500" mb={1}>
              Custom line (type anything, or Edit a phrase below)
            </Text>
            <HStack align="flex-start">
              <Textarea size="sm" rows={2} dir="auto" value={customLine}
                onChange={(e) => setCustomLine(e.target.value)}
                placeholder="e.g. The word for dog is perro. Try saying perro." />
              <Button size="sm" colorScheme="teal" isDisabled={!isLive || !customLine.trim()}
                onClick={() => speak({
                  id: "custom",
                  line: customLine.trim(),
                  target: customLine.trim(),
                  gloss: "",
                })}>
                Speak
              </Button>
            </HStack>
          </Box>

          {/* Phrase list */}
          <Box bg="white" borderWidth="1px" borderRadius="lg" p={4}>
            <Text fontSize="sm" fontWeight="semibold" mb={3}>
              {languageNameEnglish(supportLang)} → {languageNameEnglish(targetLang)} phrases
            </Text>
            <VStack align="stretch" spacing={4}>
              {groups.map(([group, items]) => (
                <Box key={group}>
                  <Text fontSize="xs" textTransform="uppercase" letterSpacing="wider"
                    color="gray.500" mb={2}>
                    {group}
                  </Text>
                  <VStack align="stretch" spacing={2}>
                    {items.map((item) => (
                      <HStack key={item.id} borderWidth="1px" borderRadius="md"
                        px={3} py={2} spacing={3} align="center">
                        <Box flex="1" minW={0}>
                          <Text fontSize="sm" dir="auto">{item.line}</Text>
                          <HStack spacing={2} mt={1}>
                            <Badge colorScheme="purple" variant="subtle" dir="auto">
                              {item.target}
                            </Badge>
                            {item.hint && (
                              <Text fontSize="xs" color="gray.500">{item.hint}</Text>
                            )}
                          </HStack>
                        </Box>
                        <Button size="xs" variant="ghost"
                          onClick={() => setCustomLine(item.line)}>
                          Edit
                        </Button>
                        <Button size="xs" colorScheme="teal" isDisabled={!isLive}
                          onClick={() => speak(item)}>
                          Speak
                        </Button>
                      </HStack>
                    ))}
                  </VStack>
                </Box>
              ))}
            </VStack>
          </Box>

          {/* Clips for A/B replay */}
          <Box bg="white" borderWidth="1px" borderRadius="lg" p={4}>
            <HStack justify="space-between" mb={3}>
              <Text fontSize="sm" fontWeight="semibold">
                Recorded replies ({clips.length})
              </Text>
              {clips.length > 0 && (
                <Button size="xs" variant="ghost" onClick={() => setClips([])}>
                  Clear
                </Button>
              )}
            </HStack>
            {clips.length === 0 ? (
              <Text fontSize="sm" color="gray.500">
                Each spoken reply is recorded here so you can replay models and voices side by side.
              </Text>
            ) : (
              <VStack align="stretch" spacing={3}>
                {clips.map((clip) => (
                  <Box key={clip.id} borderWidth="1px" borderRadius="md" p={3}>
                    <Text fontSize="xs" color="gray.500">{clip.label}</Text>
                    {clip.text && (
                      <Text fontSize="sm" mt={1} dir="auto">{clip.text}</Text>
                    )}
                    <audio controls src={clip.url} style={{ width: "100%", marginTop: 8 }} />
                  </Box>
                ))}
              </VStack>
            )}
          </Box>

          {/* Live transcript */}
          <Box bg="white" borderWidth="1px" borderRadius="lg" p={4}>
            <HStack justify="space-between" mb={3}>
              <Text fontSize="sm" fontWeight="semibold">Transcript</Text>
              {log.length > 0 && (
                <Button size="xs" variant="ghost" onClick={() => setLog([])}>Clear</Button>
              )}
            </HStack>
            {log.length === 0 ? (
              <Text fontSize="sm" color="gray.500">
                Model speech (output transcription), your speech and any tool calls show here.
              </Text>
            ) : (
              <VStack align="stretch" spacing={2}>
                {log.map((entry) => (
                  <Box key={`${entry.role}:${entry.id}`}>
                    <Text fontSize="xs" color={
                      entry.role === "model" ? "purple.600"
                        : entry.role === "tool" ? "orange.600" : "teal.600"
                    }>
                      {entry.role === "model" ? entry.label : entry.role}
                    </Text>
                    <Text fontSize="sm" dir="auto">{entry.text || "…"}</Text>
                  </Box>
                ))}
              </VStack>
            )}
          </Box>

          {/* Prompt inspector */}
          <Box bg="white" borderWidth="1px" borderRadius="lg" p={4}>
            <Button size="xs" variant="outline" onClick={() => setShowPrompt((v) => !v)}>
              {showPrompt ? "Hide" : "Show"} prompts sent to the model
            </Button>
            {showPrompt && (
              <VStack align="stretch" spacing={3} mt={3}>
                <Text fontSize="xs" color="gray.500">
                  System instruction (buildHandsFreeSystemInstructions + response suffix),
                  plus the orchestrator&apos;s tool declarations.
                </Text>
                <Code whiteSpace="pre-wrap" fontSize="xs" p={3} display="block">
                  {`${prompts.system}\n\n${prompts.suffix}`}
                </Code>
                <Text fontSize="xs" color="gray.500">
                  Last turn prompt (buildAdapterStatePrompt)
                </Text>
                <Code whiteSpace="pre-wrap" fontSize="xs" p={3} display="block">
                  {lastTurnPrompt || "(nothing sent yet)"}
                </Code>
              </VStack>
            )}
          </Box>
        </VStack>
      </Box>
    </LightMode>
  );
}
