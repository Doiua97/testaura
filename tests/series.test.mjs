import test from 'node:test';
import assert from 'node:assert/strict';
import { presets } from '../src/catalog.js';
import { createSeries, makeProfiles } from '../src/lab/series.js';
import { formatReport } from '../src/lab/results.js';
import { createEngine } from '../src/engine/index.js';

const catalog = new Map(presets.map((p) => [p.id, p]));
test('all eight recipes include the hero in the correct family and preserve identical mixed assignments', () => {
  const plan = makeProfiles(catalog, 'rider');
  assert.equal(plan.length, 8);
  assert.deepEqual(
    plan.map((p) => p.scale),
    [65, 145, 100, 100, 100, 100, 100, 100],
  );
  assert.deepEqual(
    plan.map((p) => p.nick && p.mapNick),
    [false, false, false, false, false, false, false, true],
  );
  assert.deepEqual(
    plan.map((p) => p.hero.kind),
    ['hd', 'hd', 'pixel', 'hd', 'pixel', 'hd', 'hd', 'hd'],
  );
  assert.equal(plan[0].hero.id, 'rider');
  assert.equal(plan[0].hero, plan[1].hero);
  assert.equal(makeProfiles(catalog, 'p12')[2].hero.id, 'p12');
  assert.equal(makeProfiles(catalog, 'none')[0].hero.id, 'abyss');
  const actors = Array.from({ length: 200 }, (_, i) => ({ d: { id: 12300 + i } }));
  const saved = new Map();
  for (const a of actors) {
    for (const p of plan.slice(0, 3)) assert.equal(p.resolve(a, false), undefined);
    assert.equal(plan[3].resolve(a, false).kind, 'hd');
    assert.equal(plan[4].resolve(a, false).kind, 'pixel');
    assert.equal(plan[6].resolve(a, false), plan[6].hero);
    saved.set(a.d.id, plan[5].resolve(a, false));
  }
  assert.equal([...saved.values()].filter((p) => p.kind === 'pixel').length, 100);
  for (const a of actors.reverse())
    assert.equal(plan[7].resolve({ d: { ...a.d } }, false), saved.get(a.d.id));
});

