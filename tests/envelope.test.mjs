import test from 'node:test';
import assert from 'node:assert/strict';
import { pixelFrame } from '../src/engine/layout.js';
import { presets } from '../src/catalog.js';
import { effects } from '../src/auras/pixel.js';
import { createBrush } from '../src/effects/pixel.js';
// Validate the real brush, including translated, rotated and scaled rectangles and glows.
test('sampled animation geometry stays within the common pixel surface', () => {
  let a = 1,
    b = 0,
    c = 0,
    d = 1,
    e = 0,
    f = 0,
    st = [],
    minX,
    maxX,
    minY,
    maxY;
  const g = {
    save() {
      st.push([a, b, c, d, e, f]);
    },
    restore() {
      [a, b, c, d, e, f] = st.pop();
    },
    translate(x, y) {
      e += a * x + c * y;
      f += b * x + d * y;
    },
    rotate(t) {
      let u = Math.cos(t),
        v = Math.sin(t);
      [a, b, c, d] = [a * u + c * v, b * u + d * v, c * u - a * v, d * u - b * v];
    },
    scale(x, y) {
      a *= x;
      b *= x;
      c *= y;
      d *= y;
    },
    createRadialGradient() {
      return { addColorStop() {} };
    },
    fillRect(x, y, w, h) {
      const X = e + a * x + c * y,
        Y = f + b * x + d * y;
      minX = Math.min(minX, X + Math.min(0, a * w) + Math.min(0, c * h));
      maxX = Math.max(maxX, X + Math.max(0, a * w) + Math.max(0, c * h));
      minY = Math.min(minY, Y + Math.min(0, b * w) + Math.min(0, d * h));
      maxY = Math.max(maxY, Y + Math.max(0, b * w) + Math.max(0, d * h));
    },
  };
  for (let p of presets.filter((p) => p.kind === 'pixel')) {
    for (let front of [true, false]) {
      minX = minY = maxX = maxY = 0;
      const brush = createBrush(g, p, front);
      for (let n = 0; n < 3600; n += 11) {
        effects[p.id](brush(n / 30));
      }
      const { x, y } = pixelFrame;
      const width = front ? pixelFrame.width : pixelFrame.backWidth;
      const height = front ? pixelFrame.height : pixelFrame.backHeight;
      assert.ok(
        minX > -x && maxX < width - x && minY > -y && maxY < height - y,
        JSON.stringify({ id: p.id, front, minX, maxX, minY, maxY }),
      );
    }
  }
});
