// Reuse a single RGBA workspace. Compose opaque runs directly and preserve
// source-over for translucent pixels. No canvas reads, even on a tainted map.
export function createRaster(w, h, left, top) {
  const image = new ImageData(w, h),
    pixels = image.data;
  const colours = new Map();
  let last, colour;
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
    const end = Math.min(w, x + width),
      bottom = Math.min(h, y + height);
    for (let row = Math.max(0, y); row < bottom; row++) {
      let i = 4 * (row * w + Math.max(0, x));
      for (let col = Math.max(0, x); col < end; col++, i += 4) {
        if (a >= 1 || !pixels[i + 3]) {
          pixels[i] = r;
          pixels[i + 1] = green;
          pixels[i + 2] = b;
          pixels[i + 3] = 255 * a;
        } else {
          const dest = (1 - a) * pixels[i + 3],
            src = a * 255,
            opacity = src + dest;
          pixels[i] = (r * src + pixels[i] * dest) / opacity;
          pixels[i + 1] = (green * src + pixels[i + 1] * dest) / opacity;
          pixels[i + 2] = (b * src + pixels[i + 2] * dest) / opacity;
          pixels[i + 3] = opacity;
        }
      }
    }
  }
  return {
    rect,
    bytes: pixels.byteLength,
    begin() {
      pixels.fill(0);
    },
    commit(g) {
      g.putImageData(image, 0, 0);
    },
  };
}
