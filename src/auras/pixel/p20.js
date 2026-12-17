export const preset = {
  id: 'p20',
  name: 'Brama snów',
  c: '#ff748c',
  light: '#ffe6bf',
  metal: '#ffe6bf',
  alt: '#ff748c',
  dark: '#c12c48',
  kind: 'pixel',
  order: 19,
};

export const scenery = {
  ground: 'gate', motif: 'gate', count: 2,
  tint: '#40183d', accent: '#bda6ff', motion: 'dream',
};

import { PI, sin, cos, pow, ink, gold, fract, rand } from '../../effects/math.js';
export function draw({ t, front, C, H, D, pt, rect, line, orb, glow, each, place }) {
  if (!front) {
    const y = -65 + 2 * cos(t * 1.51);
    glow(0, -33, 45, C, 0.32);
    orb(15 * sin(t * 0.78), -39 + 4 * cos(t), 16, '#f59685');
    orb(15 * sin(t * 0.78) - 1, -41 + 4 * cos(t), 14, H);
    each((s) => {
      rect(s * 27 - 3, y + 3, 7, -y - 2, D);
      rect(s * 27 - 2, y + 5, 2, -y - 6, C);
      rect(s * 27 - 4, -10, 9, 11, ink);
      rect(s * 27 - 5, -11, 11, 2, gold);
      rect(s * 27 - 5, y + 5, 11, 2, ink);
      line(s * 27, y + 17, s * 34, y + 19, D, 1, 2);
      place(s * 34, y + 19, sin(3 * t + s) * 0.24, () => {
        line(0, 0, 0, 6, gold);
        glow(0, 11, 12, C, 0.71);
        orb(0, 11, 5, D, 1, 7);
        orb(0, 11, 3, C, 1, 6);
        rect(-1, 6, 3, 11, H);
        rect(-4, 4, 9, 2, ink);
        rect(-4, 17, 9, 2, ink);
        line(0, 19, 0, 24, gold);
      });
    });
    rect(-34, y + 13, 69, 4, D);
    rect(-35, y + 13, 71, 1, '#ffb386');
    for (let x = -42; x <= 42; x++) {
      let v = y - 4 * pow(x / 42, 4);
      rect(x, v, 1, 7, ink);
      rect(x, v + 1, 1, 1, H);
      rect(x, v + 6, 1, 2, D);
    }
    rect(-4, y + 3, 9, 13, ink);
    rect(-3, y + 5, 7, 10, gold);
    rect(-2, y + 6, 5, 8, D);
    pt(0, y + 9, H);
    for (let j = -2; j <= 2; j++) line(2 * j, 0, 6 * j, 13, H, 0.51);
    for (let y of [2, 6, 12]) rect(-y, y, y * 2, 1, C, 0.6);
  }
  for (let i = 0; i < 38; i++) {
    let f = fract(t * 0.23 + rand(i)),
      x = (rand(i + 8) - 0.5) * 93 + 7 * sin(6 * f + i),
      y = -77 + 94 * f;
    if ((i % 3 === 0) !== front) continue;
    line(x, y, x + cos(5 * t + i) * 2, y + 1, i % 2 ? C : H, sin(PI * f), i % 4 ? 1 : 2);
  }
}
