// Records the samples the voice pickers play (src/utils/voiceSamples.js), one
// per voice, and writes down what Gemini hears in each so a wrong take shows.
// It must not import voiceSamples.js: a new file there reloads the page.
import { connectGeminiLiveNarration } from "/src/utils/geminiLiveBridge.js";
import { PRACTICE_LANGUAGE_VOICES } from "/src/utils/geminiLiveVoices.js";
import { VOICE_SAMPLE_LINES } from "/src/utils/voiceSampleLines.js";
import { prepareTTSRecording } from "/src/utils/ttsCacheAudio.js";
import { TTS_LANG_TAG } from "/src/utils/tts.js";
import { transcribeAnswer } from "/src/utils/spokenAnswer.js";
import { speechAnswerModel } from "/src/firebaseResources/firebaseResources.js";

const RATE = 24000;
const SAVER = "http://localhost:4599/";
const recorded = new Set(
  await fetch(SAVER).then((list) => list.json(), () => {
    document.getElementById("missing").textContent = "Start scripts/saveVoiceSamples.mjs, then reload";
    document.getElementById("missing").disabled = true;
    // Without it the page can still play what is there.
    return Object.values(PRACTICE_LANGUAGE_VOICES).flat().map(({ value }) => value);
  }),
);
const LANGUAGE_NAMES = new Intl.DisplayNames(["en"], { type: "language" });
const samples = Object.entries(PRACTICE_LANGUAGE_VOICES).flatMap(([lang, voices]) =>
  voices.map(({ value, label }) => ({ lang, voice: value, label, text: VOICE_SAMPLE_LINES[lang] })),
);
window.__samples = samples;

window.heardIn = async (blob, lang, hint) => {
  const context = new OfflineAudioContext(1, 16000 * 20, 16000);
  const audio = await context.decodeAudioData(await blob.arrayBuffer());
  const pcm = Int16Array.from(audio.getChannelData(0), (sample) => sample * 32767);
  return transcribeAnswer({ model: speechAnswerModel, chunks: [pcm.buffer], language: LANGUAGE_NAMES.of(lang), hint });
};

window.recordSample = async (sample) => {
  const { lang, voice, text } = sample;
  const speak = await connectGeminiLiveNarration({ voice }).then((line) => {
    if (line.voice !== voice) throw new Error(`Connected as ${line.voice}`);
    return line.speak;
  });
  const chunks = [];
  const { complete } = await speak({
    text: `Use a friendly, encouraging tutor style. Speak in ${TTS_LANG_TAG[lang]}. Say only this short voice preview, without adding extra words: ${text}`,
    onAudio: (chunk) => chunks.push(chunk),
    onTranscript: (words) => { sample.said = (sample.said || "") + words; },
  });
  if (!complete) throw new Error("Cut short");
  const speech = new Float32Array(chunks.reduce((total, chunk) => total + chunk.length, 0));
  let at = 0;
  for (const chunk of chunks) {
    speech.set(chunk, at);
    at += chunk.length;
  }
  const wav = prepareTTSRecording(speech, RATE, text);
  if (!wav) throw new Error("Silent, too short or too long");
  sample.seconds = (wav.size - 44) / 2 / RATE;
  sample.heard = await window.heardIn(wav, lang);
  const saved = await fetch(SAVER + voice, { method: "PUT", body: wav });
  if (!saved.ok) throw new Error(await saved.text());
  recorded.add(voice);
  return sample;
};

function render() {
  document.getElementById("rows").replaceChildren(
    ...samples.map((sample) => {
      const row = document.createElement("tr");
      const button = document.createElement("button");
      button.textContent = "Record";
      button.onclick = () => run([sample]);
      const player = recorded.has(sample.voice)
        ? Object.assign(new Audio(`/src/assets/voiceSamples/${sample.voice}.m4a?${Date.now()}`), { controls: true })
        : "None yet";
      for (const content of [`${sample.lang} ${sample.label}`, sample.text, sample.error || sample.heard || "", player, button]) {
        const cell = document.createElement("td");
        cell.append(content);
        row.append(cell);
      }
      return row;
    }),
  );
}

async function run(list) {
  for (const sample of list) {
    sample.error = "";
    try {
      await window.recordSample(sample);
    } catch (error) {
      sample.error = String(error?.message || error);
    }
    render();
  }
}

document.getElementById("missing").onclick = () => run(samples.filter(({ voice }) => !recorded.has(voice)));
render();
