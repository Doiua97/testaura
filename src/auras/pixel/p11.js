export const preset = {
  id: 'p11',
  name: 'Strażnicy lampionów',
  c: '#ffb343',
  light: '#fff6b0',
  metal: '#fff6b0',
  alt: '#ffb343',
  dark: '#ac2932',
  kind: 'pixel',
  order: 10,
};

export const scenery = {
  ground: 'festival', motif: 'lamp', count: 6,
  tint: '#471c29', accent: '#ff613d', motion: 'lantern',
};

import { sin, ink, gold, fract, rand } from '../../effects/math.js';
export function draw({ t, front, C, H, D, b, pt, rect, line, poly, orb, glow, dust, each, place }) {
  if (front) {
    dust(13, H, 28, 53);
    return;
  }
  each((s) => {
    let u = t * 1.67,
      x = s * (26 + 6 * sin(2 * t) - 20 * b),
      y = -27 + 8 * sin(u + 1.5 * s) - 30 * b;
    place(
      x,
      y,
      0,
      () => {
        glow(0, 0, 16, H, 0.35);
        orb(0, 0, 6, '#f3e7c2', 1, 7);
        poly([-6, 1, -6, 10, -2, 6, 0, 9, 3, 6, 6, 9, 6, 0], '#f3e7c2');
        orb(0, 0, 4, '#4e2c47');
        pt(-2, -1, H, 1, 2);
        pt(1, -1, H, 1, 2);
        line(5, 2, 10, 1, H);
        line(10, 1, 10, 6, gold);
        glow(10, 12, 17, C, 0.6);
        orb(10, 11, 6, D, 1, 7);
        orb(10, 11, 4, C, 1, 6);
        orb(10, 11, 2, H, 1, 5);
        for (let yy of [4, 17]) rect(6, yy, 9, 2, ink);
        line(10, 18, 10 + sin(3 * t) * 2, 23, C);
      },
      s,
      1,
    );
  });
  for (let i = 0; i < 10; i++) {
    let f = fract((t - 0.97) * 0.25 + i * 0.037),
      x = (rand(i) - 0.5) * 75 * f,
      y = -37 - f * 56;
    glow(x, y, 7, C, 1 - f);
    rect(x, y, 3, 4, H, 1 - f);
  }
}
