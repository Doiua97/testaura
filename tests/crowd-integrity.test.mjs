import test from 'node:test';
import assert from 'node:assert/strict';
import { presets } from '../src/catalog.js';
import { layersFor } from '../src/lab/crowd.js';
import { createRenderer } from '../src/engine/pixel.js';
import { directLayer } from '../src/effects/living.js';

// Exercise the real map adapter, telemetry and dynamic masks without a browser.
test('one current outline per moving wearer including direct masks, never one per afterimage', () => {
  const before = globalThis.document;
  const g = {
    globalAlpha: 1, canvas: { width: 1080, height: 850 },
    drawImage() {}, fillRect() {}, save() {}, restore() {}, rotate() {}, scale() {}, translate() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  globalThis.document = { createElement: () => ({ getContext: () => g }) };
  try {
    const renderer = createRenderer();
    const runtime = { ready: () => true, request() {}, renderer: () => renderer };
    const patterns = presets.filter(directLayer);
    const test = { patterns, mode: 5, count: 50, turn: true, label: 'Maski' };
    const scene = layersFor(test, g.canvas, runtime, {});
    for (let tick = 0; tick < 30; tick++) {
      scene.move(tick);
      scene.draw(g);
      scene.verify();
      const { hits, misses } = scene.outlines;
      // All wearers share a sheet. Each new pose needs one tint per preset.
      const fresh = tick < 18 && tick % 6 === 0 ? patterns.length : 0;
      assert.equal(misses, fresh);
      assert.equal(hits, test.count - fresh);
    }
    // A genuinely missing observation must still block the result.
    scene.outlines.hits--;
    assert.throws(() => scene.verify(), /Maski.*obrysy 49\/50/);
  } finally {
    if (before) globalThis.document = before;
    else delete globalThis.document;
  }
});
