export const preset = {
  id: 'p10',
  name: 'Grzybowy dwór',
  c: '#ff614f',
  light: '#ffe3a1',
  metal: '#ffe3a1',
  alt: '#ff614f',
  dark: '#9c2935',
  kind: 'pixel',
  order: 9,
};

export const scenery = {
  ground: 'grove', motif: 'cap', count: 7,
  tint: '#312334', accent: '#94ed8a', motion: 'spore',
};

import { PI, sin, cos, round, TAU, white, ink, fract, rand, peak } from '../../effects/math.js';
export function draw({ t, front, C, H, D, k, pt, rect, line, orb, dust }) {
  for (let j = 0; j < 7; j++) {
    const a = (j * TAU) / 7 + 0.24,
      x = cos(a) * 25,
      y = sin(a) * 8,
      f = fract(t * 0.38 + j * 0.153),
      scale = 0.7 + 0.28 * sin(PI * f) + 0.18 * peak(k * 2 - j),
      r = j % 3 === 0 ? 8 : 6,
      h = round((12 + (j % 3) * 3) * scale);
    if (y > 0 !== front) continue;
    let q = x + sin(t * 2 + j) * 2;
    orb(x, y, r + 2, '#345641', 1, 3);
    for (let l = -3; l <= 3; l++)
      line(x + l * 2, y, x + l * 3, y - 3 - rand(l) * 3, l % 2 ? '#8fbd56' : '#45845b');
    line(x - 1, y - 2, q - 2, y - h + 1, '#c98e69', 1, 4);
    line(x, y - 2, q, y - h, H, 1, 2);
    orb(q, y - h, r, D, 1, 4);
    orb(q, y - h - 2, r - 1, C, 1, 4);
    rect(q - r + 1, y - h + 1, r * 2 - 1, 1, H);
    for (let [u, v] of [
      [-3, -2],
      [0, -5],
      [3, -3],
    ])
      pt(q + u, y - h + v, white, 1, 2);
    pt(x - 1, y - 5, ink);
    pt(x + 2, y - 5, ink);
    for (let l = 0; l < 5; l++) {
      let w = fract(f + l * 0.06);
      pt(q + (l - 2) * 5 * w + sin(7 * w + j) * 2, y - h - 6 - w * 29, H, 1 - w, 2);
    }
  }
  if (!front) dust(14, '#dcff9e', 26, 44);
}
