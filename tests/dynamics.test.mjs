import test from 'node:test';
import assert from 'node:assert/strict';
import { advance } from '../src/engine/motion.js';
import { paintMotion } from '../src/engine/dynamics.js';
import { validate } from '../tools/aura-schema.mjs';
import { template } from '../tools/effects.mjs';
import * as pixel from '../src/auras/pixel/p21.js';
import * as contour from '../src/auras/contour/c13.js';

function setup(effects = template('all')) {
  const f = { hero: { d: { id: 3 } }, p: { ...pixel.preset, effects }, scale: 1, rx: 0, ry: 0, ground: true };
  let s,
    serial = 0;
  return {
    f,
    step(t, x = 0, y = 0) {
      f.rx = x / 32;
      f.ry = y / 32;
      return (s = advance(s, f, t, ++serial));
    },
  };
}
test('every non-empty combination validates for both rendering families', () => {
  const keys = Object.keys(template('all'));
  assert.equal(keys.length, 7);
  for (let mask = 1; mask < 128; mask++) {
    const effects = template(keys.filter((_, i) => mask & (1 << i)).join(','));
    validate(
      [pixel, contour].map((m) => ({
        file: m.preset.id + '.js',
        kind: m.preset.kind,
        module: { ...m, preset: { ...m.preset, effects } },
      })),
    );
  }
  assert.throws(() => template('trail,trail'));
  assert.throws(() => template('__proto__'));
  for (const [key, value] of [
    ['trail', { count: 0 }],
    ['orbit', { count: 2.5 }],
    ['stages', { idleAfter: 1, stopDuration: 1 }],
    ['transform', { period: 4, duration: 4 }],
    ['atmosphere', { shape: 'invalid' }],
    ['companion', { side: 0 }],
    ['inertia', { response: Infinity }],
  ]) {
    const effects = template(key);
    Object.assign(effects[key], value);
    assert.throws(
      () =>
        validate([
          { file: 'p21.js', kind: 'pixel', module: { ...pixel, preset: { ...pixel.preset, effects } } },
        ]),
      /effects/,
    );
  }
});
test('map-space trails have a fixed footprint, never follow camera pans and fade after stopping', () => {
  const { step, f } = setup();
  let s = step(0);
  f.x = 200;
  f.y = 310;
  assert.equal(step(0.1).size, 0);
  const buffer = s.marks;
  for (let i = 1; i <= 16; i++) s = step(0.1 + i * 0.025, i * 8);
  assert.equal(s.size, 10);
  assert.equal(s.marks, buffer);
  assert.equal(s.marks[s.head * 3], 56);
  assert.equal(step(0.7, 128).stage, 'stop');
  assert.equal(step(1.05, 128).stage, 'stop');
  assert.equal(step(1.3, 128).size, 0);
  assert.equal(s.stage, 'idle');
  for (let i = 0; i < 10; i++) step(1.6 + i * 0.35, 128);
  assert.equal(s.stage, 'rest');
  assert.equal(step(5, 130).stage, 'move');
  f.ground = false;
  assert.equal(step(5.1, 150).size, 0);
});
test('exponential lag is frame-rate independent, reverses and returns to neutral', () => {
  function run(hz) {
    const { step } = setup();
    let s = step(0);
    for (let i = 1; i <= hz; i++) s = step(i / hz, (100 * i) / hz);
    const lag = s.dx;
    assert.ok(lag > 12 && lag < 15);
    for (let i = 1; i <= hz; i++) s = step(1 + i / hz, 100 - (100 * i) / hz);
    assert.ok(s.dx < -12);
    for (let i = 1; i <= hz; i++) s = step(2 + i / hz);
    assert.ok(Math.abs(s.dx) < 0.02);
    return lag;
  }
  assert.ok(Math.abs(run(30) - run(120)) < 1e-8);
});
test('teleport, changed ID or aura, time jumps and gaps break continuity', () => {
  const { step, f } = setup();
  step(0);
  const s = step(0.1, 22);
  assert.ok(s.size > 0);
  assert.equal(step(0.2, 200).size, 0);
  f.hero.d.id++;
  assert.equal(step(0.3, 212).size, 0);
  f.p = contour.preset;
  assert.equal(step(0.4, 230).size, 0);
  assert.equal(step(4, 240).stage, 'idle');
  assert.equal(step(1, 270).size, 0);
  assert.equal(advance(s, f, 1.1, 15).size, 0);
});
test('periodic transformation vanishes and returns using the same clock', () => {
  const { step } = setup();
  let s;
  for (let i = 0; i <= 72; i++) {
    s = step(i / 4);
    if ([0, 24, 66].includes(i)) assert.equal(s.transformation, -1);
    if ([12, 72].includes(i)) assert.ok(s.transformation > 0 && s.transformation < 1);
  }
});
test('each orbit object is drawn on exactly one side of the actor with depth-dependent size', () => {
  for (const source of [pixel.preset, contour.preset]) {
    const { f, step } = setup(template('orbit'));
    f.p = { ...source, effects: f.p.effects };
    f.motion = step(0);
    f.motion.atlas = { image: {}, glow: [0, 0, 10, 10], orb: [11, 0, 10, 10] };
    const draws = [];
    const g = {
      globalAlpha: 1,
      drawImage(img, sx, sy, w, h, x, y, width) {
        if (sx) draws.push(width);
      },
    };
    const c = f.p.kind === 'contour';
    paintMotion(g, f, c ? 'front' : 'back');
    assert.equal(draws.length, 2);
    paintMotion(g, f, c ? 'over' : 'front');
    assert.equal(draws.length, 3);
    assert.ok(draws[2] > draws[1]);
  }
});
