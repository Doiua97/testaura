import { createMapAdapter } from '../integration/map.js';
import { actors } from './actors.js';

export function createRig(
  doc,
  runtime,
  now,
  { count, width, height, resolve, settings = {}, preview, styles },
) {
  const canvas = doc.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.style.cssText = 'display:block;width:100%;height:88px;object-fit:contain;pointer-events:none';
  const g = canvas.getContext('2d', { alpha: false });
  if (!g) throw Error('Brak Canvas 2D.');
  preview?.append(canvas);
  const sprites = actors(doc, count, styles),
    list = sprites.list,
    queue = [];
  const e = {
    hero: list[0],
    map: { getDrawable: () => true, getOrder: () => 0 },
    others: { getById: (id) => list[id - 1] },
    renderer: {
      getList: () => list,
      add(...layers) {
        queue.push(...layers);
      },
    },
  };
  let time = 0;
  const scene = createMapAdapter({
    runtime,
    now: () => time,
    settings: { scale: 100, ...settings },
    resolve,
    diagnosticsEnabled: true,
    getCanvas: () => canvas,
    onError(error) {
      throw error;
    },
  });
  function render(tick, move, on, clock = ((tick + 0.001) * 1000) / 60) {
    time = clock;
    sprites.place(tick, width, height, move);
    g.fillStyle = '#566070';
    g.fillRect(0, 0, width, height);
    queue.length = 0;
    for (const a of list) queue.push(a);
    const start = now();
    if (on) scene.draw(e);
    const sceneMs = now() - start;
    queue.sort((a, b) => a.getOrder() - b.getOrder());
    let pixel = 0,
      sky = 0;
    for (const layer of queue) {
      if (layer.slot !== undefined) {
        layer.draw(g);
        continue;
      }
      const t = now();
      layer.draw(g);
      const dt = now() - t;
      if (layer.getAlwaysDraw?.()) sky += dt;
      else pixel += dt;
    }
    return { scene: sceneMs, pixel, sky };
  }
  return {
    render,
    metrics: scene.metrics,
    dispose() {
      scene.reset();
      sprites.dispose();
      canvas.remove();
      canvas.width = canvas.height = 0;
    },
  };
}
