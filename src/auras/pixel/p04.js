export const preset = {
  id: 'p04',
  name: 'Papierowe żurawie',
  c: '#eda7ac',
  light: '#fffbe1',
  metal: '#fffbe1',
  alt: '#eda7ac',
  dark: '#9d3555',
  kind: 'pixel',
  order: 3,
};

export const scenery = {
  ground: 'fold', motif: 'crane', count: 4,
  tint: '#54143a', accent: '#f56281', motion: 'fly',
};

import { sin, cos, TAU, white, gold } from '../../effects/math.js';
export function draw({ t, front, C, H, b, pt, line, path, poly, star, dust, place }) {
  const birds = [0, 1, 2].map((i) => {
    let a = t * 1.24 + (i * TAU) / 3;
    return [cos(a) * 36, -32 + sin(a) * 21 + sin(t * 3 + i) * 6, sin(a), i];
  });
  if (!front) {
    for (let j = 0; j < 3; j++) {
      const [x, y] = birds[j],
        [u, v] = birds[(j + 1) % 3];
      line(x, y, u, v, gold, 0.12 + b * 0.64);
    }
    dust(14, H, 37, 61);
  }
  for (let [x, y, d, i] of birds) {
    if (d > 0.25 !== front) continue;
    const flap = sin(5 * t + i * 1.7);
    place(
      x,
      y,
      0.12 * cos(3 * t + i),
      () => {
        poly([-13, -4, 1, -1, 7, -4, 2, 3, -4, 2], C);
        poly([-8, -1, 5, 0, 1, 3], H);
        poly([0, 1, -6, -10 - flap * 5, 4, -3], white);
        poly([-1, 1, -10, 5 + 6 * flap, 4, 0], H);
        path([3, 0, 7, -7, 11, -5], white, 1, 2);
        pt(8, -7, '#f44146', 1, 2);
        line(10, -5, 13, -4, gold);
      },
      d > 0 ? -1 : 1,
      1,
    );
    star(x - 3, y + 5, 2, gold, 0.68);
  }
}
