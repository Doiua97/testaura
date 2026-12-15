// Rebuild the runtime textures from original 512 px artwork. Never resample a runtime copy.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { presets } from '../src/catalog.js';

const root = process.argv[2];
if (!root || resolve(root) === resolve('assets')) throw Error('Pass the original 512 px assets directory');
const run = (args, input) =>
  execFileSync('magick', args, {
    input,
    maxBuffer: 4 * 1024 * 1024,
    env: { ...process.env, MAGICK_THREAD_LIMIT: '1' },
  });
let bytes = 0;
for (const { id, kind, style } of presets) {
  if (kind !== 'hd') continue;
  const dir = 'assets/' + id;
  mkdirSync(dir, { recursive: true });
  for (const part of ['aura', 'name']) {
    const source = resolve(root, id, part + '.webp');
    const height = part === 'aura' ? 512 : style === 'pieces' ? 110 : 128;
    if (run(['identify', '-format', '%wx%h', source]).toString() !== '512x' + height)
      throw Error('Wrong source size ' + source);
    const rgba = run([source, '-filter', 'Lanczos', '-resize', '50%', '-strip', '-depth', '8', 'pam:-']);
    const data = run(['pam:-', '-strip', '-define', 'webp:method=6', '-quality', '94', 'webp:-'], rgba);
    writeFileSync(dir + '/' + part + '.webp', data);
    bytes += data.length;
  }
}
console.log('WebP', bytes, 'B');
