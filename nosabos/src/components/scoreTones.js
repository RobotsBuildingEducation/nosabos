// One soft blue-green ink, shared by the Score line and the skill arcs. The
// small numbers use a deeper shade of it so they stay easy to read.
const LIGHT = { accent: "#62bdb9", accentText: "#2a7a78", track: "#e3d8c7" };
const DARK = { accent: "#5fb8b4", accentText: "#8fd0cc", track: "#2c3648" };

export const scoreTones = (isLightTheme) => (isLightTheme ? LIGHT : DARK);
