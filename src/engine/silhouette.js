import { surface } from './surface.js';

// Every squared distance under 11px fits in one byte. Zero belongs to the
// sprite. The remaining values index the palette of the current animation.
export const fieldWidth = 52,
  fieldHeight = 68;
export const fieldSize = fieldWidth * fieldHeight;
export function distanceField(alpha, out, horizontal) {
  horizontal.fill(121);
  for (let y = 0; y < 48; y++) {
    const start = (y + 10) * fieldWidth;
    let d = 11;
    for (let x = 0; x < fieldWidth; x++) {
      if (x >= 10 && x < 42 && alpha[(y * 32 + x - 10) * 4 + 3]) d = 0;
      if (d < 11) horizontal[start + x] = d * d;
      d++;
    }
    d = 11;
    for (let x = fieldWidth - 1; x >= 0; x--) {
      if (!horizontal[start + x]) d = 0;
      if (d * d < horizontal[start + x]) horizontal[start + x] = d * d;
      d++;
    }
  }
  out.set(horizontal);
  for (let y = 10; y < 58; y++) {
    const i = y * fieldWidth;
    for (let x = 0; x < fieldWidth; x++) {
      const d = horizontal[i + x];
      if (d >= 120) continue;
      // Once a nearer row wins, its parabola also wins at every
      // more distant point in that direction. Never skip a thin extremity.
      for (let sign = -1; sign <= 1; sign += 2) {
        let j = i + x;
        for (let k = 1; k <= 10; k++) {
          const next = d + k * k;
          j += sign * fieldWidth;
          if (next >= 121 || horizontal[j] <= next) break;
          if (next < out[j]) out[j] = next;
        }
      }
    }
  }
}

export function createSilhouettes() {
  let reader, horizontal, pixels, words, phase, noise;
  // Only poses actually drawn in a tick borrow a colour surface. Evict by
  // recency across themes, never allocate a colour canvas for every actor.
  const slots = [];
  let serial = 0;
  function borrow(frame, style) {
    let slot = frame.slot;
    if (slot?.owner === frame) return slot;
    slot = slots.find((s) => !s.owner || (s.style === style && s.tick !== style.tick));
    if (slot) {
      if (slot.owner) slot.owner.slot = null;
    } else if (slots.length < 18) {
      slot = { g: surface(fieldWidth, fieldHeight).getContext('2d') };
      slots.push(slot);
    } else {
      slot = slots[0];
      for (let j = 1; j < slots.length; j++) if (slots[j].used < slot.used) slot = slots[j];
      if (slot.owner) slot.owner.slot = null;
    }
    slot.owner = frame;
    slot.style = null;
    frame.slot = slot;
    return slot;
  }
  const dark = new Uint8ClampedArray(4),
    packed = new Uint32Array(dark.buffer);
  let distances;
  function capture(frame, image, sx, sy) {
    if (frame.slot) frame.slot.style = null;
    if (!reader) {
      reader = surface(32, 48).getContext('2d', { willReadFrequently: true });
      horizontal = new Uint8Array(fieldSize);
    }
    reader.clearRect(0, 0, 32, 48);
    reader.drawImage(image, sx, sy, 32, 48, 0, 0, 32, 48);
    try {
      const data = reader.getImageData(0, 0, 32, 48).data;
      distanceField(data, frame.field, horizontal);
    } catch (error) {
      reader.canvas.width = 0;
      reader = null;
      throw error;
    }
  }
  function init() {
    distances = Float32Array.from({ length: 122 }, (_, i) => Math.sqrt(i));
    pixels = new ImageData(fieldWidth, fieldHeight);
    words = new Uint32Array(pixels.data.buffer);
    phase = new Uint8Array(fieldSize);
    noise = new Float32Array(fieldSize);
    for (let i = 0; i < fieldSize; i++) {
      const x = (i % fieldWidth) - 26,
        y = Math.floor(i / fieldWidth) - 34;
      phase[i] = Math.round((128 * Math.atan2(x * 1.5, -y)) / Math.PI) & 255;
      const n = Math.sin((y + 76 + (x + 63) * 137) * 53.879 + 13.54) * 8734.134;
      noise[i] = n - Math.floor(n);
    }
  }
  function color(hex) {
    const value = parseInt(hex.slice(1), 16);
    dark[0] = value >>> 16;
    dark[1] = (value >>> 8) & 255;
    dark[2] = value & 255;
    dark[3] = 255;
    return packed[0];
  }

  function draw(ctx, frame, style, x, y) {
    if (!pixels) init();
    const slot = borrow(frame, style);
    slot.used = ++serial;
    slot.warm = true;
    if (slot.style !== style || slot.tick !== style.tick || frame.generated) {
      const { palette, lum, width, variation } = style;
      if (!style.colors) style.colors = palette.slice(0, 4).map(color);
      const [a, b, c, d] = style.colors;
      const field = frame.field;
      for (let i = 0; i < fieldSize; i++) {
        const dd = field[i];
        if (!dd || dd === 121) {
          words[i] = 0;
          continue;
        }
        const z = distances[dd] - width[phase[i]] - variation * noise[i];
        if (z <= 0) words[i] = dd <= 2 ? d : z < -1.6 ? c : z < -0.75 ? b : a;
        else if (z < 3.6) {
          words[i] = a;
          pixels.data[i * 4 + 3] = lum * (1 - z / 3.6) ** 2 * 255;
        } else words[i] = 0;
      }
      slot.g.putImageData(pixels, 0, 0);
      slot.style = style;
      slot.tick = style.tick;
    }
    ctx.drawImage(slot.g.canvas, x - 10, y - 10);
  }
  function release(f) {
    if (f.slot) {
      f.slot.owner = null;
      f.slot.style = null;
      f.slot = null;
    }
  }
  function prune(all = false) {
    for (let i = slots.length - 1; i >= 0; i--) {
      const slot = slots[i];
      if (all || !slot.warm) {
        if (slot.owner) release(slot.owner);
        slot.g.canvas.width = 0;
        slots.splice(i, 1);
      } else slot.warm = false;
    }
  }
  function clear() {
    if (reader) reader.canvas.width = 0;
    prune(true);
    reader = horizontal = pixels = words = phase = noise = distances = null;
  }
  return {
    capture,
    draw,
    clear,
    prune,
    release,
    size: fieldSize,
    bytes: () => (reader ? 32 * 48 * 4 : 0) + slots.length * fieldSize * 4,
    geometry: () =>
      (horizontal?.byteLength ?? 0) + (pixels ? fieldSize * 9 : 0) + (distances?.byteLength ?? 0),
  };
}
