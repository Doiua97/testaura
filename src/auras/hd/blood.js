export const preset = {
  id: 'blood',
  name: 'Krwawy Księżyc',
  c: '#ff3548',
  light: '#ffded2',
  metal: '#ffa1a0',
  alt: '#d71638',
  kind: 'hd',
  order: 8,
  style: 'layers',
  top: 11,
  cut: 226,
  index: 2,
};
import { PI, sin, glow, comet, star, pulse } from '../../effects/layers.js';
export function draw(g, p, t) {
  const side = [-1, 1];
  glow(g, 0, -310, 97, 96, p.c, 0.39 + 0.2 * pulse(t * 2));
  for (const s of side) {
    comet(g, (u) => [s * (131 + 40 * sin(PI * u)), -245 + 202 * u], t * 0.45 + s * 0.3, p.c, 9, 0.16);
    star(g, s * 155, -163, 8, p.c, pulse(t * 3 + s));
  }
}
