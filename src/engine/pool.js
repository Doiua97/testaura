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
  let newest;
  function bytes() {
    let n = 0;
    for (const entry of entries.values()) n += layerBytes(entry.item);
    return n;
  }
  function prune(t) {
    let size = bytes();
    for (const [k, v] of entries) {
      if (v.used === null) v.used = t;
      const idle = t - v.used;
      if (idle > 10000 || (idle > 1800 && size > reserve)) {
        if (newest === v) newest = undefined;
        entries.delete(k);
        size -= layerBytes(v.item);
      }
    }
  }
  return {
    get(key, create) {
      let entry = entries.get(key);
      if (entry && entry === newest) {
        entry.used = null;
        return entry.item;
      }
      if (entry) entries.delete(key);
      else {
        entry = { item: create(), used: null };
        if (entries.size >= limit) entries.delete(entries.keys().next().value);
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
