// The NI placeholder sets imgLoaded and may even call afterLoadImage.
export function temporaryOutfit(h) {
  const img = h.img || h.sprite;
  return !!img && (img === h.placeHolderCharacter || img === h.getPlaceholderCharacter?.() ||
    img.complete === false);
}

// NI stacks GIF phases vertically. Only bypass drawIcon for verified player sheets.
// Custom renderers, unexpected dimensions and incomplete frames keep the probe.
export function playerCell(h, view, out) {
  if (!h.isPlayer || h.fake || h.fw !== 32 || h.fh !== 48 ||
      !Number.isFinite(view?.x) || !Number.isFinite(view.y) ||
      typeof h.getBgX !== 'function' || typeof h.getBgY !== 'function') return false;
  const image = h.img || h.sprite;
  if (!image || (image.naturalWidth || image.width) !== 128) return false;
  const phases = h.img ? 1 : h.frames?.length;
  const index = h.img || h.staticAnimation ? 0 : h.activeFrame;
  if (!phases || (image.naturalHeight || image.height) !== phases * 192 ||
      !Number.isInteger(index) || index < 0 || index >= phases) return false;
  let sx, row;
  try {
    sx = h.getBgX();
    row = h.getBgY();
  } catch {
    return false;
  }
  if (sx !== h.frame * 32 || sx < 0 || sx > 96 || sx % 32 ||
      !Number.isInteger(row) || row < 0 || row > 144 || row % 48) return false;
  out.image = image;
  out.sx = sx;
  out.sy = row + index * 192;
  out.w = out.dw = 32;
  out.h = out.dh = 48;
  out.dx = view.x - 16;
  out.dy = view.y - 46 + (view.sink || 0);
  return true;
}

// The opaque part ends at the waterline. NI keeps the rest at quarter opacity.
export const waterOpacity = 0.25;
export function immersion(map, actor, f) {
  f.sink = f.submerged = 0;
  if (!actor.isPlayer || !map.water) return;
  const depth = map.water[Math.round(f.rx) + Math.round(f.ry) * 256];
  if (!(depth > 0) || !Number.isFinite(depth)) return;
  f.sink = depth <= 32 ? depth : 0;
  f.submerged = Math.min(f.height, depth <= 32 ? depth : depth - 32);
}

let waterClip;
export function clipEdge(ctx, frame) {
  if (!frame.submerged) return;
  if (!waterClip) {
    waterClip = new Path2D();
    waterClip.rect(-512, -1024, 1024, 1024);
  }
  const line = 2 - frame.submerged;
  ctx.translate(0, line);
  ctx.clip(waterClip);
  ctx.translate(0, -line);
}
