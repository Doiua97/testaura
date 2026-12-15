// Inputs are supplied by the host. There is no dependency on NI, Tampermonkey or the Lab UI.
export function createEngine({ loadModule, loadPair, notify = () => {} }) {
  const modules = new Map(),
    renderers = new Map(),
    images = new Map(),
    pending = new Map(),
    failed = new Map();
  let testing = false,
    trimNext = false;
  let wanted = new Map(),
    closed = false;
  const ready = (p) => !!p && renderers.has(p.kind) && (p.kind === 'pixel' || images.has(p.id));
  const renderer = (p) => renderers.get(p.kind);
  function ensure(kind) {
    if (!modules.has(kind)) {
      const task = Promise.resolve()
        .then(() => loadModule(kind))
        .then((mod) => {
          if (!closed) renderers.set(kind, mod.createRenderer(images));
        })
        .catch((err) => {
          modules.delete(kind);
          throw err;
        });
      modules.set(kind, task);
    }
    return modules.get(kind);
  }
  function trim() {
    if (testing) return;
    let spare = 0;
    for (const key of [...images.keys()].reverse()) {
      if (!wanted.has(key) && ++spare > 3) images.delete(key);
    }
  }
  function pump() {
    if (closed) return;
    for (const [id, p] of wanted) {
      if (ready(p) || pending.has(id) || failed.has(id)) continue;
      if (pending.size >= 3) break;
      const controller = new AbortController();
      pending.set(id, controller);
      const { signal } = controller;
      Promise.resolve()
        .then(async () => {
          if (signal.aborted) return;
          if (p.kind === 'pixel') {
            await ensure(p.kind);
            return;
          }
          const [, pair] = await Promise.all([ensure(p.kind), loadPair(p, signal)]);
          if (!signal.aborted) images.set(id, pair);
        })
        .catch((error) => {
          if (!signal.aborted) {
            controller.abort();
            failed.set(id, error);
            console.warn('[Aura Lab]', id, error);
          }
        })
        .finally(() => {
          if (pending.get(id) !== controller) return;
          pending.delete(id);
          trim();
          pump();
          notify();
        });
    }
  }
  function request(presets) {
    if (closed) return;
    if (presets.length === wanted.size) {
      let i = 0;
      for (const p of wanted.values()) {
        if (p !== presets[i]) break;
        i++;
      }
      if (i === presets.length) return;
    }
    const next = new Map(presets.filter(Boolean).map((p) => [p.id, p]));
    if (next.size === wanted.size && [...next.keys()].every((id) => wanted.has(id))) return;
    wanted = next;
    for (const [id, controller] of pending)
      if (!wanted.has(id)) {
        pending.delete(id);
        controller.abort();
      }
    for (const id of failed.keys()) if (!wanted.has(id)) failed.delete(id);
    for (const id of wanted.keys())
      if (images.has(id)) {
        const value = images.get(id);
        images.delete(id);
        images.set(id, value);
      }
    trim();
    pump();
  }
  // Keep the hero's texture across maps, but drop the previous crowd and all frame buffers.
  function reset(keep) {
    testing = trimNext = false;
    request(keep ? [keep] : []);
    for (const id of images.keys()) if (id !== keep?.id) images.delete(id);
    for (const r of renderers.values()) r.reset();
  }
  function dispose() {
    reset();
    closed = true;
    renderers.clear();
    modules.clear();
  }
  function prune(t) {
    for (const renderer of renderers.values()) renderer.prune?.(t);
  }
  function setTrial(value) {
    testing = value;
    trimNext = !value;
    // Keep decoded images between scenarios, but measure only this scenario's surfaces.
    for (const r of renderers.values()) r.reset();
  }
  function stats() {
    const decoded = [...images.values()].reduce(
      (sum, { art, name }) => sum + 4 * (art.width * art.height + name.width * name.height),
      0,
    );
    let activeDecoded = 0;
    for (const [id, { art, name }] of images)
      if (wanted.has(id)) activeDecoded += 4 * (art.width * art.height + name.width * name.height);
    return {
      activeDecoded,
      textures: images.size,
      hdBytes: renderers.get('hd')?.bytes?.() ?? 0,
      pixelBytes: renderers.get('pixel')?.bytes?.() ?? 0,
      decoded,
      loading: pending.size,
      errors: failed.size,
      buffers: [...renderers.values()].reduce((n, r) => n + r.layers(), 0),
    };
  }
  return {
    request(presets) {
      request(presets);
      if (trimNext) {
        trimNext = false;
        trim();
      }
    },
    setTrial,
    loading: () => pending.size,
    ready,
    renderer,
    reset,
    dispose,
    stats,
    hasErrors: () => failed.size > 0,
    prune,
    failed: (id) => failed.has(id),
    retry() {
      failed.clear();
      pump();
      notify();
    },
  };
}
