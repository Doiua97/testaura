import { scaleFor } from '../engine/layout.js';
import { summarize } from './probe.js';

export const traceFrames = 12;
const methods = [
  'fillRect',
  'drawImage',
  'save',
  'restore',
  'translate',
  'rotate',
  'scale',
  'setTransform',
  'beginPath',
  'stroke',
  'fill',
  'createRadialGradient',
  'createLinearGradient',
];
const primitives = ['poly', 'path', 'orb', 'orbs', 'ring'];

// Decorate only the detached canvases created in this pass. No prototype or client hooks.
export function createTrace(doc, renderer, p) {
  const target = doc.createElement('canvas');
  target.width = target.height = 256;
  const g = target.getContext('2d');
  const frame = { self: true, height: 48, scale: scaleFor(p) / 100 };
  let counts = {};
  function wrap(obj, names) {
    for (const name of names) {
      const raw = obj[name];
      obj[name] = function (...args) {
        counts[name] = (counts[name] ?? 0) + 1;
        return raw.apply(obj, args);
      };
    }
  }
  const observer = {
    canvas(c) {
      counts.canvases = (counts.canvases ?? 0) + 1;
      wrap(c.getContext('2d'), methods);
    },
    tools(brush) {
      wrap(brush, primitives);
    },
  };
  function pair(tick) {
    const t = (tick + 0.001) / 30;
    g.clearRect(0, 0, 256, 256);
    g.setTransform(frame.scale, 0, 0, frame.scale, 128, 160);
    renderer.observe(observer, () => {
      renderer.paint(g, p, t, false, frame);
      renderer.paint(g, p, t, true, frame);
    });
  }
  renderer.reset();
  try {
    pair(120);
    const cold = counts.canvases ?? 0,
      gradients = (counts.createRadialGradient ?? 0) + (counts.createLinearGradient ?? 0);
    counts = {};
    return {
      sample(i) {
        pair(i * 10);
      },
      result() {
        return { cold, gradients, ...counts };
      },
      dispose() {
        renderer.reset();
        target.width = 0;
      },
    };
  } catch (e) {
    renderer.reset();
    target.width = 0;
    throw e;
  }
}
export function consolidate(p, sets, stats) {
  const runs = sets.map((s) => summarize(p, s, stats.activeDecoded + stats.hdBytes + stats.pixelBytes));
  const values = (key) => runs.map((r) => r[key]).sort((a, b) => a - b);
  const totals = values('total');
  return {
    ...runs[0],
    id: p.id,
    total: totals[1],
    low: totals[0],
    high: totals[2],
    generate: values('generate')[1],
    p95: values('p95')[1],
    max: values('max')[2],
    ready: values('ready')[1],
    geometry: stats.geometryBytes,
    lights: stats.lightBytes,
  };
}

// Only completed, comparable profiles can replace the last numeric reference.
export function reference(profile, version) {
  if (!profile?.length || profile.some((r) => r.error || !r.ops || !(r.total > 0))) return;
  return {
    format: 1,
    version,
    rows: profile.map((r) => [r.id, r.total, r.generate, r.bytes, r.ops.fillRect ?? 0]),
  };
}
export function differences(rows, previous) {
  if (previous?.format !== 1 || !Array.isArray(previous.rows)) return [];
  const byId = new Map(previous.rows.filter(Array.isArray).map((row) => [row[0], row]));
  return rows.flatMap((r) => {
    const ref = byId.get(r.id);
    if (
      !ref ||
      !r.ops ||
      !ref.slice(1).every(Number.isFinite) ||
      ref.length !== 5 ||
      ref[1] <= 0 ||
      r.total <= 0
    )
      return [];
    return [
      {
        name: r.name,
        delta: r.total - ref[1],
        generation: r.generate - ref[2],
        bytes: r.bytes - ref[3],
        fills: ((r.ops.fillRect ?? 0) - ref[4]) / traceFrames,
      },
    ];
  });
}
