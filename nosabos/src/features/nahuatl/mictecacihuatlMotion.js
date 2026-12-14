// Seconds since entering the ninth level. The page turn and the first
// stretch of the walk give him time to recognise her under the arch.
const HOLD = 4.8;
const CHANGE = 3.2;
const HALF_CYCLE = HOLD + CHANGE;

function ease(from, to, t) {
  const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return u * u * (3 - 2 * u);
}

export function formChange(time) {
  const toMexica = time % (2 * HALF_CYCLE) < HALF_CYCLE;
  const phase = Math.max(0, (time % HALF_CYCLE - HOLD) / CHANGE);
  // The soul brightens first. She lifts it, opens her hands as the light
  // travels outwards, then gathers it up again as the sparks die away.
  const light = ease(0, 0.28, phase) * (1 - ease(0.62, 1, phase));
  const reach = ease(0.12, 0.45, phase) * (1 - ease(0.69, 1, phase));
  const wave = ease(0.2, 0.84, phase);
  return { toMexica, phase, light, reach, wave, mexica: toMexica ? wave : 1 - wave };
}
