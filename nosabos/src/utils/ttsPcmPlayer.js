// Plays speech that is still arriving as raw samples, with the pause and
// resume a media element gives a finished file.

const LEAD_SECONDS = 0.05;
// A media element reports a pause slightly after it goes quiet, so resuming
// picks up a moment earlier than where playback stopped.
const REWIND_SECONDS = 0.15;
// The element playing the stream runs slightly behind the audio clock.
const TAIL_MS = 300;

/**
 * @param {AudioContext} context
 * @param {AudioNode} destination - where the speech is played into
 * @param {number} sampleRate - rate of the samples given to push()
 */
export function createPcmPlayer({ context, destination, sampleRate }) {
  const chunks = []; // { samples, start }, in order; start = first sample's position
  const scheduled = new Set(); // { source, start, length, startTime }
  let length = 0;
  let playedUntil = 0; // context time when everything scheduled has played
  let paused = false;
  let stopped = false;
  let ended = false;
  let drainTimer = null;
  let resolveDrained;
  const drained = new Promise((resolve) => {
    resolveDrained = resolve;
  });

  const schedule = ({ samples, start }, from = 0) => {
    const buffer = context.createBuffer(1, samples.length - from, sampleRate);
    buffer.getChannelData(0).set(from ? samples.subarray(from) : samples);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(destination);
    const startTime = Math.max(context.currentTime + LEAD_SECONDS, playedUntil);
    const entry = { source, start: start + from, length: samples.length - from, startTime };
    scheduled.add(entry);
    source.onended = () => scheduled.delete(entry);
    source.start(startTime);
    playedUntil = startTime + entry.length / sampleRate;
  };

  const silence = () => {
    clearTimeout(drainTimer);
    for (const { source } of scheduled) {
      source.onended = null;
      try {
        source.stop();
        source.disconnect();
      } catch {
        // Already ended.
      }
    }
    scheduled.clear();
  };

  // The audio clock stops while the browser holds audio back (a phone call, a
  // blocked context), so look again instead of trusting one long timer.
  const watchDrain = () => {
    clearTimeout(drainTimer);
    if (!ended || paused || stopped) return;
    const remainingMs = (playedUntil - context.currentTime) * 1000;
    if (remainingMs <= 0) {
      drainTimer = setTimeout(resolveDrained, TAIL_MS);
      return;
    }
    drainTimer = setTimeout(watchDrain, Math.max(20, remainingMs));
  };

  // Where playback is, in samples. Everything received has played when
  // nothing is left scheduled.
  const position = () => {
    let at = length;
    for (const entry of scheduled) {
      const elapsed = Math.max(0, context.currentTime - entry.startTime) * sampleRate;
      if (elapsed < entry.length) at = Math.min(at, entry.start + Math.floor(elapsed));
    }
    return at;
  };

  let resumeAt = 0;

  return {
    drained,
    push(samples) {
      if (stopped || ended || !samples.length) return;
      const chunk = { samples, start: length };
      chunks.push(chunk);
      length += samples.length;
      if (!paused) schedule(chunk);
    },
    // No more speech is coming; `drained` resolves once it has all played.
    end() {
      ended = true;
      watchDrain();
    },
    pause() {
      if (paused || stopped) return;
      paused = true;
      resumeAt = Math.max(0, position() - Math.round(REWIND_SECONDS * sampleRate));
      silence();
    },
    resume() {
      if (!paused || stopped) return;
      paused = false;
      playedUntil = 0;
      for (const chunk of chunks) {
        const from = Math.max(0, resumeAt - chunk.start);
        if (from < chunk.samples.length) schedule(chunk, from);
      }
      watchDrain();
    },
    // Forgets everything received so far, for a line that starts over.
    clear() {
      silence();
      chunks.length = 0;
      length = 0;
      resumeAt = 0;
      playedUntil = 0;
    },
    stop() {
      stopped = true;
      silence();
    },
    // Everything received, as one recording.
    recording() {
      const samples = new Float32Array(length);
      for (const chunk of chunks) samples.set(chunk.samples, chunk.start);
      return samples;
    },
  };
}
