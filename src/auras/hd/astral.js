export const preset = {
  id: 'astral',
  name: 'Astralna Korona',
  c: '#eebc42',
  light: '#fff9ca',
  metal: '#e9c879',
  alt: '#549bff',
  kind: 'hd',
  order: 7,
  style: 'layers',
  top: 12,
  cut: 208,
  index: 1,
  bob: 10,
};
import { cos, sin, TAU, comet, star, pulse } from '../../effects/layers.js';
export function draw(g, p, t) {
  for (let i = 0; i < 3; i++) {
    comet(
      g,
      (u) => [209 * cos(TAU * u), -184 + 77 * sin(TAU * u) - 0.42 * 209 * cos(TAU * u)],
      t * 0.32 + i / 3,
      i % 2 ? p.c : p.alt,
      10,
      0.23,
    );
  }
  star(g, 0, -356, 12, p.alt, pulse(2 * t));
}
