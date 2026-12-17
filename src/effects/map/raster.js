// Reuse a single RGBA workspace. Compose opaque runs directly and preserve
// source-over for translucent pixels. No canvas reads, even on a tainted map.
export function createRaster(w, h, left, top) {
  const image = new ImageData(w, h),
    pixels = image.data;
  const colours = new Map();
  let last, colour;
  // A native word view lets opaque rays touch each pixel once. The conversion
  // goes through a byte array so it also works on big-endian machines.
  const words = new Uint32Array(pixels.buffer),
    sample = new Uint8ClampedArray(4),
    word = new Uint32Array(sample.buffer),
    inks = new Map();
  let prevInk, prevWord;
  function opaque(c) {
    let ink = c === prevInk ? prevWord : inks.get(c);
    if (ink === undefined) {
      const rgb = parseInt(c.slice(1), 16);
      sample[0] = rgb >>> 16;
      sample[1] = (rgb >>> 8) & 255;
      sample[2] = rgb & 255;
      sample[3] = 255;
      ink = word[0];
      inks.set(c, ink);
    }
    prevInk = c;
    prevWord = ink;
    return ink;
  }
  function line(x, y, X, Y, n, c) {
    const ink = opaque(c);
    const dx = X - x,
      dy = Y - y;
    // A segment inside the half-pixel inset cannot cross the raster boundary.
    if (
      Math.min(x, X) + left >= 0 &&
      Math.max(x, X) + left < w - 1 &&
      Math.min(y, Y) + top >= 0 &&
      Math.max(y, Y) + top < h - 1
    ) {
      // Truncation is safe only inside the buffer. Compare in original
      // coordinates to preserve Math.round just below a half-pixel.
      for (let i = 0; i <= n; i++) {
        const a = x + (dx * i) / n,
          b = y + (dy * i) / n;
        const u = (a + left + 0.5) | 0,
          v = (b + top + 0.5) | 0;
        words[(v - Number(b < v - top - 0.5)) * w + u - Number(a < u - left - 0.5)] = ink;
      }
      return;
    }
    for (let i = 0; i <= n; i++) {
      const u = Math.round(x + ((X - x) * i) / n) + left,
        v = Math.round(y + ((Y - y) * i) / n) + top;
      if (u >= 0 && u < w && v >= 0 && v < h) words[v * w + u] = ink;
    }
  }
  // Up to four repeated brushes. A full input word comparison guards
  // collisions, including every semi-transparent source-over operation.
  const brushes = [];
  let active;
  function brush(rgb, a) {
    if (active?.rgb === rgb && active.a === a) return active;
    for (let i = 0; i < brushes.length; i++) {
      const b = brushes[i];
      if (b.rgb === rgb && b.a === a) return (active = b);
    }
    if (brushes.length === 4) return null;
    active = { rgb, a, src: new Uint32Array(128), out: new Uint32Array(128) };
    brushes.push(active);
    return active;
  }
  function rect(x, y, c, a, width, height) {
    if (c !== last) {
      last = c;
      colour = colours.get(c);
      if (colour === undefined) {
        colour = parseInt(c.slice(1), 16);
        colours.set(c, colour);
      }
    }
    const r = colour >>> 16,
      b = colour & 255,
      green = (colour >>> 8) & 255;
    x = Math.round(x) + left;
    y = Math.round(y) + top;
    if (width === 1 && height === 1) {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const j = y * w + x,
        i = j * 4;
      if (a >= 1 || !pixels[i + 3]) {
        pixels[i] = r;
        pixels[i + 1] = green;
        pixels[i + 2] = b;
        pixels[i + 3] = a * 255;
      } else {
        const src = a * 255,
          dest = (1 - a) * pixels[i + 3],
          opacity = src + dest;
        pixels[i] = (r * src + pixels[i] * dest) / opacity;
        pixels[i + 1] = (green * src + pixels[i + 1] * dest) / opacity;
        pixels[i + 2] = (b * src + pixels[i + 2] * dest) / opacity;
        pixels[i + 3] = opacity;
      }
      return;
    }
    const end = Math.min(w, x + width),
      bottom = Math.min(h, y + height);
    x = Math.max(0, x);
    const src = a * 255;
    sample[0] = r;
    sample[1] = green;
    sample[2] = b;
    sample[3] = src;
    const ink = word[0];
    if (a >= 1) {
      for (let row = Math.max(0, y); row < bottom; row++) {
        const base = row * w;
        for (let i = base + x; i < base + end; i++) words[i] = ink;
      }
      return;
    }
    const rs = r * src,
      gs = green * src,
      bs = b * src,
      inv = 1 - a;
    const cache = width >= 3 && height >= 3 ? brush(colour, a) : null;
    let from = 0,
      to = 0;
    for (let row = Math.max(0, y); row < bottom; row++) {
      const base = row * w;
      for (let j = base + x; j < base + end; j++) {
        const i = j * 4;
        if (!pixels[i + 3]) {
          words[j] = ink;
          continue;
        }
        const previous = words[j];
        if (previous === from) {
          words[j] = to;
          continue;
        }
        const slot = Math.imul(previous, 0x9e3779b1) >>> 25;
        if (cache && cache.src[slot] === previous) {
          words[j] = cache.out[slot];
          continue;
        }
        from = previous;
        const dest = inv * pixels[i + 3],
          opacity = src + dest;
        pixels[i] = (rs + pixels[i] * dest) / opacity;
        pixels[i + 1] = (gs + pixels[i + 1] * dest) / opacity;
        pixels[i + 2] = (bs + pixels[i + 2] * dest) / opacity;
        pixels[i + 3] = opacity;
        to = words[j];
        if (cache) {
          cache.src[slot] = previous;
          cache.out[slot] = to;
        }
      }
    }
  }
  // Only for the first, non-overlapping pass of a clean raster.
  // Alpha is still clamped by the same Uint8ClampedArray as rect().
  function firstBand(entries, widths, noise, pal, lum) {
    const a = opaque(pal[0]),
      b = opaque(pal[1]),
      c = opaque(pal[2]),
      d = opaque(pal[3]);
    const offset = top * w + left;
    for (let i = 0; i < entries.length; i += 4) {
      const dist = entries[i + 1],
        z = dist - widths[entries[i + 2]] - noise * entries[i + 3];
      const j = offset + entries[i];
      if (z <= 0) words[j] = dist < 1.46 ? d : z < -1.6 ? c : z < -0.75 ? b : a;
      else if (z < 3.6) {
        words[j] = a;
        pixels[j * 4 + 3] = lum * (1 - z / 3.6) ** 2 * 255;
      }
    }
  }
  return {
    firstBand,
    width: w,
    rect,
    line,
    bytes: pixels.byteLength,
    extra: () => brushes.length * 1024,
    begin() {
      pixels.fill(0);
    },
    commit(g) {
      g.putImageData(image, 0, 0);
    },
  };
}
