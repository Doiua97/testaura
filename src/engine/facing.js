// Coordinates belong to the map. A panning viewport must never turn a stationary wearer.
export function createFacing() {
  let actors = new WeakMap();
  function read(raw) {
    if (raw === 'S') return 0;
    if (raw === 'W') return 1;
    if (raw === 'E') return 2;
    if (raw === 'N') return 3;
    const dir = typeof raw === 'string' && /^[0-3]$/.test(raw) ? Number(raw) : raw;
    return Number.isInteger(dir) && dir >= 0 && dir <= 3 ? dir : null;
  }
  return {
    get(h, x, y) {
      // NI uses this very field to select the visible sprite row, even on a turn in place.
      const sprite = read(h.dir);
      if (sprite !== null) return sprite;
      const dir = read(h.d?.dir);
      let a = actors.get(h);
      if (!a || a.id !== h.d?.id) {
        a = { x, y, id: h.d?.id, dir, view: dir ?? 0 };
        actors.set(h, a);
        return a.view;
      }
      const dx = x - a.x,
        dy = y - a.y,
        ax = Math.abs(dx),
        ay = Math.abs(dy);
      // Actual movement wins over a delayed or permanently stale sprite row.
      if (Math.max(ax, ay) > 2) a.view = dir ?? 0;
      else if (ax > 0.0001 || ay > 0.0001) {
        if (ax > ay) a.view = dx < 0 ? 1 : 2;
        else if (ay > ax) a.view = dy < 0 ? 3 : 0;
        else if (dir !== null) a.view = dir;
      } else if (dir !== null && dir !== a.dir) a.view = dir;
      a.x = x;
      a.y = y;
      a.dir = dir;
      return a.view;
    },
    clear() {
      actors = new WeakMap();
    },
  };
}

// Environmental art rotates about the boots. Overlays and the character stay upright.
export function orient(g, dir) {
  if (dir === 3) g.scale(-1, 1);
  else if (dir === 1 || dir === 2) {
    const side = dir === 1 ? 1 : -1;
    g.transform(0.82 * side, 0.07, -0.21 * side, 1, 0, 0);
  }
}
