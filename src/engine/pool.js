export function createPool(limit) {
  const entries = new Map();
  return {
    get(key, create) {
      let item = entries.get(key);
      if (item) entries.delete(key);
      else {
        item = create();
        if (entries.size >= limit) entries.delete(entries.keys().next().value);
      }
      entries.set(key, item);
      return item;
    },
    clear() {
      entries.clear();
    },
    size() {
      return entries.size;
    },
  };
}
