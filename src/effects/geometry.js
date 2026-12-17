// Partition a fixed 96 KiB typed-array budget. A changing arc must not evict scratch buffers.
export function createGeometry() {
  const ellipses = new Map(),
    rings = new Map(),
    arcs = new Map(),
    arrays = new Map();
  let arcBytes = 0,
    ringBytes = 0,
    widthBytes = 0,
    arrayBytes = 0;
  function arc(n, start, len) {
    if (
      n < 1 ||
      n > 384 ||
      !(
        (start === 0 && (len === Math.PI || (len === 2 * Math.PI && n <= 32))) ||
        (start === Math.PI && len === Math.PI)
      )
    )
      return;
    const key = n * 4 + (start ? 2 : len === Math.PI ? 1 : 0);
    let points = arcs.get(key);
    if (points || arcs.size >= 48 || arcBytes + 16 * (n + 1) > 64 * 1024) return points;
    // Same expression and precision as the uncached path, including the end point.
    points = new Float64Array(2 * (n + 1));
    for (let j = 0; j <= n; j++) {
      const v = start + (len * j) / n;
      points[2 * j] = Math.cos(v);
      points[2 * j + 1] = Math.sin(v);
    }
    arcs.set(key, points);
    arcBytes += points.byteLength;
    return points;
  }
  function widths(r, ry) {
    if (r >= 128 || ry >= 128) return;
    const key = Number.isInteger(r) ? r * 128 + ry : ry === Math.max(1, Math.round(r)) ? -r : 0;
    if (!key) return;
    let a = ellipses.get(key);
    if (a || ellipses.size >= 384 || widthBytes + ry + 1 > 8192) return a;
    a = new Uint8Array(ry + 1);
    for (let i = 0; i <= ry; i++) a[i] = Math.round(r * Math.sqrt(Math.max(0, 1 - (i * i) / (ry * ry))));
    ellipses.set(key, a);
    widthBytes += a.byteLength;
    return a;
  }
  // Slots are borrowed only during one synchronous effect call.
  function scratch(slot, size) {
    let a = arrays.get(slot);
    if (a?.length === size) return a;
    a = new Float64Array(size);
    if (!arrays.has(slot) && arrays.size < 16 && arrayBytes + a.byteLength <= 8192) {
      arrays.set(slot, a);
      arrayBytes += a.byteLength;
    }
    return a;
  }
  // Same renderer and animation time, independent of how many directions are visible.
  // A motion builder owns one scratch slot and must be a pure function of time.
  const times = new WeakMap();
  function motion(time, size, build) {
    const data = scratch(build, size);
    if (times.get(data) !== time) {
      build(data, time);
      times.set(data, time);
    }
    return data;
  }
  function keepRing(key, rects) {
    if (ringBytes + rects.length * 2 > 16384 || rings.has(key) || rings.size >= 64) return;
    const data = new Int16Array(rects);
    rings.set(key, data);
    ringBytes += data.byteLength;
  }
  return {
    arc,
    widths,
    scratch,
    motion,
    rings,
    keepRing,
    canStoreRing: () => ringBytes < 15360 && rings.size < 64,
    bytes: () => arcBytes + ringBytes + widthBytes + arrayBytes,
    clear() {
      for (const map of [arcs, ellipses, rings, arrays]) map.clear();
      arcBytes = ringBytes = widthBytes = arrayBytes = 0;
    },
  };
}
