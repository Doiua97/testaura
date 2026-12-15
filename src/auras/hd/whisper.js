export const preset = {
  id: 'whisper',
  name: 'Szept Otchłani',
  c: '#b153ff',
  light: '#fdeaff',
  metal: '#dfb1ff',
  alt: '#943aff',
  kind: 'hd',
  order: 0,
  style: 'pieces',
  x: 258,
  y: 418,
  index: 0,
  pieces: [
    [32, 151, 72, 133, 7, 0.9, 1, 'M30 159 L84 159 99 225 90 283 30 283Z'],
    [74, 54, 90, 153, 9, 1.3, 0, 'M72 52H164L156 104 144 153 126 210 95 202 74 144Z'],
    [148, 164, 45, 79, 10, 1.65, 2],
    [317, 168, 41, 70, 8, 1.3, 4],
    [369, 108, 87, 180, 8, 1.2, 3, 'M390 110L455 138 453 196 420 288 385 288 369 192Z'],
    [440, 196, 45, 81, 10, 1.52, 5, 'M461 196L485 203V277H443L440 258Z'],
  ],
  skyline: 'M0 238L90 236L175 228L258 261L325 304L380 295L430 287L482 274L512 295',
};
import { PI, cos, sin, TAU, glow, line, comet, star } from '../../effects/pieces.js';
export function draw(g, p, t, front) {
  if (front) return;
  const cx = 5,
    cy = -322;
  glow(g, cx, cy, 134, 134, p.c, 0.38 + 0.16 * sin(t * 2.2));
  for (let j = 0; j < 3; j++) {
    const pts = [];
    for (let k = 0; k <= 18; k++) {
      const a = t * 1.25 + (j * TAU) / 3 + 0.087 * k;
      const r = 46 + 6 * sin(3 * a - t * 4) + 3 * sin(7 * a + j + t * 3.1) + k * 0.82;
      pts.push(cx + cos(a) * r, cy + sin(a) * r);
    }
    line(g, pts, '#aa26ff', 9, 0.46);
    line(g, pts, '#ffbaff', 2.6, 0.89);
    star(g, pts[0], pts[1], 11, '#e16eff');
  }
  for (const s of [-1, 1]) {
    const path = (u) => [s * (103 + 68 * sin(u * PI * 1.37)), -36 - u * 285 + 21 * sin(u * PI * 2)];
    comet(g, path, 0.45 * t + (s > 0 ? 0.5 : 0), p.c, 11, 0.17);
  }
}
