import test from 'node:test';
import assert from 'node:assert/strict';
import { createOutlines } from '../src/engine/outlines.js';

function setup(limit) {
  let painted = 0;
  const make = (width, height) => ({
    canvas: { width, height },
    save() {},
    restore() {},
    clearRect() {},
    fillRect() {
      painted++;
    },
    drawImage(img) {
      if (img.fail) throw Error('not ready');
    },
  });
  const cache = createOutlines(make, limit);
  const sheet = { currentSrc: 'walk.png' };
  function actor(image = sheet) {
    return {
      image,
      x: 0,
      y: 0,
      w: 32,
      h: 48,
      drawIcon(g) {
        g.drawImage(this.image, this.x, this.y, this.w, this.h, 0, 0, this.w, this.h);
      },
    };
  }
  const get = (hero, c = '#aabbcc') => cache.get(hero, { c });
  return { cache, actor, get, sheet, painted: () => painted };
}
const size = 34 * 50 * 4;
test('walk frames are keyed by source, crop, size and tint with a bounded reserve', () => {
  const { cache, actor, get, sheet, painted } = setup(2 * size);
  const a = actor(),
    b = actor();
  const first = get(a);
  assert.equal(get(b), first);
  for (const x of [32, 64, 32, 0, 64, 32, 0]) {
    a.x = x;
    get(a);
  }
  assert.equal(painted(), 3);
  assert.equal(cache.bytes(), size * 3);
  assert.notEqual(get(b, '#112233'), first);
  assert.notEqual(get(actor({ ...sheet })), first);
  assert.equal(cache.bytes(), size * 5);
  b.y = 48;
  get(b);
  assert.equal(painted(), 6);
  assert.equal(cache.bytes(), size * 5);
  sheet.currentSrc = 'changed.png';
  assert.notEqual(get(a), first);
  b.h = 64;
  get(b);
  cache.prune();
  get(b);
  cache.prune();
  assert.equal(cache.bytes(), 34 * 66 * 4);
  cache.clear();
  assert.equal(cache.bytes(), 0);
});
test('mutable sources remain private and failures cannot return stale poses', () => {
  const { cache, actor, get, painted } = setup();
  const raw = {},
    a = actor(raw),
    b = actor(raw);
  assert.notEqual(get(a), get(b));
  a.x = 32;
  get(a);
  a.x = 0;
  get(a);
  assert.equal(painted(), 4);
  assert.equal(cache.bytes(), size * 2);
  raw.fail = true;
  a.x = 96;
  assert.equal(get(a), null);
  assert.equal(cache.bytes(), size);
  raw.fail = false;
  assert.equal(get(a).sx, 96);
  cache.prune();
  cache.prune();
  assert.equal(cache.bytes(), 0);
});

test('stopping movement keeps one pose and idle sweeps release the entire reserve', () => {
  const { cache, actor } = setup();
  const a = actor();
  const stats = { hits: 0, misses: 0 };
  const paint = () => cache.get(a, { c: '#123456' }, stats);
  for (const x of [0, 32, 64, 32, 0]) {
    a.x = x;
    paint();
  }
  assert.deepEqual(stats, { hits: 2, misses: 3 });
  assert.equal(cache.bytes(), 3 * size);
  cache.prune();
  paint();
  cache.prune();
  assert.equal(cache.bytes(), size);
  paint();
  assert.equal(stats.hits, 4);
  cache.prune();
  cache.prune();
  assert.equal(cache.bytes(), 0);
});
