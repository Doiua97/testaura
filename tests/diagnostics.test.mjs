import test from 'node:test';
import assert from 'node:assert/strict';
import { samples } from '../src/engine/timing.js';
import { createPool, createLightPool } from '../src/engine/pool.js';
import { createCadence } from '../src/engine/cadence.js';
import { createComparison } from '../src/lab/comparison.js';

test('time-weighted FPS, nearest-rank P95, maximum and cost split use complete frames', () => {
  const s = samples();
  const costs = { hd: 0.75, pixel: 0.5, scene: 0.25 };
  for (let i = 0; i < 18; i++) s.add(16, costs);
  s.add(50, costs);
  s.add(100, costs);
  s.add(0, costs);
  const a = s.summary();
  assert.equal(a.frames, 20);
  assert.equal(a.fps, 20000 / 438);
  assert.equal(a.p95, 50);
  assert.equal(a.worst, 100);
  assert.equal(a.stalls, 2);
  assert.equal(a.ms, 1.5);
  assert.equal(a.hdMs + a.pixelMs + a.sceneMs, a.ms);
  s.reset();
  assert.equal(s.summary().fps, 0);
  assert.equal(s.summary().worst, 0);
});

test('a healthy crowd can recover full speed and a poor P95 reduces it again', () => {
  const c = createCadence();
  for (let i = 0; i < 12; i++) c.add({ id: i }, 7, i === 0);
  assert.equal(c.schedule(0, 14), 1);
  for (let i = 1; i <= 3; i++) {
    c.feedback(58, 0.93, 18);
    assert.equal(c.schedule(i * 800, 14), i === 3 ? 0 : 1);
  }
  c.feedback(57, 1, 36);
  assert.equal(c.schedule(3200, 14), 1);
  c.feedback(51, 7, 28);
  assert.equal(c.schedule(4000, 14), 2);
  assert.equal(c.active[0].period, 2);
});

test('buffer accounting includes dynamic masks and cutouts and expires only unused surfaces', () => {
  const c = { width: 10, height: 20 };
  const pool = createPool(24, 6000);
  const item = pool.get('old', () => ({
    base: c,
    upper: c,
    sky: c,
    layers: [{ canvas: c }, { g: { canvas: c } }],
    parts: [{ tile: c }],
  }));
  assert.equal(pool.bytes(), 4800);
  item.plain = { g: { canvas: c } };
  assert.equal(pool.bytes(), 5600);
  const fresh = pool.get('fresh', () => ({ base: c }));
  pool.prune(100000);
  assert.equal(pool.bytes(), 6400);
  pool.get('fresh');
  pool.prune(102400);
  assert.equal(pool.get('fresh'), fresh);
  assert.equal(pool.bytes(), 800);
  pool.prune(103200);
  pool.prune(114000);
  assert.equal(pool.bytes(), 0);
});

