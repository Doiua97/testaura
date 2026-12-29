// The slider is relative to each preset. Keep fractional sizes through composition.
export function auraScale(p, slider = 100) {
  return ((p.baseScale ?? 100) * slider) / 10000;
}

export const spriteCell = { width: 32, height: 48 };

// Integer origin preserves the sampling of gradients and transformed edges.
export const pixelFrame = { x: 116, y: 120, width: 214, height: 164, backWidth: 192, backHeight: 154 };
