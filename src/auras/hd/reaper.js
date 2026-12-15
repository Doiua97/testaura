export const preset = {
  id: 'reaper',
  name: 'Żniwiarz Cieni',
  c: '#b975ff',
  light: '#f4e0ff',
  metal: '#bfa9eb',
  alt: '#8356d8',
  kind: 'hd',
  order: 14,
  style: 'layers',
  top: 60,
  cut: 250,
  index: 8,
};
import { PI, sin, glow, comet, star, pulse } from '../../effects/layers.js';
export function draw(g, p, t) {
  const side = [-1, 1];
  for (const s of side) {
    glow(g, s * 145, -188, 32, 50, p.c, 0.5 * pulse(t * 2.4 + s));
    comet(g, (u) => [s * (120 + 63 * sin(PI * u)), -8 - u * 245], t * 0.42 + s * 0.2, p.c, 10, 0.26);
  }
  star(g, 125, -269, 11, p.light, pulse(t * 2.2) ** 4);
}
