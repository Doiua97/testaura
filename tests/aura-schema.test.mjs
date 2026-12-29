import test from 'node:test';
import assert from 'node:assert/strict';
import { dimensions } from '../tools/pixel-bounds.mjs';
import { collect, validate, validId } from '../tools/aura-schema.mjs';
import { presets } from '../src/catalog.js';
import { effects } from '../src/auras/pixel.js';
import { bounds } from '../src/auras/pixel-bounds.js';
import { contours, recipes } from '../src/auras/contours.js';
import { themes } from '../src/effects/scenery/themes.js';
import * as tails from '../src/auras/pixel/p01.js';
import * as night from './fixture-contour.js';

test('generated bindings include every source and retain its layer order', async () => {
  const data = await collect();
  assert.deepEqual(
    data.pixels.map((x) => x.preset),
    presets,
  );
  assert.deepEqual(data.contours, contours);
  assert.deepEqual(data.themes, themes);
  assert.deepEqual(data.recipes, recipes);
  assert.deepEqual(Object.keys(bounds).sort(), presets.map((p) => p.id).sort());
  for (const { preset, draw } of data.pixels) assert.equal(effects[preset.id], draw);
});
function entry(source, id = source.preset.id) {
  return {
    file: id + '.js',
    kind: source.preset.kind,
    module: { ...source, preset: { ...structuredClone(source.preset), id }, scenery: { ...source.scenery } },
  };
}
test('new IDs can compose existing parts without ID-specific runtime branches', () => {
  const first = entry(tails, 'p99'),
    second = entry(night, 'c99');
  Object.assign(second.module.scenery, { ground: 'winter', decoration: 'silk', sky: 'jade' });
  assert.deepEqual(validate([first, second]).recipes.c99, second.module.scenery);
  assert.equal(validId('pixel', '../p01'), false);
  assert.equal(validId('contour', 'p01'), false);
});
test('rejects invalid layers, colours, mounts and ambiguous catalog entries before drawing', () => {
  for (const [base, field, change] of [
    [tails, /ground/, (a) => (a.scenery.ground = 'missing')],
    [tails, /motion/, (a) => (a.scenery.motion = 'missing')],
    [tails, /motif/, (a) => (a.scenery.motif = 'missing')],
    [tails, /count/, (a) => (a.scenery.count = 0)],
    [tails, /tint/, (a) => (a.scenery.tint = '#abc')],
    [tails, /draw/, (a) => delete a.draw],
    [tails, /baseScale/, (a) => delete a.preset.baseScale],
    [tails, /baseScale/, (a) => (a.preset.baseScale = 0)],
    [tails, /baseScale/, (a) => (a.preset.baseScale = Infinity)],
    [tails, /baseScale/, (a) => (a.preset.baseScale = '85')],
    [tails, /back/, (a) => (a.preset.mount.back.overhead = true)],
    [tails, /height/, (a) => (a.preset.mount.back.height = 5)],
    [tails, /ground/, (a) => (a.preset.mount.ground = 40)],
    [tails, /profile/, (a) => (a.preset.mount.profile = 1)],
    [night, /ground/, (a) => (a.scenery.ground = 'absent')],
    [night, /sky/, (a) => (a.scenery.sky = 'constructor')],
    [night, /decoration/, (a) => (a.scenery.decoration = 'none')],
    [night, /alt/, (a) => (a.preset.alt = 'pink')],
    [night, /scenery/, (a) => delete a.scenery],
    [night, /atmosphere/, (a) => (a.preset.atmosphere = 'everyone')],
  ]) {
    const item = entry(base);
    change(item.module);
    assert.throws(() => validate([item]), field);
  }
  assert.throws(() => validate([entry(tails), entry(tails)]), /id/);
  assert.throws(() => validate([entry(tails), entry(tails, 'p91')]), /order/);
  assert.throws(() => validate([entry(night), entry(night, 'c91')]), /scene/);
});

test('empty drawings and non-finite coordinates cannot create usable layers', () => {
  assert.throws(() => dimensions(tails.preset, () => {}), /Empty drawing/);
  assert.throws(() => dimensions(tails.preset, ({ pt }) => pt(NaN, 0)), /Invalid geometry/);
});
