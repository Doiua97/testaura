// Build the distance and phase field once around the 32 x 48 design cell.
// A narrow inner seam follows the actual sprite separately in the renderer.
export function createMantle(raster) {
  const { sin, round, floor, abs, max } = Math;
  const frac = (x) => x - floor(x),
    rnd = (x) => frac(sin(x * 53.879 + 13.54) * 8734.134);
  const sides = [
    [61, 65],
    [59, 67],
    [58, 68],
    [57, 69],
    [56, 70],
    [56, 71],
    [55, 71],
    [55, 71],
    [55, 71],
    [55, 71],
    [55, 71],
    [55, 71],
    [53, 73],
    [50, 76],
    [50, 76],
    [50, 76],
    [50, 76],
    [49, 77],
    [49, 77],
    [48, 78],
    [48, 78],
    [48, 78],
    [48, 78],
    [49, 77],
    [49, 77],
    [49, 77],
    [49, 78],
    [49, 78],
    [49, 78],
    [49, 78],
    [49, 77],
    [49, 76],
    [49, 75],
    [48, 75],
    [48, 75],
    [48, 74],
    [48, 74],
    [55, 73],
    [55, 72],
    [55, 71],
    [55, 71],
    [55, 71],
    [55, 71],
    [56, 70],
    [56, 70],
    [56, 70],
    [57, 69],
  ];
  const rim = [];
  function edge(x, y) {
    let [a, b] = rim.at(-1) || [x, y],
      n = max(1, abs(x - a), abs(y - b));
    for (let j = 1; j <= n; j++) rim.push([round(a + ((x - a) * j) / n), round(b + ((y - b) * j) / n)]);
  }
  edge(63, 51);
  sides.forEach((v, i) => edge(v[1], 51 + i));
  edge(66, 97);
  edge(64, 96);
  edge(62, 96);
  edge(60, 97);
  for (let i = 46; i >= 0; i--) edge(sides[i][0], 51 + i);
  edge(62, 51);
  function inside(x, y) {
    let s = sides[round(y) - 51];
    return s && x >= s[0] && x <= s[1];
  }
  const field = new Float32Array(61 * 74 * 4);
  // Visit only the 10-pixel neighbourhood of each perimeter point.
  // Strict comparison retains the first point on a distance tie.
  const distances = new Uint8Array(61 * 74).fill(121),
    nearest = new Uint16Array(61 * 74);
  for (let k = 0; k < rim.length; k++) {
    const [cx, cy] = rim[k];
    for (let y = max(37, cy - 10); y <= Math.min(110, cy + 10); y++) {
      const dy2 = (y - cy) ** 2;
      for (let x = max(33, cx - 10); x <= Math.min(93, cx + 10); x++) {
        const at = (y - 37) * 61 + x - 33,
          dd = (x - cx) ** 2 + dy2;
        if (dd < distances[at]) {
          distances[at] = dd;
          nearest[at] = k;
        }
      }
    }
  }
  let length = 0;
  for (let y = 37; y <= 110; y++)
    for (let x = 33; x <= 93; x++) {
      if (inside(x, y)) continue;
      const at = (y - 37) * 61 + x - 33;
      const d2 = distances[at],
        k = nearest[at];
      if (d2 >= 121) continue;
      field[length++] = y * raster.width + x;
      field[length++] = Math.sqrt(d2);
      field[length++] = k;
      field[length++] = rnd(y + x * 137);
    }
  const entries = field.slice(0, length),
    width = new Float32Array(rim.length);
  function band(pal, span, lum = 0.43) {
    // One wave evaluation per perimeter position instead of one per pixel.
    for (let i = 0; i < width.length; i++) width[i] = span(i / width.length, 0, 0, 0);
    const noise = span(0, 0, 0, 1) - width[0];
    raster.firstBand(entries, width, noise, pal, lum);
  }
  return { band, bytes: entries.byteLength + width.byteLength };
}
