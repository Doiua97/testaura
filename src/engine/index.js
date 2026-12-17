import { createDynamics } from './dynamics.js';
import { createPreparation } from './preparation.js';
// One lifecycle for both families. A failed transfer never blocks the other family.
export function createEngine({
  loadModule,
  notify = () => {},
  requestIdle,
  cancelIdle,
  clock = () => performance.now(),
}) {
  let closed = false,
    dynamics;
  const reserve = { limit: 512 * 1024, ceiling: 3 * 1024 * 1024, used: 0, requestIdle, cancelIdle, clock };
  const preparation = createPreparation({ requestIdle, cancelIdle, clock, renderer: (p) => of(p)?.renderer });
  function family(module, factory) {
    let renderer = null,
      pending = false,
      failed = false;
    const wanted = new Set();
    function load(predicted = false) {
      if (closed || (!predicted && !wanted.size) || renderer || pending || failed) return;
      pending = true;
      Promise.resolve()
        .then(() => loadModule(module))
        .then((mod) => {
          if (closed) return;
          renderer = mod[factory](reserve);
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
          if (!closed) {
            preparation.schedule();
            notify();
          }
        });
    }
    return {
      wanted,
      load,
      get renderer() {
        return renderer;
      },
      get pending() {
        return pending && !closed;
      },
      get error() {
        return failed && wanted.size > 0;
      },
      retry() {
        failed = false;
        load();
      },
      close() {
        renderer = null;
      },
    };
  }
  const pixel = family('pixel', 'createRenderer'),
    contour = family('map', 'createMapRenderer');
  const modules = [pixel, contour];
  const of = (p) => (p?.kind === 'pixel' ? pixel : p?.kind === 'contour' ? contour : null);
  const last = [];
  function request(presets) {
    if (closed) return;
    if (last.length === presets.length) {
      let i = 0;
      while (i < last.length && last[i] === presets[i]) i++;
      if (i === last.length) return;
    }
    last.length = presets.length;
    for (let i = 0; i < last.length; i++) last[i] = presets[i];
    for (const entry of modules) entry.wanted.clear();
    for (const p of presets) of(p)?.wanted.add(p.id);
    for (const entry of modules) {
      entry.renderer?.setActiveCount?.(entry.wanted.size);
      entry.load();
    }
  }
  function clear() {
    preparation.stop();
    dynamics?.clear();
    dynamics = null;
    for (const mod of modules) mod.renderer?.reset();
  }
  function reset(keep) {
    clear();
    request(keep ? [keep] : []);
  }
  return {
    request,
    dynamics: () => (dynamics ??= createDynamics()),
    // Predicted assignments do not displace live entries or change the active set.
    cancelPreparation: preparation.stop,
    anticipateActor(actor, p) {
      if (!closed && requestIdle && of(p)) {
        preparation.actor(actor, p);
        preparation.schedule();
      }
    },
    arrived: preparation.arrived,
    anticipate(presets, allowSky = true) {
      if (closed) return;
      for (const p of presets) {
        const m = of(p);
        if (!m) continue;
        m.load(true);
        if (requestIdle) preparation.add(p, allowSky);
      }
      preparation.schedule();
    },
    reset,
    suspend: () => reset(),
    setTrial: clear,
    dispose() {
      reset();
      closed = true;
      for (const mod of modules) mod.close();
    },
    ready: (p) => !!of(p)?.renderer,
    renderer: (p) => of(p)?.renderer,
    loading: () => Number(pixel.pending) + Number(contour.pending),
    hasErrors: () => pixel.error || contour.error,
    failed: (id) => modules.some((m) => m.error && m.wanted.has(id)),
    retry() {
      for (const m of modules) m.retry();
      notify();
    },
    prune(t) {
      dynamics?.prune(t);
      for (const m of modules) m.renderer?.prune?.(t);
    },
    stats() {
      const fx = dynamics?.stats();
      const a = pixel.renderer,
        b = contour.renderer,
        mapBytes = b?.bytes?.() ?? 0;
      return {
        walkReserve: reserve.used,
        motionActors: fx?.actors ?? 0,
        motionAtlases: fx?.patterns ?? 0,
        motionBytes: (fx?.geometry ?? 0) + (fx?.bytes ?? 0),
        pixelBytes: (a?.bytes?.() ?? 0) + mapBytes + (fx?.bytes ?? 0),
        mapBytes,
        geometryBytes: (a?.geometryBytes?.() ?? 0) + (b?.geometryBytes?.() ?? 0) + (fx?.geometry ?? 0),
        buffers: (a?.layers?.() ?? 0) + (b?.layers?.() ?? 0),
        loading: Number(pixel.pending) + Number(contour.pending),
        errors: Number(pixel.error) + Number(contour.error),
      };
    },
  };
}
