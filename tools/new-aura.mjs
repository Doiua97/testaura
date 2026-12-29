import { template } from './effects.mjs';
import { writeFileSync } from 'node:fs';
import { collect, validId } from './aura-schema.mjs';

const [id, ...words] = process.argv.slice(2);
const kind = id?.startsWith('p') ? 'pixel' : 'contour';
const flags = words.filter((w) => w.startsWith('--'));
if (flags.length > 1 || flags.some((w) => !w.startsWith('--effects=')))
  throw Error('Użyj --effects=all albo --effects=trail,orbit');
const name = words
  .filter((w) => !w.startsWith('--'))
  .join(' ')
  .trim();
if (!validId(kind, id) || !name) throw Error('npm run aura:new -- p52 "Nazwa aury" lub c14 "Nazwa aury"');
const { pixels } = await collect();
const path = 'src/auras/' + kind + '/' + id + '.js';
const order = (pixels.at(-1)?.preset.order ?? -1) + 1;
const base = {
  id,
  name,
  kind,
  c: '#81e3ff',
  light: '#fff5ca',
  metal: '#d6e5ff',
  alt: '#dec1ff',
  dark: '#39217a',
};
const preset =
  kind === 'pixel' ? { ...base, order, baseScale: 100 } : { ...base, accent: '#8f75ef', scene: name + ' · niebo' };
if (flags.length) preset.effects = template(flags[0].slice(10));
const scenery =
  kind === 'pixel'
    ? { ground: 'compass', motif: 'prism', count: 5, tint: '#21174d', accent: '#c9a6ff', motion: 'orbit' }
    : { ground: 'winter', decoration: 'silk', sky: 'jade' };
const draw =
  kind === 'pixel'
    ? `
export function draw({ t, front, C, H, ring, star }) {
  if (!front) ring(0, -19, 30, 11, C, 0.6);
  for (let i = 0; i < 6; i++) {
    const angle = t * 1.5 + i * Math.PI / 3;
    const depth = Math.sin(angle);
    if ((depth > 0) === front)
      star(30 * Math.cos(angle), -19 + depth * 11, 3, H, 0.9);
  }
}
`
    : '';
const field = (key, data) => 'export const ' + key + ' = ' + JSON.stringify(data, null, 2) + ';\n';
writeFileSync(
  new URL('../' + path, import.meta.url),
  field('preset', preset) + '\n' + field('scenery', scenery) + draw,
  { flag: 'wx' },
);
console.log(path + ' – dostosuj wygląd i uruchom npm run build.');
