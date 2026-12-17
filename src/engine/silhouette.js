import { createMasks, packRows } from './masks.js';
import { surface } from './surface.js';

// Every squared distance under 11px fits in one byte. Zero belongs to the
// sprite. After smoothing, 255 marks the area beyond the light.
export const fieldWidth = 52,
  fieldHeight = 68;
export const fieldSize = fieldWidth * fieldHeight;
export function distanceField(alpha, out, work) {
  const rows = new Uint32Array(48);
  packRows(alpha, 128, 0, rows);
  spread(rows, out, work);
}
// Horizontal distances first. In each vertical direction stop at the
// first row that ties or wins. Its parabola wins all the way past that row.
function spread(rows, out, work) {
  work.fill(121);
  for (let y = 0; y < 48; y++) {
    const row = rows[y];
    if (!row) continue;
    const start = (y + 10) * 52 + 10;
    let d = 11;
    for (let x = 0; x < 42; x++) {
      if (x < 32 && row & (1 << x)) d = 0;
      if (d < 11) work[start + x] = d * d;
      d++;
    }
    d = 11;
    for (let x = 31; x >= -10; x--) {
      if (!work[start + x]) d = 0;
      if (d * d < work[start + x]) work[start + x] = d * d;
      d++;
    }
  }
  out.set(work);
  for (let i = 10 * fieldWidth; i < 58 * fieldWidth; i++) {
    const d = work[i];
    if (d >= 121) continue;
    if (work[i - 52] > d + 1) {
      for (let j = i - 52, k = 1; k <= 10; k++, j -= 52) {
        const n = d + k * k;
        if (n >= 121 || work[j] <= n) break;
        if (n < out[j]) out[j] = n;
      }
    }
    if (work[i + 52] > d + 1) {
      for (let j = i + 52, k = 1; k <= 10; k++, j += 52) {
        const n = d + k * k;
        if (n >= 121 || work[j] <= n) break;
        if (n < out[j]) out[j] = n;
      }
    }
  }
}

// Filter distances once per unique pose. Keep alpha holes and the contact
// line exact. All remaining distances use sixteenths of a pixel.
const radius = Uint8Array.from({ length: 122 }, (_, i) => Math.round(16 * Math.sqrt(i)));
export function smoothField(field, temp) {
  for (let i = 0; i < fieldSize; i++) {
    const mid = radius[field[i]];
    temp[i] =
      i % fieldWidth === 0 || i % fieldWidth === fieldWidth - 1
        ? mid
        : (radius[field[i - 1]] + 2 * mid + radius[field[i + 1]] + 2) >> 2;
  }
  for (let i = 0; i < fieldSize; i++) {
    const d = field[i];
    if (!d || d === 121) {
      field[i] = d === 121 ? 255 : 0;
      continue;
    }
    if (d === 1) {
      field[i] = 16;
      continue;
    }
    const v =
      i < fieldWidth || i >= fieldSize - fieldWidth
        ? temp[i]
        : (temp[i - fieldWidth] + 2 * temp[i] + temp[i + fieldWidth] + 2) >> 2;
    field[i] = Math.max(20, v);
  }
}

// Smooth transitions in palette space. Rasterisation stays on the pixel grid.
export function lightRamp(palette, lum) {
  const stops = palette.slice(0, 4).map((hex) => parseInt(hex.slice(1), 16));
  const data = new Uint8ClampedArray(256 * 4);
  function paint(i, first, last, k, alpha) {
    const t = Math.max(0, Math.min(1, k));
    for (let j = 0; j < 3; j++) {
      const shift = 16 - 8 * j;
      const a = (stops[first] >>> shift) & 255,
        b = (stops[last] >>> shift) & 255;
      data[4 * i + j] = a + (b - a) * t;
    }
    data[4 * i + 3] = 255 * alpha;
  }
  for (let i = 0; i < 224; i++) {
    const z = (i - 128) / 16;
    const cover = Math.min(1, Math.max(0, 0.5 - z));
    const glow = lum * Math.max(0, 1 - Math.max(z, 0) / 3.6) ** 2;
    const alpha = cover + (1 - cover) * glow;
    if (z < -1.2) paint(i, 2, 1, (z + 2.05) / 0.85, alpha);
    else paint(i, 1, 0, (z + 1.2) / 0.94, alpha);
  }
  for (let i = 16; i < 32; i++) paint(224 + i, 3, 2, (i - 16) / 16, 1);
  return new Uint32Array(data.buffer);
}

