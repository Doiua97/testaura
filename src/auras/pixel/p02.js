export const preset = {
  id: 'p02',
  name: 'Taniec karpi',
  c: '#40deec',
  light: '#ffe9a7',
  metal: '#ffe9a7',
  alt: '#40deec',
  dark: '#1755bd',
  kind: 'pixel',
  order: 1,
};

export const scenery = {
  ground: 'pool', motif: 'fish', count: 2,
  tint: '#063955', accent: '#ff8849', motion: 'shoal',
};

import { PI, sin, cos, abs, pow, white, ink, fract, rand } from '../../effects/math.js';
export function draw({ t, front, C, k, pt, line, poly, orb, ring, glow, under, splash, place }) {
  if (!front) {
    under(31);
    for (let n = 0; n < 3; n++)
      ring(0, -2, 36 + n * 3, 11 + n * 2, C, 0.66 - n * 0.14, t * 1.35 + n * 2, 3.8);
  }
  for (let i = 0; i < 2; i++) {
    const v = k + i * PI,
      deep = sin(v),
      s = cos(v) > 0 ? 1 : -1;
    if (deep > 0 !== front) continue;
    let fish = (a) => [36 * cos(a), -4 + 11 * sin(a) - 29 * pow(abs(cos(a)), 3)];
    const [x, y] = fish(v),
      [X, Y] = fish(v + 0.015),
      A = Math.atan2(Y - y, X - x),
      tone = i ? '#ffa23e' : C;
    for (let j = 0; j < 20; j++) {
      let [px, py] = fish(v - j * 0.046);
      pt(px + sin(j) * 2, py + cos(j * 3) * 3, tone, 1 - j / 20);
    }
    glow(x, y, 15, tone, 0.46);
    place(
      x,
      y,
      A,
      () => {
        let wave = sin(t * 8) * 3;
        poly([-4, 0, -13, -5 + wave, -11, wave, -13, 5 + wave], tone);
        poly([-2, -1, -5, -6, 3, -2], tone);
        poly([-2, 1, -5, 6, 3, 2], tone);
        orb(0, 0, 7, '#fff6d8', 1, 3);
        orb(3, 0, 3, tone, 1, 3);
        orb(-3, -1, 2, tone);
        pt(5, -1, ink);
        pt(5, 1, ink);
        line(-3, -2, 1, -2, white);
      },
      1.18,
      1.18,
    );
    if (front) splash(-s * 24, 2, fract(v / PI + 0.4), tone, 19);
  }
  if (front)
    for (let i = 0; i < 12; i++) {
      let f = fract(rand(i) + t * 0.5);
      ring((i % 2 ? 1 : -1) * (20 + rand(i + 9) * 18), -f * 34, 1, 1, C, sin(f * PI) * 0.75);
    }
}
