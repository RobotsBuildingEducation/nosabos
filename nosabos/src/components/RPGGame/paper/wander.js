// Finding the way: a coarse map of where feet can go, and walks across it.
const CELL = 0.3;

export function pathfinder(blocked, [x0, x1], [z0, z1]) {
  const cols = Math.ceil((x1 - x0) / CELL) + 1, rows = Math.ceil((z1 - z0) / CELL) + 1;
  const X = (i) => x0 + i * CELL, Z = (j) => z0 + j * CELL;
  const open = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) open[j * cols + i] = blocked(X(i), Z(j)) ? 0 : 1;
  const nearest = (x, z) => {
    const ci = Math.round((x - x0) / CELL), cj = Math.round((z - z0) / CELL);
    let best = -1, d = Infinity;
    for (let j = Math.max(0, cj - 4); j <= Math.min(rows - 1, cj + 4); j++) for (let i = Math.max(0, ci - 4); i <= Math.min(cols - 1, ci + 4); i++) {
      const e = (X(i) - x) ** 2 + (Z(j) - z) ** 2;
      if (open[j * cols + i] && e < d) { d = e; best = j * cols + i; }
    }
    return best;
  };
  const clear = (a, b, avoid) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1);
    for (let k = 1; k <= n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n;
      if (blocked(x, z) || (avoid && Math.hypot(x - avoid.x, z - avoid.z) < 0.9)) return false;
    }
    return true;
  };
  // Points to walk through, or null when there is no way. `avoid` is somebody
  // to go round.
  return (from, to, avoid = null) => {
    const start = nearest(from.x, from.z), goal = nearest(to.x, to.z);
    if (start < 0 || goal < 0) return null;
    const came = new Int32Array(cols * rows).fill(-1), queue = [goal];
    came[goal] = goal;
    for (let q = 0; q < queue.length && came[start] < 0; q++) {
      const c = queue[q], i = c % cols, j = (c - i) / cols;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const u = i + di, w = j + dj, k = w * cols + u;
        if (u < 0 || w < 0 || u >= cols || w >= rows || came[k] >= 0 || !open[k]) continue;
        if (di && dj && !(open[j * cols + u] && open[w * cols + i])) continue;
        if (avoid && k !== start && Math.hypot(X(u) - avoid.x, Z(w) - avoid.z) < 0.9) continue;
        came[k] = c;
        queue.push(k);
      }
    }
    if (came[start] < 0) return null;
    const cells = [];
    for (let c = start; c !== goal; c = came[c]) cells.push(c);
    cells.push(goal);
    const points = cells.map((c) => ({ x: X(c % cols), z: Z(Math.floor(c / cols)) }));
    // Cut every corner that can be cut.
    const path = [];
    let at = { x: from.x, z: from.z }, k = 0;
    while (k < points.length - 1) {
      let far = k + 1;
      for (let n = points.length - 1; n > k + 1; n--) if (clear(at, points[n], avoid)) { far = n; break; }
      path.push(points[far]);
      at = points[far];
      k = far;
    }
    return path.length ? path : [points[0]];
  };
}

