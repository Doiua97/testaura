import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFacing } from '../src/engine/facing.js';
test('each NI sprite row wins over stale coordinates and network direction, including turns in place', () => {
  const f = createFacing(),
    h = { d: { id: 4, dir: 1 } };
  for (const [i, dir] of ['S', 'W', 'E', 'N'].entries()) {
    for (const value of [dir, i, String(i)]) {
      h.dir = value;
      assert.equal(f.get(h, 5, 5), i);
      assert.equal(f.get(h, 5, 6), i);
    }
  }
});
test('world movement fallback, idle, camera, pooled actors and map changes', () => {
  const f = createFacing(),
    h = { d: { id: 1, dir: '0' } },
    other = { d: { id: 3, dir: 'N' } };
  assert.equal(f.get(h, 5, 6), 0);
  assert.equal(f.get(other, 5, 6), 3);
  assert.equal(f.get(h, 4.9, 6), 1);
  h.screenX = 55;
  assert.equal(f.get(h, 4.9, 6), 1);
  assert.equal(f.get(h, 5, 6), 2);
  assert.equal(f.get(h, 5, 5.9), 3);
  assert.equal(f.get(h, 5, 6), 0);
  h.d.dir = 1;
  assert.equal(f.get(h, 5, 6), 1);
  assert.equal(f.get(h, 100, 6), 1);
  h.d.id = 9;
  h.d.dir = '?';
  assert.equal(f.get(h, 99, 6), 0);
  assert.equal(f.get(h, 99, 5), 3);
  f.clear();
  assert.equal(f.get(h, 99, 5), 0);
});
