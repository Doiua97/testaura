// One timeline, invalidation rule and optional measurement for every drawing style.
export function updateLayer(active, layer, t, front, frame, draw, mask = 0) {
  const tick = Math.floor(t * 30);
  if (layer.tick === tick && Math.abs(layer.mask - mask) <= 1e-8) return false;
  const probe = frame?.probe;
  const start = probe?.now();
  draw(active, layer, tick / 30, front, mask);
  if (probe) probe.ms += probe.now() - start;
  layer.mask = mask;
  layer.tick = tick;
  return true;
}
