export const preset = {
  id: 'dunes',
  name: 'Kryształowa Pustynia',
  c: '#ff98d5',
  light: '#fff2fc',
  metal: '#ffdfab',
  alt: '#c885ff',
  kind: 'hd',
  order: 4,
  style: 'pieces',
  x: 252,
  y: 395,
  index: 4,
  pieces: [
    [12, 103, 54, 92, 8, 1.7, 1],
    [51, 45, 34, 61, 8, 1.4, 0],
    [23, 194, 39, 68, 10, 1.5, 2],
    [360, 51, 41, 69, 9, 1.45, 3],
    [413, 95, 38, 64, 7, 1.2, 1],
    [419, 145, 67, 113, 9, 1.6, 4, 'M454 145L485 173V255H426L421 175Z'],
  ],
  skyline: 'M0 206L77 189L132 197L187 191L282 185L368 196L439 235L512 314',
};
import { PI, cos, sin, TAU, glow, comet, fract, star, rand, pulse } from '../../effects/pieces.js';
export function draw(g, p, t, front, active) {
  if (!front) {
    glow(g, 0, -287, 76, 45, p.c, 0.54 * pulse(t * 2.6));
    comet(g, (u) => [153 * (u * 2 - 1), -212 - 59 * sin(PI * u)], t * 0.43, '#ffb55e', 11, 0.26);
    g.translate(0, active.lift / active.k);
  }
  // An inclined spiral. Split at the sides so the central strand crosses below the face.
  for (let i = 0; i < 44; i++) {
    const u = fract(t * 0.29 + i / 44),
      angle = TAU * (u * 1.34 + 0.08);
    if (sin(angle) > 0 !== front) continue;
    const x = 185 * cos(angle),
      y = -12 - 150 * u + 39 * sin(angle) - 0.26 * x;
    const size = 2 + 5 * rand(i);
    glow(g, x, y, size * 2, size * 2, '#ffae46', 0.78 * sin(PI * u));
    g.globalAlpha = sin(PI * u);
    g.fillStyle = i % 3 ? '#fff2bb' : '#ffb341';
    g.fillRect(x, y, size, size * 0.8);
    g.globalAlpha = 1;
  }
  if (front) for (const s of [-1, 1]) star(g, s * 147, -35, 15, p.c, pulse(t * 2 + s));
}
