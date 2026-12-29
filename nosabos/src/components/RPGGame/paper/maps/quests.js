// What there is to find in each place, and what is to be done with it. No two
// ask for the same kind of thing: one wants it brought, another put in its
// place, one only describes it, one will not part with hers for nothing.
//
// `spots` are the places where something can lie, as [x, z, how far up from the
// floor]. Anything can lie at any of them, and it is dealt out afresh each time,
// so a lesson can bring its own words. `kept` ones are never dealt at random.
// The rules of the rest are in ../errand.js, and the words are not here at all.
const spots = (list) => Object.fromEntries(Object.entries(list).map(([id, [x, z, up = 0, kept = false]]) => [id, { x, z, up, kept }]));

export const QUESTS = {
  // One thing from the shop, and then one that somebody has let go of
  marketRush: {
    spots: spots({ bridge: [6.9, 0.7], tree: [11.2, -1.3], drinks: [9.4, -0.9], corner: [-10.4, 3.6], river: [3.3, 3.7], clock: [0.8, -9.3], pots: [-1.7, -0.6] }),
    stages: [
      { ask: "yachiru", shop: { stall: ["orange", "apple", "melon"] }, want: { apple: "yachiru" } },
      { ask: "neko", find: ["fish", "cheese", "milk"], want: { fish: "neko" } },
    ],
  },
  // Two things, each to its own place
  movingDay: {
    spots: spots({ truck: [-6.4, 0.2], garden: [-10.8, 2.6], mail: [-4.5, 3.3], sofa: [2.7, -2.2], crate: [8, 0.95, 0.75], bed: [11.7, -1.9], door: [-0.5, -2.7] }),
    stages: [{ ask: "yachiru", find: ["pillow", "notebook", "umbrella"], at: { umbrella: "mail" }, want: { pillow: "bed", notebook: "shelf" } }],
    rests: { bed: [10.2, -2.7, 0.72], shelf: [4.95, -3.62, 2.42] },
  },
  // Lost property: whose is whose?
  frontDesk: {
    spots: spots({ deskLeft: [-3.1, -2.3, 1.25, true], desk: [-1.35, -2.3, 1.25, true], deskRight: [-0.55, -2.3, 1.25, true], sofa: [5.3, 1.7], lift: [-5.7, -4], stairs: [11, -4.3], luggage: [-5.9, 0.9], palm: [-8.2, -2.8], carpet: [0.6, 3.6] }),
    stages: [{ ask: "neko", find: ["glasses", "umbrella", "watch"], at: { glasses: "deskLeft", umbrella: "desk", watch: "deskRight" }, want: { glasses: "jiraiya", umbrella: "yoruichi" } }],
  },
  // The wind took it, up and away
  ticketWindow: {
    spots: spots({ bridge: [10.1, -5.4, 0, true], bench: [2.1, 0.45, 0.62], cases: [-3.3, 2.4], booth: [-5.5, -1.2], clock: [2.8, -1.6], far: [-12, 1.2], tree: [12.9, 2.2] }),
    stages: [{ ask: "sheilfer", find: ["ticket", "map", "letter"], at: { ticket: "bridge" }, want: { ticket: "sheilfer" } }],
  },
  // An order of two, on one tray
  cafeShift: {
    spots: spots({ counter: [-5.15, -1.72, 1.18], window: [4.3, -2.75, 0.96], corner: [1, -2.45, 0.96], book: [-5.5, 1.85, 0.96], flowers: [8.5, -2.45, 0.96], record: [8.7, 2], plant: [3.1, 1.2], door: [-7, 3.7] }),
    stages: [{ ask: "neko", find: ["milk", "cake", "coffee", "sandwich", "juice"], among: ["counter", "window", "corner", "book", "flowers"], want: { milk: "neko", cake: "neko" }, hold: 2 }],
  },
  // The one who is hurt sends you to the one who knows
  clinic: {
    spots: spots({ couch: [4.5, -0.8, 0.8], counterLeft: [-3.9, -1.5, 1.15], counterRight: [-1.4, -1.5, 1.15], seats: [-7.05, -3.8, 0.55], fish: [-5.9, 1], plant: [-7.2, 3.3], giraffe: [6.8, 1.6], drawers: [-0.4, -3.2] }),
    stages: [{ ask: ["jiraiya", "yachiru"], find: ["bandage", "medicine", "thermometer"], want: { bandage: "jiraiya" } }],
  },
  // A list, and arms full
  partyPrep: {
    spots: spots({ tableLeft: [0.7, -2.1, 1.05], tableRight: [4.5, -2.1, 1.05], gifts: [7.9, -0.1], tower: [7.4, -2.9], music: [-1.1, -3.5], balloons: [-6.7, 1], door: [-5.7, -2.8], grill: [8.4, 2.3], corner: [-8.8, 3.6] }),
    stages: [{ ask: "yachiru", find: ["candle", "guitar", "juice", "flower", "umbrella"], want: { candle: "yachiru", guitar: "yachiru", juice: "yachiru" }, hold: 3 }],
  },
  // Only described, never named. And it opens something
  detective: {
    spots: spots({ pier: [2.2, -7.7], boxes: [-6.9, 1.05, 1.4], net: [10.4, 0.8], traps: [13.1, 2], lamp: [0.1, 0.4], boat: [-5.5, -0.55], shed: [-9.2, 1.4, 0, true] }),
    stages: [
      { ask: "yoruichi", find: ["key", "coin", "watch"], at: { key: "pier" }, want: { key: "shed" } },
      { find: ["fish"], at: { fish: "shed" }, want: { fish: "yoruichi" } },
    ],
  },
  // She will swap hers for something she likes better
  fortuneTeller: {
    spots: spots({ wagon: [-9.9, -0.6], log: [-8.2, 1.65, 0.5], fire: [-4.5, 2.4], popcorn: [6.7, -0.4], sign: [5, 0.9], tent: [2.6, -3.3], flag: [11.1, 0.1], dark: [-10.9, 2.7], grass: [2.4, 3.9] }),
    stages: [{ ask: ["yoruichi", "yachiru"], find: ["flower", "coin", "mirror"], trade: { yachiru: ["flower", "candle"] }, want: { candle: "yoruichi" } }],
  },
  // From hand to hand, until it can be printed
  newsroom: {
    spots: spots({ typewriter: [-3.2, -0.35, 0.95], phone: [5.8, 0.95, 0.95], press: [-7.3, -1.7], booth: [8.6, -0.9], wire: [5.4, -3.4], corner: [-9.4, 3.2], back: [9.8, 3.4], pipes: [-1.3, -4] }),
    stages: [
      { ask: "yachiru", give: "notebook", want: { notebook: "neko" } },
      { find: ["camera", "phone", "glasses"], want: { camera: "sheilfer" } },
    ],
  },
  // More than one thing will do
  tertulia: {
    spots: spots({ pile: [7.4, 2, 0.75], ladder: [-4.7, -2.5], fire: [2.4, -3.6], globe: [-6.8, 0.5], board: [5.9, 1.5], far: [-8.8, 2.8], table: [0.55, 0.25, 0.86], green: [-2.85, -0.95, 0.52], red: [2.85, -0.95, 0.52], yellow: [-4.85, 1.45, 0.52], clock: [7.4, -1] }),
    stages: [{ ask: "neko", find: ["tea", "coffee", "juice", "milk"], among: ["pile", "table", "green", "red", "yellow"], want: { tea: "neko", coffee: "neko" }, any: true }],
  },
  // Left and right, on the stage
  storyWorkshop: {
    spots: spots({ costumes: [-6.9, 1.1], chair: [5.1, 1.6], spotlight: [9, 2], chest: [1.3, 0.8], aisle: [0, 4.2], far: [-9.7, 3.4], foot: [-2.6, 0.2] }),
    stages: [{ ask: "yoruichi", find: ["guitar", "mirror", "umbrella"], want: { guitar: "mark:left", mirror: "mark:right" } }],
    marks: { left: [-2.4, -2.3], right: [4.3, -2.3] },
  },
};
