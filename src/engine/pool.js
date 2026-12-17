export function surfaceBytes(c) {
  return c ? c.width * c.height * 4 : 0;
}
function overlayBytes(overlay) {
  let total = surfaceBytes(overlay?.g.canvas);
  if (overlay?.variants) for (const v of overlay.variants) total += surfaceBytes(v?.g.canvas);
  return total;
}
function layerBytes(item) {
  let total = surfaceBytes(item.plain?.g.canvas);
  for (const layer of item.layers ?? [])
    total +=
      surfaceBytes(layer.canvas ?? layer.g?.canvas) + overlayBytes(layer.overlay) + surfaceBytes(layer.plate);
  for (const layer of item.poses ?? []) total += surfaceBytes(layer?.g.canvas);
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
      if (v.item.p?.kind === 'pixel' || v.item.p?.kind === 'contour')
        for (let i = v.item.p.mount || v.item.p.kind === 'contour' ? 0 : 1; i < v.item.layers.length; i++) {
          const layer = v.item.layers[i];
          if (!layer.g) continue;
          layer.idle ??= t;
          if (t - layer.idle >= 2400) {
            size -= surfaceBytes(layer.g.canvas) + overlayBytes(layer.overlay) + surfaceBytes(layer.plate);
            if (i === 2) v.item.layers.pop();
            else v.item.layers[i] = {};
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
    // Allow one reference per visible pattern, plus a native hero variant and short reuse.
    setActiveCount(count) {
      capacity = Math.max(limit, count + 4);
    },
    has: (key) => entries.has(key),
    room: () => entries.size < capacity,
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
    auxiliaryBytes() {
      let total = 0;
      for (const entry of entries.values()) {
        const style = entry.item.layers?.[1]?.overlay?.style;
        if (style) total += style.width.byteLength + (style.ramp?.byteLength ?? 0);
      }
      return total;
    },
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
