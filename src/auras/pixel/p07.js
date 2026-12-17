export const preset = {
  id: 'p07',
  name: 'Lustrzany rozłam',
  c: '#73f6ed',
  light: '#f7ffff',
  metal: '#f7ffff',
  alt: '#73f6ed',
  dark: '#715fe1',
  kind: 'pixel',
  order: 6,
};

export const scenery = {
  ground: 'mirror', motif: 'shard', count: 6,
  tint: '#161550', accent: '#b692ff', motion: 'drift',
};

import { PI, sin, cos, TAU, white, fract, rand, peak } from '../../effects/math.js';
export function draw({ t, front, C, H, D, k, b, line, path, poly, glow, star, under, place }) {
  if (!front) under(24);
  for (let j = 0; j < 12; j++) {
    let a = (j * TAU) / 12 + t * 0.28 + sin(t) * 0.04,
      r = 28 + rand(j) * 6 + 13 * b;
    let x = cos(a) * r * 1.11,
      y = -24 + sin(a) * r;
    if (sin(a) > 0.58 !== front) continue;
    let h = 7 + rand(j + 6) * 9,
      w = 3 + rand(j + 3) * 4;
    glow(x, y, 12, C, 0.21);
    place(x, y, a - PI / 2 + 0.24 * sin(4 * t + j), () => {
      poly([-w, -h * 0.5, 2, -h, w, 2, -1, h], D, 0.84);
      poly([-w, -h * 0.5, 2, -h, -1, h], C, 0.68);
      poly([2, -h, w, 2, 0, 0], H, 0.72);
      path([-1, h, -w, -h * 0.5, 2, -h, w, 2, -1, h], C);
      line(-w, -h * 0.5, 2, -h, H);
      let q = fract(t * 0.7 + j * 0.093);
      if (q < 0.4) line(-w * 0.54, -h + q * h * 4, 2, -h + 3 + q * h * 4, white, 1 - q * 2);
    });
    if (j % 3 === 0) star(x, y - 6, 3, H, peak(k * 2 + j));
  }
}
