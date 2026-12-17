export const preset = {
  id: 'p12',
  name: 'Różany urok',
  c: '#fb5782',
  light: '#ffbeb6',
  metal: '#ffbeb6',
  alt: '#fb5782',
  dark: '#9b1449',
  kind: 'pixel',
  order: 11,
};

export const scenery = {
  ground: 'rose', motif: 'rose', count: 6,
  tint: '#580f38', accent: '#ffc5ec', motion: 'petal',
};

import { PI, sin, cos, pulse } from '../../effects/math.js';
export function draw({ t, front, C, H, D, pt, path, poly, orb, ring, glow, dust, each }) {
  if (front) {
    dust(22, C, 36, 68, 1);
    return;
  }
  each((s) => {
    let v = [];
    for (let i = 0; i <= 36; i++) {
      let a = PI * (1 - i / 36),
        x = s * (2 + 33 * sin(a) ** 3),
        y = -33 - (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) * 1.96;
      x += sin(3 * a + 2 * t) * 1.5;
      v.push(x, y);
      if (i % 4 === 0) poly([x, y, x + s * 10, y - 6, x + s * 7, y + 1], '#4fa468');
    }
    path(v, '#215044', 1, 3);
    path(v, '#99d962');
    for (let j = 0; j < 5; j++) {
      let i = 10 + j * 5,
        x = v[2 * i],
        y = v[2 * i + 1],
        bloom = 2.8 + 2.7 * pulse(2 * t - j * 1.08 + s * 0.5);
      glow(x, y, 11, C, 0.31);
      for (let n = 0; n < 6; n++) {
        let a = (n * PI) / 3 + t * 0.21;
        orb(x + cos(a) * bloom * 0.74, y + sin(a) * bloom * 0.74, bloom * 0.56, n % 2 ? C : D);
      }
      orb(x, y, bloom * 0.57, C);
      ring(x, y, bloom * 0.54, bloom * 0.54, H, 0.9, t + j, 4);
      pt(x, y, H);
    }
  });
}
