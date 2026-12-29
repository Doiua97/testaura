import { checkEffects } from './effects.mjs';
import { readdirSync } from 'node:fs';
import { createArt } from '../src/effects/map/art.js';
import { createSky } from '../src/effects/map/sky.js';

const palette = ['c', 'light', 'metal', 'alt', 'dark'];
const parts = {
  ground:
    'authored sun pool storm fold void compass mirror crater moon grove festival rose seal chord tide deck wake forge scarab gate',
  motif:
    'oni whale palm catlamp cobra note wolf quasar sunburst snow sword leaf cog iris flame fish bolt crane eclipse compass shard comet moth cap lamp rose charm prism jelly card ship hammer wing gate',
  motion:
    'rise shoal strike fly orbit chart drift shower spore lantern petal chime deep deal fleet spark solar dream aurora',
};
export function validId(kind, id) {
  return (
    typeof id === 'string' &&
    (kind === 'pixel'
      ? /^p(?:0[1-9]|[1-9]\d+)$/.test(id)
      : kind === 'contour' && !/^c(0[7-9]|1[0-3])$/.test(id) && /^c(?:0[1-9]|[1-9]\d+)$/.test(id))
  );
}

export function validate(entries) {
  const ids = new Set(),
    orders = new Set(),
    scenes = new Set(),
    recipes = {},
    themes = {};
  const pixels = [],
    contours = [];
  for (const { file, kind, module } of entries) {
    const { preset: p, scenery: s, draw } = module;
    function check(ok, field) {
      if (!ok) throw Error(file + ' – nieprawidłowe lub nieunikalne pole ' + field);
    }
    function fields(value, path, allowed) {
      check(value && typeof value === 'object' && !Array.isArray(value), path);
      for (const key of Object.keys(value)) check(allowed.includes(key), path + '.' + key);
    }
    function color(value, path) {
      check(typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value), path);
    }
    const pixel = kind === 'pixel';
    fields(module, 'exports', pixel ? ['preset', 'scenery', 'draw'] : ['preset', 'scenery']);
    fields(p, 'preset', [
      'id',
      'kind',
      'name',
      ...palette,
      'effects',
      ...(pixel ? ['mount', 'order', 'baseScale', 'art', 'live', 'staticGround'] : ['scene', 'accent']),
    ]);
    if (p.effects !== undefined) checkEffects(p.effects, fields, check);
    check(p.kind === kind, 'kind');
    check(validId(kind, p.id) && file === p.id + '.js' && !ids.has(p.id), 'id');
    ids.add(p.id);
    check(typeof p.name === 'string' && p.name.trim(), 'name');
    for (const k of palette) color(p[k], k);
    if (!pixel) {
      color(p.accent, 'accent');
      check(typeof p.scene === 'string' && p.scene.trim() && !scenes.has(p.scene.trim()), 'scene');
      scenes.add(p.scene.trim());
      fields(s, 'scenery', ['ground', 'decoration', 'sky']);
      for (const key of ['ground', 'decoration', 'sky']) check(typeof s[key] === 'string', 'scenery.' + key);
      recipes[p.id] = s;
      contours.push(p);
      continue;
    }
    check(typeof draw === 'function' && draw.constructor.name === 'Function', 'draw');
    check(Number.isFinite(p.baseScale) && p.baseScale > 0, 'preset.baseScale');
    check(Number.isSafeInteger(p.order) && p.order >= 0 && !orders.has(p.order), 'order');
    orders.add(p.order);
    if (p.mount !== undefined) {
      const { mount: m } = p;
      fields(m, 'mount', ['profile', 'ground', 'back']);
      if (m.profile !== undefined) check(typeof m.profile === 'boolean', 'mount.profile');
      if (m.ground !== undefined)
        check(Number.isFinite(m.ground) && m.ground > 0 && m.ground * 1.5 <= 44, 'mount.ground');
      if (m.back !== undefined) {
        const b = m.back;
        fields(b, 'mount.back', ['pivot', 'height', 'side', 'nearOnly', 'overhead']);
        check(Number.isFinite(b.pivot), 'mount.back.pivot');
        for (const k of ['height', 'side']) {
          if (k === 'side' && b[k] === undefined) continue;
          check(Number.isFinite(b[k]) && b[k] >= 0 && b[k] <= 1, 'mount.back.' + k);
        }
        for (const key of ['nearOnly', 'overhead'])
          if (b[key] !== undefined) check(typeof b[key] === 'boolean', 'mount.back.' + key);
        check(!(b.nearOnly && b.overhead), 'mount.back.nearOnly / overhead');
      }
    }
    fields(s, 'scenery', ['ground', 'motif', 'motion', 'tint', 'accent', 'count']);
    color(s.tint, 'scenery.tint');
    color(s.accent, 'scenery.accent');
    for (const [key, options] of Object.entries(parts))
      check(options.split(' ').includes(s[key]), 'scenery.' + key);
    if (p.live !== undefined) check(p.art === true && Number.isInteger(p.live) && p.live >= 1 && p.live <= 10,'preset.live');
    if (p.staticGround !== undefined) check(p.art === true && p.staticGround === true, 'preset.staticGround');
    if (p.art !== undefined) check(p.art === true && !p.mount, 'preset.art');
    check((s.ground === 'authored') === !!p.art, 'scenery.ground');
    if (!p.art) check(Number.isSafeInteger(s.count) && s.count > 0, 'scenery.count');
    themes[p.id] = [s.tint, s.accent, s.ground, s.motif, s.motion, s.count ?? 0];
    pixels.push({ preset: p, draw });
  }
  // Resolve the actual named parts once, without a DOM, a game client or a second list of contour IDs.
  if (contours.length) createSky(createArt(recipes), recipes);
  pixels.sort((a, b) => a.preset.order - b.preset.order);
  contours.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  return { pixels, contours, themes, recipes };
}

export async function collect() {
  const entries = [];
  for (const kind of ['pixel', 'contour']) {
    const dir = new URL('../src/auras/' + kind + '/', import.meta.url);
    for (const file of readdirSync(dir)
      .filter((x) => x.endsWith('.js'))
      .sort()) {
      entries.push({ kind, file, module: await import(new URL(file, dir)) });
    }
  }
  return validate(entries);
}
