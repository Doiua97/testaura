import { auraScale } from '../engine/layout.js';
import { summarize } from './probe.js';

export const traceFrames = 12;
const methods = [
  'fillRect',
  'putImageData',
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
  const frame = { self: true, height: 48, scale: auraScale(p) };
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
  if (p.live) wrap(g, methods);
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
  const runs = sets.map((s) => summarize(p, s, stats.pixelBytes));
  const values = (key) => runs.map((r) => r[key]).sort((a, b) => a - b);
  const totals = values('total');
  return {
    ...runs[0],
    id: p.id,
    baseScale: p.baseScale ?? 100,
    total: totals[1],
    low: totals[0],
    high: totals[2],
    generate: values('generate')[1],
    p95: values('p95')[1],
    p99: values('p99')[1],
    max: values('max')[2],
    ready: values('ready')[1],
    geometry: stats.geometryBytes,
  };
}

// Only completed, comparable profiles can replace the last numeric reference.
export function reference(profile, version) {
  if (!profile?.length || profile.some((r) => r.error || !r.ops || !(r.total > 0))) return;
  return {
    format: 1,
    scales: profile.map((r) => r.baseScale ?? 100),
    ranges: profile.map((r) => [r.low, r.high, r.p95]),
    version,
    rows: profile.map((r) => [r.id, r.total, r.generate, r.bytes, r.ops.fillRect ?? 0]),
  };
}
// A warning asks for a repeat. Only flag a shift beyond both noise thresholds.
export function regression(value, low, old, high, minimum) {
  return Number.isFinite(high) && low > high && value - old >= minimum && value >= old * 1.1;
}
export function differences(rows, previous) {
  if (previous?.format !== 1 || !Array.isArray(previous.rows)) return [];
  const byId = new Map();
  previous.rows.forEach((row, i) => {
    if (Array.isArray(row)) byId.set(row[0], i);
  });
  return rows.flatMap((r) => {
    const i = byId.get(r.id);
    const ref = previous.rows[i];
    const range = previous.ranges?.[i];
    if (
      !ref ||
      (previous.scales?.[i] ?? 100) !== (r.baseScale ?? 100) ||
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
        slower: regression(r.total, r.low, ref[1], range?.[1], 0.02),
        high: Number.isFinite(range?.[2]) ? r.p95 - range[2] : null,
        delta: r.total - ref[1],
        generation: r.generate - ref[2],
        bytes: r.bytes - ref[3],
        fills: ((r.ops.fillRect ?? 0) - ref[4]) / traceFrames,
      },
    ];
  });
}
