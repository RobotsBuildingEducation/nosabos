// Which way a picture icon is shown, passed down to it through the page. Solid
// buttons ask for `oneColor`: a small drawing in several colors fights with
// white text on a colored button. Icons read this in ./engine; only the ones
// with a `mark` can change, the rest stay as they are.
export const oneColor = { "--paper-picture": "none", "--paper-mark": "inline" };
export const fullColor = { "--paper-picture": "inline", "--paper-mark": "none" };
