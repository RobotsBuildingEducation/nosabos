// The rules of a gather quest, with no pictures and no words in it. A quest is
// one or more stages, each of them:
//   ask    who to hear, one after the other, before anything can be found
//   give   something put into the player's paws as it begins
//   find   what then turns up on the map, the wrong things too
//   at     { item: spot } for whatever has to lie in one certain place
//   among  the only spots that will do for the rest: no cake on the floor
//   want   { item: who or what it is for }
//   any    one of those is enough
//   trade  { who: [what they take, what they give for it] }
//   shop   { thing: [what can be picked there] }
//   hold   how much can be carried at once
export function createErrand({ stages }, spots = {}, roll = Math.random) {
  let n = 0, heard = 0, lying = {}, held = [], done = [], over = false;
  const now = () => stages[n];
  const listed = (x) => [].concat(x ?? []);
  // Whatever has no certain place gets one of the others, never the same twice
  function begin() {
    const { at = {}, find = [], among = Object.keys(spots).filter((s) => !spots[s].kept), give } = now();
    const free = among.filter((s) => !Object.values(at).includes(s));
    lying = Object.fromEntries(find.map((item) => [item, at[item] ?? free.splice(Math.floor(roll() * free.length), 1)[0]]));
    held = listed(give);
    done = [];
  }
  const started = () => !over && heard >= listed(now().ask).length;
  const wanted = (to) => Object.keys(now().want).filter((item) => !done.includes(item) && (!to || now().want[item] === to));
  const back = (item) => { held = held.filter((h) => h !== item); };
  if (started()) begin();
  return {
    get stage() { return n; },
    get over() { return over; },
    get started() { return started(); },
    // Who has something to say before it can go on
    get next() { return over || started() ? null : listed(now().ask)[heard]; },
    // { item: spot } of everything that is still to be found
    get lying() { return started() ? Object.fromEntries(Object.entries(lying).filter(([item]) => !held.includes(item) && !done.includes(item))) : {}; },
    get held() { return [...held]; },
    get done() { return [...done]; },
    get missing() { return started() ? wanted() : []; },
    // Has anybody, or anything, a part in this just now?
    awaits: (to) => started() && (wanted(to).length > 0 || Boolean(now().trade?.[to] && held.includes(now().trade[to][0]))),
    has: (to) => started() && (Object.values(now().want).includes(to) || Boolean(now().trade?.[to])),
    shop: (id) => (started() && !held.length ? now().shop?.[id] ?? null : null),
    where: (item) => lying[item] ?? null,
    // They have said their piece
    hear(who) {
      if (this.next !== who) return false;
      heard++;
      if (started()) begin();
      return true;
    },
    // Picks something up. With no room for it, what was held longest goes back.
    pick(item) {
      if (!started() || held.includes(item) || done.includes(item)) return null;
      const left = held.length >= (now().hold ?? 1) ? held[0] : null;
      if (left) back(left);
      held.push(item);
      return { left };
    },
    // Holds out what is held. Nothing happens to somebody with no part in it.
    offer(to) {
      if (!this.has(to) || !held.length) return null;
      const swap = now().trade?.[to];
      if (swap && held.includes(swap[0])) {
        back(swap[0]); done.push(swap[0]); held.push(swap[1]);
        return { kind: "trade", took: swap[0], gave: swap[1] };
      }
      const right = held.filter((item) => wanted(to).includes(item));
      if (!right.length) { const item = held[0]; back(item); return { kind: "wrong", item }; }
      right.forEach(back);
      done.push(...right);
      if (!now().any && wanted().length) return { kind: "part", items: right, missing: wanted() };
      // Nothing left to do here: what is still held or lying about is cleared
      const rest = held;
      held = [];
      if (n + 1 < stages.length) { n++; heard = 0; lying = {}; done = []; if (started()) begin(); return { kind: "stage", items: right, rest }; }
      over = true;
      return { kind: "over", items: right, rest };
    },
  };
}
