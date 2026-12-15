export const preset = {
  id: 'guardian',
  name: 'Złoty Strażnik',
  c: '#ffb326',
  light: '#fffce1',
  metal: '#ffec9b',
  alt: '#ff8b16',
  kind: 'hd',
  order: 3,
  style: 'pieces',
  x: 259,
  y: 394,
  index: 3,
  skyline: 'M0 137L68 177L88 208L135 175L171 196L205 210L228 308L317 268L332 184L411 184L434 125L512 118',
  dustStretch: 2.1,
};
import { PI, sin, glow, line, comet, star, pulse } from '../../effects/pieces.js';
export function draw(g, p, t, front, active) {
  if (front) return;
  const strength = pulse(t * 2.7) ** 3;
  glow(g, 112, -310, 74, 45, '#ff9b0c', 0.48);
  star(g, 112, -310, 11 + 12 * strength, '#ffba18');
  line(g, [80, -310, 154, -310], p.light, 2.4, 0.74 * strength);
  g.translate(0, active.lift / active.k);
  for (const s of [-1, 1]) {
    glow(g, s * 130, -104, 46, 68, '#ff9f0e', 0.52 * pulse(t * 3));
    star(g, s * 133, -51, 12, '#ffc549', pulse(3 * t + s));
  }
  g.translate(0, -active.lift / active.k);
  for (let i = 0; i < 4; i++) {
    const path = (u) => [91 - 305 * u, -340 + 38 * i - 36 * sin(PI * u) + 79 * u * u];
    comet(g, path, t * (0.51 + i * 0.063) + i * 0.25, i % 2 ? p.c : p.metal, 9, 0.19, 0.92);
  }
}
