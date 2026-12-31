// One soft blue-green ink, shared by the Score line and the skill arcs. The
// small numbers use a deeper shade of it so they stay easy to read. `fall` is a
// soft clay, only for what lowers the Score. A challenge's circle is gray until
// it unlocks (`rest`), honey while it is in progress (`going`) and ink when done.
const LIGHT = { accent: "#62bdb9", accentText: "#2a7a78", track: "#e3d8c7", fall: "#d3a488", rest: "#c6c1b9", going: "#e6ab3f", goingText: "#875a0c" };
const DARK = { accent: "#5fb8b4", accentText: "#8fd0cc", track: "#2c3648", fall: "#b98a6f", rest: "#4b566a", going: "#dfaa4c", goingText: "#efcb86" };

export const scoreTones = (isLightTheme) => (isLightTheme ? LIGHT : DARK);
