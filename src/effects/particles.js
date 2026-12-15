// Seed values live with the raster layer and disappear when its pool entry expires.
export function particles(count, start, random, offset = 0) {
  const values = new Float64Array(count * 6);
  for (let i = 0, j = 0; i < count; i++, j += 6) {
    const n = start + i * 9;
    values[j] = n;
    values[j + 1] = random(n);
    values[j + 2] = random(n + 1);
    values[j + 3] = random(n + 2 + offset);
    values[j + 4] = random(n + 3 + offset);
    values[j + 5] = random(n + 4 + offset);
  }
  return values;
}
