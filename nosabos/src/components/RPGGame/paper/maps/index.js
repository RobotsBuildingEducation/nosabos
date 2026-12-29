// The place each story happens in, loaded when it is needed.
export const MAPS = {
  marketRush: () => import("../street").then((m) => m.buildStreet),
  movingDay: () => import("./home").then((m) => m.default),
  frontDesk: () => import("./hotel").then((m) => m.default),
  ticketWindow: () => import("./station").then((m) => m.default),
  cafeShift: () => import("./cafe").then((m) => m.default),
  clinic: () => import("./clinic").then((m) => m.default),
  partyPrep: () => import("./rooftop").then((m) => m.default),
  detective: () => import("./harbour").then((m) => m.default),
  fortuneTeller: () => import("./fair").then((m) => m.default),
  newsroom: () => import("./newsroom").then((m) => m.default),
  tertulia: () => import("./library").then((m) => m.default),
  storyWorkshop: () => import("./theatre").then((m) => m.default),
};
