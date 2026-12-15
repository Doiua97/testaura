export const preset = {
  id: 'phoenix',
  name: 'Feniks Odrodzenia',
  c: '#ff6b22',
  light: '#fff1b3',
  metal: '#ffc54f',
  alt: '#f54420',
  kind: 'hd',
  order: 12,
  style: 'layers',
  top: 35,
  cut: 240,
  index: 6,
};
import { PI, sin, glow, comet, pulse } from '../../effects/layers.js';
export function draw(g, p, t) {
  const side = [-1, 1];
  glow(g, 40, -268, 100, 66, p.c, 0.3 + 0.2 * pulse(t * 3));
  for (const s of side)
    for (let i = 0; i < 3; i++)
      comet(
        g,
        (u) => [s * (40 + u * 167), -42 - u * 259 + 33 * sin(PI * u)],
        t * 0.55 + s * 0.2 + i / 3,
        i % 2 ? p.metal : p.c,
        11,
        0.17,
      );
}
