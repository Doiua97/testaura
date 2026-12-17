import test from 'node:test';
import assert from 'node:assert/strict';
import { distanceField, fieldSize, fieldWidth, fieldHeight } from '../src/engine/silhouette.js';

test('compact distance field matches nearest occupied pixel, including faint edges and extreme cells', () => {
  const alpha = new Uint8ClampedArray(32 * 48 * 4);
  const out = new Uint8Array(fieldSize);
  const tmp = new Uint8Array(fieldSize);
  const points = [
    [0, 0],
    [31, 47],
    [0, 47],
    [31, 0],
    [12, 21],
    [14, 21],
    [18, 26],
    [18, 27],
  ];
  for (let i = 0; i < 48; i++) points.push([7 + ((i * 7) % 17), i]);
  for (const [x, y] of points) alpha[4 * (32 * y + x) + 3] = 1 + ((x * 7 + y) % 255);
  distanceField(alpha, out, tmp);
  for (let y = 0; y < fieldHeight; y++)
    for (let x = 0; x < fieldWidth; x++) {
      let best = 121;
      for (const [a, b] of points) best = Math.min(best, (x - 10 - a) ** 2 + (y - 10 - b) ** 2);
      assert.equal(out[y * fieldWidth + x], best);
    }
  alpha.fill(0);
  distanceField(alpha, out, tmp);
  assert.ok(out.every((v) => v === 121));
});
