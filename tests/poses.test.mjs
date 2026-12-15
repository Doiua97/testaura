import test from 'node:test';
import assert from 'node:assert/strict';
import { configurePose, poseRoles } from '../src/engine/poses.js';
import { draw, preset } from '../src/auras/pixel/p01.js';
import { createBrush } from '../src/effects/pixel.js';

test('a north turn partitions nine complete curves without duplicates or resampling', () => {
  const brush = createBrush({}, preset, false);
  const paths = (t, role) => {
    const curves = [];
    const tools = {
      ...brush(t),
      under() {},
      poly() {},
      star() {},
      glow() {},
      path(points) {
        if (points.length === 52) curves.push([...points]);
      },
    };
    if (role) configurePose(tools, role);
    draw(tools);
    return curves;
  };
  assert.deepEqual(poseRoles(preset.mount), ['far', 'profile', 'near']);
  for (let i = 0; i < 120; i++) {
    const t = i / 30;
    const all = paths(t),
      far = paths(t, 'far'),
      near = paths(t, 'near');
    // Each tail has two long outline paths and one highlight of equal length.
    assert.equal(all.length, 27);
    assert.deepEqual(far, all.slice(6, 21));
    assert.deepEqual(near, [...all.slice(0, 6), ...all.slice(21)]);
  }
});
