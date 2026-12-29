// The recorded samples the voice pickers play: one per practice-language voice,
// shipped with the app, so nothing is generated when someone picks a voice.
const SAMPLE_URLS = Object.fromEntries(
  Object.entries(
    import.meta.glob("../assets/voiceSamples/*.m4a", {
      eager: true,
      import: "default",
      query: "?url",
    }),
  ).map(([path, url]) => [path.split("/").pop().replace(".m4a", ""), url]),
);
const loaded = new Map();

// "" for a voice without a recording.
export const voiceSampleUrl = (voice) => SAMPLE_URLS[voice] || "";

// Downloads samples ahead of the tap. One that fails plays from its address.
export function loadVoiceSamples(voices) {
  for (const voice of voices) {
    const url = voiceSampleUrl(voice);
    if (!url || loaded.has(voice)) continue;
    loaded.set(voice, "");
    void fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`Sample ${response.status}`);
        return response.blob();
      })
      .then((blob) => loaded.set(voice, URL.createObjectURL(blob)))
      .catch(() => loaded.delete(voice));
  }
}

// An audio element ready to play, or null for a voice without a recording.
export function createVoiceSample(voice) {
  const url = loaded.get(voice) || voiceSampleUrl(voice);
  return url ? new Audio(url) : null;
}