// Somebody with their own afternoon: strolls between a few favourite places,
// stops at each, and breaks off when the player comes close. `settle` is how
// long an animal takes to sit or stand up, `hops` how long one hop takes.
export function stroller(p, { places, speed, stride, find, height, stand, room, seed = 1, settle = 0, creep = false, hops = 0 }) {
  let n = seed * 7919;
  const roll = () => ((n = (n * 48271) % 2147483647) / 2147483647);
  let path = [], rest = 1.5 + roll() * 2, here = null, last = -1, turnt = 0, seen = 0, bored = 0, chase = 0, pace = 0, idle = 0, route = null, leg = 0, crowd = [];
  Object.assign(p, { y: 0, walked: 0, moving: false, dx: 0, dz: 0, gait: 0, slow: false, sat: settle ? 1 : 0, hop: 0, meeting: false, invited: false });
  const go = (to, avoid) => { const way = find(p, to, avoid); if (way) path = way; return Boolean(way); };
  const next = (avoid) => {
    // Somewhere else than last time, where nobody is standing already
    const from = Math.floor(roll() * places.length), order = places.map((_, i) => (from + i) % places.length).filter((k) => k !== last);
    const k = order.find((i) => !crowd.some((o) => Math.hypot(o.x - places[i].x, o.z - places[i].z) < 1)) ?? order[0];
    last = k;
    if (go(places[k], avoid) || go(places[k])) here = places[k];
    else rest = 1;
  };
  return {
    get place() { return here; },
    // Sends them round these points, or to one of them, and nowhere else; null
    // gives them their own day back.
    march(points) { route = points; path = []; here = null; leg = 0; bored = 0; rest = 1 + roll() * 3; p.meeting = false; },
    // `busy`: in conversation. `aside`: standing where others are talking.
    // `taken`: the player has come up to somebody else.
    update(dt, me, others, busy, aside, taken = false) {
      p.moving = false;
      crowd = others;
      const gap = Math.hypot(me.x - p.x, me.z - p.z);
      // Beside the player, rather than in front of or behind them
      const beside = Math.abs(me.x - p.x) > 0.95;
      if (route) {
        p.meeting = false;
        const to = route[leg % route.length];
        if (!path.length && Math.hypot(to.x - p.x, to.z - p.z) > 0.04) path = [to];
        else if (!path.length && route.length > 1) leg++;
      } else if (busy) { path = []; rest = Math.max(rest, 2.5); p.meeting = true; seen = 0; }
      else if (aside && !p.invited) {
        p.meeting = false;
        if (!bored) { bored = 1; path = []; }
        if (!path.length) {
          // The nearest favourite place that is well out of the way
          const away = places.filter((q) => Math.hypot(q.x - me.x, q.z - me.z) > 4).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
          here = away.find((q) => go(q, me)) ?? away.find((q) => go(q)) ?? here;
        }
      } else if (p.invited) {
        // Coming to meet the player
        chase -= dt;
        const side = room(me.x, me.z, p.x < me.x ? -1 : 1);
        if (gap < 1.8 && (beside || !side)) { path = []; p.meeting = true; rest = 2; }
        else { p.meeting = false; if (chase <= 0) { chase = 0.5; go(side ? { x: me.x + side * 1.42, z: me.z + 0.1 } : me); } }
      } else if (taken && gap < 2.5) {
        // Leave them to it, and carry on
        p.meeting = false;
        if (!path.length) { rest -= dt; if (rest <= 0) next(me); }
      } else if (gap < 2.5 && !bored && ((beside && room(p.x, p.z)) || !path.length)) {
        // On the stair or the bridge they walk on, and stop where there is space
        p.meeting = true;
        path = [];
        rest = 1.2;
        seen += dt;
        if (seen > 12) { bored = 1; seen = 0; next(me); }
      } else {
        p.meeting = false;
        if (gap > 3.6) { bored = 0; seen = 0; }
        if (!path.length) { rest -= dt; if (rest <= 0) next(bored ? me : null); }
      }
      // An animal sits when it stops, and has to get up before it can walk.
      const off = path.length && !p.meeting;
      if (settle) {
        idle = off ? 0 : idle + dt;
        if (off) p.sat = Math.max(0, p.sat - dt / settle);
        else if (idle > 0.4) p.sat = Math.min(1, p.sat + dt / settle / 1.3);
      }
      // A hop, once begun, is finished, wherever it was going. All the ground
      // is covered in the air.
      let leap = 1;
      if (hops && (off || p.hop)) {
        p.hop += dt / hops;
        leap = p.hop > 0.2 && p.hop < 0.7 ? 2 : 0;
        if (p.hop >= 1) p.hop = 0;
      }
      if (off && !p.sat) {
        const to = path[0], gx = to.x - p.x, gz = to.z - p.z, d = Math.hypot(gx, gz) || 1;
        // Ease into the walk, and out of it at the end of the way
        pace += ((path.length > 1 ? 1 : Math.min(1, 0.35 + d * 1.6)) - pace) * Math.min(1, dt * (settle ? 4 : 7));
        const go = Math.min(d, speed * (hops ? leap : pace) * dt), x = p.x + (gx / d) * go, z = p.z + (gz / d) * go;
        // Nobody is ever in anybody's way: they simply pass
        // Nobody spins on the spot: a new heading has to last a moment first
        turnt = Math.sign(gx) === Math.sign(p.dx) || !p.dx ? 0 : turnt + dt;
        if (Math.sign(gx) === Math.sign(p.dx) || !p.dx || turnt > 0.12) { p.dx = gx / d; turnt = 0; }
        p.dz = gz / d;
        p.x = x; p.z = z;
        // Small steps to begin and end with
        p.slow = creep && pace < 0.62;
        p.walked += p.slow ? go * 2 : go;
        p.moving = true;
        if (d - go < 0.02) { path.shift(); if (!path.length) rest = (here?.stay ?? 3) * (0.7 + roll() * 0.8); }
      }
      if (!p.moving) pace = 0;
      p.gait = Math.floor(p.walked / stride);
      const floor = stand(p.x, p.z);
      p.y = Math.max(floor, p.y + ((p.moving ? height(p.x, p.z) : floor) - p.y) * Math.min(1, dt * 18));
    },
  };
}
