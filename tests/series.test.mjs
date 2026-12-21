import test from 'node:test';
import assert from 'node:assert/strict';
import { presets } from '../src/catalog.js';
import { createSeries, makeProfiles } from '../src/lab/series.js';
import { formatReport } from '../src/lab/results.js';

const catalog = new Map(presets.map((p) => [p.id, p]));
test('three scales, outline and two stable group assignments', () => {
  const profiles = makeProfiles(catalog, 'p01');
  assert.deepEqual(
    profiles.map((p) => p.scale),
    [65, 100, 145, 100, 100, 100],
  );
  assert.ok(profiles.every((p) => p.resolve({}, true) === catalog.get('p01')));
  assert.deepEqual(
    profiles.map((p) => p.outlineOnly),
    [false, false, false, true, false, false],
  );
  const actors = Array.from({ length: Math.max(200, catalog.size) }, (_, i) => ({ d: { id: i + 1 } }));
  const cards = actors.map((a) => profiles[4].resolve(a, false));
  assert.equal(new Set(cards).size, catalog.size);
  assert.equal(new Set(cards.slice(0, catalog.size)).size, catalog.size);
  assert.ok(actors.every((a, i) => profiles[4].resolve({ d: a.d }, false) === cards[i]));
  assert.ok(actors.every((a) => profiles[5].resolve(a, false) === catalog.get('p01')));
  assert.equal(makeProfiles(catalog, 'none')[0].hero.id, 'p01');
});
test('a lone classic uses a mixed fifth trial and a shared sixth trial', () => {
  const alternate = {kind: 'contour', id: 'example'};
  const plans = makeProfiles(new Map([['p01', presets[0]], ['example', alternate]]), 'p01');
  const other = { virtualWearer: true, slot: 0 };
  assert.equal(plans[4].resolve(other, false), alternate);
  assert.equal(plans[5].resolve(other, false), presets[0]);
});
function setup() {
  const settings = Object.freeze({ id: 'p01', scale: 90, nick: false, mode: 'same', others: 0 });
  const runtime = {
    hasErrors: () => false,
    loading: () => 0,
    stats: () => ({ pixelBytes: 20, buffers: 1 }),
  };
  let t = 1000;
  const trial = createSeries({ catalog, settings, runtime, now: () => t + 0.01 });
  const game = { hero: { d: { id: 12300645 }, rx: 1, ry: 1 } };
  trial.begin();
  let m = {};
  const advance = (others = 4, step = 25) => {
    t += step;
    const active = trial.profile;
    const show = trial.next(t, game, {}, m, { scene: 0.1, pixel: 0.3 }, 1);
    const p = trial.profile || active;
    const n = p.crowd ? others + 1 : 1;
    m = {
      selfDrawn: show,
      visible: show ? n : 0,
      drawn: show ? n : 0,
      groups: p.mode === 'same' ? 1 : n,
      signature: 1,
      pixel: n,
      level: 0,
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
test('one click runs 6 A/B comparisons with 10 measured seconds per variant and one anonymous report', () => {
  const { trial, run } = setup();
  const rows = run(4);
  assert.equal(rows.length, 6);
  for (const { result: r } of rows) {
    assert.equal(r.changed, false);
    assert.equal(r.off.frames, 400);
    assert.equal(r.on.frames, 400);
    assert.equal(r.off.seconds, 10);
    assert.equal(r.on.seconds, 10);
    assert.equal(r.context.total, 20);
  }
  assert.equal(trial.profile, null);
  const report = formatReport(trial.state, '0.11.0');
  assert.equal(report.split('Różnica').length, 7);
  assert.doesNotMatch(report, /12300645|undefined|NaN|Infinity/);
});
test('no other player never counts as a successful crowd test', () => {
  const { run } = setup();
  const rows = run(0);
  assert.equal(rows.filter((r) => r.result).length, 4);
  assert.equal(rows.filter((r) => r.skipped?.includes('graczy')).length, 2);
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
  for (let i = 0; i < 5000 && trial.state.rows.length < 4; i++) advance();
  for (let i = 0; i < 5000 && trial.state.rows.length < 5; i++) advance(trial.state.measuring ? 0 : 3);
  assert.match(trial.state.rows[4].skipped, /graczy/);
  assert.equal(trial.profile.number, 6);
});
test('a changing crowd measures only active frames, never counts the off phases and never restarts', () => {
  const { advance, trial } = setup();
  for (let i = 0; i < 5000 && trial.state.rows.length < 4; i++) advance();
  let elapsed = 0;
  while (trial.state.rows.length === 4 && elapsed < 1400) {
    advance(elapsed % 2 ? 3 : 15);
    elapsed++;
  }
  assert.ok(elapsed <= 1020);
  const r = trial.state.rows[4].result;
  assert.equal(r.changed, true);
  assert.equal(r.min, 4);
  assert.equal(r.max, 16);
  assert.equal(r.average, 10);
  assert.equal(r.on.frames, 400);
  const report = formatReport(trial.state, '0.11.0');
  assert.match(report, /Gracze z aurą  4–16 • średnio 10,0 • Ty 1 • pozostali 3–15/);
});
test('stable groups wait for downloads but a changing crowd can finish warmup', () => {
  const { trial, advance, runtime } = setup();
  for (let i = 0; i < 4500 && trial.state.rows.length < 4; i++) advance();
  assert.equal(trial.state.rows.length, 4);
  runtime.loading = () => 1;
  for (let i = 0; i < 250; i++) advance(6);
  assert.equal(trial.state.measuring, false);
  for (let i = 0; i < 80; i++) advance(4 + (i % 2));
  assert.equal(trial.state.measuring, true);
});
