export const preset = {
  id: 'p06',
  name: 'Kartograf nieba',
  c: '#4ea8ff',
  light: '#fff1a6',
  metal: '#fff1a6',
  alt: '#4ea8ff',
  dark: '#264993',
  kind: 'pixel',
  order: 5,
};

export const scenery = {
  ground: 'compass', motif: 'compass', count: 4,
  tint: '#0d1e4c', accent: '#ffc467', motion: 'chart',
};

import { PI, sin, cos, TAU, white, gold, rand, peak } from '../../effects/math.js';
export function draw({ t, front, C, H, D, k, line, orb, ring, glow, star }) {
  if (!front) {
    glow(0, -27, 46, D, 0.41);
    ring(0, -26, 34, 34, gold, 0.73);
    ring(0, -26, 37, 37, C, 0.45);
    for (let j = 0; j < 32; j++) {
      let a = (j * PI) / 16 + 0.27 * t;
      line(
        34 * cos(a),
        -26 + 34 * sin(a),
        (j % 4 ? 36 : 39) * cos(a),
        -26 + (j % 4 ? 36 : 39) * sin(a),
        H,
        0.9,
      );
    }
    {
      let prev;
      for (let i = 0; i < 9; i++) {
        let a = (i * TAU) / 9 + t * 0.12,
          r = 43 + rand(i) * 13,
          x = r * cos(a),
          y = -26 + r * 0.8 * sin(a);
        if (prev) line(...prev, x, y, C, 0.13 + 0.56 * peak(k - i * 0.65));
        star(x, y, 2, H, 0.45 + 0.54 * peak(k - i * 0.65));
        prev = [x, y];
      }
    }
  }
  for (let j = 0; j < 3; j++) {
    let p = (j * PI) / 3 + 0.26 * t,
      a = 1.36 * t + j * 2.22,
      depth = sin(a);
    ring(0, -24, 36, 12, j === 1 ? C : gold, front ? 0.39 : 0.85, front ? 0 : PI, PI, p);
    if (depth > 0 === front) {
      let x = 36 * cos(a) * cos(p) - 12 * sin(a) * sin(p),
        y = -24 + 36 * cos(a) * sin(p) + 12 * sin(a) * cos(p);
      glow(x, y, 10, C, 0.8);
      orb(x, y, 3, D);
      ring(x, y, 3, 3, H);
      star(x, y, 2, white);
    }
  }
}
