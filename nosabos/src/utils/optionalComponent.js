// For React.lazy pieces the page works without (a waiting game, a trophy
// animation). If the file can't be downloaded they render nothing instead of
// taking the surrounding screen down with them.
const Nothing = () => null;

export function optionalComponent(load) {
  return () =>
    load().catch((error) => {
      console.warn("Skipped an optional part that could not load:", error);
      return { default: Nothing };
    });
}
