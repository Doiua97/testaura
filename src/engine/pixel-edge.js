import { createOutlines } from "./outlines.js";
import { createMasks } from "./masks.js";
// The 2px band uses the exact squared distances 1, 2, 4 and 5 of the authored sprite.
// Keep the geometry per outfit cell. Recolour it only when the animation tick changes.
export function createPixelEdge(buffer, reserve) {
  const masks = createMasks(), width = 36, height = 52, n = width * height;
  let phases;
  const outlines = createOutlines(buffer, reserve, {
    size: n * 5,
    release(frame) {
      frame.g.canvas.width = 0;
    },
    capture(frame, image, sx, sy, sheet, stats) {
      const rows = masks.read(image, sx, sy, sheet, stats);
      frame.g ??= buffer(width, height);
      const band = frame.band ??= new Uint8Array(n);
      band.fill(0);
      phases ??= Float64Array.from({ length: n }, (_, i) => {
        const x = i % width - 18, y = Math.floor(i / width) - 26;
        return 2 * Math.atan2(y, x) + 0.17 * y;
      });
      for (let y = 0; y < 48; y++) {
        let row = rows[y];
        while (row) {
          const x = 31 - Math.clz32(row & -row);
          row &= row - 1;
          const center = (y + 2) * width + x + 2;
          for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
            const d = j * j + k * k, pos = center + j * width + k;
            if (d <= 5 && (!band[pos] || band[pos] > d + 1)) band[pos] = 1 + d;
          }
        }
      }
      frame.tick = -1;
    }
  });
  function draw(ctx, p, t, f) {
    f.iconDX = f.iconDY = 0;
    const o = outlines.get(f.hero, p, f.outlines, false, f.self, f);
    if (!o) return;
    const tick = Math.floor(t * 30);
    if (o.field && (o.tick !== tick || o.style !== p)) {
      const g = o.g;
      g.clearRect(0, 0, width, height);
      for (let i = 0; i < n; i++) {
        const d = o.band[i] - 1;
        if (d <= 0) continue;
        const wave = Math.sin(4 * (tick / 30) + phases[i]);
        g.globalAlpha = d > 2 ? 0.38 + 0.15 * wave : 1;
        g.fillStyle = d > 2 ? p.metal : d === 1 ? wave > -0.35 ? p.light : p.c : p.alt;
        g.fillRect(i % width, Math.floor(i / width), 1, 1);
      }
      g.globalAlpha = 1;
      o.tick = tick;
      o.style = p;
    }
    ctx.save();
    try {
      if (f.scale !== 1) ctx.scale(1 / f.scale, 1 / f.scale);
      ctx.imageSmoothingEnabled = false;
      const x = o.field ? -18 : o.x - Math.round(o.w / 2), y = o.field ? -48 : o.y + 2 - o.h;
      ctx.drawImage(o.g.canvas, x + f.iconDX, y + f.iconDY);
    } finally {
      ctx.restore();
    }
  }
  return {
    draw,
    prepareActor: outlines.prepareActor,
    prune() {
      outlines.prune();
      masks.prune();
      if (!outlines.fieldBytes()) phases = null;
    },
    clear() {
      outlines.clear();
      masks.prune(true);
      phases = null;
    },
    bytes: () => outlines.bytes() + masks.bytes(),
    geometry: () => outlines.fieldBytes() + masks.geometry() + (phases?.byteLength ?? 0)
  };
}
