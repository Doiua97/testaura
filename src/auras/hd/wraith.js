export const preset = {
  id: 'wraith',
  name: 'Widmowy Rycerz',
  c: '#69baff',
  light: '#f4ffff',
  metal: '#caebff',
  alt: '#479aff',
  kind: 'hd',
  order: 2,
  style: 'pieces',
  x: 256,
  y: 416,
  index: 2,
  skyline:
    'M0 280L83 293L97 254L120 227L170 241L202 305L282 329L342 301L365 188L419 144L437 227L470 220L512 226',
};
import { PI, sin, TAU, glow, line, fract, star, pulse } from '../../effects/pieces.js';
export function draw(g, p, t, front, active) {
  if (front) return;
  const flare = pulse(t * 2.3);
  glow(g, 3, -341, 53, 22, '#43acff', 0.42 + 0.5 * flare);
  line(g, [-20, -348, 2, -339, 25, -344], p.light, 3, 0.4 + 0.5 * flare);
  g.translate(0, active.lift / active.k);
  for (const [x, y, dy, drift, offset] of [
    [-131, -119, 113, 7, 0.1],
    [133, -213, 139, -2, 0.53],
    [193, -118, 73, -3, 0.82],
  ]) {
    const u = fract(t * 0.53 + offset);
    star(g, x + u * drift, y + dy * u, 15, p.c, sin(PI * u));
    glow(g, x, y, 28, 66, p.c, 0.52 * pulse(u * TAU));
  }
  for (let i = 0; i < 3; i++) {
    const s = i === 0 ? -1 : 1,
      u = fract(0.34 * t + i / 3),
      pts = [];
    for (let k = 0; k < 23; k++) {
      const v = k / 22;
      pts.push(s * (165 + 33 * sin(8 * v + u * 6 + i) - 43 * v), -10 - u * 96 - (154 + 34 * i) * v);
    }
    line(g, pts, p.c, 9, 0.21 * sin(PI * u));
    line(g, pts, '#c9eeff', 2.8, 0.78 * sin(PI * u));
  }
}
