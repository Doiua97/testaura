import test from 'node:test';
import assert from 'node:assert/strict';
import { createGeometry } from '../src/effects/geometry.js';
import { createBrush } from '../src/effects/pixel.js';
import { createCadence } from '../src/engine/cadence.js';
import { createLightPool } from '../src/engine/pool.js';
import { surface, observe } from '../src/engine/surface.js';
import { consolidate, reference, differences } from '../src/lab/operations.js';

test('normalised arcs keep exact endpoints and shared geometry is bounded', () => {
  const geo = createGeometry();
  const points = geo.arc(103, Math.PI, Math.PI);
  assert.equal(geo.arc(103, Math.PI, Math.PI), points);
  for (let i = 0; i < 104; i++) {
    const a = Math.PI + (Math.PI * i) / 103;
    assert.equal(points[i * 2], Math.cos(a));
    assert.equal(points[i * 2 + 1], Math.sin(a));
  }
  assert.equal(geo.arc(103, 0.12, Math.PI), undefined);
  const widths = geo.widths(4.5, 5);
  assert.equal(geo.widths(4.5, 5), widths);
  assert.notEqual(geo.widths(5, 5), widths);
  const buf = geo.scratch('coords', 100);
  for (let i = 1; i <= 2000; i++) {
    geo.arc(i, 0, Math.PI);
    geo.keepRing(i, [1, 2, 3, 4]);
    geo.scratch(i, 128);
    geo.widths(i / 100, Math.max(1, Math.round(i / 100)));
  }
  assert.ok(geo.bytes() <= 96 * 1024);
  assert.equal(geo.scratch('coords', 100), buf);
  assert.notEqual(geo.scratch('coords', 10), buf);
  geo.clear();
  assert.equal(geo.bytes(), 0);
  assert.notEqual(geo.arc(103, Math.PI, Math.PI), points);
});
test('opaque span merging preserves holes and translucent passes without painting the gaps', () => {
  const points = [3.5, 4, 4, 5, 4, 5, 5.2, 4, 5, 20, 4, 2, 3.8, 5.5, 3.8, -1, 134, 3, -12, -130, 4];
  function draw(batch, col) {
    const hits = new Map();
    let calls = 0;
    const g = {
      fillRect(x, y, w, h) {
        calls++;
        for (let i = x; i < x + w; i++)
          for (let j = y; j < y + h; j++) {
            const key = i + ',' + j;
            hits.set(key, col.length === 7 ? 1 : 1 + (hits.get(key) ?? 0));
          }
      },
    };
    const brush = createBrush(g, {}, false)(0);
    if (batch) brush.orbs(points, col);
    else for (let i = 0; i < points.length; i += 3) brush.orb(points[i], points[i + 1], points[i + 2], col);
    return { hits, calls };
  }
  const simple = draw(false, '#ff5533'),
    merged = draw(true, '#ff5533');
  assert.deepEqual(merged.hits, simple.hits);
  assert.ok(merged.calls < simple.calls);
  assert.deepEqual(draw(true, '#ffaa44aa'), draw(false, '#ffaa44aa'));
});
test('overlapping periods share the budget without dropping any animation ticks', () => {
  const cadence = createCadence(),
    last = [],
    updates = [];
  const items = Array.from({ length: 37 }, (_, id) => ({ id }));
  for (let i = 60; i <= 180; i++) {
    cadence.begin();
    for (const p of items) cadence.add(p, [2, 4, 9][p.id % 3], p.id === 0);
    const t = i / 0.06 + 0.001;
    cadence.schedule(t, 200);
    assert.equal(cadence.active[0].time, t / 1000);
    let count = 0;
    for (const group of cadence.active) {
      const tick = Math.floor(group.time * 30);
      if (tick !== last[group.p.id]) count++;
      last[group.p.id] = tick;
    }
    if (i > 60) updates.push(count);
  }
  assert.equal(
    updates.reduce((s, n) => s + n),
    1140,
  );
  assert.equal(Math.max(...updates), 10);
  assert.equal(Math.min(...updates), 9);
  const slots = cadence.active.map((g) => g.slot);
  cadence.begin();
  for (const p of items.reverse()) cadence.add(p, [2, 4, 9][p.id % 3], p.id === 0);
  cadence.schedule(3020, 200);
  for (const group of cadence.active) assert.equal(group.slot, slots[group.p.id]);
});
test('HD colours in use survive pressure and obsolete backing surfaces are reclaimed', () => {
  const pool = createLightPool(() => ({ width: 96, height: 96 }), 38000);
  const a = pool.get('a'),
    b = pool.get('b');
  assert.equal(a, pool.get('a'));
  pool.prune(0);
  pool.get('a');
  pool.prune(800);
  assert.equal(b.width, 0);
  assert.equal(a.width, 96);
  assert.equal(pool.bytes(), 96 * 96 * 4);
  pool.clear();
  assert.equal(a.width, 0);
});
test('a failed trace cannot instrument a later ordinary surface', (t) => {
  globalThis.document = { createElement: () => ({}) };
  t.after(() => delete globalThis.document);
  let observed = 0;
  assert.throws(
    () =>
      observe(
        {
          canvas() {
            observed++;
          },
        },
        () => {
          surface(2, 2);
          throw Error('stop');
        },
      ),
    /stop/,
  );
  surface(2, 2);
  assert.equal(observed, 1);
});
test('median and numeric reference reject partial runs and compare reordered IDs', () => {
  const sets = [6, 1, 2].map((n) => [{ total: n, generate: n / 2, ready: 0.1 }]);
  const row = consolidate({ id: 'aa', name: 'A', kind: 'hd' }, sets, {
    activeDecoded: 10,
    hdBytes: 20,
    pixelBytes: 0,
    geometryBytes: 8,
    lightBytes: 4,
  });
  row.ops = { fillRect: 36 };
  assert.deepEqual([row.low, row.total, row.high, row.generate, row.max], [1, 2, 6, 1, 3]);
  assert.equal(reference([row, { error: true }], 'a'), undefined);
  const previous = reference([row, { ...row, id: 'bb' }], 'a');
  assert.equal(JSON.stringify(previous).includes('"name"'), false);
  const diffs = differences(
    [
      { ...row, id: 'cc' },
      { ...row, id: 'bb', total: 1, ops: { fillRect: 12 } },
    ],
    previous,
  );
  assert.equal(diffs.length, 1);
  assert.equal(diffs[0].delta, -1);
  assert.equal(diffs[0].fills, -2);
});
