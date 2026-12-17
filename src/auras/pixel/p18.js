export const preset = {
  id: 'p18',
  name: 'Kuźnia olbrzymów',
  c: '#ff9033',
  light: '#fff4ad',
  metal: '#fff4ad',
  alt: '#ff9033',
  dark: '#b54423',
  kind: 'pixel',
  order: 17,
};

export const scenery = {
  ground: 'forge', motif: 'hammer', count: 4,
  tint: '#441c22', accent: '#ff5626', motion: 'spark',
};

import { PI, sin, cos, pow, TAU, fract, rand } from '../../effects/math.js';
export function draw({
  t,
  front,
  C,
  H,
  D,
  rect,
  line,
  poly,
  orb,
  ring,
  glow,
  star,
  dust,
  under,
  splash,
  each,
  place,
}) {
  let f = fract(t * 0.6),
    impact = pow(1 - f, 5);
  if (!front) {
    each((s) => {
      let r = s < 0 ? 17 : 12,
        x = s * 24,
        y = -30 + s * 7;
      for (let j = 0; j < 12; j++) {
        let a = (TAU * j) / 12 + s * t * 0.63;
        place(x + cos(a) * r, y + sin(a) * r, a, () => {
          rect(-2, -2, 6, 5, D);
          rect(0, -2, 4, 3, C);
        });
        if (j % 2 === 0) line(x, y, x + cos(a) * r, y + sin(a) * r, '#975032', 1, 3);
      }
      ring(x, y, r, r, H);
      ring(x, y, r - 1, r - 1, C);
      ring(x, y, r - 2, r - 2, D);
      ring(x, y, r - 3, r - 3, C);
      orb(x, y, 5, D);
      orb(x, y, 3, C);
      star(x, y, 2, H);
    });
    under(26);
    let yy = -56 - 17 * pow(sin(f * PI), 0.64);
    place(0, yy, 0.66 * sin(PI * f), () => {
      rect(0, -2, 27, 4, '#a05637');
      rect(3, -2, 22, 1, H);
      rect(-9, -7, 16, 13, '#81402d');
      rect(-8, -6, 14, 10, '#b1ac9c');
      rect(-6, -5, 9, 8, '#596674');
      rect(-9, 4, 16, 2, C);
      rect(-9, 4, 16, 1, H);
    });
    poly([-12, -50, 13, -50, 8, -46, 3, -46, 6, -42, -6, -42, -3, -46, -8, -46], '#855440');
    rect(-8, -44, 16, 2, C);
    rect(-12, -50, 21, 3, C);
    line(-12, -50, 12, -50, H);
    glow(0, -50, 28, C, impact);
    for (let j = 0; j < 30; j++) {
      let v = rand(j) * 100 - 50,
        u = rand(j + 1) * 37;
      line(v * f, -50 - u * f + 77 * f * f, v * f * 1.1, -50 - u * f + 77 * f * f + 2, j % 2 ? H : C, 1 - f);
    }
  }
  if (front) {
    dust(25, C, 32, 28);
    splash(0, 0, f, C, 44);
  }
}
