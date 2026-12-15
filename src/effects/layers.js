import { surface } from '../engine/surface.js';
import { particles } from './particles.js';
import { createLightPool } from '../engine/pool.js';
import { layout } from '../engine/layout.js';
const C = 512,
  W = layout.layers.width,
  TAU = Math.PI * 2,
  { sin, cos, PI } = Math;

const fract = (x) => x - Math.floor(x),
  rnd = (n) => fract(sin(n * 134.41 + 4.1) * 47531.4),
  pulse = (x) => 0.5 + 0.5 * cos(x);
const glows = /* @__PURE__ */ createLightPool((c) => {
  const img = surface(64, 64);
  const h = img.getContext('2d'),
    v = h.createRadialGradient(32, 32, 0, 32, 32, 32);
  v.addColorStop(0, c + 'df');
  v.addColorStop(0.24, c + '7a');
  v.addColorStop(0.65, c + '24');
  v.addColorStop(1, c + '00');
  h.fillStyle = v;
  h.fillRect(0, 0, 64, 64);
  return img;
});
function glow(g, x, y, w, h, c, a) {
  if (a <= 0 || w <= 0 || h <= 0) return;
  const img = glows.get(c);
  const old = g.globalAlpha;
  g.globalAlpha *= Math.min(1, a);
  g.drawImage(img, x - w, y - h, w * 2, h * 2);
  g.globalAlpha = old;
}
function star(g, x, y, r, c, a = 1) {
  if (r <= 0 || a <= 0.01) return;
  glow(g, x, y, r * 3, r * 3, c, a);
  g.save();
  g.globalAlpha *= a;
  g.fillStyle = '#fffef5';
  g.beginPath();
  g.moveTo(x, y - r * 1.35);
  g.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
  g.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r * 1.35);
  g.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
  g.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r * 1.35);
  g.fill();
  g.restore();
}
function line(g, points, c, w, a) {
  if (a <= 0) return;
  g.save();
  g.globalAlpha *= Math.min(1, a);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.stroke();
  g.restore();
}
function comet(g, path, phase, c, r = 9, len = 0.2) {
  const u = fract(phase),
    a = Math.min(1, u * 7, (1 - u) * 7);
  let last = path(u);
  const head = last,
    originalAlpha = g.globalAlpha;
  g.save();
  g.strokeStyle = c;
  let origin;
  for (let i = 1; i <= 9; i++) {
    const q = Math.max(0, u - (len * i) / 9);
    const next = q === 0 ? (origin ??= path(0)) : path(q);
    if (a > 0) {
      g.globalAlpha = originalAlpha * ((a * (10 - i)) / 12);
      g.lineWidth = 1.8 + (r * (10 - i)) / 15;
      g.beginPath();
      g.moveTo(last[0], last[1]);
      g.lineTo(next[0], next[1]);
      g.stroke();
    }
    last = next;
  }
  g.restore();
  star(g, head[0], head[1], r, c, a);
}
function dust(g, p, t, front, layer) {
  const count = front ? 7 : 22;
  const seeds = (layer.dust ??= particles(count, p.index * 53 + (front ? 923 : 1), rnd));
  const old = g.globalAlpha;
  g.save();
  g.fillStyle = p.light;
  for (let i = 0, j = 0; i < count; i++, j += 6) {
    const seed = seeds[j],
      u = fract(t * (0.14 + 0.24 * seeds[j + 1]) + seeds[j + 2]),
      a = sin(PI * u),
      s = i % 2 ? -1 : 1,
      x = s * (76 + seeds[j + 3] * 150 + 17 * sin(u * 8 + seed)),
      y = 28 - seeds[j + 4] * 47 - u * (front ? 94 : 315),
      r = 2 + seeds[j + 5] * 3,
      c = i % 3 ? p.c : p.metal;
    if (i % 5 === 0) star(g, x, y, r * 1.9, c, a * pulse(seed + u * 7));
    else {
      glow(g, x, y, r * 3, r * 3, c, a * 0.8);
      g.globalAlpha = a * 0.85;
      g.fillRect(x - r / 2, y - r / 2, r, r);
      g.globalAlpha = old;
    }
  }
  g.restore();
}
function arcs(g, p, t, front) {
  for (let i = 0; i < 2; i++)
    comet(
      g,
      (u) => [165 * cos(PI * u), 4 + (front ? 1 : -1) * 36 * sin(PI * u)],
      t * 0.35 + i * 0.5,
      i ? p.metal : p.c,
      8,
      0.18,
    );
  if (front) {
    const a = pulse(t * 2.9);
    star(g, 0, 44, 7 + 7 * a, p.c, 0.55 + 0.44 * a);
  }
}
function bolt(g, x, y, dx, dy, p, phase) {
  const a = Math.max(0, 1 - phase / 0.18);
  if (!a) return;
  const pts = [x, y];
  for (let j = 1; j <= 7; j++) {
    const u = j / 7;
    pts.push(x + dx * u + (j === 7 ? 0 : (rnd(j + Math.floor(phase * 10)) * 2 - 1) * 23), y + dy * u);
  }
  line(g, pts, p.c, 17, a * 0.35);
  line(g, pts, p.light, 4, a * 0.92);
}
export {
  rnd,
  PI,
  cos,
  sin,
  TAU,
  glow,
  line,
  comet,
  fract,
  star,
  pulse,
  bolt,
  arcs,
  dust,
  W,
  C,
  surface,
  glows,
};
