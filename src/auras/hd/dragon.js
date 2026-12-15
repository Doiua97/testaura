export const preset = {
  id: 'dragon',
  name: 'Smocza Pieczęć',
  c: '#30d990',
  light: '#fff3ba',
  metal: '#ddba65',
  alt: '#4adfbb',
  kind: 'hd',
  order: 9,
  style: 'layers',
  top: 8,
  cut: 217,
  index: 3,
};
import { PI, sin, comet, star, pulse } from '../../effects/layers.js';
export function draw(g, p, t) {
  star(g, 116, -300, 12, p.metal, pulse(3 * t) ** 2);
  for (let i = 0; i < 4; i++)
    comet(
      g,
      (u) => [196 * sin(PI * 2 * u + i * 0.2), -315 + u * 279],
      t * 0.38 + i * 0.25,
      i % 2 ? p.c : p.metal,
      9,
      0.16,
    );
}
