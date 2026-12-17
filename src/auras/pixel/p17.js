export const preset = {
  id: 'p17',
  name: 'Widmowa flota',
  c: '#49dccc',
  light: '#e1ffd9',
  metal: '#e1ffd9',
  alt: '#49dccc',
  dark: '#3268ba',
  kind: 'pixel',
  order: 16,
};

export const scenery = {
  ground: 'wake', motif: 'ship', count: 2,
  tint: '#0e2741', accent: '#b2ffda', motion: 'fleet',
};

import { PI, sin, cos, abs } from '../../effects/math.js';
export function draw({ t, front, C, H, D, pt, line, path, poly, orb, glow, dust, place }) {
  if (!front) {
    orb(0, 0, 45, '#0e2939', 0.85, 10);
    for (let i = 0; i < 4; i++) {
      let x = i * 21 - 32,
        y = -18 - 8 * cos(i * 2);
      glow(x, y, 24, C, 0.24, 16);
    }
  }
  for (let j = 0; j < 2; j++) {
    let a = j * PI + t * 0.93,
      x = 40 * cos(a),
      y = -7 + 12 * sin(a) + sin(4 * t + j) * 2;
    if (sin(a) > 0 !== front) continue;
    let side = sin(a) > 0 ? -1 : 1;
    place(
      x,
      y,
      0.07 * sin(3 * t + j),
      () => {
        poly([-13, -6, 9, -4, 15, -8, 8, 1, -9, 1], D);
        path([-13, -6, 9, -4, 15, -8, 8, 1, -9, 1, -13, -6], C);
        line(-1, -5, -1, -31, H);
        line(-10, -5, -10, -20, C);
        for (let l = 0; l < 3; l++) {
          let u = l == 2 ? -9 : 0,
            v = l == 2 ? -19 : -26 + l * 11,
            r = l === 2 ? 5 : 7;
          poly(
            [u - r, v, u + r, v - 1, u + r + 2, v + 5, u + r, v + 9, u - r, v + 8, u - r + 2, v + 4],
            l == 1 ? H : C,
            0.92,
          );
          line(u - r, v, u + r, v - 1, H);
          line(u - r + 1, v + 2, u - r + 2, v + 6, D);
        }
        poly([0, -31, -10, -30 + sin(t * 5) * 2, 0, -27], C);
        for (let m = -7; m <= 7; m += 4) pt(m, -3, H);
        glow(0, -12, 16, C, 0.28);
      },
      side,
      1,
    );
  }
  for (let j = 0; j < 3; j++)
    for (let x = -53; x <= 53; x++) {
      let v = sin(0.25 * x + t * (3 + j) + j) * 2 + cos(0.12 * x - 2 * t) * 2,
        y = (front ? 6 : -4) + j * 2 + v;
      if (!front || j < 2) pt(x, y, j ? C : H, 1 - (abs(x) / 54) ** 2);
    }
  if (front) dust(15, H, 45, 33);
}
