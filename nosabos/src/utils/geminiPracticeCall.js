// One live voice call on Gemini, shared by Chat, the placement test and the
// help chat. It adds what every call needs on top of the bare connection:
//   - each finished turn asks for its reply, with short private notes, because
//     Gemini only reads the full instructions when a session opens;
//   - what was said is handed to the fresh session Gemini opens every few
//     replies, so it never forgets the call or greets again;
//   - "output_audio_buffer.stopped" says when the learner may speak;
//   - a misheard transcript arrives empty, and the late end of a sentence
//     arrives marked `continues`;
//   - a forgotten call ends by itself, also in a room that is never silent.
import { createGeminiLiveRealtimeBridge } from "./geminiLiveBridge.js";
import { buildRealtimeMemoryContext } from "./realtimeSessionControls.js";
import { hasUnexpectedTutorTranscriptScript } from "./tutorSpeechPolicy.js";

// A beat after the last word, so the microphone doesn't hear its tail.
const LISTEN_AFTER_REPLY_MS = 250;
// Google charges for as long as it listens. The screens hang up after a short
// silence, but a TV or a fan would hold the call open for hours. Longer than
// any one answer, because words only count once the sentence is finished.
const NO_WORDS_MS = 120000;
const REPLY_LEAD =
  "The learner has just finished speaking. Answer what they said, out loud. The notes below are private: follow them, and never read them aloud or mention them.";

/**
 * Ends a call nobody has said a word in for two minutes. Give it the type of
 * every event of the call: `const heard = watchForWords(call, hangUp)`.
 */
export function watchForWords(call, hangUp) {
  let timer = null;
  const close = call.close.bind(call);
  call.close = () => {
    clearTimeout(timer);
    return close();
  };
  const heard = (type = "") => {
    // These two only mean that the room isn't silent.
    if (/local_speech_(started|active)$/.test(type)) return;
    clearTimeout(timer);
    if (call.readyState === "open") timer = setTimeout(hangUp, NO_WORDS_MS);
  };
  heard();
  return heard;
}

export async function openGeminiCall({
  // Everything the partner must know, read when a session opens
  instructions = "",
  // What every reply must respect right now: () => string
  turnNotes = () => "",
  // The languages the learner may speak, as locales
  locales = [],
  // False while something else decides whether the partner answers
  autoReply = () => true,
  volume = 1,
  onEvent,
  connect = createGeminiLiveRealtimeBridge,
  // voice, classicVoice, realtimeInputConfig, allowBargeIn, audioElement...
  ...connection
}) {
  const inputLanguageCodes = [...new Set(locales.filter(Boolean))];
  let bridge = null;
  let base = instructions;
  let turns = [];
  let spoken = { text: "", isPartner: true };
  // Said while something else decides whether it was meant for the partner
  let undecided = "";
  let replying = false;
  let isRestOfTurn = false;
  let stoppedTimer = null;
  let heard = null;

  const tell = (data) => onEvent?.({ data: JSON.stringify(data) });
  const everything = () =>
    [base, buildRealtimeMemoryContext(turns)].filter(Boolean).join("\n\n");

  function remember(role, text, interrupted = false) {
    const said = text.trim();
    if (!said) return;
    turns = [...turns, { role, text: said, interrupted }].slice(-24);
    pass({ type: "session.update", session: { instructions: everything() } });
  }

  function clearStopped() {
    clearTimeout(stoppedTimer);
    stoppedTimer = null;
  }

  async function receive(event) {
    const data = JSON.parse(event.data);
    heard?.(data.type);
    switch (data.type) {
      case "input_audio_buffer.speech_stopped":
        isRestOfTurn = replying;
        return isRestOfTurn ? undefined : tell(data);

      case "input_audio_buffer.committed":
        if (isRestOfTurn) return undefined;
        await tell(data);
        if (autoReply()) call.send(JSON.stringify({ type: "response.create" }));
        return undefined;

      case "conversation.item.input_audio_transcription.completed": {
        const continues = isRestOfTurn;
        isRestOfTurn = false;
        let text = String(data.transcript || "").trim();
        if (text && hasUnexpectedTutorTranscriptScript(text, inputLanguageCodes)) {
          // Written in an alphabet neither language uses, so it was misheard.
          // The partner heard the voice itself and still answers.
          console.warn("[gemini-call] ignored a misheard transcript:", text);
          text = "";
        }
        if (continues && !text) return undefined;
        if (autoReply()) remember("user", text);
        else undecided = text;
        return tell({ ...data, transcript: text, ...(continues ? { continues } : {}) });
      }

      // The learner spoke over the partner, who stopped
      case "input_audio_buffer.barge_in":
        clearStopped();
        replying = false;
        spoken.interrupted = true;
        return tell(data);

      case "response.created": {
        clearStopped();
        replying = true;
        const kind = data.response?.metadata?.kind;
        // The app can speak through the call too; that isn't conversation.
        spoken = { text: "", isPartner: !kind || kind === "conversation" || kind === "pause_resume" };
        return tell(data);
      }

      case "response.audio_transcript.delta":
      case "response.text.delta":
        spoken.text += data.delta || "";
        return tell(data);

      // Sent once the reply has been heard in full, not just generated
      case "response.output_audio.done":
        clearStopped();
        stoppedTimer = setTimeout(() => {
          stoppedTimer = null;
          tell({ type: "output_audio_buffer.stopped", response_id: data.response_id });
        }, LISTEN_AFTER_REPLY_MS);
        return tell(data);

      case "response.done":
      case "response.canceled": {
        const canceled = data.type === "response.canceled";
        replying = false;
        // First, because Gemini may open its next session right after this.
        if (spoken.isPartner) {
          remember("assistant", spoken.text, canceled || Boolean(spoken.interrupted));
        }
        spoken = { text: "", isPartner: true };
        await tell(data);
        if (canceled) {
          clearStopped();
          await tell({ type: "output_audio_buffer.stopped", response_id: data.response_id });
        }
        return undefined;
      }

      case "session.closed":
        clearStopped();
        return tell(data);

      default:
        return tell(data);
    }
  }

  // The partner's own way in and out of the bridge
  function pass(payload) {
    if (bridge?.readyState === "open") sendToBridge(JSON.stringify(payload));
  }

  const call = await connect({
    ...connection,
    minimizeThinking: true,
    initialInstructions: instructions,
    inputLanguageCodes: inputLanguageCodes.length ? inputLanguageCodes : null,
    onEvent: receive,
  });
  const sendToBridge = call.send.bind(call);
  const close = call.close.bind(call);
  bridge = call;

  call.send = (raw) => {
    const payload = JSON.parse(raw);
    if (payload.type === "session.update" && typeof payload.session?.instructions === "string") {
      base = payload.session.instructions;
      payload.session.instructions = everything();
    }
    if (payload.type === "response.create") {
      replying = true;
      // Without instructions of its own, it is the partner's turn to answer.
      if (!payload.response?.instructions) remember("user", undecided);
      undecided = "";
      payload.response = {
        ...payload.response,
        instructions:
          payload.response?.instructions ||
          [REPLY_LEAD, turnNotes()].filter(Boolean).join("\n"),
        metadata: payload.response?.metadata || { kind: "conversation" },
      };
    }
    sendToBridge(JSON.stringify(payload));
  };
  call.close = () => {
    clearStopped();
    return close();
  };
  call.setOutputGain?.(volume);
  heard = watchForWords(call, () => {
    tell({ type: "session.closed" });
    void call.close();
  });
  return call;
}
