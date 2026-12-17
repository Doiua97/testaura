import { print } from './atlas.js';
const { sin, cos, PI, round } = Math,
  tau = 2 * PI;
function ripple(g, r, colour, stretch) {
  g.strokeStyle = colour;
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(0, 0, r, r * stretch, 0, 0, tau);
  g.stroke();
}
export function floor(g, f, s) {
  const { trail, stages } = s.p.effects,
    a = s.atlas;
  const alpha = g.globalAlpha;
  if (trail) {
    for (let i = 0; i < s.size; i++) {
      const j = ((s.head - s.size + i + trail.count) % trail.count) * 3;
      const life = 1 - (s.time - s.marks[j + 2]) / trail.life;
      if (life <= 0) continue;
      const x = (s.marks[j] - s.x) / f.scale,
        y = (s.marks[j + 1] - s.y) / f.scale;
      g.globalAlpha = alpha * life * 0.65;
      print(g, a, a.glow, x, y, 0.9);
      g.globalAlpha = alpha * life;
      print(g, a, a.mark, x, y, 0.5 + 0.9 * life);
    }
  }
  if (stages && s.stage === 'stop') {
    g.globalAlpha = alpha * (1 - s.stop);
    ripple(g, 16 + 58 * s.stop, s.p.light, 0.38);
    g.globalAlpha *= 0.7;
    ripple(g, 12 + 50 * s.stop, s.p.c, 0.38);
  }
}
function streamers(g, s, t, alpha) {
  const { length } = s.p.effects.inertia;
  const u = Math.tanh(s.dx / 18),
    v = Math.tanh(s.dy / 18);
  for (let side = -1; side <= 1; side += 2) {
    let x = side * 8,
      y = -27;
    g.strokeStyle = side > 0 ? s.p.c : s.p.metal;
    g.fillStyle = s.p.light;
    for (let i = 1; i <= 12; i++) {
      const k = i / 12;
      const X = round(side * (8 + length * k * 0.66) - length * k * u + 4 * k * sin(4 * t - 5 * k + side));
      const Y = round(-27 + length * k * (0.62 - v * 0.75) + 4 * k * cos(4 * t - 6 * k + side));
      g.globalAlpha = alpha * (1 - 0.46 * k);
      if (i % 4 === 1) {
        g.lineWidth = 5 - 3 * k;
        g.beginPath();
        g.moveTo(x, y);
      }
      g.lineTo(X, Y);
      if (i % 4 === 0) g.stroke();
      g.fillRect(X, Y, 1, 1);
      x = X;
      y = Y;
    }
    print(g, s.atlas, s.atlas.star, x, y, 0.6);
  }
}
function pet(g, s, t, alpha) {
  const cfg = s.p.effects.companion,
    a = s.atlas,
    dir = cfg.side === 'left' ? -1 : 1;
  const land =
    s.stage === 'rest' ? Math.min(1, (s.time - s.lastMove - (s.p.effects.stages?.idleAfter ?? 4)) * 1.6) : 0;
  const x = dir * (cfg.distance + 4 * sin(2 * t)) * (1 - land) + dir * 13 * land - 0.48 * s.dx;
  const y = (-48 + 4 * sin(3 * t)) * (1 - land) - 36 * land - 0.38 * s.dy;
  g.save();
  g.translate(round(x), round(y));
  if (dir === 1) g.scale(-1, 1);
  g.globalAlpha = alpha * 0.65;
  print(g, a, a.glow, 0, 1, 1.3);
  g.globalAlpha = alpha;
  print(g, a, a.pet, 0, 0, 1.18);
  if (a.wings && land < 1) print(g, a, a.wings[1 + round(sin(t * 13))], -2, 0, 1 - land * 0.65);
  g.restore();
}
function orbit(g, s, near, alpha) {
  const { count, radius: base } = s.p.effects.orbit,
    a = s.atlas;
  const radius = base * (s.transformation >= 0 ? 1 + 0.32 * sin(PI * s.transformation) : 1);
  for (let j = 0; j < count; j++) {
    const angle = s.phase + (j * tau) / count,
      depth = sin(angle);
    if (depth > 0 !== near) continue;
    const x = radius * cos(angle),
      y = -17 + radius * 0.42 * depth + 0.26 * x;
    const scale = 1 + depth * 0.33;
    g.globalAlpha = alpha * 0.56;
    print(g, a, a.glow, x, y, scale * 0.85);
    g.globalAlpha = alpha * (0.84 + depth * 0.16);
    print(g, a, a.orb, x, y, scale);
  }
}
function crest(g, s, alpha) {
  const t = s.transformation,
    k = sin(PI * t),
    a = s.atlas;
  const grow = Math.min(1, 4 * t),
    y = -43 - grow * 21 - t * 5;
  g.globalAlpha = alpha * k * 0.8;
  print(g, a, a.glow, 0, y, 3.8);
  g.globalAlpha = alpha * Math.min(1, k * 1.7);
  print(g, a, a.crest, 0, y, 0.55 + 0.55 * grow + 0.09 * sin(4 * PI * t));
  for (let j = 0; j < 14; j++) {
    const angle = (j * tau) / 14 + t * 1.2,
      r = 28 + 37 * t;
    g.globalAlpha = alpha * k;
    print(g, a, a.star, cos(angle) * r, y + sin(angle) * r * 0.54, 0.34 + 0.42 * k);
  }
}
function stages(g, s, t, alpha) {
  const { stage } = s,
    a = s.atlas;
  if (stage === 'rest') {
    for (let j = -2; j <= 2; j++) {
      g.globalAlpha = alpha * (0.8 + 0.18 * sin(3 * t + j));
      print(g, a, a.star, j * 8, -62 + Math.abs(j) * 3 + sin(2 * t) * 2, j ? 0.57 : 1);
    }
  } else if (stage === 'stop') {
    for (let i = 0; i < 10; i++) {
      const angle = (i * tau) / 10,
        r = 14 + 26 * s.stop;
      g.globalAlpha = alpha * (1 - s.stop);
      print(g, a, a.star, cos(angle) * r, sin(angle) * r * 0.4 - s.stop * 34, 0.7);
    }
  } else {
    const move = stage === 'move';
    g.globalAlpha = alpha * (move ? 0.9 : 0.5 + sin(3 * t) * 0.18);
    for (let j = -1; j <= 1; j += 2)
      print(g, a, a.star, j * (move ? 23 : 18), -23 + sin(t * (move ? 9 : 3) + j) * 9, move ? 0.83 : 0.54);
  }
}
export function decoration(g, f, s, near) {
  const fx = s.p.effects,
    alpha = g.globalAlpha;
  if (!near) {
    if (fx.transform && s.transformation >= 0) crest(g, s, alpha);
    if (fx.inertia) streamers(g, s, f.t, alpha);
    if (fx.stages) stages(g, s, f.t, alpha);
    if (fx.companion) pet(g, s, f.t, alpha);
  }
  if (fx.orbit) orbit(g, s, near, alpha);
}
export function reaction(g, f, s, w, h) {
  const cfg = s.p.effects.atmosphere;
  const amount = s.energy * cfg.strength;
  if (amount > 0.015) {
    const star = cfg.shape === 'stars',
      time = s.time;
    g.globalAlpha = 0.76 * amount;
    g.strokeStyle = s.p.light;
    g.lineWidth = 1;
    if (!star) g.beginPath();
    for (let i = 0; i < 22; i++) {
      const x = (((0.618 * i + time * 0.025) % 1) * w - ((s.x * 0.78) % w) + w) % w;
      const y = (((0.385 * i + time * 0.06) % 1) * h - ((s.y * 0.78) % h) + h) % h;
      if (Math.abs(x - f.x) < 105 && Math.abs(y - f.y) < 88) continue;
      if (star) print(g, s.atlas, s.atlas.star, x, y, 0.42 + 0.23 * sin(i + time * 4));
      else {
        g.moveTo(x, y);
        g.lineTo(x - s.dx * 1.8 - 3, y - s.dy * 1.8 - 3);
      }
    }
    if (!star) g.stroke();
  }
  if (s.stage === 'stop') {
    g.translate(f.x, f.y);
    g.globalAlpha = cfg.strength * 0.5 * (1 - s.stop);
    ripple(g, 42 + 190 * s.stop, s.p.c, 0.65);
  }
}
