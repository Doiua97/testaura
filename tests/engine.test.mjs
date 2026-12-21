import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { createEngine } from '../src/engine/index.js';
import { createPool } from '../src/engine/pool.js';
import { simulation } from '../src/lab/simulation.js';
import { presets } from '../src/catalog.js';

const pixels = Array.from({length: 4}, (_, i) => ({...presets[0], id: 'fixture' + i}));
const fakeModule = { createRenderer: () => ({ reset() {}, layers: () => 0 }) };

test('one lazy pixel module survives rapid changes and resizes for distinct IDs', async () => {
  let loads = 0,
    capacity = 0,
    resets = 0;
  const e = createEngine({
    loadModule: async (k) => {
      assert.equal(k, 'pixel');
      loads++;
      return {
        createRenderer: () => ({
          setActiveCount(n) {
            capacity = n;
          },
          reset() {
            resets++;
          },
        }),
      };
    },
  });
  e.request([undefined]);
  assert.equal(e.loading(), 0);
  e.request(pixels);
  e.request([pixels[0], pixels[0], pixels[2]]);
  assert.equal(e.loading(), 1);
  await tick();
  assert.equal(capacity, 2);
  assert.ok(pixels.every(e.ready));
  e.request(pixels);
  assert.equal(capacity, pixels.length);
  e.suspend();
  assert.equal(capacity, 0);
  e.reset(pixels[3]);
  e.setTrial(true);
  e.setTrial(false);
  assert.equal(resets, 4);
  assert.equal(capacity, 1);
  assert.equal(loads, 1);
});
test('late completions cannot revive a disposed scene', async () => {
  let resolve,
    notifications = 0;
  const e = createEngine({
    loadModule: () => new Promise((r) => (resolve = r)),
    notify() {
      notifications++;
    },
  });
  e.request(pixels);
  await tick();
  e.dispose();
  resolve(fakeModule);
  await tick();
  assert.equal(e.ready(pixels[0]), false);
  assert.equal(notifications, 0);
  assert.equal(e.loading(), 0);
});
test('failed modules wait for explicit retry without a request loop', async (t) => {
  t.mock.method(console, 'warn', () => {});
  let attempts = 0;
  const engine = createEngine({
    loadModule: async () => {
      if (!attempts++) throw Error('offline');
      return fakeModule;
    },
  });
  engine.request([pixels[0]]);
  await tick();
  assert.equal(engine.stats().errors, 1);
  for (let i = 0; i < 10; i++) engine.request([pixels[0]]);
  await tick();
  assert.equal(attempts, 1);
  engine.retry();
  await tick();
  assert.equal(engine.stats().errors, 0);
  assert.ok(engine.ready(pixels[0]));
});

test('least recently used surface is discarded', () => {
  const pool = createPool(2);
  const a = pool.get('a', () => ({})),
    b = pool.get('b', () => ({}));
  assert.equal(pool.get('a'), a);
  pool.get('c', () => ({}));
  assert.equal(pool.size(), 2);
  assert.equal(pool.get('a'), a);
  assert.notEqual(
    pool.get('b', () => ({})),
    b,
  );
  pool.clear();
  assert.equal(pool.size(), 0);
});

test('simulation is opt-in and assignment is stable for an actor ID', () => {
  const state = { id: 'p01', others: 0, mode: 'pixel' };
  const sim = simulation(new Map(presets.map((p) => [p.id, p])), state);
  const actor = { d: { id: 123 } };
  assert.equal(sim.resolve(actor, true).id, 'p01');
  assert.equal(sim.resolve(actor, false), undefined);
  state.others = 8;
  const chosen = sim.resolve(actor, false);
  assert.equal(chosen.kind, 'pixel');
  assert.equal(sim.resolve({ d: { id: 123 } }, false), chosen);
  state.mode = 'same';
  assert.equal(sim.resolve(actor, false).id, 'p01');
});
