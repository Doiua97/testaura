// NI sprites are laid out in rows of directions, with the steps in columns.
export function spriteGrid(image, w, h) {
  const width = image.naturalWidth || image.width,
    height = image.naturalHeight || image.height;
  if (
    w !== 32 ||
    h !== 48 ||
    !(width > 0 && width <= 4 * w && height > 0 && height <= 4 * h) ||
    width % w ||
    height % h
  )
    return null;
  return { width, height, rows: height / h, columns: width / w };
}

export function aligned(grid, x, y, w, h) {
  return grid && x >= 0 && y >= 0 && x + w <= grid.width && y + h <= grid.height && !(x % w || y % h);
}

// Only a small private copy of the immutable outfit, only during idle time.
// Keep the bounds and the canonical column numbers. Discard all pixel data.
export function visibleBox(image, grid, w, h) {
  const c = document.createElement('canvas');
  try {
    c.width = grid.width;
    c.height = grid.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(image, 0, 0);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const columns = [];
    function same(a, b) {
      for (let y = 0; y < h; y++) {
        const end = a + w * 4;
        for (; a < end; a += 4, b += 4) if (data[a] !== data[b]) return false;
        a += (grid.width - w) * 4;
        b += (grid.width - w) * 4;
      }
      return true;
    }
    let left = w,
      top = h,
      right = -1,
      bottom = -1;
    for (let row = 0; row < grid.height; row += h)
      for (let col = 0; col < grid.width; col += w) {
        const src = (row * grid.width + col) * 4 + 3;
        let key = col;
        for (let prev = 0; prev < col; prev += w)
          if (same(src, src + (prev - col) * 4)) {
            key = prev;
            break;
          }
        columns.push(key);
        if (key !== col) continue;
        for (let y = 0; y < h; y++) {
          let i = src + y * grid.width * 4;
          for (let x = 0; x < w; x++, i += 4)
            if (data[i]) {
              if (x < left) left = x;
              if (x > right) right = x;
              if (y < top) top = y;
              if (y > bottom) bottom = y;
            }
        }
      }
    if (right < left) return null;
    return { left, top, right: right + 1, bottom: bottom + 1, columns };
  } catch {
    // Cross-origin sprites can still be drawn normally, without pixel access.
    return null;
  } finally {
    c.width = 0;
  }
}
