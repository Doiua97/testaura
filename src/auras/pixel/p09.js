export const preset = {
  id: 'p09',
  name: 'Ćma księżycowa',
  c: '#81e4b7',
  light: '#fff7ac',
  metal: '#fff7ac',
  alt: '#81e4b7',
  dark: '#287577',
  kind: 'pixel',
  mount: { profile: true },
  order: 8,
};

export const scenery = {
  ground: 'moon', motif: 'moth', count: 2,
  tint: '#092f40', accent: '#b5a3f2', motion: 'fly',
};

import { white, ink, pulse } from '../../effects/math.js';
export function draw({
  t,
  front,
  profile,
  C,
  H,
  D,
  b,
  pt,
  line,
  path,
  poly,
  orb,
  ring,
  glow,
  star,
  dust,
  each,
  place,
}) {
  if (front) {
    dust(21, H, 40, 56);
    return;
  }
  const open = 0.59 + 0.41 * pulse(4 * t) + 0.06 * b;
  each((s) => {
    place(
      profile ? 3 : 0,
      profile && s < 0 ? -29 : -24,
      0,
      () => {
        glow(29, 0, 31, C, 0.26);
        const outline = [
          4, 4, 13, -13, 28, -24, 44, -27, 42, -16, 38, -8, 32, -2, 27, 1, 34, 8, 33, 16, 27, 21, 24, 17, 28,
          30, 23, 36, 22, 25, 15, 17, 10, 9, 4, 4,
        ];
        poly(outline, ink);
        path(outline, H);
        poly([8, 3, 17, -12, 30, -21, 42, -25, 37, -12, 28, -3], D);
        poly([10, 4, 27, -1, 32, 8, 31, 15, 27, 19, 17, 14], D);
        for (let [x, y] of [
          [22, -17],
          [33, -21],
          [40, -18],
          [34, -8],
          [31, 6],
          [24, 14],
        ])
          line(7, 4, x, y, C, 0.84);
        for (let i = 0; i < 5; i++) {
          orb(19 + i * 5, -14 - i * 2 - (i === 0 ? 0 : 1), 1, H);
          pt(31 - i, 6 + i * 2, H);
        }
        for (let [x, y, r] of [
          [28, -11, 5],
          [22, 9, 4],
        ]) {
          orb(x, y, r, ink);
          ring(x, y, r, r, C);
          orb(x, y, 2, H);
          pt(x + 1, y - 1, white);
          glow(x, y, r * 2, H, 0.25 + 0.6 * b);
        }
        path([27, 18, 26, 27, 23, 33], C);
        star(23, 34, 2, H);
      },
      (profile ? (s < 0 ? 0.68 : 1) : s) * open,
      1,
    );
    path([s * 4, -41, s * 10, -50, s * 17, -54, s * 18, -52], C);
    pt(s * 17, -53, H, 1, 2);
  });
  {
    orb(0, -56, 7, H);
    orb(3, -58, 6, '#233243');
    glow(-3, -54, 13, H, 0.24);
  }
}
