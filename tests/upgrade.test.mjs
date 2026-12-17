import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreparation } from '../src/engine/preparation.js';
import { createOutlines } from '../src/engine/outlines.js';
import { createAtmosphere } from '../src/engine/atmosphere.js';
import { actors } from '../src/lab/actors.js';
import { presets } from '../src/catalog.js';
import { contours } from '../src/auras/contours.js';
import { scenarios } from '../src/lab/replay.js';

test('a new atmosphere only supplies data and tracks, with one update per tick and no leftover atlas', (t) => {
  const old = globalThis.document;
  t.after(() => {
    if (old) globalThis.document = old;
    else delete globalThis.document;
  });
  const calls = [];
  const g = {
    createRadialGradient: () => ({ addColorStop() {} }),
    clearRect() {},
    fillRect() {},
    scale() {},
    drawImage(...args) {
      calls.push(args);
    },
  };
  globalThis.document = { createElement: () => ({ getContext: () => g }) };
  let builds = 0,
    steps = 0;
  const def = {
    period: 240,
    tint: '#334455',
    opacity: 0.25,
    capacity: 1,
    tracks: [
      (atlas, add) => {
        steps++;
        add(0, -1000, 0);
        add(0, 0, 0);
      },
    ],
  };
  const sky = createAtmosphere({
    build() {
      builds++;
      return { image: { width: 8, height: 8 }, tiles: [[0, 0, 8, 8]] };
    },
    definitions: { custom: def, second: { ...def } },
    width: 800,
    height: 640,
    originX: 400,
    originY: 320,
    shade: [50, 40, 1, 50, 40, 80],
  });
  sky.paint(g, { id: 'custom' }, 0, 800, 640);
  sky.paint(g, { id: 'custom' }, 0.01, 400, 320);
  assert.equal(steps, 1);
  assert.equal(calls.length, 4);
  assert.deepEqual(calls[3].slice(-4), [396, 316, 8, 8]);
  sky.paint(g, { id: 'second' }, 0.01, 400, 320);
  assert.equal(steps, 2);
  assert.equal(builds, 1);
  sky.prune();
  assert.ok(sky.bytes() > 0);
  sky.prune();
  assert.equal(sky.bytes() + sky.geometry(), 0);
  sky.paint(g, { id: 'custom' }, 0.01, 400, 320);
  assert.equal(builds, 2);
  sky.clear();
});

test('idle queue deduplicates, defers busy work, and rejects stale callbacks', () => {
  const pending = [],
    events = [];
  const renderer = () => ({
    has: (id) => id === 'ready',
    prepare: (p) => {
      events.push(p.id);
      return true;
    },
  });
  const q = createPreparation({ requestIdle: (cb) => pending.push(cb), clock: () => 0, renderer });
  for (const id of ['ready', 'a', 'a', 'b']) q.add({ id });
  q.schedule();
  q.schedule();
  assert.equal(q.size, 2);
  assert.equal(pending.length, 1);
  pending.shift()({ timeRemaining: () => 1 });
  assert.deepEqual(events, []);
  pending.shift()({ timeRemaining: () => 10 });
  assert.deepEqual(events, ['a']);
  q.stop();
  q.add({ id: 'c' });
  q.schedule();
  pending.shift()({ timeRemaining: () => 10 });
  assert.equal(q.size, 1);
  pending.shift()({ timeRemaining: () => 10 });
  assert.deepEqual(events, ['a', 'c']);
});

const doc = {
  defaultView: {
    OffscreenCanvas: class {
      getContext() {
        return { fillRect() {} };
      }
      transferToImageBitmap() {
        return { currentSrc: 'walk.png' };
      }
    },
  },
};
const catalog = new Map([...presets, ...contours].map((p) => [p.id, p]));
const cases = scenarios(catalog, 1280, 720);
test('all declared costume sheets are actually used', () => {
  for (const c of cases.filter((c) => c.styles)) {
    const rig = actors(doc, c.count, c.styles),
      seen = new Set();
    for (const actor of rig.place(0, 1280, 720)) actor.drawIcon({ drawImage: (sheet) => seen.add(sheet) });
    assert.equal(seen.size, c.styles);
    rig.dispose();
  }
});

test('pooling the same total walking reserve eliminates rebuilds for Mix 200 with a shared sprite sheet', () => {
  const c = cases.find((c) => c.title === 'Mix 200');
  const make = (width, height) => ({
    canvas: { width, height },
    save() {},
    restore() {},
    drawImage() {},
    clearRect() {},
    fillRect() {},
  });
  const run = (shared) => {
    const reserve = { limit: 512 * 1024, used: 0 };
    const cache = {
      pixel: createOutlines(make, shared ? reserve : reserve.limit / 2),
      contour: createOutlines(make, shared ? reserve : reserve.limit / 2),
    };
    const rig = actors(doc, c.count);
    const stats = { hits: 0, misses: 0 };
    for (let i = 0; i < 136; i++) {
      const list = rig
        .place(i, 1280, 720)
        .slice()
        .sort((a, b) => a.ry - b.ry);
      for (const a of list) {
        const p = c.resolve(a);
        assert.ok(cache[p.kind].get(a, p, i % 68 < 8 ? null : stats));
      }
      assert.ok(reserve.used <= reserve.limit);
      if (i % 48 === 47) for (const r of Object.values(cache)) r.prune();
    }
    const used = reserve.used;
    for (const r of Object.values(cache)) r.clear();
    assert.equal(reserve.used, 0);
    rig.dispose();
    return { ...stats, used };
  };
  const before = run(false),
    after = run(true);
  assert.ok(before.misses > 0);
  assert.equal(after.hits, 24000);
  assert.equal(after.misses, 0);
  assert.ok(after.used > 256 * 1024);
});
