import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync as read } from 'node:fs';
import { presets } from '../src/catalog.js';
import { effects as hd } from '../src/auras/hd.js';
import { effects as pixel } from '../src/auras/pixel.js';
const manifest = JSON.parse(read('manifest.json'));
const script = read('aura.user.js', 'utf8');

test('each preset has a renderer and a unique stable ID', () => {
  assert.equal(Object.keys(hd).length, 17);
  assert.equal(Object.keys(pixel).length, 20);
  assert.equal(presets.length, 37);
  assert.equal(new Set(presets.map((p) => p.id)).size, presets.length);
  for (const p of presets) {
    assert.equal(typeof (p.kind === 'hd' ? hd : pixel)[p.id], 'function');
    for (const key of ['c', 'light', 'alt', 'metal']) assert.match(p[key], /^#[a-fA-F0-9]{6}$/);
  }
});
test('installer and browser bundles contain no embedded images', () => {
  assert.ok(Buffer.byteLength(script) < 6144);
  assert.doesNotMatch(script, /@(require|resource)\s/);
  for (const source of [script, ...['hd', 'pixel', 'lab'].map((k) => read('dist/' + k + '.js', 'utf8'))]) {
    assert.doesNotMatch(source, /data:image|;base64,|\batob\(|\beval\(|new Function\(/);
  }
});
test('release lists only the required bundles and one WebP pair per HD aura', async () => {
  const files = ['dist/lab.js', 'dist/hd.js', 'dist/pixel.js'];
  for (const id of Object.keys(hd))
    for (const part of ['aura', 'name']) files.push('assets/' + id + '/' + part + '.webp');
  assert.deepEqual(Object.keys(manifest.files).sort(), files.sort());
  assert.match(manifest.revision, /^[0-9a-f]{40}$/);
  assert.equal(manifest.contract, 1);
  assert.equal((await import('../dist/lab.js')).version, manifest.version);
  assert.equal(JSON.parse(read('package.json')).version, manifest.version);
  for (const file of files)
    assert.equal(createHash('sha256').update(read(file)).digest('hex'), manifest.files[file], file);
});
test('the 34 runtime WebP textures stay within the release budget', () => {
  const files = Object.keys(manifest.files).filter((f) => f.endsWith('.webp'));
  assert.equal(files.length, 34);
  assert.ok(files.reduce((bytes, f) => bytes + read(f).length, 0) < 400000);
});

test('native 70% lossless WebP files match both Canvas styles, including the three name slices', () => {
  for (const p of presets.filter((p) => p.kind === 'hd')) {
    const [size, width, height] = p.style === 'pieces' ? [77, 160, 26] : [83, 168, 30];
    for (const [part, w, h] of [
      ['aura', size, size],
      ['name', width, height],
    ]) {
      const data = read('assets/' + p.id + '/' + part + '.webp');
      assert.equal(data.toString('ascii', 12, 16), 'VP8L');
      assert.equal(data[20], 0x2f);
      const bits = data.readUInt32LE(21);
      assert.equal((bits & 16383) + 1, w);
      assert.equal(((bits >>> 14) & 16383) + 1, h);
    }
  }
});
