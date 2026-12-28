import { clipEdge } from './outfit.js';
import { createOutlines } from "./outlines.js";
import { createMasks } from "./masks.js";
// The 2px band uses the exact squared distances 1, 2, 4 and 5 of the authored sprite.
// Keep the geometry per outfit cell. Recolour it only when the animation tick changes.
export function createPixelEdge(buffer, reserve) {
  const masks = createMasks(), width = 36, height = 52, n = width * height;
  const size = n / 4, frameSize = n * 4 + size;
  const budget = typeof reserve === 'object' ? reserve : {used: 0, limit: reserve ?? 256 * 1024};
  let phases, scratch, extra = 0;

  // One colour surface per stacked outfit. Cache only the visited cells, in LRU order.
  // The first band is charged to the frame, subsequent bands to the shared walk reserve.
  function select(frame, key) {
    const cells = frame.cells ??= new Map();
    const hit = cells.get(key);
    if (hit) {
      cells.delete(key);
      cells.set(key, hit);
      frame.band = hit;
      return true;
    }
    if (cells.size && (cells.size >= 32 || budget.used + size > budget.limit)) {
      const oldest = cells.keys().next().value;
      frame.band = cells.get(oldest);
      cells.delete(oldest);
    } else {
      if (cells.size) {
        extra += size;
        budget.used += size;
      }
      frame.band = new Uint8Array(size);
    }
    cells.set(key, frame.band);
    return false;
  }
  const outlines = createOutlines(buffer, budget, {
    size: frameSize,
    release(frame) {
      if (frame.cells) {
        const bytes = (frame.cells.size - 1) * size;
        extra -= bytes;
        budget.used -= bytes;
      }
      if (frame.g) frame.g.canvas.width = 0;
    },
    capture(frame, image, sx, sy, sheet, stats) {
      frame.tick = -1;
      if (sheet?.stacked && select(frame, sy * 128 + sx)) return;
      const rows = masks.read(image, sx, sy, sheet, stats);
      frame.g ??= buffer(width, height);
      const band = scratch ??= new Uint8Array(n);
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
      // Empty/interior, axial, diagonal, outer glow. Distances 4 and 5
      // have identical colour and alpha at every tick.
      const packed = frame.band ??= new Uint8Array(size);
      for (let k = 0; k < size; k++) {
        let bits = 0;
        for (let j = 0; j < 4; j++) {
          const d = band[k * 4 + j] - 1;
          if (d > 0) bits |= Math.min(3, d) << (j * 2);
        }
        packed[k] = bits;
      }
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
      for (let k = 0; k < size; k++) {
        for (let bits = o.band[k], i = k * 4; bits; bits >>= 2, i++) {
          const d = bits & 3;
          if (!d) continue;
          const wave = Math.sin(4 * (tick / 30) + phases[i]);
          g.globalAlpha = d > 2 ? 0.38 + 0.15 * wave : 1;
          g.fillStyle = d > 2 ? p.metal : d === 1 ? wave > -0.35 ? p.light : p.c : p.alt;
          g.fillRect(i % width, Math.floor(i / width), 1, 1);
        }
      }
      g.globalAlpha = 1;
      o.tick = tick;
      o.style = p;
    }
    ctx.save();
    try {
      if (f.scale !== 1) ctx.scale(1 / f.scale, 1 / f.scale);
      clipEdge(ctx, f);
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
      if (!outlines.fieldBytes()) phases = scratch = null;
    },
    clear() {
      outlines.clear();
      masks.prune(true);
      phases = scratch = null;
    },
    // The reserve tracks both storage classes. Report Canvas and typed arrays separately.
    bytes: () => outlines.bytes() - outlines.fieldBytes() / frameSize * size + masks.bytes(),
    geometry: () => outlines.fieldBytes() / frameSize * size + extra +
      (scratch?.byteLength ?? 0) + masks.geometry() + (phases?.byteLength ?? 0)
  };
}
