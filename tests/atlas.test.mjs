import test from 'node:test';
import assert from 'node:assert/strict';
import { createOutlines } from '../src/engine/outlines.js';
import { createPreparation } from '../src/engine/preparation.js';
import { tileBytes } from '../src/engine/outline-atlas.js';

const make = (width, height) => ({
  canvas: { width, height },
  save() {},
  restore() {},
  clip() {},
  beginPath() {},
  rect() {},
  clearRect() {},
  fillRect() {},
  drawImage() {},
});
function actor(image) {
  return {
    sprite: image,
    fw: 32,
    fh: 48,
    step: 0,
    drawIcon(g) {
      g.drawImage(this.sprite, this.step * 32, 0, 32, 48, 0, 0, 32, 48);
    },
  };
}
const sheet = () => ({ currentSrc: 'walk.png', width: 96, height: 48 });
const red = { c: '#ee0011' },
  blue = { c: '#0530ee' };
test('atlas shares only matching alpha poses, spills sparse pages and recycles the budget', () => {
  const reserve = { limit: 256 * 1024, used: 0 };
  const cache = createOutlines(make, reserve);
  const a = actor(sheet()),
    b = actor(a.sprite);
  const get = (h, p = red) => cache.get(h, p, null, false, false, { pack: true });
  const first = get(a);
  assert.equal(get(b), first);
  assert.notEqual(get(b, blue), first);
  assert.equal(cache.atlas.stats().reuses, 1);
  b.step = 1;
  get(b, blue);
  assert.equal(cache.atlas.stats().reuses, 1);
  assert.equal(reserve.used, tileBytes);
  assert.equal(get(a), first);
  const more = Array.from({ length: 64 }, () => actor(sheet()));
  more.forEach((h) => get(h));
  assert.equal(cache.atlas.stats().pages, 3);
  assert.equal(cache.bytes(), 96 * tileBytes);
  cache.prune();
  get(a);
  cache.prune();
  assert.equal(cache.atlas.stats().pages, 0);
  assert.equal(cache.bytes(), tileBytes);
  assert.equal(reserve.used, 0);
  assert.equal(get(a), first);
  assert.equal(first.sx, 0);
  cache.clear();
  assert.equal(cache.bytes(), 0);
});
test('unknown, oversized and changing sheets do not enter the atlas accidentally', () => {
  const cache = createOutlines(make);
  const get = (h) => cache.get(h, red, null, false, false, { pack: true });
  assert.ok(get(actor({ width: 96, height: 48 })).g);
  assert.ok(get(actor({ ...sheet(), width: 160 })).g);
  const a = actor(sheet());
  const old = get(a);
  a.sprite.currentSrc = 'replacement.png';
  assert.notEqual(get(a), old);
  cache.clear();
  assert.equal(cache.atlas.stats().live, 0);
});
test('idle poses respect spare time, arrival, current step and reset', () => {
  const pending = [],
    events = [];
  const cache = createOutlines(make);
  const q = createPreparation({
    requestIdle: (cb) => pending.push(cb),
    clock: () => 0,
    renderer: () => ({
      prepareActor(h, p, pack) {
        events.push(h);
        cache.prepareActor(h, p, pack);
      },
    }),
  });
  const heroes = Array.from({ length: 20 }, () => actor(sheet()));
  for (const h of heroes) q.actor(h, red);
  q.arrived(heroes[0]);
  q.schedule();
  pending.shift()({ timeRemaining: () => 1 });
  assert.deepEqual(events, []);
  heroes[1].step = 1;
  pending.shift()({ timeRemaining: () => 10 });
  assert.deepEqual(events, heroes.slice(1, 5));
  assert.equal(cache.get(heroes[1], red).generated, false);
  heroes[1].step = 2;
  assert.equal(cache.get(heroes[1], red).sx, 64);
  q.stop();
  pending.shift()({ timeRemaining: () => 10 });
  assert.equal(events.length, 4);
  cache.clear();
});
