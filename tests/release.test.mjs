import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync as read } from 'node:fs';
import { presets } from '../src/catalog.js';
import { effects as pixel } from '../src/auras/pixel.js';
const manifest = JSON.parse(read('manifest.json'));
const script = read('aura.user.js', 'utf8');

test('each preset has a renderer and a unique stable ID', () => {
  assert.equal(Object.keys(pixel).length, presets.length);
  assert.ok(pixel.p01);
  for (let n = 2; n <= 21; n++) assert.ok(!pixel['p' + String(n).padStart(2, '0')]);
  assert.equal(new Set(presets.map((p) => p.id)).size, presets.length);
  for (const p of presets) {
    assert.equal(p.kind, 'pixel');
    assert.equal(typeof pixel[p.id], 'function');
    for (const key of ['c', 'light', 'alt', 'metal']) assert.match(p[key], /^#[a-fA-F0-9]{6}$/);
  }
});
test('installer and browser bundles contain no embedded images', () => {
  assert.ok(Buffer.byteLength(script) < 6144);
  assert.doesNotMatch(script, /@(require|resource)\s/);
  for (const source of [
    script,
    ...['pixel', 'classic', 'map', 'lab'].map((k) => read('dist/' + k + '.js', 'utf8')),
  ]) {
    assert.doesNotMatch(source, /data:image|;base64,|\batob\(|\beval\(|new Function\(/);
  }
});
test('release verifies split modules and the compatibility bundle', async () => {
  const files = ['dist/lab.js', 'dist/pixel.js', 'dist/classic.js', 'dist/map.js'];
  assert.deepEqual(Object.keys(manifest.files).sort(), files.sort());
  assert.match(manifest.revision, /^[0-9a-f]{40}$/);
  assert.equal(manifest.contract, 1);
  assert.equal((await import('../dist/lab.js')).version, manifest.version);
  assert.equal(JSON.parse(read('package.json')).version, manifest.version);
  for (const file of files)
    assert.equal(createHash('sha256').update(read(file)).digest('hex'), manifest.files[file], file);
});

import { contours } from '../src/auras/contours.js';
import { createEngine } from '../src/engine/index.js';
import { setImmediate as tick } from 'node:timers/promises';
test('the original contour IDs cannot shadow any classic or share their map names', () => {
  assert.deepEqual(
    contours.map((p) => p.id).filter((id) => /^c(0[7-9]|1[0-2])$/.test(id)),
    ['c07', 'c08', 'c09', 'c10', 'c11', 'c12'],
  );
  assert.equal(new Set([...presets, ...contours].map((p) => p.id)).size, presets.length + contours.length);
  assert.equal(new Set(contours.map((p) => p.scene)).size, contours.length);
  for (const p of contours) {
    assert.equal(p.kind, 'contour');
    for (const k of ['c', 'light', 'alt', 'metal', 'dark']) assert.match(p[k], /^#[a-fA-F0-9]{6}$/);
  }
});
test('failed map download is isolated and retry never reloads classic effects', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const requests = [];
  const renderer = () => ({ reset() {} });
  const engine = createEngine({
    loadModule: (key) => {
      requests.push(key);
      if (key === 'map' && requests.length === 2) throw Error('offline');
      return { createRenderer: renderer, createMapRenderer: renderer };
    },
  });
  engine.request([presets[0], ...contours]);
  await tick();
  assert.ok(engine.ready(presets[0]) && engine.failed('c07') && !engine.ready(contours[0]));
  engine.retry();
  await tick();
  assert.deepEqual(requests, ['pixel', 'map', 'map']);
  assert.ok(!engine.hasErrors() && contours.every(engine.ready));
  engine.dispose();
});
