export const preset = {
  id: 'p15',
  name: 'Szept głębin',
  c: '#33ddc3',
  light: '#9effef',
  metal: '#9effef',
  alt: '#33ddc3',
  dark: '#3343ae',
  above: 65,
  below: 12,
  kind: 'pixel',
  order: 14,
};
import { sin, fract, rand } from '../../effects/math.js';
export function draw({ t, front, C, H, D, pt, orb, ring, glow, under, each }) {
  if (front) {
    for (let j = 0; j < 22; j++) {
      let f = fract(t * 0.32 + rand(j)),
        x = (j % 2 ? 1 : -1) * (17 + 20 * rand(j + 1)) + sin(t * 3 + j) * 3,
        y = -54 * f;
      ring(x, y, 1 + (j % 3), 1 + (j % 3), C, 1 - f);
      pt(x - 1, y - 1, H, 1 - f);
    }
    return;
  }
  orb(0, 0, 34, '#0e1448', 1, 10);
  under(33);
  each((s) => {
    for (let m = 0; m < 2; m++) {
      let pts = [];
      for (let j = 0; j < 35; j++) {
        let f = j / 34,
          ang = 4.8 * f + 3 * t + s + m * 3,
          x = s * (10 + f * (16 + 14 * m) + sin(ang) * 12 * f + 9 * m),
          y = -f * (49 - 16 * m + 9 * sin(t * 2 + m)) + sin(f * 8 + t) * f * 6;
        let r = 5.8 * (1 - f) + 0.5;
        pts.push([x, y, r]);
        orb(x, y, r + 1, D);
      }
      for (let [i, [x, y, r]] of pts.entries()) {
        orb(x, y, r, '#126975');
        orb(x + s * r * 0.47, y, r * 0.54, C, 0.88);
        if (i % 4 === 1) orb(x - s * r * 0.67, y, r * 0.34, H);
      }
      let [x, y] = pts.at(-1);
      glow(x, y, 10, C, 0.47);
    }
  });
}
