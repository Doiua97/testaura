import test from 'node:test';
import assert from 'node:assert/strict';
import { poseRoles } from '../src/engine/poses.js';
import { pixelFrame } from '../src/engine/layout.js';
import { presets } from '../src/catalog.js';
import { effects } from '../src/auras/pixel.js';
import { bounds } from '../src/auras/pixel-bounds.js';
import { measure } from '../tools/pixel-bounds.mjs';

function* validation() {
  for (let n = 1; n < 3600; n += 2) yield n;
  for (let i = 1; i <= 800; i++) yield i * 4219 + 15;
}
test('independent ticks fit the generated surface including all scaled and rotated shapes', () => {
  const { x, y } = pixelFrame;
  for (const p of presets.filter((p) => p.kind === 'pixel')) {
    if (p.mount)
      for (const [i, role] of poseRoles(p.mount).entries()) {
        const [ox, oy, w, h] = bounds[p.id].slice(4 + i * 4);
        const { minX, maxX, minY, maxY } = measure(p, effects[p.id], false, validation(), role);
        assert.ok(minX > -ox && maxX < w - ox && minY > -oy && maxY < h - oy, p.id + ' ' + role);
        assert.ok(w <= pixelFrame.width && h <= pixelFrame.height);
      }
    for (const front of [false, true]) {
      const [w, h] = bounds[p.id].slice(front ? 2 : 0);
      const { minX, maxX, minY, maxY } = measure(p, effects[p.id], front, validation());
      assert.ok(
        minX > -x && minY > -y && maxX < w - x && maxY < h - y,
        JSON.stringify({ id: p.id, front, minX, maxX, minY, maxY, w, h }),
      );
      assert.ok(
        w <= (front ? pixelFrame.width : pixelFrame.backWidth) &&
          h <= (front ? pixelFrame.height : pixelFrame.backHeight),
      );
    }
  }
});
