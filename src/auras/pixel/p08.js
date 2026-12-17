export const preset = {
  id: 'p08',
  name: 'Deszcz komet',
  c: '#fc804a',
  light: '#fff3bf',
  metal: '#fff3bf',
  alt: '#fc804a',
  dark: '#b73d73',
  kind: 'pixel',
  order: 7,
};

export const scenery = {
  ground: 'crater', motif: 'comet', count: 3,
  tint: '#421239', accent: '#ffad63', motion: 'shower',
};

import { round, white, fract, rand } from '../../effects/math.js';
export function draw({ t, front, C, H, D, line, orb, glow, star, dust, splash }) {
  if (!front) {
    glow(0, -31, 37, D, 0.26);
    dust(23, H, 42, 71, 1);
  }
  for (let j = 0; j < 5; j++) {
    let f = fract(t * 0.46 + j / 5),
      s = j % 2 ? 1 : -1,
      x = s * (18 + j * 5),
      y = j % 2 ? 7 : -5;
    if (y > 0 !== front) continue;
    if (f < 0.6) {
      let v = f / 0.6,
        X = x + (1 - v) * 47,
        Y = y - (1 - v) * 89;
      for (let i = 0; i < 18; i++) {
        let n = i / 18;
        line(X + i * 0.64, Y - i, X + i * 0.64 + 1, Y - i - 1, i < 6 ? H : C, 1 - n, round(4 - 3 * n));
      }
      glow(X, Y, 14, C, 0.8);
      orb(X, Y, 2, white);
      star(X, Y, 4, H);
    } else {
      let u = (f - 0.6) / 0.4;
      splash(x, y, u, C);
      glow(x, y, 19, H, 0.8 * (1 - u), 8);
      for (let i = 0; i < 15; i++) {
        let m = (rand(i) - 0.5) * 39,
          vv = rand(i + 5) * 97;
        line(x + m * u, y - u * (1 - u) * vv, x + m * u * 1.11, y - 1 - u * (1 - u) * vv, H, 1 - u);
      }
    }
  }
}
