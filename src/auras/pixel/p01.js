export const preset = {
  id: 'p01',
  name: 'Dziewięć ogonów',
  c: '#ff7230',
  light: '#ffef96',
  metal: '#ffef96',
  alt: '#ff7230',
  dark: '#a4233c',
  above: 78,
  below: 11,
  kind: 'pixel',
  order: 0,
};
import { PI, sin, cos, pow, white, fract } from '../../effects/math.js';
const tail = Array.from({ length: 26 }, (_, j) => {
  const f = j / 25;
  return { f, width: 0.6 + 5.1 * pow(sin(f * PI), 0.9) };
});
export function draw({ t, front, C, H, D, b, path, poly, glow, star, dust, under, splash }) {
  if (front) {
    dust(23, H, 40, 67);
    splash(0, 0, fract((t - 0.97) / 4), H, 53);
    return;
  }
  under(24);
  for (let i = -4; i <= 4; i++) {
    const a = i * (0.373 + 0.036 * b) + 0.064 * sin(3 * t + i),
      r = 43 + 4 * cos(i * 2 + t * 3) + 8 * b;
    const sway = 0.09 * sin(2 * t + i);
    let p = [],
      q = new Array(52),
      l = [],
      m = [];
    for (let j = 0; j <= 25; j++) {
      const { f, width } = tail[j];
      const u = a + 0.104 * sin(f * 6 + 2.7 * t + i) + sway * f,
        x = sin(u) * r * f,
        y = -14 - cos(u) * r * f - 10 * f * f,
        sz = width * (1 + 0.11 * b);
      p.push(x + cos(u) * sz, y + sin(u) * sz);
      q[50 - 2 * j] = x - cos(u) * sz;
      q[51 - 2 * j] = y - sin(u) * sz;
      l.push(x, y);
      m.push(x - cos(u) * sz * 0.62, y - sin(u) * sz * 0.62);
    }
    glow(l[38], l[39], 15, C, 0.37);
    poly(p.concat(q), D);
    path(p, C, 0.95);
    path(q, '#ff9941', 0.84);
    poly(l.concat(q), C);
    path(m, H, 0.85);
    poly(p.slice(36).concat(q.slice(0, 16)), H);
    path(l.slice(40), white);
    if (i % 2 === 0) star(l[50], l[51] - 2, 2 + b * 2, H, 0.63 + 0.35 * cos(i + t * 4));
  }
}
