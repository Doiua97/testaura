import { createMapAdapter } from './map.js';

// The panel owns its local snapshot of assignments. No request or catalogue lookup in the draw loop.
export function createAssignedScene({
  runtime,
  now,
  getCanvas,
  onError,
  assignments,
  accountOf = (actor) => actor?.d?.account,
}) {
  const resolve = (actor) => {
    const id = accountOf(actor);
    if (typeof id !== 'string' && typeof id !== 'number') return;
    if (typeof id === 'number' && (!Number.isSafeInteger(id) || id < 1)) return;
    if (typeof id === 'string' && !/^[1-9][0-9]*$/.test(id)) return;
    const preset = assignments.get(String(id));
    if (preset?.id && ['pixel', 'contour'].includes(preset.kind)) return preset;
  };
  const scene = createMapAdapter({
    runtime,
    now,
    getCanvas,
    onError,
    resolve,
    settings: { scale: 100 },
  });
  scene.prepare = (actors, hero) => {
    const own = hero && resolve(hero);
    const known = new Map();
    for (const actor of actors) {
      const pattern = resolve(actor);
      if (pattern) {
        if (pattern !== own) known.set(pattern.id, pattern);
        runtime.anticipateActor?.(actor, pattern);
      }
    }
    if (own) runtime.anticipate?.([own], true);
    if (known.size) runtime.anticipate?.([...known.values()], false);
  };
  return scene;
}
