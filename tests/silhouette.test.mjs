import test from 'node:test';
import assert from 'node:assert/strict';
import {
  smoothField,
  lightRamp,
  distanceField,
  fieldSize,
  fieldWidth,
  fieldHeight,
} from '../src/engine/silhouette.js';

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

test('soft light preserves the exact body, isolated edges, gaps and 1px contact', () => {
  const rgba = new Uint8ClampedArray(32 * 48 * 4);
  for (const [x, y] of [
    [0, 0],
    [1, 1],
    [9, 9],
    [9, 11],
    [31, 47],
    [0, 47],
    [31, 0],
  ])
    rgba[(y * 32 + x) * 4 + 3] = 255;
  const raw = new Uint8Array(fieldSize),
    tmp = new Uint8Array(fieldSize);
  distanceField(rgba, raw, tmp);
  const filtered = raw.slice();
  smoothField(filtered, tmp);
  for (let i = 0; i < fieldSize; i++) {
    assert.equal(filtered[i] === 0, raw[i] === 0);
    assert.equal(filtered[i] === 16, raw[i] === 1);
    assert.equal(filtered[i] === 255, raw[i] === 121);
  }
  assert.ok(filtered.some((v) => v > 16 && v < 255 && v % 16 !== 0));
});

test('coverage fades through the outer boundary without holes or abrupt cut-off', () => {
  const ramp = lightRamp(['#001020', '#405060', '#8090a0', '#ffffff'], 0.43);
  const alpha = new Uint8ClampedArray(ramp.buffer).filter((_, i) => i % 4 === 3);
  assert.equal(alpha[120], 255);
  assert.equal(alpha[223], 0);
  for (let i = 1; i < 224; i++) {
    assert.ok(alpha[i] <= alpha[i - 1]);
    assert.ok(alpha[i - 1] - alpha[i] <= 16);
  }
  assert.ok(alpha.slice(240).every((v) => v === 255));
});
