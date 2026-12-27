// One cancellable queue owns all audio for an episode, including excerpt replays.
// With preloadPlayer (a getPlayer whose player stays silent until played), the
// next spoken line loads while the current one plays: one line ahead, no more.
export function createStoryAudio({ getPlayer, preloadPlayer = null, onState, onError, onPlayer = () => {}, setupTimeoutMs = 30000, playbackTimeoutMs = 90000 }) {
  let version = 0;
  let player = null;
  let cancelWait = null;
  let detachEvents = null;
  let resetPlaybackTimeout = null;
  let paused = false;
  let finishSpeech = null;
  let upcoming = null; // { turn, player: Promise, broken }

  const dispose = (value) => {
    value.ready?.catch?.(() => {});
    value.audio.pause();
    value.cleanup?.();
  };
  const loadAhead = (turn) => {
    if (!preloadPlayer || !turn || upcoming) return;
    const next = { turn, broken: false, player: Promise.resolve().then(() => preloadPlayer(turn)) };
    upcoming = next;
    next.player.then((value) => {
      const broke = () => { next.broken = true; };
      value.ready?.catch?.(broke);
      value.completion?.then(({ status }) => { if (status !== "ended") broke(); }, broke);
    }, () => { next.broken = true; });
  };
  const dropUpcoming = () => {
    const next = upcoming;
    upcoming = null;
    if (!next) return;
    next.player.then(dispose, () => {});
  };
  // The line loaded ahead if it's this one and still good, else a new player.
  const playerFor = async (turn, token) => {
    const next = upcoming;
    if (next?.turn !== turn) { dropUpcoming(); return getPlayer(turn); }
    upcoming = null;
    try {
      const value = await next.player;
      await value.ready;
      if (!next.broken) return value;
      dispose(value);
    } catch { /* Loading ahead is only a head start. */ }
    if (token !== version) throw new Error("Radio audio was stopped");
    return getPlayer(turn);
  };
  const stop = () => {
    version++;
    dropUpcoming();
    paused = false;
    cancelWait?.();
    cancelWait = null;
    finishSpeech = null;
    detachEvents?.();
    detachEvents = null;
    if (player) dispose(player);
    player = null;
    onPlayer(null);
  };

  return {
    stop,
    completeSpeech() {
      const wasWaiting = Boolean(finishSpeech);
      finishSpeech?.();
      finishSpeech = null;
      return wasWaiting;
    },
    pause() {
      if (!player) return;
      paused = true;
      player.audio.pause();
      resetPlaybackTimeout?.();
      onState("paused");
    },
    async resume() {
      if (!player || !paused) return;
      const token = version;
      const currentPlayer = player;
      paused = false;
      resetPlaybackTimeout?.();
      try {
        const playAttempt = Promise.resolve(currentPlayer.audio.play());
        void playAttempt.catch((error) => {
          if (token === version && player === currentPlayer) { stop(); onState("idle"); onError(error); }
        });
        await Promise.race([playAttempt, currentPlayer.playbackStarted
          ? currentPlayer.playbackStarted.then((didStart) => didStart ? undefined : playAttempt)
          : playAttempt]);
        if (token === version && player === currentPlayer && !paused) onState("playing");
      } catch (error) {
        if (token === version) { stop(); onState("idle"); onError(error); }
      }
    },
    async play(turns, onComplete, { requiresSpeech = () => false } = {}) {
      stop();
      const token = version;
      const cancelled = new Promise((resolve) => { cancelWait = () => resolve({ status: "cancelled" }); });
      const wait = async (operation, stage, completion) => {
        let timer;
        const timeout = new Promise((resolve) => {
          const arm = () => {
            clearTimeout(timer);
            if (stage === "playback" && paused) return;
            timer = setTimeout(() => resolve({ status: "error", error: new Error(`Radio audio timed out during ${stage}`) }), stage === "playback" ? playbackTimeoutMs : setupTimeoutMs);
          };
          if (stage === "playback") resetPlaybackTimeout = arm;
          arm();
        });
        try {
          const tasks = [cancelled, timeout];
          if (operation) tasks.push(Promise.resolve(operation).then((value) => ({ status: "value", value }), (error) => ({ status: "error", error })));
          if (completion) tasks.push(completion);
          const result = await Promise.race(tasks);
          if (result.status === "error") throw result.error;
          return result;
        } finally {
          clearTimeout(timer);
          if (stage === "playback") resetPlaybackTimeout = null;
        }
      };

      try {
        for (const [index, turn] of turns.entries()) {
          if (token !== version) return;
          const loadNextLine = () => loadAhead(turns.slice(index + 1).find((next) => !requiresSpeech(next)));
          if (requiresSpeech(turn)) {
            loadNextLine();
            const spoken = new Promise((resolve) => { finishSpeech = resolve; });
            onState("awaiting_speech", turn.speaker, turn);
            // Learner turns replace TTS entirely and have no playback timeout.
            await Promise.race([spoken, cancelled]);
            if (token !== version) return;
            finishSpeech = null;
            continue;
          }
          onState("loading", turn.speaker, turn);
          const pendingPlayer = playerFor(turn, token).then((value) => {
            if (token !== version) dispose(value);
            return value;
          });
          const prepared = await wait(pendingPlayer, "setup");
          if (token !== version || prepared.status === "cancelled") return;
          const nextPlayer = prepared.value;
          player = nextPlayer;
          onPlayer(nextPlayer.audio);

          // WebRTC autoplay can start while play() is still pending. Follow
          // the media event immediately instead of leaving audible speech in loading.
          let resolveStarted;
          const playbackStarted = new Promise((resolve) => { resolveStarted = resolve; });
          const started = () => {
            if (token === version && player === nextPlayer && !paused) {
              resolveStarted();
              onState("playing", turn.speaker, turn);
            }
          };
          nextPlayer.audio.addEventListener?.("playing", started);
          nextPlayer.playbackStarted?.then((didStart) => { if (didStart) started(); }, () => {});
          detachEvents = () => {
            nextPlayer.audio.removeEventListener?.("playing", started);
            if (!nextPlayer.completion) {
              nextPlayer.audio.onended = null;
              nextPlayer.audio.onerror = null;
            }
          };
          if (nextPlayer.audio.paused === false && nextPlayer.audio.readyState >= 3) started();

          // Subscribe before ready/play: live streams may finish while the
          // browser's play() promise is pending, or before listeners attach.
          const completion = new Promise((resolve) => {
            const ended = () => resolve({ status: "ended" });
            const failed = () => resolve({ status: "error", error: new Error("Radio audio playback failed") });
            if (nextPlayer.completion) {
              nextPlayer.completion.then(resolve, (error) => resolve({ status: "error", error }));
            } else {
              nextPlayer.audio.onended = ended;
              nextPlayer.audio.onerror = failed;
            }
          });
          let outcome = await wait(nextPlayer.ready || Promise.resolve(), "readiness", completion);
          if (token !== version) return;
          if (outcome.status === "value") {
            const playAttempt = Promise.resolve(nextPlayer.audio.play());
            // A transport start signal must not hide an autoplay rejection.
            void playAttempt.catch((error) => {
              if (token === version && player === nextPlayer && !paused) { stop(); onState("idle", null, null); onError(error); }
            });
            try {
              outcome = await wait(Promise.race([playAttempt, playbackStarted]), "starting playback", completion);
            } catch (error) {
              // Calling pause() can reject an unresolved HTMLMediaElement.play()
              // promise with AbortError. That is an intentional state change,
              // not a playback failure; keep the queue alive for resume().
              if (!paused || error?.name !== "AbortError") throw error;
              outcome = { status: "paused" };
            }
            if (token !== version) return;
            if (["value", "paused"].includes(outcome.status)) {
              if (!paused) onState("playing", turn.speaker, turn);
              loadNextLine();
              outcome = await wait(null, "playback", completion);
            }
          }
          if (token !== version) return;
          if (outcome.status !== "ended") throw new Error("Radio audio was interrupted. Replay this part.");
          detachEvents?.();
          detachEvents = null;
          // Shared players finish their own resources/cache. Explicit cleanup
          // here would turn a natural end into a cancelled recording.
          if (!nextPlayer.completion) nextPlayer.cleanup?.();
          player = null;
          onPlayer(null);
        }
        if (token === version) { onState("idle", null, null); onComplete?.(); }
      } catch (error) {
        if (token === version) { stop(); onState("idle", null, null); onError(error); }
      }
    },
  };
}
