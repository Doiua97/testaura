export const preset = {
  id: 'p01',
  name: 'Dziewięć ogonów',
  c: '#ff7230',
  light: '#ffef96',
  metal: '#ffef96',
  alt: '#ff7230',
  dark: '#a4233c',
  kind: 'pixel',
  baseScale: 85,
  mount: { ground: 24, profile: true, back: { pivot: 14, height: 0.125, side: 0.1, nearOnly: true } },
  order: 0,
};

export const scenery = {
  ground: 'sun', motif: 'flame', count: 9,
  tint: '#400e29', accent: '#ffae35', motion: 'rise',
};

import { PI, sin, cos, pow, white, fract } from '../../effects/math.js';
const tail = Array.from({ length: 26 }, (_, j) => {
  const f = j / 25;
  return { f, width: 0.6 + 5.1 * pow(sin(f * PI), 0.9) };
});
// Ease the lowest ribbons upward without a hard stop during their swing.
function lowAngle(angle) {
  const excess = Math.abs(angle) - 1.26;
  return excess > 0 ? Math.sign(angle) * (1.26 + excess / (1 + 3 * excess)) : angle;
}

function bendSamples(data, t) {
  for (let i = -4; i <= 4; i++) {
    const k = (i + 4) * 27;
    data[k] = 0.09 * sin(2 * t + i);
    for (let j = 0; j <= 25; j++) data[k + 1 + j] = 0.104 * sin(tail[j].f * 6 + 2.7 * t + i);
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
  b,
  scratch,
  motion,
  path,
  poly,
  glow,
  star,
  dust,
  under,
  splash,
}) {
  if (front) {
    dust(23, H, 40, 67);
    splash(0, 0, fract((t - 0.97) / 4), H, 53);
    return;
  }
  under(preset.mount.ground);
  const outline = scratch(1, 104),
    core = scratch(2, 104),
    edge = scratch(3, 52),
    tip = scratch(4, 32);
  const p = outline.subarray(0, 52),
    q = outline.subarray(52),
    l = core.subarray(0, 52);
  const shine = l.subarray(40),
    outer = p.subarray(36),
    inner = q.subarray(0, 16);
  const bends = motion(243, bendSamples);
  for (let i = -4; i <= 4; i++) {
    const outerPair = Math.abs(i) >= 3;
    const a = i * (0.373 + 0.036 * b) + 0.064 * sin(3 * t + i),
      r = 43 + 4 * cos(i * 2 + t * 3) + 8 * b;
    const first = (i + 4) * 27,
      sway = bends[first];
    const low = outerPair && (profile || backLayer);
    const fan = profile ? 0.81 + i * 0.16 + 0.025 * sin(t * 3 + i) : a;
    for (let j = 0; j <= 25; j++) {
      const { f, width } = tail[j];
      const angle = fan + bends[first + 1 + j] + sway * f;
      const u = low ? lowAngle(angle) : angle,
        s = sin(u),
        c = cos(u),
        x = s * r * f,
        y = -preset.mount.back.pivot - c * r * f - 10 * f * f,
        sz = width * (1 + 0.11 * b);
      const k = j * 2;
      p[k] = x + c * sz;
      p[k + 1] = y + s * sz;
      core[102 - k] = q[50 - k] = x - c * sz;
      core[103 - k] = q[51 - k] = y - s * sz;
      l[k] = x;
      l[k + 1] = y;
      edge[k] = x - c * sz * 0.62;
      edge[k + 1] = y - s * sz * 0.62;
    }
    glow(l[38], l[39], 15, C, 0.37);
    poly(outline, D);
    path(p, C, 0.95);
    path(q, '#ff9941', 0.84);
    poly(core, C);
    path(edge, H, 0.85);
    tip.set(outer);
    tip.set(inner, 16);
    poly(tip, H);
    path(shine, white);
    if (i % 2 === 0) star(l[50], l[51] - 2, 2 + b * 2, H, 0.63 + 0.35 * cos(i + t * 4));
  }
}
