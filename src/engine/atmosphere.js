import { surface } from './surface.js';
import { surfaceBytes } from './pool.js';
import { createRaster } from '../effects/map/raster.js';

export function createAtlas(width, height, paint, register) {
  const image = surface(width, height),
    ctx = image.getContext('2d'),
    tiles = [];
  let left = 0,
    top = 0,
    bottom = 0;
  function tile(w, h, draw, smooth = false) {
    if (left + w > image.width) {
      left = 0;
      top = bottom;
    }
    if (w > image.width || top + h > image.height) throw Error('Przepełniony atlas nieba');
    ctx.save();
    try {
      ctx.translate(left + w / 2, top + h / 2);
      paint(ctx, draw);
    } finally {
      ctx.restore();
    }
    tiles.push([left, top, w, h, smooth]);
    left += w;
    bottom = Math.max(bottom, top + h);
    return tiles.length - 1;
  }
  const sprites = register(tile, ctx, () => tiles.length);
  return { ...sprites, image, tiles };
}

// One active theme. Visual definitions submit ordered sprites in design coordinates.
// An optional dynamic tile sheet follows the same clock and cleanup as static tiles.
export function createAtmosphere({ build, definitions, width, height, originX, originY, shade }) {
  let atlas,
    veil,
    theme,
    batch,
    dynamic,
    used = false,
    tick = -1,
    count = 0;
  function clearSheet() {
    if (dynamic) dynamic.canvas.width = 0;
    dynamic = null;
  }
  function select(def) {
    if (!atlas) atlas = build();
    const size = def.capacity * 6;
    if (!batch || batch.length < size) batch = new Float32Array(size);
    veil ??= surface(Math.ceil(width / 8), Math.ceil(height / 8));
    const g = veil.getContext('2d'),
      v = g.createRadialGradient(...shade);
    v.addColorStop(0, def.tint + '13');
    v.addColorStop(0.46, def.tint + '92');
    v.addColorStop(1, def.tint);
    g.clearRect(0, 0, veil.width, veil.height);
    g.fillStyle = v;
    g.fillRect(0, 0, veil.width, veil.height);
    if (def.sheet) {
      const { columns, rows, w, h } = def.sheet,
        sw = columns * w,
        sh = rows * h;
      if (dynamic?.canvas.width !== sw || dynamic.canvas.height !== sh) {
        clearSheet();
        const canvas = surface(sw, sh);
        dynamic = { canvas, g: canvas.getContext('2d'), raster: createRaster(sw, sh, 0, 0) };
      }
    }
    theme = def;
    tick = -1;
  }
  function add(index, x, y, a = 1, w, h) {
    if (a <= 0) return;
    const tile = index < 0 ? theme.sheet : atlas.tiles[index];
    w ??= index < 0 ? tile.w : tile[2];
    h ??= index < 0 ? tile.h : tile[3];
    const left = Math.round(x + originX - w / 2),
      top = Math.round(y + originY - h / 2);
    if (left + w < 0 || left > width || top + h < 0 || top > height) return;
    const j = count * 6;
    if (j === theme.capacity * 6) throw Error('Przekroczono pojemność atmosfery');
    batch[j] = index;
    batch[j + 1] = left;
    batch[j + 2] = top;
    batch[j + 3] = a;
    batch[j + 4] = w;
    batch[j + 5] = h;
    count++;
  }
  function update(next) {
    const t = next / theme.period - Math.floor(next / theme.period);
    if (theme.sheet) {
      dynamic.used = true;
      dynamic.raster.begin();
      theme.sheet.paint(dynamic.raster, t);
      dynamic.raster.commit(dynamic.g);
    }
    count = 0;
    for (const emit of theme.tracks) emit(atlas, add, t);
    tick = next;
  }
  function paint(ctx, p, time, w, h, submit) {
    if (!(w > 0 && h > 0 && Number.isFinite(w + h))) return;
    const def = definitions[p.id];
    if (!def) return;
    used = true;
    if (theme !== def) select(def);
    const next = Math.floor(time * 30);
    if (next !== tick) update(next);
    if (submit) return submit(atlas, veil, dynamic?.canvas, batch, count, theme, width, height, next);
    ctx.globalAlpha = theme.opacity;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(veil, 0, 0, w, h);
    ctx.scale(w / width, h / height);
    let smooth = true,
      alpha = theme.opacity;
    for (let i = 0; i < count * 6; i += 6) {
      const index = batch[i],
        tile = atlas.tiles[index],
        linear = index >= 0 && !!tile[4];
      if (linear !== smooth) ctx.imageSmoothingEnabled = smooth = linear;
      if (alpha !== batch[i + 3]) ctx.globalAlpha = alpha = batch[i + 3];
      if (index < 0) {
        const k = -index - 1,
          s = theme.sheet;
        ctx.drawImage(
          dynamic.canvas,
          (k % s.columns) * s.w,
          Math.floor(k / s.columns) * s.h,
          s.w,
          s.h,
          batch[i + 1],
          batch[i + 2],
          batch[i + 4],
          batch[i + 5],
        );
      } else
        ctx.drawImage(
          atlas.image,
          tile[0],
          tile[1],
          tile[2],
          tile[3],
          batch[i + 1],
          batch[i + 2],
          batch[i + 4],
          batch[i + 5],
        );
    }
  }
  function clear() {
    if (veil) veil.width = 0;
    if (atlas) atlas.image.width = 0;
    clearSheet();
    atlas = veil = theme = batch = null;
    tick = -1;
    used = false;
  }
  return {
    paint,
    prepare(p) {
      if (atlas || !definitions[p.id]) return false;
      select(definitions[p.id]);
      used = true;
      return true;
    },
    clear,
    bytes: () => surfaceBytes(veil) + surfaceBytes(atlas?.image) + surfaceBytes(dynamic?.canvas),
    geometry: () => (batch?.byteLength ?? 0) + (dynamic?.raster.bytes ?? 0) + (dynamic?.raster.extra() ?? 0),
    prune() {
      if (!used) clear();
      else if (dynamic) {
        if (!dynamic.used && !theme.sheet) clearSheet();
        else dynamic.used = false;
      }
      used = false;
    },
  };
}
