// The shapes /links shows the reel in, from a phone's narrow panel to a
// desktop's square one. `view` is the page the app is filmed in, in CSS
// pixels, `size` the video, and `panel` one strip of the three-panel page.
export const SHAPES = {
  phone: { view: [320, 696], size: [480, 1044], panel: [320, 285], bitrate: 760000 },
  tablet: { view: [440, 647], size: [680, 1000], panel: [440, 266], bitrate: 1000000 },
  desktop: { view: [520, 520], size: [800, 800], panel: [520, 216], bitrate: 1050000 },
};

export const frameFor = (shape, panel = false) => {
  const { view, size, panel: strip } = SHAPES[shape];
  const [width, height] = panel ? strip : view;
  return { width, height, outWidth: size[0], outHeight: panel ? Math.round((height * size[0]) / width) : size[1] };
};
