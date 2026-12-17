export const preset = {
  id: 'p05',
  name: 'Horyzont zdarzeń',
  c: '#ad68ff',
  light: '#fff3c4',
  metal: '#fff3c4',
  alt: '#ad68ff',
  dark: '#5c25b4',
  kind: 'pixel',
  order: 4,
};

export const scenery = {
  ground: 'void', motif: 'eclipse', count: 3,
  tint: '#180d40', accent: '#ed77fa', motion: 'orbit',
};

import { PI, sin, cos, min, pow, white, fract, rand } from '../../effects/math.js';
export function draw({ t, front, C, H, D, b, pt, orb, ring, glow }) {
  const r = 19 + 2 * sin(2 * t) + 4 * b,
    ang = -0.27 + 0.11 * sin(t);
  if (!front) {
    glow(0, -36, 53, D, 0.65);
    orb(0, -36, r + 3, '#140822');
    ring(0, -36, r + 3, r + 3, C, 1);
    ring(0, -36, r + 1, r + 1, H, 0.9);
    for (let j = 0; j < 33; j++) {
      let f = fract(rand(j) + t * 0.27),
        a = j + f * 4,
        q = 24 + f * 34;
      pt(cos(a) * q, sin(a) * q * 0.75 - 31, C, 1 - f);
    }
  }
  for (let j = 0; j < 8; j++) {
    let R = 29 + j * 2.7 + b * 6,
      Y = 11 + 0.55 * j,
      off = front ? 0 : PI;
    ring(0, -30, R, Y, j < 3 ? H : C, 0.81 - j * 0.062, off, PI, ang);
    let a = fract(t * 0.48 + j * 0.39) * PI + off;
    ring(0, -30, R, Y, j % 2 ? white : H, 0.88, a, min(0.7, PI + off - a), ang);
  }
  if (front) {
    glow(-34, -21, 16, C, 0.55);
    glow(34, -42, 17, C, 0.55);
    {
      let f = fract(t / 4 - 0.29);
      ring(0, -31, 22 + 47 * f, 22 + 47 * f, C, pow(1 - f, 4) * 0.7);
    }
  }
}
