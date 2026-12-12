// Animation follows the trial clock. The trial owns the choice of hunter,
// the landing point and the knock back, including on the homeward journey.
export const JAGUAR_LAND = 0.5;
const TAKEOFF = 0.09;
const RETURN_AT = 1.52;
const PERCHED = 2.1;
const SETTLED = 2.55;
const mix = (a, b, t) => a + (b - a) * t;
const unit = v => Math.max(0, Math.min(1, v));
function ease(start, end, t) {
  const u = unit((t - start) / (end - start));
  return u * u * (3 - 2 * u);
}
const pulse = (start, peak, end, t) => ease(start, peak, t) * (1 - ease(peak, end, t));
const bearing = dx => Math.sign(dx) * ease(0, 30, Math.abs(dx));

function watch(spot, seed, t, playerX, heart, state, dt) {
  const dx = playerX - spot.x;
  const near = 1 - ease(24, 128, Math.abs(dx));
  const alarm = ease(0.22, 0.92, heart) * (0.36 + 0.64 * near);
  const branch = spot.perch === "branch";
  const grass = spot.perch === "grass";
  // Listening, then rising, then loading the hind legs. Release the
  // tension more slowly than it builds, even if the dog stops abruptly.
  const follow = (value, target) => mix(value, target, 1 - Math.exp(-dt * (target > value ? 9 : 4)));
  state.alert = follow(state.alert, Math.max(near, alarm));
  state.crouch = follow(state.crouch, alarm);
  const { alert, crouch } = state;
  const gather = branch ? ease(0.05, 0.64, crouch + 0.25 * alert) : 1;
  const aim = branch ? mix(-1, bearing(dx), Math.max(gather, near * 0.44)) : bearing(dx);
  state.turn = mix(state.turn ?? aim, aim, 1 - Math.exp(-dt * 13));
  const quiet = (1 - alert) * (1 - crouch);
  const prowl = alert * (1 - crouch);
  const phase = t * 2.7 + seed;
  return {
    turn: state.turn, alert, crouch,
    stand: grass ? prowl * 0.69 : prowl * gather * 0.45,
    sit: spot.perch === "stone" ? 1 - prowl * 0.32 : 0,
    dangle: 1 - gather, rest: branch ? quiet : 0,
    yawn: grass ? quiet * pulse(5, 6, 7.3, t % 13) : 0,
    pitch: alert * (branch ? 0.41 : 0.21) + quiet * Math.sin(phase * 0.47) * 0.08,
    nod: Math.sin(phase) * (0.42 + prowl * 0.48),
    look: mix(Math.sin(phase * 0.52), 1, alert),
    reach: prowl * (grass ? 0.8 : 0.55) * pulse(0, 0.5, 1.1, (t + seed) % 2.8),
    snarl: ease(0.42, 0.94, crouch) * (0.46 + Math.sin(phase * 3) * 0.11),
    load: ease(0.6, 1, crouch) * 0.76,
  };
}

function blend(a, b, u) {
  const pose = {};
  for (const key of Object.keys(a)) pose[key] = mix(a[key], b[key], u);
  return pose;
}

// The back feet push off first, trail through the extension, then fold
// under the hips as the forefeet reach down to catch the landing.
function bound(from, to, u, height, pose) {
  const arc = 4 * u * (1 - u);
  const stride = ease(0, 0.36, u) * (1 - ease(0.58, 1, u));
  return {
    ...pose, x: mix(from.x, to.x, u), y: mix(from.y, to.y, u) - height * arc,
    airborne: u > 0 && u < 1, leap: stride, tuck: pulse(0.45, 0.79, 1, u),
    load: 0.88 * (1 - ease(0, 0.2, u)), reach: pulse(0.1, 0.58, 1, u),
    roll: (u - 0.5) * 1.35 * arc * pose.turn,
    pitch: 0.17 * Math.sin(u * Math.PI * 2), alert: 1,
  };
}

function pounce(spot, ground, leap, age, start, idle, homeward) {
  const land = { x: leap.x, y: ground };
  const dx = land.x - spot.x;
  const dir = bearing(dx);
  const dogSide = homeward ? 1 : -1;
  // On a short drop the dog can already be on the opposite side by
  // touchdown. Track him through the descent instead of staring past him.
  const landingTurn = mix(dogSide, dir, ease(8, 47, Math.abs(dx)));
  const brace = {
    turn: dir, alert: 1, crouch: 1, stand: 0, sit: 0, dangle: 0, rest: 0,
    yawn: 0, pitch: 0, nod: 0, look: 1, reach: 0, snarl: 0.7, load: 0.88,
  };
  if (age < TAKEOFF) return blend(start, brace, ease(0, TAKEOFF, age));
  if (age < JAGUAR_LAND) {
    const u = (age - TAKEOFF) / (JAGUAR_LAND - TAKEOFF);
    const turn = mix(dir, landingTurn, ease(0.16, 0.96, u));
    return bound(spot, land, u, 19 + (ground - spot.y) * 0.14, {
      ...brace, turn, snarl: 0.7 + 0.3 * ease(0, 0.35, u),
    });
  }
  if (age < RETURN_AT) {
    const t = age - JAGUAR_LAND;
    const faceDog = mix(landingTurn, dogSide, ease(0.06, 0.41, t));
    const turn = mix(faceDog, -dir, ease(0.68, 1.02, t));
    // Absorb the landing, raise the chest, swipe and coil for the return.
    const rise = pulse(0.1, 0.38, 0.96, t);
    return {
      ...brace, ...land, turn, stand: 1, crouch: 1 - rise * 0.73,
      load: pulse(0, 0.08, 0.24, t) + 0.88 * ease(0.73, 1.02, t),
      reach: pulse(0.26, 0.44, 0.6, t), swipe: pulse(0.44, 0.56, 0.76, t),
      snarl: 1 - 0.68 * pulse(0, 0.16, 0.38, t) - ease(0.57, 0.96, t),
      nod: -1.6 * rise, pitch: -0.16 * rise,
    };
  }
  const back = { ...brace, turn: -dir, snarl: 0 };
  if (age < PERCHED) return bound(land, spot, (age - RETURN_AT) / (PERCHED - RETURN_AT), 25, back);
  return blend({ ...back, load: pulse(0, 0.08, 0.28, age - PERCHED) }, idle, ease(PERCHED, SETTLED, age));
}

export function createJaguarMotion(spot, seed, ground) {
  const state = { alert: 0, crouch: 0 };
  let lastTime, launch, startedAt;
  return (t, playerX, heart, leap, homeward) => {
    const dt = Math.min(0.1, Math.max(0, t - (lastTime ?? t)));
    lastTime = t;
    const idle = watch(spot, seed, t, playerX, heart, state, dt);
    const age = leap ? t - leap.at : Infinity;
    let pose = idle;
    if (age >= 0 && age < SETTLED) {
      if (startedAt !== leap.at) {
        launch = idle;
        startedAt = leap.at;
      }
      pose = pounce(spot, ground, leap, age, launch, idle, homeward);
    }
    return {
      x: spot.x, y: spot.y, roll: 0, ...pose,
      perched: age < TAKEOFF || age >= PERCHED,
      facing: pose.turn < 0 ? -1 : 1, front: 1 - Math.abs(pose.turn),
    };
  };
}
