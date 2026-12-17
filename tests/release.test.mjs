import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync as read } from 'node:fs';
import { presets } from '../src/catalog.js';
import { effects as pixel } from '../src/auras/pixel.js';
const manifest = JSON.parse(read('manifest.json'));
const script = read('aura.user.js', 'utf8');

test('each preset has a renderer and a unique stable ID', () => {
  assert.equal(Object.keys(pixel).length, 20);
  assert.equal(presets.length, 20);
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
  for (const source of [script, ...['pixel', 'lab'].map((k) => read('dist/' + k + '.js', 'utf8'))]) {
    assert.doesNotMatch(source, /data:image|;base64,|\batob\(|\beval\(|new Function\(/);
  }
});
test('release loads only the panel and the pixel renderer', async () => {
  const files = ['dist/lab.js', 'dist/pixel.js'];
  assert.deepEqual(Object.keys(manifest.files).sort(), files.sort());
  assert.match(manifest.revision, /^[0-9a-f]{40}$/);
  assert.equal(manifest.contract, 1);
  assert.equal((await import('../dist/lab.js')).version, manifest.version);
  assert.equal(JSON.parse(read('package.json')).version, manifest.version);
  for (const file of files)
    assert.equal(createHash('sha256').update(read(file)).digest('hex'), manifest.files[file], file);
});
