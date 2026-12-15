export function referenceFrame(frame) {
  if (!frame || frame.self) return frame;
  return frame.group?.reference ?? frame;
}

export function drawSurface(ctx, m, zoom, active, canvas, target) {
  ctx.save();
  ctx.scale(1 / zoom, 1 / zoom);
  ctx.translate(Math.round(m.e) - m.e, Math.round(m.f) - m.f);
  const ratio = target / active.px;
  if (ratio !== 1) {
    ctx.scale(ratio, ratio);
    ctx.imageSmoothingQuality = 'low';
  }
  ctx.imageSmoothingEnabled = ratio !== 1;
  ctx.drawImage(canvas, -active.x, -active.y);
  ctx.restore();
}
