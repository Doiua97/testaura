import test from 'node:test';
import assert from 'node:assert/strict';
import { createCadence } from '../src/engine/cadence.js';
import { createLabels } from '../src/engine/labels.js';
import { referenceFrame } from '../src/engine/raster.js';
import { createMapAdapter } from '../src/integration/map.js';
const p = { id: 'abyss', kind: 'hd' };
test('short names keep their whole plate and changing zoom stops canvas churn', (t) => {
  let measurements = 0;
  const ctx = {
    setTransform() {},
    clearRect() {},
    save() {},
    restore() {},
    drawImage() {},
    measureText() {
      measurements++;
      return { width: 4 };
    },
  };
  const allocated = [];
  globalThis.document = {
    createElement() {
      const surface = { getContext: () => ctx };
      allocated.push(surface);
      return surface;
    },
  };
  t.after(() => delete globalThis.document);
  const labels = createLabels();
  const frame = { nick: 'i', p, hero: { d: { id: 1 } }, x: 80 };
  function show(labelFrame, scale) {
    frame.labelFrame = labelFrame;
    return labels.paint(ctx, frame, 80, { a: scale, d: scale, e: 0, f: 0 }, (g, f, x, y, width) =>
      assert.equal(width, 4),
    );
  }
  assert.equal(show(100, 1), true);
  assert.ok(allocated[0].width >= 78);
  assert.equal(show(101, 1.2), false);
  assert.equal(show(108, 1.3), false);
  assert.equal(show(116, 1.3), false);
  assert.equal(allocated.length, 1);
  assert.equal(show(117, 1.3), true);
  assert.equal(allocated.length, 2);
  assert.equal(show(125, 1.3), true);
  assert.equal(measurements, 2);
  labels.prune();
  labels.prune();
  assert.equal(labels.size(), 0);
});
test('the hero and all copies share the original clock even at the lowest rate', () => {
  const clock = createCadence();
  clock.feedback(26, 12);
  clock.feedback(29, 12);
  const self = { self: true, height: 48, scale: 1 };
  const other = { self: false, height: 60, scale: 1.25 };
  const a = clock.add(p, 8, false, other);
  const b = clock.add(p, 0, true, self);
  const c = clock.add(p, 12, false, other);
  assert.equal(clock.schedule(4678, 200), 2);
  assert.equal(a, b);
  assert.equal(c, b);
  assert.equal(a.period, 2);
  assert.equal(a.time, 4.678);
  assert.equal(a.reference, self);
  assert.equal(referenceFrame({ ...other, group: a }), self);
  assert.equal(referenceFrame(self), self);
  assert.equal(clock.active.length, 1);
});
test('closest actor sets the band, jitter is suppressed and departed players no longer affect others', () => {
  const clock = createCadence();
  let own = clock.add(p, 10, false);
  clock.add(p, 1, false);
  clock.schedule(1000, 100);
  assert.equal(own.period, 3);
  for (const [d, period] of [
    [3.3, 3],
    [4, 4],
    [7, 6],
    [6.3, 6],
    [5, 4],
  ]) {
    clock.begin();
    clock.add(p, d, false);
    clock.schedule(1010, 100);
    assert.equal(own.period, period);
  }
  clock.begin();
  assert.equal(clock.active.length, 0);
});
test('slow frames throttle effect updates and three healthy intervals recover one step', () => {
  const clock = createCadence();
  const group = clock.add(p, 9, false);
  const level = () => clock.schedule(1000, 2);
  assert.equal(level(), 0);
  clock.feedback(32, 3);
  assert.equal(level(), 1);
  clock.feedback(60, 12);
  assert.equal(level(), 2);
  assert.equal(group.period, 8);
  clock.feedback(60, 2);
  clock.feedback(60, 2);
  assert.equal(level(), 2);
  clock.feedback(60, 2);
  assert.equal(level(), 1);
  for (let i = 0; i < 3; i++) clock.feedback(60, 3);
  assert.equal(level(), 0);
  clock.reset();
  assert.equal(clock.active.length, 0);
});
test('staggered 10 Hz distant groups avoid a single 37-effect burst', () => {
  const clock = createCadence();
  for (let i = 0; i < 37; i++) clock.add({ id: 'p' + i }, 9, false);
  clock.schedule(1005, 200);
  let previous = clock.active.map((g) => g.time);
  let total = 0;
  for (let i = 1; i <= 60; i++) {
    clock.schedule(1005 + (i * 1000) / 60, 200);
    const next = clock.active.map((g) => g.time);
    const updates = next.filter((t, j) => t !== previous[j]).length;
    assert.ok(updates >= 6 && updates <= 7);
    total += updates;
    previous = next;
  }
  assert.equal(total, 370);
});
test('map adapter preserves draw order, overlap priority and unlimited visible actors', () => {
  const actor = (id, x) => ({
    d: { id, nick: 'p' + id },
    fw: 32,
    fh: 48,
    rx: 5,
    ry: 6,
    imgLoaded: true,
    getOrder: () => 6,
    getCharacterLeft: () => x,
    getCharacterTop: () => 100,
  });
  const hero = actor(1, 150);
  const actors = Array.from({ length: 220 }, (_, i) => actor(2 + i, i === 0 ? 150 : 300));
  const roster = new Map(actors.map((h) => [h.d.id, h]));
  const calls = [],
    list = [...actors, hero, actors[1], actor(900, 200)];
  const e = {
    hero,
    others: { getById: (id) => roster.get(id) },
    map: { getDrawable: () => true },
    renderer: { add: (...args) => list.push(...args), getList: () => list },
  };
  const runtime = {
    ready: () => true,
    request: (items) => assert.deepEqual(items, [p]),
    renderer: () => ({
      paint(g, p, t, front, f) {
        calls.push([f.hero.d.id, t, f.opacity]);
      },
      drawName(g, f) {
        calls.push(f.hero.d.id);
      },
    }),
  };
  const scene = createMapAdapter({
    runtime,
    now: () => 1400,
    resolve: () => p,
    settings: { scale: 100, nick: true, mapNick: true },
    getCanvas: () => ({ width: 500, height: 500 }),
    onError: (err) => {
      throw err;
    },
  });
  scene.draw(e);
  assert.equal(scene.metrics.drawn, 221);
  assert.equal(scene.metrics.groups, 1);
  const layers = list.filter((l) => !l.d);
  assert.equal(layers.length, 663);
  assert.equal(scene.metrics.painted, 0);
  assert.equal(scene.metrics.paintedGroups, 0);
  for (const l of layers) l.draw({ globalAlpha: 1, translate() {}, scale() {}, save() {}, restore() {} });
  assert.deepEqual(calls[0], [1, 1.4, 1]);
  assert.deepEqual(calls[2], [2, 1.4, 0.48]);
  assert.equal(calls.at(-1), 1);
  assert.equal(scene.metrics.painted, 221);
  assert.equal(scene.metrics.paintedGroups, 1);
  assert.equal(scene.metrics.own, 1);
  assert.equal(scene.metrics.paintedHD, 221);
  assert.equal(scene.metrics.groups, 1);
  scene.clear();
  layers[0].draw({});
  assert.equal(calls.length, 663);
  assert.equal(scene.metrics.painted, 0);
  assert.equal(scene.metrics.paintedGroups, 0);
  list.splice(list.indexOf(layers[0]));
  scene.draw(e);
  const sceneLayers = list.filter((l) => !l.d);
  const ctx = { globalAlpha: 1, translate() {}, scale() {}, save() {}, restore() {} };
  sceneLayers.at(-1).draw(ctx);
  assert.equal(scene.metrics.painted, 0);
  assert.equal(scene.metrics.paintedGroups, 0);
  for (const idx of [0, 0, 1, 3, 4]) sceneLayers[idx].draw(ctx);
  assert.equal(scene.metrics.painted, 2);
  assert.equal(scene.metrics.paintedGroups, 1);
  assert.equal(scene.metrics.own, 1);
});
