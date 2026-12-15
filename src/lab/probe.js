import { scaleFor } from '../engine/layout.js';

// A single isolated, reusable canvas. No map, character, labels or readback.
export function createProbe(doc, now) {
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  const probe = { now, ms: 0 };
  const frame = { height: 48, self: true, scale: 1, probe };
  function sample(renderer, p, tick) {
    const t = (tick + 0.001) / 30;
    frame.scale = scaleFor(p) / 100;
    g.resetTransform();
    g.clearRect(0, 0, 256, 256);
    g.setTransform(frame.scale, 0, 0, frame.scale, 128, 160);
    probe.ms = 0;
    const start = now();
    const back = renderer.paint(g, p, t, false, frame);
    const front = renderer.paint(g, p, t, true, frame);
    const end = now();
    if (!back || !front) throw Error('Brak nowej pary warstw');
    for (let i = 0; i < 4; i++) {
      if (renderer.paint(g, p, t, false, frame) || renderer.paint(g, p, t, true, frame))
        throw Error('Brak współdzielenia');
    }
    return { generate: probe.ms, ready: (now() - end) / 4, total: end - start };
  }
  return {
    sample,
    dispose() {
      canvas.width = canvas.height = 0;
    },
  };
}
export function summarize(p, samples, bytes) {
  const avg = (key) => samples.reduce((sum, v) => sum + v[key], 0) / samples.length;
  const sorted = samples.map((v) => v.generate).sort((a, b) => a - b);
  return {
    name: p.name,
    kind: p.kind,
    count: samples.length,
    generate: avg('generate'),
    p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
    max: sorted.at(-1),
    ready: avg('ready'),
    total: avg('total'),
    bytes,
  };
}
