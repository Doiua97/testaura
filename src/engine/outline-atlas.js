// Fixed 32x48 cell plus the one-pixel classic stroke. The source rectangle
// is always drawn with nearest-neighbour sampling, exactly like a single tile.
const W = 34,
  H = 50;
export const tileBytes = W * H * 4;
export function createOutlineAtlas(buffer) {
  const pages = new Set();
  let bytes = 0,
    live = 0,
    updates = 0,
    reuses = 0;
  let capacity = 32;
  function allocate() {
    let page;
    for (const p of pages)
      if (p.free.length) {
        page = p;
        break;
      }
    if (!page) {
      const cols = capacity >= 64 ? 8 : 4;
      const g = buffer(cols * W, (capacity / cols) * H);
      page = { g, cols, max: capacity, free: [] };
      for (let i = capacity - 1; i >= 0; i--) page.free.push(i);
      pages.add(page);
      bytes += capacity * tileBytes;
    }
    const index = page.free.pop();
    live++;
    return {
      page,
      index,
      u: (index % page.cols) * W,
      v: Math.floor(index / page.cols) * H,
      w: 32,
      h: 48,
      x: -1,
      y: -1,
      pad: 1,
    };
  }
  function unlink(f) {
    if (!f.poses) return;
    const set = f.poses.get(f.key);
    set.delete(f);
    if (!set.size) f.poses.delete(f.key);
    f.poses = null;
  }
  function release(f) {
    unlink(f);
    const page = f.page;
    f.page = null;
    f.sx = NaN;
    page.free.push(f.index);
    live--;
    if (page.free.length === page.max) {
      page.g.canvas.width = 0;
      pages.delete(page);
      bytes -= page.max * tileBytes;
    }
  }
  function spill(f) {
    const g = buffer(W, H);
    g.drawImage(f.page.g.canvas, f.u, f.v, W, H, 0, 0, W, H);
    const sx = f.sx;
    release(f);
    f.sx = sx;
    f.g = g;
  }
  function paint(f, sheet, image, sx, sy, colour) {
    unlink(f);
    const poses = (sheet.stamps ??= new Map());
    const key = sy * 65536 + sx;
    let set = poses.get(key);
    if (!set) poses.set(key, (set = new Set()));
    const from = set.size ? set.values().next().value : null;
    const g = f.page.g,
      x = f.u,
      y = f.v;
    g.clearRect(x, y, W, H);
    // An opaque tint preserves every alpha value, including translucent edges.
    // Reuse a resident pose for other palettes without reading back any pixels.
    if (from) {
      g.drawImage(from.page.g.canvas, from.u, from.v, W, H, x, y, W, H);
      reuses++;
    } else {
      g.drawImage(image, sx, sy, 32, 48, x, y + 1, 32, 48);
      g.drawImage(image, sx, sy, 32, 48, x + 2, y + 1, 32, 48);
      g.drawImage(image, sx, sy, 32, 48, x + 1, y, 32, 48);
      g.drawImage(image, sx, sy, 32, 48, x + 1, y + 2, 32, 48);
    }
    g.save();
    g.beginPath();
    g.rect(x, y, W, H);
    g.clip();
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = colour;
    g.fillRect(x, y, W, H);
    g.restore();
    f.poses = poses;
    f.key = key;
    set.add(f);
    updates++;
  }
  return {
    allocate,
    paint,
    release,
    spill,
    sparse: () => live > 0 && live < 8,
    configure(n) {
      if (![0, 16, 32, 64, 128].includes(n)) throw Error('Nieobsługiwany rozmiar strony');
      capacity = n;
    },
    enabled: () => capacity > 0,
    overhead: () => bytes - live * tileBytes,
    stats: () => ({ pages: pages.size, bytes, live, updates, reuses }),
    reset() {
      updates = reuses = 0;
    },
  };
}
