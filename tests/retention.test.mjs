import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { createEngine } from '../src/engine/index.js';
import { createPool } from '../src/engine/pool.js';
import { updateLayer } from '../src/engine/frame.js';
import { createBench } from '../src/lab/bench.js';
import { summarize } from '../src/lab/probe.js';
import { benchReport } from '../src/lab/bench-view.js';

const a = { id: 'a', kind: 'hd', name: 'A' },
  b = { id: 'b', kind: 'hd', name: 'B' };

test('expire unused art and plates independently, re-enable without loading the live art', async () => {
  const loads = [];
  const runtime = createEngine({
    loadModule: async () => ({ createRenderer: () => ({ reset() {}, layers: () => 0 }) }),
    loadPair: async (p, signal, names, old) => {
      loads.push([p.id, names, !!old?.art]);
      return { art: old?.art ?? { width: 80, height: 80 }, name: names ? { width: 10, height: 10 } : null };
    },
  });
  runtime.request([a, b], true);
  await tick();
  runtime.request([a], false);
  runtime.prune(100);
  runtime.prune(2000);
  assert.equal(runtime.stats().textures, 2);
  assert.ok(runtime.nameReady(a));
  runtime.prune(4900);
  assert.equal(runtime.stats().textures, 1);
  assert.ok(runtime.ready(a) && !runtime.nameReady(a));
  assert.equal(runtime.stats().decoded, 80 * 80 * 4);
  runtime.request([a], true);
  await tick();
  assert.deepEqual(loads.at(-1), ['a', true, true]);
  assert.ok(runtime.nameReady(a));
  runtime.setTrial(true);
  runtime.request([]);
  runtime.prune(6000);
  runtime.prune(20000);
  assert.equal(runtime.stats().textures, 1);
  runtime.setTrial(false);
  runtime.request([]);
  runtime.prune(21000);
  runtime.prune(26000);
  assert.equal(runtime.stats().decoded, 0);
  runtime.dispose();
});
test('idle front variant expires while both primary layers remain in continuous use', () => {
  const pool = createPool(24);
  const g = { canvas: { width: 20, height: 30 } };
  const item = pool.get('x', () => ({ layers: [{ g }, { g }], plain: { g } }));
  pool.prune(0);
  pool.get('x');
  pool.prune(1600);
  item.plain.idle = null;
  pool.get('x');
  pool.prune(3200);
  assert.equal(pool.bytes(), 3 * 2400);
  pool.get('x');
  pool.prune(5600);
  assert.equal(pool.bytes(), 2 * 2400);
  assert.equal(pool.size(), 1);
});
test('capacity follows the active library without a 24-pattern eviction loop', () => {
  const pool = createPool(24);
  pool.setActiveCount(60);
  let created = 0;
  for (let f = 0; f < 10; f++) for (let i = 0; i < 60; i++) pool.get(i, () => ({ id: created++ }));
  assert.equal(created, 60);
  pool.setActiveCount(1);
  pool.prune(0);
  pool.get(12);
  pool.prune(6000);
  assert.equal(pool.size(), 1);
});
test('all styles share the same tick, mask and optional timing rules', () => {
  let time = 0;
  const probe = { now: () => time, ms: 0 },
    layer = {};
  const paint = (mask) =>
    updateLayer(
      {},
      layer,
      0.249,
      false,
      { probe },
      (active, l, t) => {
        assert.equal(t, 7 / 30);
        time += 3;
      },
      mask,
    );
  assert.ok(paint(0));
  assert.ok(!paint(0));
  assert.ok(paint(1));
  assert.ok(!paint(1.000000001));
  assert.equal(probe.ms, 6);
  const row = summarize(
    a,
    Array.from({ length: 100 }, (_, i) => ({ generate: i + 1, total: i + 2, ready: 1 })),
    12,
  );
  assert.deepEqual([row.generate, row.p95, row.max, row.total, row.ready], [50.5, 95, 100, 51.5, 1]);
});
test('catalogue discovery, loading errors, timeouts and a restart do not strand the scene', () => {
  let time = 0,
    restored = 0;
  const bench = createBench({
    doc: { createElement: () => ({ getContext: () => ({}) }) },
    now: () => time,
    catalog: new Map([
      [a.id, a],
      [b.id, b],
    ]),
    settings: { id: 'none' },
    runtime: { setTrial() {}, reset() {}, request() {}, ready: () => false, failed: (id) => id === a.id },
    reset() {},
    restore() {
      restored++;
    },
  });
  bench.begin('profile');
  for (time = 0; time <= 11000; time += 1000) bench.step({}, {});
  assert.equal(restored, 1);
  assert.match(benchReport(bench.state.reports, 'test'), /0\/2[\s\S]+Błąd zasobu[\s\S]+Limit czasu/);
  bench.begin('memory');
  assert.ok(bench.view);
  time += 5100;
  bench.check();
  assert.equal(restored, 2);
  assert.equal(bench.view, null);
  assert.equal(bench.state.reports.profile.length, 2);
});
test('a hot pair survives eviction even if it was created first', () => {
  const pool = createPool(2);
  const a = pool.get('a', () => ({}));
  const b = pool.get('b', () => ({}));
  for (let i = 0; i < 1000; i++) assert.equal(pool.get('a'), a);
  pool.get('c', () => ({}));
  assert.equal(pool.get('a'), a);
  assert.notEqual(
    pool.get('b', () => ({})),
    b,
  );
  assert.equal(pool.size(), 2);
  pool.clear();
  assert.equal(pool.size(), 0);
});
