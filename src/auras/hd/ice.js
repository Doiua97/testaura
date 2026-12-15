export const preset = {
  id: 'ice',
  name: 'Lodowy Władca',
  c: '#65bcff',
  light: '#f2fdff',
  metal: '#c5e9ff',
  alt: '#438bff',
  kind: 'hd',
  order: 10,
  style: 'layers',
  top: 7,
  cut: 213,
  index: 4,
};
import { rnd, PI, cos, sin, line, fract, star, pulse } from '../../effects/layers.js';
export function draw(g, p, t) {
  for (let i = 0; i < 10; i++) {
    const u = fract(t * 0.16 + rnd(i)),
      x = (i % 2 ? 1 : -1) * (65 + 150 * rnd(i + 12)) + sin(u * 9 + i) * 16,
      y = -350 + 300 * u,
      r = 4 + 3 * rnd(i + 3);
    g.save();
    g.globalAlpha = sin(PI * u) * 0.8;
    for (let j = 0; j < 3; j++) {
      const a = (j * PI) / 3;
      line(g, [x - r * cos(a), y - r * sin(a), x + r * cos(a), y + r * sin(a)], p.light, 2.4, 1);
    }
    g.restore();
  }
  star(g, 0, -300, 13, p.c, pulse(t * 2));
}
