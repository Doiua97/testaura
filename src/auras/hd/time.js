export const preset = {
  id: 'time',
  name: 'Zegar Wieczności',
  c: '#f2bf57',
  light: '#fff4c8',
  metal: '#eac06b',
  alt: '#51e8d9',
  kind: 'hd',
  order: 11,
  style: 'layers',
  top: 5,
  cut: 245,
  index: 5,
};
import { cos, sin, TAU, line, comet, star } from '../../effects/layers.js';
export function draw(g, p, t) {
  {
    const cy = -273,
      a = t * 0.9;
    line(g, [0, cy, 81 * sin(a), cy - 81 * cos(a)], p.metal, 5, 0.9);
    star(g, 81 * sin(a), cy - 81 * cos(a), 8, p.alt, 0.9);
    for (let i = 0; i < 3; i++)
      comet(
        g,
        (u) => [185 * cos(TAU * u), -132 + 55 * sin(TAU * u)],
        t * 0.42 + i / 3,
        i % 2 ? p.alt : p.c,
        10,
        0.2,
      );
  }
}
