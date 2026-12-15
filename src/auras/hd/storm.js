export const preset = {
  id: 'storm',
  name: 'Serce Burzy',
  c: '#628cff',
  light: '#e5f6ff',
  metal: '#b3c9ff',
  alt: '#9f85ff',
  kind: 'hd',
  order: 13,
  style: 'layers',
  top: 30,
  cut: 235,
  index: 7,
};
import { glow, fract, pulse, bolt } from '../../effects/layers.js';
export function draw(g, p, t) {
  {
    const ph = fract(t * 0.67);
    glow(g, 0, -245, 141, 54, p.c, 0.28 + 0.3 * pulse(t * 4));
    bolt(g, -76, -253, -78, 212, p, ph);
    bolt(g, 79, -249, 74, 193, p, fract(ph + 0.48));
    bolt(g, 0, -273, 26, 183, p, fract(ph + 0.79));
  }
}
