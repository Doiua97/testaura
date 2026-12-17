export const preset = {
  id: 'p14',
  name: 'Chór kryształów',
  c: '#bc7bff',
  light: '#ffcafa',
  metal: '#ffcafa',
  alt: '#bc7bff',
  dark: '#5739bd',
  kind: 'pixel',
  order: 13,
};

export const scenery = {
  ground: 'chord', motif: 'prism', count: 5,
  tint: '#271449', accent: '#64eaff', motion: 'chime',
};

import { sin, abs, white, ink, fract, pulse, peak } from '../../effects/math.js';
export function draw({ t, front, C, H, D, k, pt, rect, line, poly, orb, glow }) {
  if (!front) {
    for (let j = -5; j <= 5; j++) {
      if (!j) continue;
      let x = j * 8,
        y = 4 - abs(j) * 1.7,
        h = 12 + 29 * pulse(t * 5 - j * 0.86) + 9 * peak(2 * k + j);
      glow(x, y - h, 11, C, 0.48);
      poly([x - 3, y, x - 3, y - h + 5, x, y - h, x + 3, y - h + 5, x + 3, y], D);
      poly([x - 3, y, x - 3, y - h + 5, x, y - h, x, y], C);
      line(x - 2, y - h + 5, x, y - h, H);
      pt(x, y - h, white);
      for (let m = 3; m < h - 6; m += 4) rect(x - 2, y - m, 5, 1, ink, 0.47);
    }
    for (let j = -42; j <= 42; j++)
      for (let n = 0; n < 5; n++) pt(j, -31 + 6 * sin(0.1 * j + 3 * t) + n * 3, H, 0.34);
  }
  if (front) {
    for (let j = 0; j < 6; j++) {
      let f = fract(j / 6 + t * 0.21),
        x = -47 + 94 * f,
        y = -11 - 44 * f + 7 * sin(10 * f + t),
        col = j % 2 ? H : '#9dedff';
      if (abs(x) < 15 && y < -23) continue;
      orb(x, y, 3, col, 0.98, 2);
      line(x + 2, y, x + 2, y - 10, col);
      line(x + 2, y - 10, x + 6, y - 8, col, 1, 2);
      glow(x, y, 9, C, 0.43);
    }
  }
}
