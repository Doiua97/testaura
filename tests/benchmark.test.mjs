import { createMapAdapter } from '../src/integration/map.js';
import { samples } from '../src/engine/timing.js';
import { createCadence } from '../src/engine/cadence.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { presets } from '../src/catalog.js';
import { createBrush } from '../src/effects/pixel.js';
import { crowdReference, crowdDelta, scenarios } from '../src/lab/crowd.js';
import { differences, regression } from '../src/lab/operations.js';

test('a later catalogue cannot silently change the original crowd protocol', () => {
  const catalog = new Map(presets.map((p) => [p.id, p]));
  catalog.set('future', { id: 'future', kind: 'pixel' });
  const cases = scenarios(catalog);
  assert.equal(cases.length, 15);
  for (const [i, s] of cases.entries()) {
    assert.equal(s.count, [50, 100, 200][Math.floor(i / 5)]);
    assert.ok(!s.patterns.some((p) => !p || p.id === 'future'));
    assert.equal(new Set(s.patterns).size, 1);
  }
});
test('crowd comparisons require a compatible complete sample and a measurable clock', () => {
  const rows = scenarios(new Map(presets.map((p) => [p.id, p]))).map(({ key }) => ({
    key,
    ms: 2,
    low: 1.9,
    high: 2.1,
    p95: 3,
    peak: 500,
    generated: 12,
  }));
  assert.equal(crowdReference(rows.slice(1), 'X'), undefined);
  assert.equal(
    crowdReference(
      rows.map((r) => ({ ...r, ms: 0 })),
      'X',
    ),
    undefined,
  );
  const old = crowdReference(rows, 'v1');
  const current = { ...rows[2], low: 2.4, ms: 2.5, high: 2.6, generated: 15 };
  assert.deepEqual(crowdDelta(current, old), { ms: 0.5, p95: 0, work: 3, memory: 0, slower: true });
  assert.equal(crowdDelta(current, { ...old, protocol: 888 }), undefined);
  assert.equal(crowdDelta(current, { ...old, rows: [null] }), undefined);
  assert.equal(crowdDelta({ ...current, low: 2.05 }, old).slower, false);
});
test('profile accepts v14, distinguishes a slowdown from a small or noisy difference', () => {
  const r = { id: 'a', name: 'A', total: 0.25, low: 0.23, p95: 0.4, generate: 0.2, bytes: 400, ops: {} };
  const base = { format: 1, version: '0.14.0', rows: [['a', 0.2, 0.17, 500, 12]] };
  assert.deepEqual(differences([{ ...r, baseScale: 85 }], base), []);
  assert.equal(differences([{ ...r, baseScale: 85 }], { ...base, scales: [85] }).length, 1);
  const d = differences([r], base)[0];
  assert.equal(d.slower, false);
  assert.equal(d.high, null);
  assert.equal(d.bytes, -100);
  assert.equal(d.fills, -1);
  assert.equal(differences([r], { ...base, ranges: [[0.19, 0.22, 0.3]] })[0].slower, true);
  assert.equal(regression(0.113, 0.11, 0.1, 0.105, 0.02), false);
  assert.equal(regression(0.43, 0.42, 0.4, 0.41, 0.02), false);
});
test('fixed and varying glow radii are reused exactly and only real scales are submitted', () => {
  const radii = [],
    scales = [];
  const g = {
    createRadialGradient(...args) {
      radii.push(args.at(-1));
      return { addColorStop() {} };
    },
    save() {},
    restore() {},
    translate() {},
    scale(x, y) {
      scales.push(y);
    },
    fillRect() {},
  };
  const brush = createBrush(g, {}, false)(0);
  for (const r of [3 * 2.7, 2.637, 2.637, 3 * 2.7, 8.1]) brush.glow(0, 0, r, '#fafafa', 1);
  brush.glow(1, 1, 8.1, '#fafafa', 1, 16.2);
  assert.deepEqual(radii, [3 * 2.7, 2.637, 8.1]);
  assert.deepEqual(scales, [2]);
});
function recorder() {
  const pixels = new Map();
  let calls = 0;
  const brush = createBrush(
    {
      fillRect(x, y, w, h) {
        calls++;
        for (let u = x; u < x + w; u++)
          for (let v = y; v < y + h; v++) {
            const k = u + ' ' + v;
            pixels.set(k, (pixels.get(k) || 0) + 1);
          }
      },
    },
    {},
    false,
  )(0);
  return { pixels, brush, calls: () => calls };
}
test('joining polyline spans preserves opaque coverage and all translucent passes', () => {
  const points = [-3.5, 0, 1.5, 0, 3.8, 0, 8, 0, 9, 0, 9, 4, 9, 8, 6, 9, 6, 7, 0.1, -1.5, 1.5, -1.5];
  for (const s of [1, 2, 3])
    for (const alpha of [1, 0.45]) {
      const a = recorder(),
        b = recorder();
      a.brush.path(points, '#fefefe', alpha, s);
      for (let i = 2; i < points.length; i += 2)
        b.brush.line(...points.slice(i - 2, i + 2), '#fefefe', alpha, s);
      if (alpha === 1) {
        assert.deepEqual(new Set(a.pixels.keys()), new Set(b.pixels.keys()));
        assert.ok(a.calls() < b.calls());
      } else assert.deepEqual(a.pixels, b.pixels);
    }
});
test('moving arcs keep the exact grid including near-half-pixel boundaries', () => {
  const actual = recorder();
  for (let i = 1; i <= 320; i++) {
    const r = 2 + ((i * 7.23) % 82),
      ry = 1 + ((i * 13) % 70),
      off = i % 6 === 0 ? 0 : Math.sin(i) * 1000;
    const len = i % 3 === 0 ? Math.PI * 2 : Math.sin(i / 2) * Math.PI * 1.6;
    const tilt = i % 2 ? 0 : i / 27,
      ct = Math.cos(tilt),
      st = Math.sin(tilt);
    const n = Math.ceil(Math.max(r, ry) * Math.abs(len) * 1.25);
    const x = 1.5 - ct * r * Math.cos(off) + st * ry * Math.sin(off) + ((i % 3) - 1) * 1e-12,
      y = 0.5;
    actual.pixels.clear();
    actual.brush.ring(x, y, r, ry, '#1188ff', 0.5, off, len, tilt);
    const expected = new Map();
    let prev;
    for (let j = 0; j <= n; j++) {
      const a = off + (len * j) / n,
        u = Math.cos(a) * r,
        k = Math.sin(a) * ry;
      const key = Math.round(x + ct * u - st * k) + ' ' + Math.round(y + st * u + ct * k);
      if (prev !== key) expected.set(key, (expected.get(key) || 0) + 1);
      prev = key;
    }
    assert.deepEqual(actual.pixels, expected);
  }
});

