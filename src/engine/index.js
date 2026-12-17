// One lazy module for all pixel patterns, including the outline preview.
export function createEngine({ loadModule, notify = () => {} }) {
  let renderer,
    pending = false,
    failed = false,
    closed = false;
  const wanted = new Set();
  function load() {
    if (closed || !wanted.size || renderer || pending || failed) return;
    pending = true;
    Promise.resolve()
      .then(() => loadModule('pixel'))
      .then((mod) => {
        if (closed) return;
        renderer = mod.createRenderer();
        renderer.setActiveCount?.(wanted.size);
      })
      .catch((error) => {
        if (!closed) {
          failed = true;
          console.warn('[Aura Lab]', error);
        }
      })
      .finally(() => {
        pending = false;
        if (!closed) notify();
      });
  }
  function request(presets) {
    if (closed) return;
    if (presets.length === wanted.size) {
      let i = 0;
      for (const id of wanted) {
        if (presets[i]?.id !== id || presets[i]?.kind !== 'pixel') break;
        i++;
      }
      if (i === presets.length) return;
    }
    const before = wanted.size;
    wanted.clear();
    for (const p of presets) if (p?.kind === 'pixel') wanted.add(p.id);
    if (before !== wanted.size) renderer?.setActiveCount?.(wanted.size);
    load();
  }
  function reset(keep) {
    renderer?.reset();
    request(keep ? [keep] : []);
  }
  return {
    request,
    reset,
    suspend: () => reset(),
    setTrial: () => renderer?.reset(),
    dispose() {
      reset();
      closed = true;
      renderer = null;
    },
    ready: (p) => p?.kind === 'pixel' && !!renderer,
    renderer: () => renderer,
    loading: () => Number(pending && !closed),
    hasErrors: () => failed && !!wanted.size,
    failed: (id) => failed && wanted.has(id),
    retry() {
      failed = false;
      load();
      notify();
    },
    prune: (t) => renderer?.prune?.(t),
    stats: () => ({
      pixelBytes: renderer?.bytes?.() ?? 0,
      geometryBytes: renderer?.geometryBytes?.() ?? 0,
      buffers: renderer?.layers?.() ?? 0,
      loading: Number(pending && !closed),
      errors: Number(failed && !!wanted.size),
    }),
  };
}
