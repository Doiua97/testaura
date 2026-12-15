export const preset = {
  id: 'abyss',
  name: 'Relikwiarz Otchłani',
  c: '#b25bff',
  light: '#f4e3ff',
  metal: '#c6b6ed',
  alt: '#9554d8',
  kind: 'hd',
  order: 6,
  style: 'layers',
  top: 7,
  cut: 235,
  index: 0,
};
import { PI, sin, glow, comet, star, pulse } from '../../effects/layers.js';
export function draw(g, p, t) {
  const side = [-1, 1];
  for (const s of side) {
    comet(g, (u) => [s * (106 + 83 * sin(PI * u)), -50 - u * 299], t * 0.45 + s * 0.29, p.c, 11);
    star(g, s * 154, -250, 10, p.c, pulse(t * 2 + s) ** 3);
  }
  glow(g, 0, -346, 62, 70, p.c, 0.45 * pulse(t * 2.2));
}
