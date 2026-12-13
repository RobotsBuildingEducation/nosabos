// Gemini Live can't end a word on Nahuatl's tl (t͡ɬ): at the end of a word
// it says a t and a voiced l. Before a vowel it says it well, so a line like
// "omitl" is recorded as "omitla", and the final vowel is cut off here: the
// recording ends on the airy hiss of the tl, the way the word should.
//
// Works on mono samples, any sample rate. Speech is read in short frames:
// a vowel is periodic (the voice buzzes); the tl's hiss is noise, crossing
// zero far more often.

const FRAME_SECONDS = 0.02;
const HOP_SECONDS = 0.005;
const MIN_PITCH_HZ = 70;
const MAX_PITCH_HZ = 400;
const QUIET = 0.03; // of the loudest frame: below this is silence
// The hiss: noisy (many zero crossings), not buzzing, and not silence.
const HISS_CROSSINGS = 0.18;
const HISS_PERIODICITY = 0.5;
const MIN_HISS_SECONDS = 0.02;
// The vowel after it buzzes clearly from its start.
const VOWEL_PERIODICITY = 0.75;
const VOWEL_LEVEL = 0.1;
const VOWEL_CHECK_SECONDS = 0.04;
const VOWEL_GAP_SECONDS = 0.025;
// How long the "a" may run on (it trails off breathy) after the hiss.
const MAX_TAIL_SECONDS = 1.2;
// The hiss before a vowel is short; at the end of a word it trails off.
const HISS_TAIL_SECONDS = 0.11;
const FADE_SECONDS = 0.012;

function frameStats(samples, start, length, minLag, maxLag) {
  let energy = 0;
  let crossings = 0;
  for (let i = start; i < start + length; i++) {
    energy += samples[i] * samples[i];
    if (i > start && (samples[i] >= 0) !== (samples[i - 1] >= 0)) crossings++;
  }
  const rms = Math.sqrt(energy / length);
  const zcr = crossings / length;
  if (!energy) return { rms, zcr, periodicity: 0 };
  let best = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let cross = 0;
    let a = 0;
    let b = 0;
    for (let i = start; i < start + length - lag; i++) {
      cross += samples[i] * samples[i + lag];
      a += samples[i] * samples[i];
      b += samples[i + lag] * samples[i + lag];
    }
    const score = a && b ? cross / Math.sqrt(a * b) : 0;
    if (score > best) best = score;
  }
  return { rms, zcr, periodicity: best };
}

// Each frame's loudness, noisiness and how voiced it is.
export function analyseSpeech(samples, sampleRate) {
  const length = Math.round(FRAME_SECONDS * sampleRate);
  const hop = Math.round(HOP_SECONDS * sampleRate);
  const minLag = Math.floor(sampleRate / MAX_PITCH_HZ);
  const maxLag = Math.min(length - 1, Math.ceil(sampleRate / MIN_PITCH_HZ));
  const frames = [];
  for (let start = 0; start + length <= samples.length; start += hop) {
    frames.push({ start, ...frameStats(samples, start, length, minLag, maxLag) });
  }
  return { frames, hop, length };
}

/**
 * Where the final vowel starts, and the tl hiss before it, as sample
 * indexes: { cut, hissStart }. The hiss is the last stretch of noise in the
 * recording, and a clearly voiced vowel must follow it; whatever comes after
 * (the vowel trailing off, a breath) is cut away. null when there's no such
 * hiss and vowel.
 */
