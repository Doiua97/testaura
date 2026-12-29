import test from 'node:test';
import assert from 'node:assert/strict';
import { createAssignedScene } from '../src/integration/assigned.js';
import { createMapAdapter } from '../src/integration/map.js';
import { presets } from '../src/catalog.js';

const other = presets[1];
const pixel = presets.find((p) => p.kind === 'pixel');

function fixture() {
  const create = (id, account, x) => ({
    d: { id, account, nick: 'Test' },
    imgLoaded: true,
    fh: 48,
    fw: 32,
    rx: 1,
    ry: 1,
    getCharacterLeft: () => x,
    getCharacterTop: () => 100,
    getOrder: () => 2,
  });
  const hero = create(1, 111, 40);
  const others = [create(2, '222', 80), create(3, 111, 120), create(4, undefined, 160), create(5, 333, 950)];
  const calls = [],
    list = [],
    requested = [];
  const game = {
    hero,
    others: { getById: (id) => others.find((h) => h.d.id === id) },
    map: { getDrawable: () => true },
    renderer: { getList: () => list, add: (...args) => list.push(...args) },
  };
  const paint = (g, p, t, front, f) => {
    if (!front) calls.push([f.hero.d.id, p.id, f.scale]);
    return true;
  };
  const options = {
    now: () => 1400,
    getCanvas: () => ({ width: 500, height: 500 }),
    onError: (err) => {
      throw err;
    },
    runtime: {
      ready: () => true,
      request: (items) => requested.push(items.map((p) => p.id)),
      renderer: () => ({ paint }),
    },
  };
  const ctx = { canvas: { width: 500, height: 500 }, save() {}, restore() {}, translate() {}, scale() {} };
  function render(scene) {
    calls.length = 0;
    list.length = 0;
    list.push(hero, ...others);
    scene.draw(game);
    for (const entry of list) entry.draw?.(ctx);
    return calls;
  }
  return { options, hero, others, render, requested };
}

test('the panel supplies one current preset per account, with no character fallback or offscreen requests', () => {
  const { options, hero, others, render, requested } = fixture();
  const assignments = new Map([
    ['111', other],
    ['222', pixel],
    ['4', other],
    ['333', pixel],
  ]);
  const scene = createAssignedScene({ ...options, assignments });
  assert.deepEqual(render(scene), [
    [1, other.id, 1],
    [2, pixel.id, 0.85],
    [3, other.id, 1],
  ]);
  assert.deepEqual(requested.at(-1), [other.id, pixel.id]);
  assert.equal(scene.metrics.paintedGroups, 2);
  hero.d.id = 27;
  assignments.set('111', pixel);
  assignments.delete('222');
  assert.deepEqual(render(scene), [
    [27, pixel.id, 0.85],
    [3, pixel.id, 0.85],
  ]);
  assert.deepEqual(requested.at(-1), [pixel.id]);
  others[0].d.account = '0';
  assignments.delete('111');
  assignments.set('0', other);
  assert.deepEqual(render(scene), []);
  assert.deepEqual(requested.at(-1), []);
});

test('the lab scales the effect for the hero and other players at any saved slider position', () => {
  const { options, render, hero, others } = fixture();
  const settings = { scale: 145, nick: false };
  const scene = createMapAdapter({ ...options, settings, resolve: (h, self) => (self ? pixel : other) });
  assert.deepEqual(
    render(scene).map((a) => a[2]),
    [1.2325, 1.45, 1.45, 1.45],
  );
  settings.scale = 65;
  hero.fh = 60;
  others[0].fh = 60;
  assert.deepEqual(
    render(scene).map((a) => a[2]),
    [0.690625, 0.8125, 0.65, 0.65],
  );
});

test('preparing assignments sends known presets only, without modifying live requests', () => {
  const { options, hero, others, requested } = fixture();
  const predicted = [];
  options.runtime.anticipate = (patterns) => predicted.push(...patterns);
  const scene = createAssignedScene({ ...options, assignments: new Map([['111', other]]) });
  scene.prepare([hero, ...others]);
  assert.deepEqual(predicted, [other]);
  assert.deepEqual(requested, []);
});

test('approaching actors warm a pattern once without fetching anything off screen', () => {
  const { options, others, render, requested } = fixture();
  const actor = others[3],
    jobs = [];
  const scene = createAssignedScene({ ...options, assignments: new Map([['333', pixel]]) });
  options.runtime.anticipate = (items) => jobs.push(items);
  options.runtime.renderer = () => ({ has: () => false });
  let x = 710;
  actor.getCharacterLeft = () => x;
  render(scene);
  render(scene);
  assert.equal(jobs.length, 0);
  x -= 10;
  render(scene);
  x -= 10;
  render(scene);
  assert.deepEqual(jobs, [[pixel]]);
  assert.ok(requested.every((items) => !items.length));
});

test('only the local account controls the sky, independent of arrivals and outfit loading', () => {
  const { options, hero, others, render } = fixture();
  const skies = [], warm = [];
  const [, own, remote] = presets;
  const assignments = new Map([['222', remote]]);
  const renderer = options.runtime.renderer();
  renderer.sky = (g, p, t) => skies.push([p.id, t]);
  options.runtime.renderer = () => renderer;
  options.runtime.anticipate = (items, sky) => warm.push([items.map(p => p.id), sky]);
  const scene = createAssignedScene({ ...options, assignments });
  scene.prepare([hero, ...others]);
  assert.deepEqual(warm, [[[remote.id], false]]);
  assert.deepEqual(render(scene), [[2, remote.id, 1]]);
  assert.equal(scene.metrics.skyId, null);
  assignments.set('111', pixel);
  render(scene);
  assert.deepEqual(skies, [[pixel.id,1.4]]);
  skies.length=0;
  assignments.set('111', own);
  warm.length = 0;
  scene.prepare([hero, ...others], hero);
  assert.deepEqual(warm, [[[own.id], true], [[remote.id], false]]);
  render(scene);
  others[0].getCharacterLeft = () => 40;
  assignments.set('222', presets[5]);
  hero.imgLoaded = false;
  render(scene);
  hero.imgLoaded = true;
  assignments.delete('222');
  render(scene);
  assert.deepEqual(skies, Array.from({length: 3}, () => [own.id, 1.4]));
  assignments.set('222', remote);
  assignments.delete('111');
  render(scene);
  assert.equal(skies.length, 3);
  assert.equal(scene.metrics.skyId, null);
});

test('each wearer uses its own base once, while standalone outlines ignore both scales', () => {
  const { options, render } = fixture();
  const settings = { scale: 100 };
  let preset;
  const scene = createMapAdapter({ ...options, settings, resolve: (h,self) => self ? preset : pixel });
  for (const p of presets) {
    preset = p;
    const base = p.id === 'p01' ? 85 : 100;
    assert.equal(p.baseScale, base);
    assert.deepEqual(render(scene).map(a => a[2]), [base/100, .85, .85, .85]);
  }
  settings.scale = 65;
  settings.outlineOnly = true;
  assert.deepEqual(render(scene).map(a => a[2]), [1,1,1,1]);
});
