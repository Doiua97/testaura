export const preset = {
  id: 'p16',
  name: 'Rubinowa talia',
  c: '#ff4064',
  light: '#fff0cd',
  metal: '#fff0cd',
  alt: '#ff4064',
  dark: '#90214e',
  kind: 'pixel',
  order: 15,
};

export const scenery = {
  ground: 'deck', motif: 'card', count: 4,
  tint: '#3c0d27', accent: '#ffd561', motion: 'deal',
};

import { sin, cos, abs, ink, peak } from '../../effects/math.js';
export function draw({ t, front, C, H, D, k, pt, rect, line, poly, orb, star, dust, under, place }) {
  if (front) {
    dust(15, H, 33, 55);
    return;
  }
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.415,
      hi = peak(k - j * 0.83),
      r = 38 + hi * 11,
      x = r * sin(a),
      y = -20 - r * cos(a),
      wid = 0.15 + 0.85 * abs(cos(2 * t - j * 0.62));
    place(
      x,
      y,
      a,
      () => {
        rect(-7, -10, 15, 21, ink);
        rect(-6, -9, 13, 19, H);
        let col = j % 2 ? D : '#22213c';
        if (cos(2 * t - j * 0.62) > 0) {
          pt(-5, -8, col, 1, 2);
          pt(4, 7, col, 1, 2);
          switch (j + 3) {
            case 0:
            case 4:
              poly([0, -6, 4, 0, 0, 6, -4, 0], col);
              break;
            case 1:
            case 5:
              orb(-2, -2, 2, col);
              orb(2, -2, 2, col);
              poly([-4, -1, 4, -1, 0, 5], col);
              break;
            case 2:
            case 6:
              poly([0, -6, -4, 0, 4, 0], col);
              orb(-2, 1, 2, col);
              orb(2, 1, 2, col);
              line(0, 0, 0, 5, col);
              break;
            case 3:
              orb(0, -3, 2, col);
              orb(-2, 0, 2, col);
              orb(2, 0, 2, col);
              line(0, 0, 0, 5, col);
          }
        } else {
          rect(-5, -8, 11, 17, D);
          poly([0, -7, 4, 0, 0, 7, -4, 0], C);
          poly([0, -4, 2, 0, 0, 4, -2, 0], H);
        }
      },
      wid,
      1,
    );
    if (hi > 0.25) star(x, y - 10, 4, H, hi);
  }
  under(20);
}
