export function simulation(catalog, state) {
  let seed = 1;
  const all = [...catalog.values()];
  const groups = {
    mixed: all,
    pixel: all.filter((p) => p.kind === 'pixel'),
    hd: all.filter((p) => p.kind === 'hd'),
  };
  function resolve(actor, self) {
    if (self || state.mode === 'same') return catalog.get(state.id);
    if (!state.others) return;
    const choices = groups[state.mode] || all;
    const id = String(actor.d?.id ?? actor.getId?.() ?? '');
    let hash = seed;
    for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    return choices[(hash >>> 0) % choices.length];
  }
  return {
    resolve,
    shuffle() {
      seed = (Math.random() * 0xffffffff) >>> 0;
    },
  };
}
