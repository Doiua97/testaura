export const preset = {
  id: 'p13',
  name: 'Osiem pieczęci',
  c: '#ef565e',
  light: '#ffffce',
  metal: '#ffffce',
  alt: '#ef565e',
  dark: '#8f2049',
  kind: 'pixel',
  order: 12,
};

export const scenery = {
  ground: 'seal', motif: 'charm', count: 8,
  tint: '#421029', accent: '#f6a750', motion: 'drift',
};

import { PI, sin, cos, white, peak } from '../../effects/math.js';
export function draw({ t, front, C, H, D, k, b, pt, rect, line, path, ring, glow, star, place }) {
  const R = 31 + 4 * sin(2 * t);
  if (!front) {
    ring(0, -25, R, R, C, 0.65);
    ring(0, -25, R - 3, R - 3, H, 0.43);
    for (let j = 0; j < 8; j++) {
      let q = (j * PI) / 4 + t * 0.6,
        v = q + PI * 0.75;
      line(R * cos(q), -25 + R * sin(q), R * cos(v), -25 + R * sin(v), C, 0.3 + 0.35 * b);
    }
  }
  for (let j = 0; j < 8; j++) {
    let a = (j * PI) / 4 + t * 0.6,
      x = R * cos(a),
      y = -25 + R * sin(a),
      hot = peak(k - a);
    if (sin(a) > 0.58 !== front) continue;
    glow(x, y, 17, C, 0.24 + 0.67 * hot);
    place(
      x,
      y,
      a - PI / 2 + 0.1 * sin(t * 4 + j),
      () => {
        rect(-5, -9, 11, 19, D);
        rect(-4, -8, 9, 17, hot > 0.37 ? white : H);
        rect(-3, -7, 7, 3, C);
        path([-2, -2, 2, -2, -1, 1, 2, 2, 0, 5], D);
        line(0, -3, 0, 6, C);
        pt(-2, 5, D);
        if (hot > 0.1) star(0, 9, 4, H, hot);
      },
      1,
      0.91 + 0.22 * hot,
    );
  }
}
