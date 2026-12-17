export function simulation(catalog, state) {
  let seed = 1;
  const assignments = new WeakMap();
  const all = [...catalog.values()];
  const pixel = all.filter((p) => p.kind === 'pixel'),
    contours = all.filter((p) => p.kind === 'contour');
  function resolve(actor, self) {
    if (self || state.mode === 'same') return catalog.get(state.id);
    if (!state.others) return;
    const choices = state.mode === 'mixed' ? all : state.mode === 'contour' ? contours : pixel;
    const key = actor.d?.id ?? actor.getId?.();
    const previous = assignments.get(actor);
    if (previous && previous.key === key && previous.seed === seed && previous.choices === choices)
      return previous.p;
    const id = String(key ?? '');
    let hash = seed;
    for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    const p = choices[(hash >>> 0) % choices.length];
    assignments.set(actor, { key, choices, seed, p });
    return p;
  }
  return {
    resolve,
    shuffle() {
      seed = (Math.random() * 0xffffffff) >>> 0;
    },
  };
}