test('sampling changes only clock reads and optional counters, never layer submissions', () => {
  let detailed = false,
    calls = 0,
    paints = 0,
    tm = 0;
  const actors = Array.from({ length: 200 }, (_, i) => ({
    d: { id: i + 1 },
    fw: 32,
    fh: 48,
    rx: 1,
    ry: 1,
    imgLoaded: true,
    getOrder: () => 2,
    getCharacterLeft: () => 100 + i,
    getCharacterTop: () => 100,
  }));
  let list = [actors[0]];
  const queue = [];
  const game = {
    hero: actors[0],
    others: { getById: (id) => actors[id - 1] },
    map: { getDrawable: () => true },
    renderer: { getList: () => list, add: (...args) => queue.push(...args) },
  };
  const pattern = presets.find((p) => p.kind === 'pixel');
  const ctx = { save() {}, restore() {}, translate() {}, scale() {}, globalAlpha: 1 };
  const renderer = {
    paint() {
      paints++;
      return true;
    },
  };
  const scene = createMapAdapter({
    now: () => {
      calls++;
      return tm;
    },
    runtime: { ready: () => true, request() {}, renderer: () => renderer },
    settings: { scale: 100, nick: false },
    diagnosticsEnabled: () => detailed,
    resolve: () => pattern,
    onError: (e) => {
      throw e;
    },
  });
  function run() {
    calls = paints = 0;
    for (let i = 0; i < 5; i++) {
      tm += 17;
      queue.length = 0;
      scene.draw(game);
      for (const layer of queue) layer.draw(ctx);
      assert.equal(scene.metrics.layerDraws, detailed ? list.length * 2 : 0);
      assert.equal(scene.metrics.painted, list.length);
    }
    assert.equal(paints, 10 * list.length);
    return calls;
  }
  assert.equal(run(), 5);
  detailed = true;
  assert.equal(run(), 30);
  list = actors;
  assert.equal(run(), 4010);
  detailed = false;
  assert.equal(run(), 806);
});
test('unsampled frames contribute to frame intervals but never dilute sampled costs', () => {
  const s = samples();
  for (let i = 0; i < 10; i++) s.add(20, i % 5 ? null : { pixel: 7, scene: 3 });
  assert.equal(s.summary().ms, 10);
  assert.equal(s.summary().fps, 50);
  s.reset();
  s.add(16, null);
  assert.equal(s.summary().ms, 0);
});
test('solo scheduling keeps the hero clock and drops cached surfaces at frame boundaries', () => {
  const c = createCadence(),
    p = presets[0], q = { ...p, id: 'fixture' };
  for (const crowd of [false, true, false]) {
    c.begin();
    const hero = c.add(p, 0, true);
    assert.equal(hero.surface, null);
    hero.surface = {};
    if (crowd) {
      c.add(q, 7, false);
      c.add(p, 6, false);
    }
    c.schedule(357, crowd ? 3 : 1);
    assert.equal(hero.time, 0.357);
    assert.equal(hero.period, 2);
    assert.equal(hero.slot, 0);
  }
});
