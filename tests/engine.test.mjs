import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { createEngine } from '../src/engine/index.js';
import { createPool } from '../src/engine/pool.js';
import { simulation } from '../src/lab/simulation.js';
import { presets } from '../src/catalog.js';

const hd = presets.filter((p) => p.kind === 'hd');
const pixels = presets.filter((p) => p.kind === 'pixel');
const pair = { art: { width: 512, height: 512 }, name: { width: 512, height: 128 } };
const fakeModule = { createRenderer: () => ({ reset() {}, layers: () => 0 }) };

test('simultaneous selections reuse family imports and shared textures', async () => {
  const calls = [],
    images = [];
  const engine = createEngine({
    loadModule: async (k) => {
      calls.push(k);
      return fakeModule;
    },
    loadPair: async (p) => {
      images.push(p.id);
      return pair;
    },
  });
  for (let i = 0; i < 30; i++) engine.request([hd[0], hd[0], pixels[0], pixels[1]]);
  await tick();
  assert.equal(engine.stats().loading, 0);
  assert.deepEqual(calls, ['hd', 'pixel']);
  assert.deepEqual(images, [hd[0].id]);
  assert.equal(engine.stats().decoded, 512 * 640 * 4);
  assert.ok([hd[0], ...pixels].every(engine.ready));
  engine.request([pixels[0]]);
  engine.request([hd[0]]);
  await tick();
  assert.equal(images.length, 1);
  engine.dispose();
  assert.equal(engine.stats().decoded, 0);
});

test('loads at most three pairs concurrently and keeps three inactive pairs', async () => {
  let peak = 0,
    active = 0;
  const engine = createEngine({
    loadModule: async () => fakeModule,
    loadPair: async () => {
      peak = Math.max(peak, ++active);
      await tick();
      active--;
      return pair;
    },
  });
  engine.request(hd);
  for (let i = 0; i < 20 && engine.stats().loading; i++) await tick();
  assert.equal(peak, 3);
  assert.equal(engine.stats().textures, hd.length);
  engine.request([hd[0]]);
  assert.equal(engine.stats().textures, 4);
  assert.ok(engine.ready(hd[0]));
  engine.reset();
  assert.equal(engine.stats().textures, 0);
});

test('late completions cannot overwrite newer requests or survive disposal', async () => {
  const pending = [];
  const engine = createEngine({
    loadModule: async () => fakeModule,
    loadPair: (p, signal) => new Promise((resolve) => pending.push({ signal, resolve })),
  });
  engine.request([hd[2]]);
  await tick();
  engine.request([hd[3]]);
  await tick();
  assert.equal(pending[0].signal.aborted, true);
  pending[0].resolve(pair);
  await tick();
  assert.equal(engine.stats().loading, 1);
  assert.equal(engine.ready(hd[2]), false);
  engine.dispose();
  assert.equal(pending[1].signal.aborted, true);
  pending[1].resolve(pair);
  await tick();
  assert.equal(engine.stats().textures, 0);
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
  state.mode = 'hd';
  assert.equal(sim.resolve(actor, false).kind, 'hd');
  state.mode = 'same';
  assert.equal(sim.resolve(actor, false).id, 'p01');
});

test('repeating one ID cancels the other pending selection even when the list length is unchanged', async () => {
  const signals = [];
  const engine = createEngine({
    loadModule: async () => fakeModule,
    loadPair: async (p, signal) => {
      signals.push(signal);
      await tick();
      return pair;
    },
  });
  engine.request([hd[0], hd[1]]);
  await tick();
  engine.request([hd[0], hd[0]]);
  assert.equal(signals[0].aborted, false);
  assert.equal(signals[1].aborted, true);
  await tick();
  assert.equal(engine.stats().textures, 1);
  engine.dispose();
});

test('names load only when requested, without downloading the aura twice', async () => {
  const loads = [];
  const engine = createEngine({
    loadModule: async () => fakeModule,
    loadPair: async (p, signal, names, previous) => {
      loads.push([names, !!previous?.art]);
      return {
        art: previous?.art ?? { width: 256, height: 256 },
        name: names ? { width: 256, height: 64 } : null,
      };
    },
  });
  const a = hd[0];
  engine.request([a], false);
  await tick();
  assert.ok(engine.ready(a));
  assert.equal(engine.nameReady(a), false);
  assert.equal(engine.stats().decoded, 262144);
  engine.request([a], true);
  await tick();
  assert.ok(engine.nameReady(a));
  assert.equal(engine.stats().activeDecoded, 327680);
  engine.request([a], false);
  assert.equal(engine.stats().activeDecoded, 262144);
  engine.request([a], true);
  await tick();
  assert.deepEqual(loads, [
    [false, false],
    [true, true],
  ]);
  engine.dispose();
});

test('an incomplete frame response cannot cause a request loop or evict the aura', async (t) => {
  t.mock.method(console, 'warn', () => {});
  let attempts = 0;
  const engine = createEngine({
    loadModule: async () => fakeModule,
    loadPair: async () => {
      attempts++;
      return { art: pair.art, name: null };
    },
  });
  engine.request([hd[0]], false);
  await tick();
  engine.request([hd[0]], true);
  await tick();
  assert.equal(attempts, 2);
  assert.ok(engine.hasErrors());
  assert.ok(engine.ready(hd[0]));
  engine.request([hd[0]], false);
  assert.equal(engine.hasErrors(), false);
  engine.dispose();
});

test('hiding the page releases the crowd and buffers, keeping only the already decoded hero', async () => {
  let resets = 0,
    loads = 0;
  const engine = createEngine({
    loadModule: async () => ({
      createRenderer: () => ({
        reset() {
          resets++;
        },
        layers: () => 0,
      }),
    }),
    loadPair: async () => {
      loads++;
      return pair;
    },
  });
  engine.request(hd.slice(0, 6));
  await tick();
  await tick();
  assert.equal(engine.stats().textures, 6);
  engine.suspend(hd[0]);
  assert.equal(resets, 1);
  assert.equal(engine.stats().textures, 1);
  assert.ok(engine.ready(hd[0]));
  assert.equal(engine.stats().activeDecoded, 0);
  engine.request([hd[0]]);
  await tick();
  assert.equal(loads, 6);
  engine.suspend(hd[1]);
  assert.equal(engine.stats().textures, 0);
  assert.equal(engine.loading(), 0);
  engine.dispose();
});
