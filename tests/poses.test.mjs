import test from 'node:test';
import assert from 'node:assert/strict';
import { configurePose, poseRoles } from '../src/engine/poses.js';
import { draw, preset } from '../src/auras/pixel/p01.js';
import { createBrush } from '../src/effects/pixel.js';

// The tail may bend, but the distance of each sample from its root
// (before the shared quadratic rise) must not change across directions.
function radii(paths) {
  const values = [];
  for (let i = 0; i < paths.length; i += 3) {
    const p = paths[i],
      q = paths[i + 1];
    for (let j = 0; j <= 25; j++) {
      const k = 2 * j;
      const x = (p[k] + q[50 - k]) / 2;
      const y = (p[k + 1] + q[51 - k]) / 2 + preset.mount.back.pivot + 10 * (j / 25) ** 2;
      values.push(Math.round(1e6 * Math.hypot(x, y)));
    }
  }
  return values;
}

test('the rear and side fans share a low root, clear the ground and keep nine full curves', () => {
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
      near = paths(t, 'near'),
      profile = paths(t, 'profile');
    // Each tail has two long outline paths and one highlight of equal length.
    assert.equal(all.length, 27);
    assert.deepEqual(far, all.slice(6, 21));
    assert.deepEqual(radii(near), radii([...all.slice(0, 6), ...all.slice(21)]));
    assert.deepEqual(radii(profile), radii(all));
    for (const curve of [...far, ...near, ...profile]) {
      for (let j = 1; j < curve.length; j += 2) {
        const y = curve[j] + preset.mount.back.pivot;
        assert.ok(y * 1.45 < 48 * preset.mount.back.height - 1, 'ribbon reaches the ground');
      }
    }
  }
});
