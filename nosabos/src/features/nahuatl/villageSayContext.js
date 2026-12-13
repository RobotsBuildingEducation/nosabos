import { createContext } from "react";

// What the lessons' Listen buttons play through: the page's voice player
// (a getter, since it's made after the first render), the voice picked in
// Settings, and the button's label. Without it the buttons don't show.
export const VillageSayContext = createContext(null);
