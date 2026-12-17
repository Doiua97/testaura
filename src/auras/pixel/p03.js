export const preset = {
  id: 'p03',
  name: 'Jeleń Gromu',
  c: '#65eaff',
  light: '#edffff',
  metal: '#edffff',
  alt: '#65eaff',
  dark: '#3564dc',
  kind: 'pixel',
  order: 2,
};

export const scenery = {
  ground: 'storm', motif: 'bolt', count: 6,
  tint: '#0c2252', accent: '#ab95ff', motion: 'strike',
};

import { sin, fl, peak } from '../../effects/math.js';
const antlers = {};
for (const s of [-1, 1]) {
  const main = [s * 6, -39, s * 15, -44, s * 23, -44, s * 31, -54, s * 33, -69],
    branches = [
      main,
      [s * 14, -44, s * 15, -55, s * 11, -63],
      [s * 15, -50, s * 22, -56, s * 21, -64],
      [s * 29, -52, s * 42, -54, s * 48, -64],
      [s * 32, -58, s * 39, -62, s * 41, -72],
      [s * 24, -46, s * 36, -44, s * 41, -47],
    ];
  antlers[s] = branches;
}
export function draw({ t, front, C, H, D, k, b, path, poly, glow, star, dust, under, each, bolt }) {
  if (front) {
    dust(21, H, 29, 60);
    return;
  }
  under(19);
  each((s) => {
    const branches = antlers[s];
    for (let l of branches) {
      path(l, D, 1, 3);
      path(l, C, 1, 2);
      path(l, H);
      let x = l.at(-2),
        y = l.at(-1);
      star(x, y, 2 + 2 * b, H, 0.55 + 0.4 * sin(t * 4 + x));
      glow(x, y, 10, C, 0.45);
    }
    poly([s * 7, -35, s * 24, -41, s * 17, -33], D);
    path([s * 8, -36, s * 22, -40, s * 17, -34], C);
    if (b > 0.14) {
      bolt(s * 41, -72, s * 32, 0, fl(t * 12) + s * 8);
      glow(s * 32, -33, 15, C, b * 0.46, 48);
    }
  });
  if (peak(2 * k) > 0.09) bolt(-22, -59, 22, -59, fl(t * 14));
  star(0, -53, 4, C);
}
