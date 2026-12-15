// Fixed HD scale is relative to the reference 48 px character, just like the original slider.
export const HD_SCALE = 70;
export function scaleFor(p, pixelPercent = 100) {
  return p.kind === 'hd' ? HD_SCALE : pixelPercent;
}

function dimensions(width, cap, height) {
  const centre = 112;
  return { width, art: Math.round((width * HD_SCALE) / 100), cap, centre, name: cap * 2 + centre, height };
}
export const layout = {
  pieces: dimensions(110, 24, 26),
  layers: dimensions(118, 28, 30),
};

// Integer origin preserves the sampling of gradients and transformed edges.
export const pixelFrame = { x: 116, y: 120, width: 214, height: 164, backWidth: 192, backHeight: 154 };
