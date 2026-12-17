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
  return createMapAdapter({
    runtime,
    now,
    getCanvas,
    onError,
    resolve,
    settings: { scale: 100 },
  });
}
