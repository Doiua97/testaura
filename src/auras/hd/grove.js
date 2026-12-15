export const preset = {
  id: 'grove',
  name: 'Pradawny Gaj',
  c: '#9cde37',
  light: '#f5ffd2',
  metal: '#d2d775',
  alt: '#4cc874',
  kind: 'hd',
  order: 15,
  style: 'layers',
  top: 100,
  cut: 235,
  index: 9,
};
import { rnd, PI, sin, TAU, glow, fract, star, pulse } from '../../effects/layers.js';
export function draw(g, p, t) {
  for (let i = 0; i < 13; i++) {
    const u = fract(t * 0.16 + rnd(i)),
      x = (i % 2 ? -1 : 1) * (88 + 113 * rnd(i + 1)) + 24 * sin(u * 10 + i),
      y = -290 + 270 * u;
    g.save();
    g.translate(x, y);
    g.rotate(u * TAU + i);
    g.globalAlpha = sin(PI * u) * 0.85;
    g.fillStyle = i % 2 ? p.c : p.metal;
    g.beginPath();
    g.ellipse(0, 0, 6, 2.8, 0, 0, TAU);
    g.fill();
    g.restore();
    if (i % 3 === 0) star(g, x, y, 6, p.c, sin(PI * u));
  }
  glow(g, 0, -260, 143, 50, p.c, 0.28 * pulse(t * 2));
}