export function createSilhouettes() {
  const masks = createMasks();
  const buckets = new Map(),
    slots = [];
  // Bound new colour surfaces per scene update without deferring any draws.
  let capacity = 48;
  function batch(stats) {
    capacity = Math.min(48, slots.length + 12);
    masks.batch(stats);
  }
  let horizontal,
    pixels,
    words,
    phase,
    serial = 0,
    unique = 0;
  // Share even across different assets and colour schemes. A hash hit is
  // only a candidate, all 48 words must agree before the shape is reused.
  function intern(rows) {
    let hash = 0;
    for (let i = 0; i < 48; i++) hash = Math.imul(hash ^ rows[i], 16777619);
    let list = buckets.get(hash);
    if (list) {
      for (const entry of list) {
        let i = 0;
        while (i < 48 && entry.rows[i] === rows[i]) i++;
        if (i === 48) {
          entry.refs++;
          return entry;
        }
      }
    } else buckets.set(hash, (list = []));
    horizontal ??= new Uint8Array(fieldSize);
    const field = new Uint8Array(fieldSize);
    spread(rows, field, horizontal);
    smoothField(field, horizontal);
    const entry = { rows: rows.slice(), field, refs: 1, hash };
    list.push(entry);
    unique++;
    return entry;
  }
  function release(frame) {
    const entry = frame.shape;
    if (!entry) return;
    frame.shape = null;
    if (--entry.refs) return;
    const list = buckets.get(entry.hash);
    list.splice(list.indexOf(entry), 1);
    if (!list.length) buckets.delete(entry.hash);
    unique--;
    for (const slot of slots) if (slot.owner === entry) unlink(slot);
  }
  function capture(frame, image, sx, sy, sheet, stats) {
    const rows = masks.read(image, sx, sy, sheet, stats);
    const prev = unique;
    const entry = intern(rows);
    if (stats && prev === unique) stats.shared = (stats.shared ?? 0) + 1;
    release(frame);
    frame.shape = entry;
    frame.field = entry.field;
  }
  function unlink(slot) {
    slot.style?.cache.delete(slot.owner);
    slot.owner = slot.style = null;
  }
  function borrow(owner, style) {
    style.cache ??= new WeakMap();
    let slot = style.cache.get(owner);
    if (slot) return slot;
    let oldest = null;
    for (const item of slots) {
      if (!item.owner || item.tick !== item.style.tick) {
        slot = item;
        break;
      }
      if (!oldest || item.used < oldest.used) oldest = item;
    }
    // Each extra surface costs 14,144 bytes. Grow only on concurrent demand.
    if (!slot && slots.length >= capacity) slot = oldest;
    if (slot) unlink(slot);
    else {
      slot = { g: surface(fieldWidth, fieldHeight).getContext('2d') };
      slots.push(slot);
    }
    slot.owner = owner;
    slot.style = style;
    slot.tick = -1;
    style.cache.set(owner, slot);
    return slot;
  }
  function init() {
    pixels = new ImageData(fieldWidth, fieldHeight);
    words = new Uint32Array(pixels.data.buffer);
    phase = new Uint8Array(fieldSize);

    for (let i = 0; i < fieldSize; i++) {
      const x = (i % fieldWidth) - 26,
        y = Math.floor(i / fieldWidth) - 34;
      phase[i] = Math.round((128 * Math.atan2(x * 1.5, -y)) / Math.PI) & 255;
    }
  }

  function draw(ctx, frame, style, x, y, stats) {
    if (!pixels) init();
    const slot = borrow(frame.shape, style);
    slot.used = ++serial;
    slot.warm = true;
    if (slot.tick !== style.tick) {
      const { width } = style;
      const ramp = (style.ramp ??= lightRamp(style.palette, style.lum));
      const field = frame.field;
      for (let i = 0; i < fieldSize; i++) {
        const d = field[i];
        if (!d || d === 255) words[i] = 0;
        else if (d < 32) words[i] = ramp[224 + d];
        else words[i] = ramp[Math.max(0, Math.min(223, 128 + d - width[phase[i]]))];
      }
      if (stats) stats.tints = (stats.tints ?? 0) + 1;
      slot.g.putImageData(pixels, 0, 0);

      slot.tick = style.tick;
    }
    ctx.drawImage(slot.g.canvas, x - 10, y - 10);
  }

  function prune(all = false) {
    masks.prune(all);
    for (let i = slots.length - 1; i >= 0; i--) {
      const slot = slots[i];
      if (all || !slot.warm || !slot.owner) {
        unlink(slot);
        slot.g.canvas.width = 0;
        slots.splice(i, 1);
      } else slot.warm = false;
    }
  }
  function clear() {
    prune(true);
    buckets.clear();
    unique = serial = 0;
    horizontal = pixels = words = phase = null;
  }
  return {
    stage: masks.stage,
    batch,
    capture,
    draw,
    clear,
    prune,
    release,
    size: fieldSize,
    bytes: () => masks.bytes() + slots.length * fieldSize * 4,
    geometry: () =>
      masks.geometry() +
      unique * (fieldSize + 192) +
      (horizontal?.byteLength ?? 0) +
      (pixels ? fieldSize * 5 : 0),
  };
}