function trial() {
  const c = createComparison(() => 0);
  const e = { hero: { d: { id: 5 }, rx: 1, ry: 1 } };
  const m = { hd: 1, pixel: 1, visible: 2, drawn: 2, signature: 7, groups: 2, level: 0 };
  const next = (t, zoom = 1) =>
    c.next(t, e, { width: 500, height: 500 }, m, { hd: 1, pixel: 0.25, scene: 0.25 }, zoom);
  c.begin();
  return { c, next, m, e };
}
test('A/B balances four phases, drops warmups and compares FPS with unequal sample counts', () => {
  const { c, next } = trial();
  let time = 0;
  let draw = next(time);
  for (const on of [false, true, true, false]) {
    assert.equal(draw, on);
    draw = next((time += 1000));
    for (let i = 0; i < (on ? 200 : 250); i++) draw = next((time += on ? 25 : 20));
  }
  const { off, on, changed } = c.state.result;
  assert.equal(time, 24000);
  assert.equal(c.state.running, false);
  assert.equal(draw, true);
  assert.equal(changed, false);
  assert.equal(off.fps, 50);
  assert.equal(on.fps, 40);
  assert.equal(off.frames, 500);
  assert.equal(on.frames, 400);
  assert.equal(off.ms, 0);
  assert.equal(on.ms, 1.5);
  assert.equal(on.worst, 25);
  assert.equal(off.stalls, 0);
});
test('a change in scene composition is flagged, subsequent runs do not inherit results', () => {
  const { c, next, m } = trial();
  for (let t = 0; t <= 24000; t += 20) {
    if (t === 9000) {
      m.pixel++;
      m.drawn++;
      m.visible++;
    }
    next(t);
  }
  assert.equal(c.state.result.changed, true);
  assert.equal(c.state.result.max, 3);
  c.begin();
  assert.equal(c.state.result, null);
  c.cancel();
  assert.equal(next(100), true);
  assert.ok(c.state.reason);
});
test('character, zoom, missing resources, pauses and insufficient samples cannot produce a score', () => {
  for (const reason of ['character', 'zoom', 'missing', 'pause', 'few']) {
    const { c, e, m, next } = trial();
    assert.equal(next(0), false);
    if (reason === 'character') {
      e.hero.d.id++;
      next(20);
    }
    if (reason === 'zoom') next(20, 1.1);
    if (reason === 'missing') {
      for (let t = 20; t <= 6000; t += 20) next(t);
      m.visible++;
      next(6020);
    }
    if (reason === 'pause') c.check(2501);
    if (reason === 'few') for (let t = 1000; t <= 6000; t += 1000) next(t);
    assert.equal(c.state.running, false, reason);
    assert.equal(c.state.result, null);
    assert.ok(c.state.reason);
  }
});

test('movement is sampled in both conditions and pattern counts use only painted frames after warmup', () => {
  const { c, e, m, next } = trial();
  m.groups = 7;
  m.paintedGroups = 2;
  next(0);
  for (let t = 20; t <= 24000; t += 20) {
    if (t % 40 === 0) e.hero.rx += 0.1;
    const phaseTime = ((t - 1) % 6000) + 1;
    m.paintedGroups = phaseTime <= 1000 ? 7 : t % 40 ? 1 : 2;
    next(t);
  }
  const r = c.state.result;
  assert.equal(r.groups, 2);
  assert.deepEqual(r.patterns, { min: 1, max: 2, average: 1.5 });
  for (const key of ['on', 'off']) {
    assert.equal(r.moving[key].frames, 250);
    assert.equal(r.still[key].frames, 250);
  }
  assert.equal(r.moving.on.ms, 1.5);
  assert.equal(r.still.off.ms, 0);
  assert.equal(r.changed, true);
});

test('memory and reuse include only measured intervals with effects', () => {
  let calls = 0;
  const compare = createComparison(
    () => 0,
    () => {
      calls++;
      return { total: calls % 2 ? 100 : 150, cached: calls % 2 ? 120 : 190 };
    },
  );
  const e = { hero: { d: { id: 5 }, rx: 1, ry: 1 } };
  const m = {
    hd: 1,
    pixel: 0,
    visible: 1,
    drawn: 1,
    signature: 7,
    groups: 1,
    level: 0,
    layerDraws: 2,
    generated: 1,
  };
  compare.begin();
  for (let t = 0; t <= 24000; t += 20) compare.next(t, e, {}, m, { hd: 0, pixel: 0, scene: 0 }, 1);
  assert.equal(calls, 500);
  assert.deepEqual(compare.state.result.memory, { average: 125, peak: 150, cachedPeak: 190 });
  assert.deepEqual(compare.state.result.layers, { draws: 1000, generated: 500, reused: 500 });
});

test('light colours being drawn are retained while inactive colours expire', () => {
  const lights = createLightPool(() => ({ width: 10, height: 20 }));
  const active = lights.get('a');
  lights.get('b');
  lights.prune(100);
  assert.equal(lights.bytes(), 1600);
  lights.get('a');
  lights.prune(3400);
  assert.equal(lights.bytes(), 800);
  assert.equal(lights.get('a'), active);
  lights.clear();
  assert.equal(lights.bytes(), 0);
});
