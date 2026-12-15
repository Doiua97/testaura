export const preset = {
  id: 'p19',
  name: 'Skarabeusz słońca',
  c: '#f6b741',
  light: '#fff3be',
  metal: '#fff3be',
  alt: '#f6b741',
  dark: '#995124',
  above: 77,
  below: 13,
  kind: 'pixel',
  order: 18,
};
import { PI, sin, cos, gold, pulse, peak } from '../../effects/math.js';
export function draw({ t, front, C, H, D, k, line, path, poly, orb, ring, glow, star, dust, under, each }) {
  if (front) {
    dust(14, H, 37, 48);
    return;
  }
  const open = 0.5 + 0.5 * pulse(t * 2.7),
    Y = -57 - 3 * cos(t * 2.7);
  glow(0, Y, 20, C, 0.47);
  orb(0, Y, 7, D);
  orb(0, Y, 6, C);
  orb(0, Y, 4, H);
  ring(0, Y, 9, 9, C);
  for (let i = 0; i < 12; i++) {
    let a = (i * PI) / 6 + t * 0.36;
    line(10 * cos(a), Y + 10 * sin(a), 13 * cos(a), Y + 13 * sin(a), gold);
  }
  each((s) => {
    for (let j = 8; j >= 0; j--) {
      let a = (-0.86 + (1.6 * j) / 8) * open + 0.5 * (1 - open),
        r = (48 - j * 0.6) * (open * 0.21 + 0.79),
        x = s * (7 + r * cos(a)),
        y = -28 + r * sin(a);
      let p = [
        s * 9,
        -31,
        x - s * 3 * sin(a),
        y + cos(a) * 3,
        x + s * 4 * cos(a),
        y + sin(a) * 4,
        x + s * 3 * sin(a),
        y - cos(a) * 3,
        s * 9,
        -31,
      ];
      poly(p, j % 2 ? '#05a3ab' : '#0f6175');
      path(p, j % 2 ? C : H, 0.97);
      line(x - s * 5 * cos(a), y - 5 * sin(a), x, y, H);
      star(x, y, 3, H, peak(2 * k - j * 0.75));
    }
    path([s * 4, -38, s * 10, -46, s * 9, -52], C, 1, 2);
    orb(s * 8, -42, 5, D, 1, 8);
    orb(s * 8, -42, 4, '#147b81', 1, 7);
    ring(s * 8, -42, 5, 8, H, 0.87);
  });
  under(21);
}
