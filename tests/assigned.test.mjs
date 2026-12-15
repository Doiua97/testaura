import test from 'node:test';
import assert from 'node:assert/strict';
import { createAssignedScene } from '../src/integration/assigned.js';
import { createMapAdapter } from '../src/integration/map.js';
import { presets } from '../src/catalog.js';

const hd = presets.find((p) => p.kind === 'hd');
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
  const ctx = { save() {}, restore() {}, translate() {}, scale() {} };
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
    ['111', hd],
    ['222', pixel],
    ['4', hd],
    ['333', pixel],
  ]);
  const scene = createAssignedScene({ ...options, assignments, mapNick: false });
  assert.deepEqual(render(scene), [
    [1, hd.id, 0.7],
    [2, pixel.id, 1],
    [3, hd.id, 0.7],
  ]);
  assert.deepEqual(requested.at(-1), [hd.id, pixel.id]);
  assert.equal(scene.metrics.paintedGroups, 2);
  hero.d.id = 27;
  assignments.set('111', pixel);
  assignments.delete('222');
  assert.deepEqual(render(scene), [
    [27, pixel.id, 1],
    [3, pixel.id, 1],
  ]);
  assert.deepEqual(requested.at(-1), [pixel.id]);
  others[0].d.account = '0';
  assignments.delete('111');
  assignments.set('0', hd);
  assert.deepEqual(render(scene), []);
  assert.deepEqual(requested.at(-1), []);
});

test('the lab scales each family separately for the hero and other players at any saved slider position', () => {
  const { options, render, hero, others } = fixture();
  const settings = { scale: 145, nick: false };
  const scene = createMapAdapter({ ...options, settings, resolve: (h, self) => (self ? pixel : hd) });
  assert.deepEqual(
    render(scene).map((a) => a[2]),
    [1.45, 0.7, 0.7, 0.7],
  );
  settings.scale = 65;
  hero.fh = 60;
  others[0].fh = 60;
  assert.deepEqual(
    render(scene).map((a) => a[2]),
    [0.8125, 0.875, 0.7, 0.7],
  );
});
