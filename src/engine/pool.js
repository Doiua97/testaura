export function surfaceBytes(c) {
  return c ? c.width * c.height * 4 : 0;
}
function layerBytes(item) {
  let total =
    surfaceBytes(item.base) +
    surfaceBytes(item.upper) +
    surfaceBytes(item.sky) +
    surfaceBytes(item.plain?.g.canvas);
  for (const layer of item.layers ?? []) total += surfaceBytes(layer.canvas ?? layer.g?.canvas);
  for (const part of item.parts ?? []) total += surfaceBytes(part.tile);
  return total;
}
// The reserve is soft. Never evict active layers just to meet a byte target.
export function createPool(limit, reserve = Infinity) {
  const entries = new Map();
  let newest,
    capacity = limit;
  function bytes() {
    let n = 0;
    for (const entry of entries.values()) n += layerBytes(entry.item);
    return n;
  }
  function prune(t) {
    let size = bytes();
    for (const [k, v] of entries) {
      if (v.used === null || t < v.used) v.used = t;
      const idle = t - v.used;
      if (idle > 4800 || (idle > 1800 && size > reserve)) {
        if (newest === v) newest = undefined;
        entries.delete(k);
        size -= layerBytes(v.item);
        continue;
      }
      const plain = v.item.plain;
      if (plain) {
        plain.idle ??= t;
        if (t - plain.idle >= 2400) {
          size -= surfaceBytes(plain.g.canvas);
          delete v.item.plain;
        }
      }
    }
  }
  return {
    // Allow one reference per visible pattern, plus a native hero variant and short reuse.
    setActiveCount(count) {
      capacity = Math.max(limit, count + 4);
    },
    get(key, create) {
      let entry = entries.get(key);
      if (entry && entry === newest) {
        entry.used = null;
        return entry.item;
      }
      if (entry) entries.delete(key);
      else {
        entry = { item: create(), used: null };
        while (entries.size >= capacity) entries.delete(entries.keys().next().value);
      }
      entry.used = null;
      entries.set(key, entry);
      newest = entry;
      return entry.item;
    },
    bytes,
    prune,
    clear() {
      entries.clear();
      newest = undefined;
    },
    size() {
      return entries.size;
    },
  };
}

// A colour may be shared by unrelated effects. Track its use independently of individual layers.
export function createLightPool(create) {
  const entries = new Map();
  let bytes = 0;
  return {
    get(colour) {
      let entry = entries.get(colour);
      if (!entry) {
        const canvas = create(colour);
        bytes += surfaceBytes(canvas);
        entries.set(colour, (entry = { canvas, used: null }));
      }
      entry.used = null;
      return entry.canvas;
    },
    prune(t) {
      for (const [colour, entry] of entries) {
        entry.used ??= t;
        if (t - entry.used > 3200) {
          bytes -= surfaceBytes(entry.canvas);
          entries.delete(colour);
        }
      }
    },
    bytes: () => bytes,
    clear() {
      entries.clear();
      bytes = 0;
    },
  };
}
