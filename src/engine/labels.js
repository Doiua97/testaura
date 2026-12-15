// Only the lab's crowd path uses this cache. The normal renderer and the hero still draw directly.
export function createLabels() {
  const cache = new Map();
  let bytes = 0,
    phase = 0;
  let scale = null,
    stableFrom = 0;
  const limit = 6 * 1024 * 1024;
  function paint(ctx, f, cy, m, draw) {
    if (m.a <= 0 || m.a > 2 || m.d !== m.a || m.b || m.c) return false;
    const zoom = m.a;
    // A zoom gesture can change the target width on every frame.
    if (scale !== zoom) {
      if (scale !== null) {
        clear();
        stableFrom = f.labelFrame + 9;
      }
      scale = zoom;
    }
    if (f.labelFrame < stableFrom) return false;
    const id = f.hero.d?.id ?? f.hero.getId?.();
    if (!id) return false;
    let row = cache.get(id);
    if (!row || row.zoom !== zoom || row.nick !== f.nick || row.p !== f.p) {
      if (row) {
        bytes -= row.bytes;
        cache.delete(id);
      }
      const font = 'bold 12px Arimo, Arial, sans-serif';
      ctx.font = font;
      const textWidth = Math.min(180, ctx.measureText(f.nick).width);
      const half = Math.max(41, textWidth / 2 + 30);
      const width = 2 * Math.ceil(zoom * half);
      const height = 2 * Math.ceil(17 * zoom);
      const size = width * height * 4;
      if (bytes + size > limit || cache.size >= 256) return false;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const g = canvas.getContext('2d');
      g.setTransform(zoom, 0, 0, zoom, width / 2, height / 2);
      row = { canvas, g, textWidth, zoom, nick: f.nick, p: f.p, bytes: size, phase: phase++ % 6, tick: -1 };
      bytes += size;
      cache.set(id, row);
    }
    row.used = true;
    const tick = Math.floor((f.labelFrame + row.phase) / 6);
    if (tick !== row.tick) {
      const { g, canvas } = row;
      g.save();
      try {
        g.clearRect(
          -canvas.width / zoom,
          -canvas.height / zoom,
          (2 * canvas.width) / zoom,
          (2 * canvas.height) / zoom,
        );
        draw(g, f, 0, 0, row.textWidth);
      } finally {
        g.restore();
      }
      row.tick = tick;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(
      row.canvas,
      Math.round(f.x * zoom + m.e) - row.canvas.width / 2,
      Math.round(cy * zoom + m.f) - row.canvas.height / 2,
    );
    return true;
  }
  function prune() {
    for (const [id, row] of cache) {
      if (!row.used) {
        cache.delete(id);
        bytes -= row.bytes;
      } else row.used = false;
    }
  }
  function clear() {
    cache.clear();
    bytes = phase = stableFrom = 0;
    scale = null;
  }
  return { paint, prune, clear, size: () => bytes };
}
