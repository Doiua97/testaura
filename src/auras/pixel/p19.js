export const preset = {
  id: 'p19',
  name: 'Skarabeusz słońca',
  c: '#f6b741',
  light: '#fff3be',
  metal: '#fff3be',
  alt: '#f6b741',
  dark: '#995124',
  kind: 'pixel',
  mount: { ground: 21, profile: true, back: { pivot: 22, height: 22 / 48, side: 0.1, overhead: true } },
  order: 18,
};

export const scenery = {
  ground: 'scarab', motif: 'wing', count: 2,
  tint: '#452036', accent: '#39efd2', motion: 'solar',
};

import { PI, sin, cos, gold, pulse, peak } from '../../effects/math.js';
function hingeSamples(data, t) {
  const open = 0.5 + 0.5 * pulse(t * 2.7);
  for (let j = 0; j < 9; j++) {
    const a = (-0.86 + (1.6 * j) / 8) * open + 0.5 * (1 - open);
    data[5 * j] = (48 - j * 0.6) * (open * 0.21 + 0.79);
    data[5 * j + 1] = sin(a);
    data[5 * j + 2] = cos(a);
    data[5 * j + 3] = sin(a - 0.25);
    data[5 * j + 4] = cos(a - 0.25);
  }
}
export function draw({
  t,
  front,
  profile,
  backLayer,
  C,
  H,
  D,
  k,
  line,
  path,
  poly,
  scratch,
  motion,
  orb,
  ring,
  glow,
  star,
  dust,
  under,
  each,
}) {
  if (front) {
    dust(14, H, 37, 48);
    return;
  }
  const Y = -57 - 3 * cos(t * 2.7);
  const mounted = profile || backLayer === 'near';
  if (!mounted) {
    glow(0, Y, 20, C, 0.47);
    orb(0, Y, 7, D);
    orb(0, Y, 6, C);
    orb(0, Y, 4, H);
    ring(0, Y, 9, 9, C);
    for (let i = 0; i < 12; i++) {
      let a = (i * PI) / 6 + t * 0.36;
      line(10 * cos(a), Y + 10 * sin(a), 13 * cos(a), Y + 13 * sin(a), gold);
    }
  }
  const root = -preset.mount.back.pivot;
  const p = backLayer === 'far' ? null : mounted ? scratch('fan', 14) : scratch('blade', 10);
  const hinges = p ? motion(45, hingeSamples) : null;
  each((s) => {
    if (p) {
      const axis = profile ? 1 : s,
        fold = profile && s < 0;
      const tip = mounted ? 4 : 2;
      p[0] = p[p.length - 2] = mounted ? 0 : axis * 9;
      p[1] = p[p.length - 1] = mounted ? root : -31;
      for (let j = 8; j >= 0; j--) {
        const index = 5 * j + (fold ? 3 : 1),
          r = hinges[5 * j] * (fold ? 0.76 : 1),
          u = hinges[index],
          v = hinges[index + 1],
          x = axis * (7 + r * v),
          y = mounted ? root - 10 + r * u * 0.9 : -28 + r * u;
        if (mounted) {
          // Leave the spine horizontally before unfolding past the shoulders.
          const joint = root + 4 * u;
          p[2] = p[10] = axis * 11;
          p[3] = joint + 1;
          p[11] = joint - 1;
        }
        p[tip] = x - axis * 3 * u;
        p[tip + 1] = y + v * 3;
        p[tip + 2] = x + axis * 4 * v;
        p[tip + 3] = y + u * 4;
        p[tip + 4] = x + axis * 3 * u;
        p[tip + 5] = y - v * 3;
        poly(p, j % 2 ? '#05a3ab' : '#0f6175');
        path(p, j % 2 ? C : H, 0.97);
        line(x - axis * 5 * v, y - 5 * u, x, y, H);
        star(x, y, 3, H, peak(2 * k - j * 0.75));
      }
    }
    if (mounted) return;
    path([s * 4, -38, s * 10, -46, s * 9, -52], C, 1, 2);
    orb(s * 8, -42, 5, D, 1, 8);
    orb(s * 8, -42, 4, '#147b81', 1, 7);
    ring(s * 8, -42, 5, 8, H, 0.87);
  });
  if (backLayer === 'near') {
    orb(0, root, 3, D);
    orb(0, root, 2, C);
    orb(0, root, 1, '#0f6175');
  }
  under(preset.mount.ground);
}