export function findFinalVowel(samples, sampleRate) {
  const { frames, hop } = analyseSpeech(samples, sampleRate);
  if (!frames.length) return null;
  const loudest = Math.max(...frames.map((frame) => frame.rms));
  if (!loudest) return null;
  const quiet = loudest * QUIET;
  const seconds = (count) => (count * hop) / sampleRate;
  const isHiss = (frame) => frame.rms > quiet && frame.zcr >= HISS_CROSSINGS && frame.periodicity < HISS_PERIODICITY;
  const isVowel = (frame) => frame.rms > loudest * VOWEL_LEVEL && frame.periodicity >= VOWEL_PERIODICITY;

  let last = frames.length - 1;
  while (last >= 0 && frames[last].rms <= quiet) last--;
  if (last < 0) return null;

  // Back from the end to the last run of hiss with a vowel right after it,
  // buzzing for a little while. (A breath at the very end is passed over.)
  const vowelAfter = (hissEnd) => {
    let vowel = hissEnd + 1;
    while (vowel <= last && !isVowel(frames[vowel]) && seconds(vowel - hissEnd) <= VOWEL_GAP_SECONDS) vowel++;
    if (vowel > last || !isVowel(frames[vowel])) return -1;
    // Mostly buzzing over its first moments (a frame can wobble).
    const span = frames.slice(vowel, vowel + Math.round((VOWEL_CHECK_SECONDS * sampleRate) / hop));
    const buzzing = span.filter(isVowel).length;
    return seconds(span.length) >= VOWEL_CHECK_SECONDS * 0.75 && buzzing >= span.length * 0.6 ? vowel : -1;
  };
  let hissEnd = last;
  while (hissEnd >= 0 && seconds(last - hissEnd) <= MAX_TAIL_SECONDS) {
    if (!isHiss(frames[hissEnd])) {
      hissEnd--;
      continue;
    }
    let hissStart = hissEnd;
    while (hissStart > 0 && isHiss(frames[hissStart - 1])) hissStart--;
    const vowel = seconds(hissEnd - hissStart + 1) >= MIN_HISS_SECONDS ? vowelAfter(hissEnd) : -1;
    if (vowel >= 0) {
      // Frames overlap: the voice begins inside the first voiced frame, so
      // the cut sits one hop in, past the last frame that was all hiss.
      return { cut: frames[vowel].start + hop, hissStart: frames[hissStart].start };
    }
    hissEnd = hissStart - 1;
  }
  return null;
}

/**
 * The recording without its final vowel, ending on the tl's hiss: the hiss
 * is drawn out a little and fades away. null if there's no vowel to cut.
 */
export function trimFinalVowel(samples, sampleRate) {
  const found = findFinalVowel(samples, sampleRate);
  if (!found) return null;
  const { cut, hissStart } = found;
  const hiss = samples.subarray(hissStart, cut);
  // The tail loops the end of the hiss, past the t's burst at its start.
  const loop = hiss.subarray(Math.floor(hiss.length * 0.4));
  const fade = Math.round(FADE_SECONDS * sampleRate);
  const tailLength = Math.max(0, Math.round(HISS_TAIL_SECONDS * sampleRate) - hiss.length);
  const out = new Float32Array(cut + tailLength + fade);
  out.set(samples.subarray(0, cut));
  // The tail plays the hiss back and forth from the cut (backwards first, so
  // it carries on from the last sample without a seam), dying away so the
  // word ends on a breath of air.
  const span = Math.max(1, loop.length - 1);
  const total = tailLength + fade;
  for (let i = 0; i < total; i++) {
    const turn = Math.floor(i / span);
    const at = i % span;
    const source = loop[turn % 2 ? at : span - at] ?? 0;
    out[cut + i] = source * Math.pow(1 - i / total, 1.6);
  }
  return out;
}

// Han characters and kana carry a syllable or more each; any other
// character is about one sound.
const DENSE_SCRIPT = /[぀-ヿ㐀-鿿]/u;
const TAKE_BASE_SECONDS = 2.5;
const TAKE_SECONDS_PER_SOUND = 0.12;

/**
 * Whether a recorded take runs far longer than its line could: the voice
 * read its instructions aloud before the line (one take of a 26-character
 * greeting ran 8.6 s; good takes of it ran 3.0 to 3.3 s). Good takes of
 * every saved line sit well under 2.5 s + 0.12 s per sound.
 */
export function takeIsTooLong(seconds, text) {
  let sounds = 0;
  for (const char of String(text)) sounds += DENSE_SCRIPT.test(char) ? 1.8 : 1;
  return seconds > TAKE_BASE_SECONDS + TAKE_SECONDS_PER_SOUND * sounds;
}
