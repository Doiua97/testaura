import { createMapAdapter } from '../integration/map.js';
import { actors } from './actors.js';

export function createRig(
  doc,
  runtime,
  now,
  { count, width, height, resolve, settings = {}, preview, styles, stagger, detail = false },
) {
  const canvas = doc.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.style.cssText = 'display:block;width:100%;height:88px;object-fit:contain;pointer-events:none';
  const g = canvas.getContext('2d', { alpha: false });
  if (!g) throw Error('Brak Canvas 2D.');
  preview?.append(canvas);
  const sprites = actors(doc, count, styles, stagger),
    list = sprites.list,
    queue = [];
  const e = {
    hero: list[0],
    map: { getDrawable: () => true, getOrder: () => 0 },
    others: { getById: (id) => list[id - 1] },
    renderer: {
      getList: () => queue,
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
  // Extra clocks only in the separate breakdown, never in the main A/B timing.
  const timer = detail ? { now, ms: 0 } : null;
  if (timer) scene.metrics.outlines.timer = timer;
  function render(tick, move, on, clock = ((tick + 0.001) * 1000) / 60, visible = count) {
    if (timer) timer.ms = timer.batch = 0;
    time = clock;
    sprites.place(tick, width, height, move);
    g.fillStyle = '#566070';
    g.fillRect(0, 0, width, height);
    queue.length = 0;
    for (let i = 0; i < visible; i++) queue.push(list[i]);
    const start = now();
    if (on) scene.draw(e);
    const sceneMs = now() - start;
    const staged = timer ? timer.ms + timer.batch : 0;
    queue.sort((a, b) => a.getOrder() - b.getOrder());
    let rear = 0,
      front = 0,
      pixel = 0,
      sky = 0;
    for (const layer of queue) {
      if (layer.slot !== undefined) {
        layer.draw(g);
        continue;
      }
      const outlineStart = timer?.ms;
      const t = now();
      layer.draw(g);
      const dt = now() - t;
      if (layer.getAlwaysDraw?.()) sky += dt;
      else {
        pixel += dt;
        if (timer) {
          const net = dt - (timer.ms - outlineStart);
          if (layer.foreground) front += net;
          else rear += net;
        }
      }
    }
    return {
      scene: Math.max(0, sceneMs - staged),
      pixel: pixel + staged,
      sky,
      rear,
      front,
      outline: timer ? timer.ms + timer.batch : 0,
    };
  }
  return {
    render,
    metrics: scene.metrics,
    dispose() {
      scene.reset();
      sprites.dispose();
      if (preview) canvas.remove();
      canvas.width = canvas.height = 0;
    },
  };
}
