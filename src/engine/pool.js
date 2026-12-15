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
  for (const layer of item.poses ?? []) total += surfaceBytes(layer?.g.canvas);
  for (const part of item.parts ?? []) total += surfaceBytes(part.tile);
  return total;
}
// The reserve is soft. Never evict active layers just to meet a byte target.
export function createPool(limit, reserve = Infinity) {
  const entries = new Map();
  let serial = 0,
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
        entries.delete(k);
        size -= layerBytes(v.item);
        continue;
      }
      if (v.item.p?.kind === 'pixel')
        for (let i = v.item.p.mount ? 0 : 1; i < 2; i++) {
          const layer = v.item.layers[i];
          if (!layer.g) continue;
          layer.idle ??= t;
          if (t - layer.idle >= 2400) {
            size -= surfaceBytes(layer.g.canvas);
            v.item.layers[i] = {};
          }
        }
      const poses = v.item.poses;
      if (poses)
        for (let i = 0; i < poses.length; i++) {
          const layer = poses[i];
          if (!layer) continue;
          layer.idle ??= t;
          if (t - layer.idle >= 2400) {
            size -= surfaceBytes(layer.g.canvas);
            poses[i] = null;
          }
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
    geometryBytes() {
      let total = 0;
      for (const { item } of entries.values())
        for (const layer of item.layers ?? []) total += layer.dust?.byteLength ?? 0;
      return total;
    },
    // Allow one reference per visible pattern, plus a native hero variant and short reuse.
    setActiveCount(count) {
      capacity = Math.max(limit, count + 4);
    },
    get(key, create) {
      let entry = entries.get(key);
      if (!entry) {
        entry = { item: create() };
        // Scan only on eviction. Hot layers keep their Map slots on every hit.
        while (entries.size >= capacity) {
          let oldest = Infinity,
            remove;
          for (const [id, value] of entries)
            if (value.serial < oldest) {
              oldest = value.serial;
              remove = id;
            }
          entries.delete(remove);
        }
        entries.set(key, entry);
      }
      entry.serial = ++serial;
      entry.used = null;
      return entry.item;
    },
    bytes,
    prune,
    clear() {
      entries.clear();
      serial = 0;
    },
    size() {
      return entries.size;
    },
  };
}

// A colour may be shared by unrelated effects. Track its use independently of individual layers.
export function createLightPool(create, reserve = 512 * 1024) {
  const entries = new Map();
  let bytes = 0;
  function drop(colour) {
    const entry = entries.get(colour);
    if (!entry) return;
    bytes -= surfaceBytes(entry.canvas);
    entry.canvas.width = 0;
    entries.delete(colour);
  }
  return {
    has: (colour) => entries.has(colour),
    drop,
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
      // Never discard a live colour, even under pressure. Sweep obsolete colours sooner.
      const ttl = bytes > reserve ? 800 : 1600;
      for (const [colour, entry] of entries) {
        entry.used ??= t;
        if (t - entry.used >= ttl) drop(colour);
      }
    },
    bytes: () => bytes,
    clear() {
      for (const entry of entries.values()) entry.canvas.width = 0;
      entries.clear();
      bytes = 0;
    },
  };
}
