// Inputs are supplied by the host. There is no dependency on NI, Tampermonkey or the Lab UI.
export function createEngine({ loadModule, loadPair, notify = () => {} }) {
  const modules = new Map(),
    renderers = new Map(),
    images = new Map(),
    idle = new Map(),
    pending = new Map(),
    failed = new Map();
  let needNames = true,
    testing = false,
    trimNext = false;
  let wanted = new Map(),
    closed = false;
  const ready = (p) => !!p && renderers.has(p.kind) && (p.kind === 'pixel' || images.has(p.id));
  const renderer = (p) => renderers.get(p.kind);
  const nameReady = (p) => p.kind === 'pixel' || !!images.get(p.id)?.name;
  function capacity(kind) {
    const renderer = renderers.get(kind);
    if (!renderer?.setActiveCount) return;
    let count = 0;
    for (const p of wanted.values()) if (p.kind === kind) count++;
    renderer.setActiveCount(count);
  }
  function drop(key) {
    images.delete(key);
    idle.delete(key);
  }
  function ensure(kind) {
    if (!modules.has(kind)) {
      const task = Promise.resolve()
        .then(() => loadModule(kind))
        .then((mod) => {
          if (!closed) {
            renderers.set(kind, mod.createRenderer(images));
            capacity(kind);
          }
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
      if (!wanted.has(key) && ++spare > 3) drop(key);
    }
  }
  function pump() {
    if (closed) return;
    for (const [id, p] of wanted) {
      if ((ready(p) && (!needNames || nameReady(p))) || pending.has(id) || failed.has(id)) continue;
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
          const names = needNames;
          const [, pair] = await Promise.all([ensure(p.kind), loadPair(p, signal, names, images.get(id))]);
          if (!pair?.art || (names && !pair.name)) throw Error('Niekompletna grafika HD');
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
  function request(presets, withNames = needNames) {
    if (closed) return;
    const modeChanged = needNames !== withNames;
    needNames = withNames;
    if (modeChanged && !needNames) for (const id of failed.keys()) if (images.has(id)) failed.delete(id);
    if (!modeChanged && presets.length === wanted.size) {
      let i = 0;
      for (const p of wanted.values()) {
        if (p !== presets[i]) break;
        i++;
      }
      if (i === presets.length) return;
    }
    const next = new Map(presets.filter(Boolean).map((p) => [p.id, p]));
    if (!modeChanged && next.size === wanted.size && [...next.keys()].every((id) => wanted.has(id))) return;
    wanted = next;
    for (const kind of renderers.keys()) capacity(kind);
    for (const [id, controller] of pending)
      if (!wanted.has(id)) {
        pending.delete(id);
        controller.abort();
      }
    for (const id of failed.keys()) if (!wanted.has(id)) failed.delete(id);
    for (const id of wanted.keys())
      if (images.has(id)) {
        if (needNames || idle.get(id)?.spare) idle.delete(id);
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
    idle.clear();
    request(keep ? [keep] : []);
    for (const id of images.keys()) if (id !== keep?.id) images.delete(id);
    for (const r of renderers.values()) r.reset();
  }
  function suspend(keep) {
    // Cancel work even if the hero was still loading. Keep at most one already decoded image pair.
    const pair = keep && images.get(keep.id);
    reset();
    if (pair) images.set(keep.id, pair);
  }
  function dispose() {
    reset();
    closed = true;
    renderers.clear();
    modules.clear();
  }
  function prune(t) {
    // Limit both count and lifetime of spare assets. A live aura may lose just its unused plate.
    if (!testing)
      for (const [id, pair] of images) {
        const spare = !wanted.has(id);
        if (!spare && (needNames || !pair.name)) {
          idle.delete(id);
          continue;
        }
        const since = idle.get(id);
        if (!since || since.spare !== spare || t < since.t) {
          idle.set(id, { spare, t });
          continue;
        }
        if (t - since.t < 4800) continue;
        if (spare) drop(id);
        else {
          images.set(id, { art: pair.art, name: null });
          idle.delete(id);
        }
      }
    for (const renderer of renderers.values()) renderer.prune?.(t);
  }
  function setTrial(value) {
    testing = value;
    trimNext = !value;
    // Keep decoded images between scenarios, but measure only this scenario's surfaces.
    for (const r of renderers.values()) r.reset();
  }
  function stats() {
    let decoded = 0,
      activeDecoded = 0;
    for (const [id, { art, name }] of images) {
      const texture = 4 * art.width * art.height,
        plate = name ? 4 * name.width * name.height : 0;
      decoded += texture + plate;
      if (wanted.has(id)) activeDecoded += texture + (needNames ? plate : 0);
    }
    return {
      activeDecoded,
      textures: images.size,
      hdBytes: renderers.get('hd')?.bytes?.() ?? 0,
      geometryBytes:
        (renderers.get('pixel')?.geometryBytes?.() ?? 0) + (renderers.get('hd')?.geometryBytes?.() ?? 0),
      lightBytes: renderers.get('hd')?.lightBytes?.() ?? 0,
      pixelBytes: renderers.get('pixel')?.bytes?.() ?? 0,
      decoded,
      loading: pending.size,
      errors: failed.size,
      buffers: [...renderers.values()].reduce((n, r) => n + r.layers(), 0),
    };
  }
  return {
    request(presets, withNames) {
      request(presets, withNames);
      if (trimNext) {
        trimNext = false;
        trim();
      }
    },
    setTrial,
    loading: () => pending.size,
    ready,
    nameReady,
    renderer,
    reset,
    suspend,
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
