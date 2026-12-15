export const preset = {
  id: 'rider',
  name: 'Widmowy Jeździec',
  c: '#37e1d9',
  light: '#dcffff',
  metal: '#8ce9e4',
  alt: '#119eae',
  kind: 'hd',
  order: 16,
  style: 'layers',
  top: 30,
  cut: 250,
  index: 10,
};
import { PI, sin, TAU, glow, comet, star, pulse } from '../../effects/layers.js';
export function draw(g, p, t) {
  const side = [-1, 1];
  glow(g, -65, -242, 76, 45, p.c, 0.31 + 0.22 * pulse(t * 2.7));
  for (const s of side) {
    comet(
      g,
      (u) => [s * (91 + 100 * sin(PI * u)), -28 - u * 240 + 30 * sin(u * TAU)],
      t * 0.39 + s * 0.2,
      p.c,
      12,
      0.29,
    );
    glow(g, s * 166, -96, 37, 48, p.c, 0.36 + 0.26 * pulse(t * 2 + s));
  }
  star(g, -74, -237, 10, p.light, pulse(t * 2.8) ** 2);
}
