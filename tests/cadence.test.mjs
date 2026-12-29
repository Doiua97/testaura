import test from 'node:test';
import assert from 'node:assert/strict';
import { createCadence } from '../src/engine/cadence.js';
import { createMapAdapter } from '../src/integration/map.js';
const p = { id: 'p01', kind: 'pixel' };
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
  assert.equal(layers.length, 442);
  assert.equal(scene.metrics.painted, 0);
  assert.equal(scene.metrics.paintedGroups, 0);
  for (const l of layers) l.draw({ globalAlpha: 1, translate() {}, scale() {}, save() {}, restore() {} });
  assert.deepEqual(calls[0], [1, 1.4, 1]);
  assert.deepEqual(calls[2], [2, 1.4, 0.48]);
  assert.ok(calls.every(Array.isArray));
  assert.equal(scene.metrics.painted, 221);
  assert.equal(scene.metrics.paintedGroups, 1);
  assert.equal(scene.metrics.own, 1);
  assert.equal(scene.metrics.pixel, 221);
  assert.equal(scene.metrics.groups, 1);
  scene.clear();
  layers[0].draw({});
  assert.equal(calls.length, 442);
  assert.equal(scene.metrics.painted, 0);
  assert.equal(scene.metrics.paintedGroups, 0);
  list.splice(list.indexOf(layers[0]));
  scene.draw(e);
  const sceneLayers = list.filter((l) => !l.d);
  const ctx = { globalAlpha: 1, translate() {}, scale() {}, save() {}, restore() {} };
  assert.equal(scene.metrics.painted, 0);
  assert.equal(scene.metrics.paintedGroups, 0);
  for (const idx of [0, 0, 1, 2, 3]) sceneLayers[idx].draw(ctx);
  assert.equal(scene.metrics.painted, 2);
  assert.equal(scene.metrics.paintedGroups, 1);
  assert.equal(scene.metrics.own, 1);
});

test('fractional deadlines keep the full rate through 57.5 Hz frame crossings', () => {
  for (const hz of [57.5, 60, 120]) {
    const clock = createCadence();
    for (let i = 0; i < 20; i++) clock.add({ id: String(i) }, 9, !i);
    const counts = Array(20).fill(0);
    let previous, peak = 0;
    for (let i = 0; i <= 4 * hz; i++) {
      const ms = 1000 + ((i + 0.001) * 1000) / hz;
      clock.schedule(ms, 20);
      assert.equal(clock.active[0].time, ms / 1000);
      const ticks = clock.active.map((g) => Math.floor(g.time * 30));
      let changed = 0;
      if (previous) ticks.forEach((v, j) => {
        if (v !== previous[j]) {
          changed++;
          counts[j]++;
        }
      });
      peak = Math.max(peak, changed);
      previous = ticks;
    }
    assert.ok(peak <= 4);
    assert.deepEqual(counts, [120, ...Array(19).fill(40)]);
  }
});

test('measured costs rank new assignments only and preserve scene order and stable deadlines', () => {
  const clock=createCadence();
  const patterns=Array.from({length:20},(_,i)=>({id:String(i)}));
  const enter=()=>patterns.map((p,i)=>clock.add(p,9,!i));
  const list=enter();
  list[8].sampleMs=8;
  list[9].sampleMs=9;
  clock.begin();
  const entries=enter();
  clock.schedule(1000,20);
  assert.deepEqual(clock.active.map(g=>g.p),patterns);
  assert.equal(entries[9].slot,1);
  assert.equal(entries[8].slot,3);
  const old=entries.map(g=>[g.slot,g.offset]);
  entries[1].sampleMs=19;
  clock.begin();
  enter();
  clock.schedule(1017,20);
  assert.deepEqual(entries.map(g=>[g.slot,g.offset]),old);
  assert.equal(entries[0].time,1.017);
  clock.reset();
  assert.ok(enter().every(g=>!g.weight));
});

test('smaller sets keep their original slots even with cost history',()=>{
  const plan = trained=>{
    const c=createCadence();
    const ps=Array.from({length:10},(_,i)=>({id:String(i)}));
    if(trained){
      ps.forEach((p,i)=>c.add(p,8,!i).sampleMs=i+1);
      c.begin();
    }
    ps.forEach((p,i)=>c.add(p,8,!i));
    c.schedule(1000,10);
    return c.active.map(g=>[g.period,g.slot,g.offset]);
  };
  assert.deepEqual(plan(true),plan(false));
});
