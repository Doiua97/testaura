import test from "node:test";
import assert from "node:assert/strict";
import { presets } from "../src/catalog.js";
import { createPoseClock } from "../src/engine/motion.js";
import { previous, trackPath } from "../src/engine/living.js";
import { directLayer } from "../src/effects/living.js";
test("approved catalogue, special cycle, isolated action and no transformation on lightning", () => {
  assert.deepEqual(presets.map((p) => p.id), ["p01", ...Array.from({ length: 10 }, (_, i) => "p" + (42 + i))]);
  assert.deepEqual(presets.filter(directLayer).map((p) => p.live), [5, 8, 10]);
  const clock = createPoseClock();
  const frames = presets.slice(1).map((p) => ({ p, hero: {}, self: true, facing: 0, rx: 0, ry: 0 }));
  for (let n = 0; n <= 160; n++) {
    clock.begin();
    for (const f of frames) {
      clock.track(f, 100 * n);
      const q = n < 120 || n === 160 || f.p.live === 8 ? -1 : (n - 120) / 40;
      assert.ok(Math.abs(f.action.q - q) < 1e-8);
    }
  }
  assert.equal(new Set(frames.map((f) => f.action)).size, 10);
});
test("motion history uses world positions, follows turns and clears on teleport and reassignment", () => {
  const clock = createPoseClock(), f = { hero: {}, self: true, facing: 2, rx: 5, ry: 0, p: presets[8] };
  function tick(n) {
    clock.begin();
    clock.track(f, n * 10);
    trackPath(f.action, f, { sx: n });
  }
  for (let n = 0; n <= 100; n++) {
    f.x = n;
    tick(n);
  }
  assert.equal(f.action.samples.length, 64);
  assert.equal(previous(f.action, 0.37).distance, 0);
  for (let n = 101; n <= 120; n++) {
    f.rx += 1 / 32;
    tick(n);
  }
  f.facing = 3;
  for (let n = 121; n <= 130; n++) {
    f.ry -= 1 / 32;
    tick(n);
  }
  const last = previous(f.action, 0.185);
  assert.equal(last.row, 2);
  assert.equal(last.cell.sx, 111);
  assert.ok(Math.abs(last.x + 8.5) < 1e-6);
  assert.equal(last.y, 10);
  assert.ok(f.action.bend > 0);
  f.rx += 5;
  tick(131);
  assert.equal(f.action.samples.length, 1);
  f.p = presets[10];
  tick(132);
  assert.equal(previous(f.action, 0.185).distance, 0);
});