test('family comparison holds the per-player repetition pattern constant at 14 and 200 actors', () => {
  const plan = makeProfiles(catalog, 'rider');
  const actors = Array.from({ length: 200 }, (_, i) => ({ d: { id: i + 100 } }));
  const hd = actors.map((a, i) => plan[3].resolve(a, i === 0));
  const pixel = actors
    .toReversed()
    .map((a, i) => plan[4].resolve(a, i === actors.length - 1))
    .reverse();
  for (const n of [14, 200]) {
    const a = hd.slice(0, n),
      b = pixel.slice(0, n);
    assert.equal(new Set(a).size, Math.min(n, 17));
    assert.deepEqual(
      a.map((p) => a.indexOf(p)),
      b.map((p) => b.indexOf(p)),
    );
  }
});
function setup() {
  const settings = Object.freeze({ id: 'rider', scale: 90, nick: false, mode: 'same', others: 0 });
  const runtime = {
    hasErrors: () => false,
    loading: () => 0,
    stats: () => ({ activeDecoded: 10, pixelBytes: 20, hdBytes: 30, buffers: 1 }),
  };
  let t = 1000;
  const trial = createSeries({ catalog, settings, runtime, now: () => t + 0.01 });
  const game = { hero: { d: { id: 12300645 }, rx: 1, ry: 1 } };
  trial.begin();
  let m = {};
  const advance = (others = 4, step = 25) => {
    t += step;
    const active = trial.profile;
    const show = trial.next(t, game, {}, m, { scene: 0.1, hd: 0.2, pixel: 0.3 }, 1);
    const p = trial.profile || active;
    const n = p.crowd ? others + 1 : 1;
    const hd = p.mode === 'mixed' ? Math.ceil(n / 2) : p.mode === 'pixel' ? 0 : n;
    m = {
      selfDrawn: show,
      visible: show ? n : 0,
      drawn: show ? n : 0,
      groups: p.mode === 'same' ? 1 : n,
      signature: 1,
      hd,
      pixel: n - hd,
      level: 0,
      labelBytes: 0,
      names: p.nick ? n : 0,
    };
    trial.confirm(m);
    return show;
  };
  const run = (others) => {
    for (let i = 0; i < 12000 && trial.state.running; i++) advance(others);
    assert.equal(trial.state.running, false);
    return trial.state.rows;
  };
  return { advance, run, trial, runtime, game };
}
test('one click runs 8 A/B comparisons with 10 measured seconds per variant and one anonymous report', () => {
  const { trial, run } = setup();
  const rows = run(4);
  assert.equal(rows.length, 8);
  for (const { result: r } of rows) {
    assert.equal(r.changed, false);
    assert.equal(r.off.frames, 400);
    assert.equal(r.on.frames, 400);
    assert.equal(r.off.seconds, 10);
    assert.equal(r.on.seconds, 10);
    assert.equal(r.context.total, 60);
  }
  assert.equal(rows[7].result.context.frames, 5);
  assert.equal(trial.profile, null);
  const report = formatReport(trial.state, '0.10.0');
  assert.equal(report.split('Różnica').length, 9);
  assert.doesNotMatch(report, /12300645|undefined|NaN|Infinity/);
});
test('no other player never counts as a successful crowd test', () => {
  const { run } = setup();
  const rows = run(0);
  assert.equal(rows.filter((r) => r.result).length, 3);
  assert.equal(rows.filter((r) => r.skipped?.includes('graczy')).length, 5);
});
test('warmup excludes loading, interruptions keep only finished rows and reset the next run', () => {
  const { trial, advance, runtime, game } = setup();
  runtime.loading = () => 1;
  for (let i = 0; i < 310; i++) assert.equal(advance(), true);
  runtime.loading = () => 0;
  for (let i = 0; i < 1100; i++) advance();
  assert.equal(trial.state.rows.length, 1);
  game.hero.ry++;
  advance();
  assert.ok(trial.state.running);
  game.hero.d.id++;
  assert.equal(advance(), true);
  assert.equal(trial.state.running, false);
  assert.equal(trial.profile, null);
  assert.equal(trial.state.rows.length, 1);
  trial.begin();
  assert.equal(trial.state.rows.length, 0);
  trial.cancel();
});
test('an entire measurement without another participant is skipped, then the suite moves on', () => {
  const { advance, trial } = setup();
  for (let i = 0; i < 5000 && trial.state.rows.length < 3; i++) advance();
  for (let i = 0; i < 5000 && trial.state.rows.length < 4; i++) advance(trial.state.measuring ? 0 : 3);
  assert.match(trial.state.rows[3].skipped, /graczy/);
  assert.equal(trial.profile.number, 5);
});
test('a changing crowd measures only active frames, never counts the off phases and never restarts', () => {
  const { advance, trial } = setup();
  for (let i = 0; i < 5000 && trial.state.rows.length < 3; i++) advance();
  let elapsed = 0;
  while (trial.state.rows.length === 3 && elapsed < 1400) {
    advance(elapsed % 2 ? 3 : 15);
    elapsed++;
  }
  assert.ok(elapsed <= 1020);
  const r = trial.state.rows[3].result;
  assert.equal(r.changed, true);
  assert.equal(r.min, 4);
  assert.equal(r.max, 16);
  assert.equal(r.average, 10);
  assert.equal(r.on.frames, 400);
  const report = formatReport(trial.state, '0.10.0');
  assert.match(report, /Gracze z aurą  4–16 • średnio 10,0 • Ty 1 • pozostali 3–15/);
});
test('trial keeps decoded images reusable and restores normal retention after the series', async () => {
  const hd = presets.filter((p) => p.kind === 'hd').slice(0, 9);
  let loaded = 0;
  const runtime = createEngine({
    loadModule: async () => ({ createRenderer: () => ({ layers: () => 0, reset() {} }) }),
    loadPair: async () => {
      loaded++;
      return { art: { width: 10, height: 10 }, name: { width: 10, height: 2 } };
    },
  });
  runtime.setTrial(true);
  runtime.request(hd);
  for (let i = 0; i < 10 && runtime.loading(); i++) await new Promise((r) => setImmediate(r));
  assert.equal(loaded, 9);
  runtime.request([hd[0]]);
  assert.equal(runtime.stats().activeDecoded, 480);
  assert.equal(runtime.stats().textures, 9);
  runtime.request(hd);
  assert.equal(runtime.loading(), 0);
  runtime.setTrial(false);
  runtime.request([hd[2]]);
  assert.equal(runtime.stats().textures, 4);
  assert.equal(loaded, 9);
  runtime.dispose();
});
test('stable groups wait for downloads but a changing crowd can finish warmup', () => {
  const { trial, advance, runtime } = setup();
  for (let i = 0; i < 3500 && trial.state.rows.length < 3; i++) advance();
  assert.equal(trial.state.rows.length, 3);
  runtime.loading = () => 1;
  for (let i = 0; i < 250; i++) advance(6);
  assert.equal(trial.state.measuring, false);
  for (let i = 0; i < 80; i++) advance(4 + (i % 2));
  assert.equal(trial.state.measuring, true);
});
