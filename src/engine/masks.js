import { surface } from './surface.js';
import { spriteGrid, aligned } from './sprite-bounds.js';

// One bit per source pixel. The animated band depends only on alpha > 0.
// Other renderers (including the standalone edge) retain the original alpha.
export function packRows(data, stride, origin, rows, offset = 0) {
  for (let y = 0; y < 48; y++) {
    let bits = 0;
    for (let i = origin + 3, x = 0; x < 32; x++, i += 4) if (data[i]) bits |= 1 << x;
    rows[offset + y] = bits;
    origin += stride;
  }
}
function unpackSheet(page, data, stride, origin) {
  const { grid } = page;
  const rows = new Uint32Array(grid.columns * grid.rows * 48);
  const columns = [];
  let offset = 0;
  for (let y = 0; y < grid.height; y += 48) {
    for (let x = 0; x < grid.width; x += 32) {
      packRows(data, stride, origin + y * stride + x * 4, rows, offset);
      let same = x;
      for (let j = 0; j < x; j += 32) {
        const prev = offset - ((x - j) >> 5) * 48;
        let k = 0;
        while (k < 48 && rows[offset + k] === rows[prev + k]) k++;
        if (k === 48) {
          same = j;
          break;
        }
      }
      columns.push(same);
      offset += 48;
    }
  }
  page.rows = rows;
  page.columns = columns;
}
// Keep an independent read surface. A tainted source must never make other
// outfits unreadable. Retry a failed batch one outfit at a time on demand.
export function createMasks() {
  const pages = new Map(),
    pending = [];
  let reader,
    total = 0;
  let scratch;
  function erase(page) {
    if (page.rows) total -= page.rows.byteLength;
    pages.delete(page.image);
  }
  function lookup(image, animation) {
    let page = pages.get(image);
    if (page && (page.url !== image.currentSrc || page.animation !== animation)) {
      erase(page);
      page = null;
    }
    if (!page) {
      const grid = spriteGrid(image, 32, 48);
      if (!grid) return null;
      page = { image, animation, url: image.currentSrc, grid };
      pages.set(image, page);
    }
    page.active = true;
    return page;
  }
  function stage(hero) {
    const image = hero.img || hero.sprite;
    if (!image || image.complete === false || !hero.drawIcon || hero.fw !== 32 || hero.fh !== 48) return;
    const animation = animationKey(hero, image);
    if (!stable(image, animation)) return;
    const page = lookup(image, animation);
    if (page && !page.rows && !page.queued && !page.blocked) {
      page.queued = true;
      pending.push(page);
    }
  }
  function batch(stats) {
    if (!pending.length) return;
    // At most 256 Ki pixels, contiguous rows with no scaling or interpolation.
    let first = 0;
    while (first < pending.length) {
      let end = first,
        w = 0,
        h = 0;
      while (end < pending.length) {
        const grid = pending[end].grid;
        if (h + grid.height > 4096 || Math.max(w, grid.width) * (h + grid.height) > 262144) break;
        w = Math.max(w, grid.width);
        h += grid.height;
        pending[end++].queued = false;
      }
      if (end - first >= 2) {
        const canvas = surface(w, h);
        try {
          const ctx = canvas.getContext('2d', { willReadFrequently: false });
          let y = 0;
          for (let j = first; j < end; j++) {
            const p = pending[j];
            ctx.drawImage(p.image, 0, y);
            y += p.grid.height;
          }
          if (stats) stats.reads = (stats.reads ?? 0) + 1;
          const data = ctx.getImageData(0, 0, w, h).data;
          y = 0;
          for (let j = first; j < end; j++) {
            const p = pending[j];
            if (pages.get(p.image) === p && !p.rows && p.url === p.image.currentSrc) {
              unpackSheet(p, data, w * 4, y * w * 4);
              total += p.rows.byteLength;
            }
            y += p.grid.height;
          }
        } catch {
          // The single-source path below is also the origin-clean check.
        } finally {
          canvas.width = 0;
        }
      }
      first = end;
    }
    pending.length = 0;
  }
  function read(image, sx, sy, sheet, stats) {
    const page = sheet ? lookup(image, sheet.animation) : null;
    const whole = aligned(page?.grid, sx, sy, 32, 48);
    if (!whole || !page.rows) {
      const w = whole ? page.grid.width : 32,
        h = whole ? page.grid.height : 48;
      if (!reader || reader.canvas.width !== w || reader.canvas.height !== h) {
        if (reader) reader.canvas.width = 0;
        reader = surface(w, h).getContext('2d', { willReadFrequently: true });
      }
      try {
        reader.clearRect(0, 0, w, h);
        reader.drawImage(image, whole ? 0 : sx, whole ? 0 : sy, w, h, 0, 0, w, h);
        if (stats) stats.reads = (stats.reads ?? 0) + 1;
        const data = reader.getImageData(0, 0, w, h).data;
        if (!whole) {
          scratch ??= new Uint32Array(48);
          packRows(data, 128, 0, scratch);
          return scratch;
        }
        unpackSheet(page, data, w * 4, 0);
        total += page.rows.byteLength;
        reader.canvas.width = 0;
        reader = null;
      } catch (err) {
        if (page) page.blocked = true;
        reader.canvas.width = 0;
        reader = null;
        throw err;
      }
    }
    sheet.contour ??= { columns: page.columns };
    const i = sy * page.grid.columns + (sx >> 5) * 48;
    return page.rows.subarray(i, i + 48);
  }
  function prune(all = false) {
    pending.length = 0;
    for (const page of pages.values()) {
      if (all || !page.active) erase(page);
      else page.active = page.queued = false;
    }
    scratch = null;
    if (reader) {
      reader.canvas.width = 0;
      reader = null;
    }
  }
  return {
    stage,
    batch,
    read,
    prune,
    geometry: () => total + (scratch?.byteLength ?? 0),
    bytes: () => (reader ? reader.canvas.width * reader.canvas.height * 4 : 0),
  };
}
export function animationKey(hero, image) {
  return !image.currentSrc &&
    hero.sprite === image &&
    hero.frames?.length &&
    typeof hero.getBgY === 'function'
    ? hero.frames
    : null;
}
export function stable(image, animation) {
  return (
    image.currentSrc || animation || (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap)
  );
}
