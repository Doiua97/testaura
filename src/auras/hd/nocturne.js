export const preset = {
  id: 'nocturne',
  name: 'Nocny Władca',
  c: '#ff384d',
  light: '#fff1de',
  metal: '#ffab9b',
  alt: '#de1b36',
  kind: 'hd',
  order: 5,
  style: 'pieces',
  x: 256,
  y: 395,
  index: 5,
  skyline:
    'M0 280L45 268L66 262L85 323L94 306L102 254L145 267L198 247L254 241L345 245L391 240L399 276L418 317L433 286L455 267L512 293',
};
import { PI, sin, glow, line, comet, fract, pulse } from '../../effects/pieces.js';
function bat(g, x, y, d, size, phase) {
  const lift = sin(phase) * 0.7;
  g.save();
  g.translate(x, y);
  g.rotate(0.22 * d);
  g.scale(size, size);
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(0, 1);
    g.quadraticCurveTo(s * 5, -7 + lift * 6, s * 14, -6 + lift * 13);
    g.quadraticCurveTo(s * 10, -3 + lift * 9, s * 10, 1 + lift * 9);
    g.quadraticCurveTo(s * 6, -1 + lift * 6, s * 5, 4 + lift * 5);
    g.lineTo(0, 5);
  }
  g.fillStyle = '#28071c';
  g.strokeStyle = '#ff4152';
  g.lineWidth = 1.1;
  g.fill();
  g.stroke();
  g.restore();
}
export function draw(g, p, t, front) {
  if (front) return;
  glow(g, -15, -278, 116, 105, '#ff283c', 0.21 + 0.18 * sin(2 * t));
  for (const [x, y, j] of [
    [-29, -218, 0],
    [32, -265, 1],
    [-51, -242, 2],
    [9, -230, 3],
  ]) {
    const a = pulse(3 * t + j * 4);
    glow(g, x, y, 19, 25, '#ff2812', a);
    line(g, [x, y - 4, x, y + 4], '#ffcc7e', 3.3, a);
  }
  for (let i = 0; i < 3; i++) {
    const d = i % 2 ? -1 : 1,
      u = fract(t * (0.18 + i * 0.033) + i * 0.34);
    bat(
      g,
      d * (u * 426 - 213),
      -285 - 39 * sin(PI * u) - Math.cos(u * 8 + i * 2) * 28,
      d,
      (0.83 + 0.18 * i) * Math.min(1, 9 * u, 9 - 9 * u),
      t * 16 + i * 4,
    );
  }
  for (const s of [-1, 1]) {
    const path = (u) => [s * (35 + 193 * u), -155 - 138 * sin(PI * 0.82 * u) + 50 * u * u];
    comet(g, path, 0.54 * t + 0.2, '#ff1636', 9, 0.23);
  }
}
