// Build the distance and phase field once around the 32 x 48 design cell.
// A narrow inner seam follows the actual sprite separately in the renderer.
export function createMantle() {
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
  const field = new Float32Array(61 * 74 * 5);
  let length = 0;
  for (let y = 37; y <= 110; y++)
    for (let x = 33; x <= 93; x++) {
      if (inside(x, y)) continue;
      let d2 = 121,
        k = 0;
      for (let j = 0; j < rim.length; j++) {
        const point = rim[j],
          dd = (x - point[0]) ** 2 + (y - point[1]) ** 2;
        if (dd < d2) {
          k = j;
          d2 = dd;
        }
      }
      if (d2 >= 121) continue;
      field[length++] = x;
      field[length++] = y;
      field[length++] = Math.sqrt(d2);
      field[length++] = k;
      field[length++] = rnd(y + x * 137);
    }
  const entries = field.slice(0, length),
    width = new Float32Array(rim.length);
  function band(px, pal, span, lum = 0.43) {
    // One wave evaluation per perimeter position instead of one per pixel.
    for (let i = 0; i < width.length; i++) width[i] = span(i / width.length, 0, 0, 0);
    const noise = span(0, 0, 0, 1) - width[0];
    for (let i = 0; i < entries.length; i += 5) {
      const x = entries[i],
        y = entries[i + 1],
        d = entries[i + 2],
        z = d - width[entries[i + 3]] - noise * entries[i + 4];
      if (z <= 0) px(x, y, d < 1.46 ? pal[3] : z < -1.6 ? pal[2] : z < -0.75 ? pal[1] : pal[0]);
      else if (z < 3.6) px(x, y, pal[0], lum * (1 - z / 3.6) ** 2);
    }
  }
  return { band, bytes: entries.byteLength + width.byteLength };
}
