import test from 'node:test';
import assert from 'node:assert/strict';
import { createGeometry } from '../src/effects/geometry.js';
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
  assert.equal(sky.prepare({ id: 'custom' }), true);
  assert.equal(sky.prepare({ id: 'second' }), false);
  assert.equal(steps, 0);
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
// These reserve regressions require a fixed ratio of patterns to outfits.
const baseline = new Map([...catalog].filter(([id]) => /^(p(0[1-9]|1\d|20)|c(0[7-9]|1[0-2]))$/.test(id)));
for (let i=1; i<20; i++) {
  const id = "fixture" + i;
  baseline.set(id, { ...presets[0], id, c: "#" + (0xff0010+i).toString(16) });
}
for (let i=0; i<6; i++) {
  const id = 'c' + (90 + i);
  baseline.set(id, { ...presets[i + 1], kind: 'contour', id });
}
const cases = scenarios(baseline, 1280, 720);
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

test('the walking reserve grows for recurring misses and releases extra poses after stopping', () => {
  const runs = cases.filter((c) => c.count === 200 && c.styles && !c.stagger);
  assert.equal(runs.length, 2);
  for (const c of runs) {
    const make = (width, height) => ({
      canvas: { width, height },
      save() {},
      restore() {},
      drawImage() {},
      clearRect() {},
      fillRect() {},
    });
    const run = (ceiling) => {
      const reserve = { limit: 512 * 1024, ceiling, used: 0 };
      const cache = {
        pixel: createOutlines(make, reserve),
        contour: createOutlines(make, reserve),
      };
      const rig = actors(doc, c.count, c.styles);
      const stats = { hits: 0, misses: 0, evicted: 0, returns: 0, grown: 0, denied: 0 };
      for (let i = 0; i < 136; i++) {
        const list = rig
          .place(i, 1280, 720)
          .slice()
          .sort((a, b) => a.ry - b.ry);
        for (const a of list) {
          const p = c.resolve(a);
          assert.ok(cache[p.kind].get(a, p, i % 68 < 8 ? null : stats));
        }
        assert.ok(reserve.used <= ceiling);
        if (i % 48 === 47) for (const r of Object.values(cache)) r.prune();
      }
      const used = reserve.used;
      for (let i = 0; i < 2; i++) {
        for (const a of rig.place(0, 1280, 720, false)) {
          const p = c.resolve(a);
          assert.ok(cache[p.kind].get(a, p));
        }
        for (const r of Object.values(cache)) r.prune();
      }
      assert.equal(reserve.used, 0);
      for (const r of Object.values(cache)) r.clear();
      assert.equal(reserve.used, 0);
      rig.dispose();
      return { ...stats, used };
    };

    const fixed = run(512 * 1024),
      dynamic = run(3 * 1024 * 1024);
    assert.ok(dynamic.returns > 0 && dynamic.used > fixed.used);
    assert.ok(dynamic.misses < fixed.misses * 0.25);
    assert.equal(dynamic.misses + dynamic.hits, 24000);
  }
});

test('one-way streaming does not borrow extra walking memory', () => {
  const reserve = { limit: 0, ceiling: 3 * 1024 * 1024, used: 0 };
  const cache = createOutlines(
    (width, height) => ({
      canvas: { width, height },
      save() {},
      restore() {},
      drawImage() {},
      clearRect() {},
      fillRect() {},
    }),
    reserve,
  );
  const image = { currentSrc: 'sheet' };
  for (let i = 0; i < 200; i++) {
    const h = {
      drawIcon(g) {
        g.drawImage(image, 32 * i, 0, 32, 48, 0, 0, 32, 48);
      },
    };
    assert.ok(cache.get(h, presets[0]));
    assert.equal(reserve.used, 0);
  }
  cache.clear();
});

test('one motion computation for all directions per time and builder, including reset', () => {
  const g = createGeometry();
  let calls = 0;
  function build(a, t) {
    calls++;
    a[0] = t;
  }
  for (let i = 0; i < 4; i++) assert.equal(g.motion(3, 8, build)[0], 3);
  assert.equal(calls, 1);
  assert.equal(g.motion(4, 8, build)[0], 4);
  g.clear();
  assert.equal(g.bytes(), 0);
  g.motion(4, 8, build);
  assert.equal(calls, 3);
});

test('the first atlas and layers use separate idle slots, disabled sky does no work', () => {
  const order = [];
  const q = createPreparation({
    clock: () => 0,
    renderer: () => ({
      prepareSky() {
        order.push('sky');
        return true;
      },
      prepare() {
        order.push('art');
        return true;
      },
    }),
  });
  const p = { kind: 'contour', id: 'custom' };
  q.add(p);
  q.add(p);
  q.step(0, { timeRemaining: () => 10 });
  assert.deepEqual(order, ['sky']);
  q.step(0, { timeRemaining: () => 10 });
  q.add(p, false);
  q.step(1, { timeRemaining: () => 10 });
  assert.deepEqual(order, ['sky', 'art', 'art']);
});

test('staggered walks spread the burst while keeping three cells and every actor', () => {
  const sync = actors(doc, 200, 8),
    spread = actors(doc, 200, 8, true);
  const last = [[], []],
    peak = [0, 0],
    total = [0, 0];
  for (let i = 0; i <= 36; i++) {
    for (const [k, rig] of [sync, spread].entries()) {
      let changes = 0;
      for (const a of rig.place(i, 1280, 720)) {
        if (i && last[k][a.slot] !== a.cell) changes++;
        last[k][a.slot] = a.cell;
      }
      peak[k] = Math.max(peak[k], changes);
      total[k] += changes;
    }
  }
  assert.deepEqual(peak, [200, 34]);
  assert.deepEqual(total, [1200, 1200]);
  sync.dispose();
  spread.dispose();
});
