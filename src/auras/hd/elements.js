export const preset = {
  id: 'elements',
  name: 'Korona Żywiołów',
  c: '#ffa62b',
  light: '#fffaca',
  metal: '#ffe294',
  alt: '#57ceff',
  kind: 'hd',
  order: 1,
  style: 'pieces',
  x: 252,
  y: 418,
  index: 1,
  pieces: [[147, 2, 210, 134, 9, 1.9, 0, 'M148 2H357V86L321 132H185L151 92Z']],
  dustPalette: [
    ['#46bdff', '#b8f622'],
    ['#ff8b15', '#65ceff'],
  ],
};
import { PI, sin, glow, comet, fract, star } from '../../effects/pieces.js';
export function draw(g, p, t, front, active) {
  if (front) return;
  const dy = 9 * sin(1.9 * t);
  glow(g, 0, -355 + dy, 93, 74, '#ffb428', 0.32);
  star(g, 0, -375 + dy, 11 + 6 * sin(3 * t), '#42c9ff');
  g.translate(0, active.lift / active.k);
  for (const [sx, sy, col, phase] of [
    [-1, -1, '#36caff', 0],
    [1, -1, '#ff6a0a', 0.25],
    [-1, 1, '#a4e530', 0.5],
    [1, 1, '#56ccff', 0.75],
  ]) {
    const path = (u) => [sx * (48 + 129 * sin(PI * u) + 31 * u), -185 + sy * (165 * u - 7)];
    comet(g, path, t * 0.61 + phase, col, 14, 0.32);
    const a = PI * fract(t * 0.61 + phase);
    glow(
      g,
      sx * (48 + 129 * sin(a) + (31 * a) / PI),
      -185 + sy * ((165 * a) / PI - 7),
      57,
      53,
      col,
      0.4 * sin(a),
    );
  }
}
