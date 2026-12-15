// Always use the original 512 px artwork, never a previously compressed runtime copy.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { presets } from '../src/catalog.js';
import { layout } from '../src/engine/layout.js';

const root = process.argv[2];
if (!root || resolve(root) === resolve('assets')) throw Error('Pass the original 512 px assets directory');
const run = (args) =>
  execFileSync('magick', args, {
    maxBuffer: 4 * 1024 * 1024,
    env: { ...process.env, MAGICK_THREAD_LIMIT: '1' },
  });
let bytes = 0;
for (const { id, kind, style } of presets) {
  if (kind !== 'hd') continue;
  const dir = 'assets/' + id;
  mkdirSync(dir, { recursive: true });
  const { art, cap, centre, height } = layout[style];
  for (const part of ['aura', 'name']) {
    const source = resolve(root, id, part + '.webp');
    const originalHeight = part === 'aura' ? 512 : style === 'pieces' ? 110 : 128;
    if (run(['identify', '-format', '%wx%h', source]).toString() !== '512x' + originalHeight)
      throw Error('Wrong source size ' + source);
    const resize = (w, h) => [
      '-define',
      'filter:blur=' + (part === 'name' ? 1.16 : 1.08),
      '-filter',
      'Lanczos',
      '-resize',
      w + 'x' + h + '!',
    ];
    const end = style === 'pieces' ? 128 : 144;
    const slice = (left, width, target) => [
      '(',
      source,
      '-crop',
      width + 'x' + originalHeight + '+' + left + '+0',
      '+repage',
      ...resize(target, height),
      ')',
    ];
    const render =
      part === 'aura'
        ? [source, ...resize(art, art)]
        : [...slice(144 - end, end, cap), ...slice(144, 224, centre), ...slice(368, end, cap), '+append'];
    const data = run([
      ...render,
      '-strip',
      '-depth',
      '8',
      '-define',
      'webp:lossless=true',
      '-define',
      'webp:method=6',
      'webp:-',
    ]);
    writeFileSync(dir + '/' + part + '.webp', data);
    bytes += data.length;
  }
}
console.log('WebP', bytes, 'B');
