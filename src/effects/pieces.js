import { surface } from '../engine/surface.js';
import { particles } from './particles.js';
import { createLightPool } from '../engine/pool.js';
import { layout } from '../engine/layout.js';
const CELL = 512,
  WIDTH = layout.pieces.width,
  TAU = Math.PI * 2;
const { sin, cos, PI } = Math;

function pigment(c) {
  const canvas = surface(96, 96),
    a = canvas.getContext('2d');
  const fade = a.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [pos, alpha] of [
    [0, 'ff'],
    [0.11, 'da'],
    [0.34, '7b'],
    [0.66, '23'],
    [1, '00'],
  ])
    fade.addColorStop(pos, c + alpha);
  a.fillStyle = fade;
  a.fillRect(0, 0, 96, 96);
  return canvas;
}
// Both fixed glows are the first paint onto an empty layer. Compose them at
// the exact native sampling grid, retaining just one shared surface.
const native = layout.pieces.art / CELL,
  dx = Math.ceil(315 * native),
  dy = Math.ceil(453 * native);
function baseGlow() {
  const target = surface(dx * 2, dy + Math.ceil(162 * native));
  const g = target.getContext('2d');
  g.setTransform(native, 0, 0, native, dx, dy);
  for (const [colour, y, w, h, alpha] of [
    ['#090415', -147, 301, 309, 0.88],
    ['#090515', 4, 264, 71, 0.86],
  ]) {
    const c = pigment(colour);
    g.globalAlpha = alpha;
    g.drawImage(c, -w, y - h, 2 * w, 2 * h);
    c.width = 0;
  }
  return target;
}
const lights = /* @__PURE__ */ createLightPool((c) => (c === null ? baseGlow() : pigment(c)));
function glow(g, x, y, w, h, c, alpha) {
  if (alpha <= 0) return;
  const old = g.globalAlpha;
  g.globalAlpha *= Math.min(1, alpha);
  g.drawImage(lights.get(c), x - w, y - h, w * 2, h * 2);
  g.globalAlpha = old;
}
function star(g, x, y, s, c, alpha = 1) {
  if (alpha <= 0.015) return;
  glow(g, x, y, s * 2.7, s * 2.7, c, alpha * 0.9);
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  g.moveTo(0, -1.23);
  g.quadraticCurveTo(0.12, -0.14, 1, 0);
  g.quadraticCurveTo(0.12, 0.14, 0, 1.23);
  g.quadraticCurveTo(-0.12, 0.14, -1, 0);
  g.quadraticCurveTo(-0.12, -0.14, 0, -1.23);
  g.fillStyle = '#fffefa';
  g.fill();
  g.restore();
}
const fract = (x) => x - Math.floor(x);
const rand = (n) => fract(sin(n * 134.41 + 4.1) * 47531.4);
const pulse = (a) => 0.5 + 0.5 * cos(a);
function line(g, points, color, width, alpha) {
  const old = g.globalAlpha;
  g.globalAlpha *= alpha;
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.stroke();
  g.globalAlpha = old;
}
function comet(g, path, phase, color, r = 10, tail = 0.21, alpha = 1) {
  const u = fract(phase),
    a = alpha * Math.min(1, 7 * u, 7 * (1 - u));
  const [x, y] = path(u);
  let last = [x, y];
  const originalAlpha = g.globalAlpha;
  g.strokeStyle = color;
  let origin;
  for (let j = 1; j <= 9; j++) {
    const q = Math.max(0, u - (j * tail) / 9);
    const next = q === 0 ? (origin ??= path(0)) : path(q);
    g.globalAlpha = originalAlpha * (a * (10 - j) * 0.095);
    g.lineWidth = 1 + (r * (10 - j)) / 24;
    g.beginPath();
    g.moveTo(last[0], last[1]);
    g.lineTo(next[0], next[1]);
    g.stroke();
    last = next;
  }
  g.globalAlpha = originalAlpha;
  star(g, x, y, r, color, a);
}
function ground(g, p, t, front, active) {
  if (!front) {
    if (active.k === native && !lights.has('#090415')) {
      g.setTransform(1, 0, 0, 1, 0, active.y - dy);
      g.drawImage(lights.get(null), 0, 0);
      g.setTransform(active.k, 0, 0, active.k, active.x, active.y);
    } else {
      // Mixed zoom or heights share the original pair instead of retaining both forms.
      lights.drop(null);
      glow(g, 0, -147, 301, 309, '#090415', 0.88);
      glow(g, 0, 4, 264, 71, '#090515', 0.86);
    }
    glow(g, 0, -125, 253, 233, p.c, 0.26 + 0.1 * sin(t * 2.1));
    glow(g, 0, -2, 225, 47, p.c, 0.53 + 0.11 * sin(t * 3));
    return;
  }
  // The rear half stays behind the boots. Only the leading edge and its glints pass in front.
  for (let j = 0; j < 2; j++) {
    const u = fract(t * 0.36 + j * 0.5);
    const path = (q) => [161 * cos(q * PI), 3 + 40 * sin(q * PI)];
    comet(g, path, u, j ? p.metal : p.c, 12, 0.14, 0.95);
  }
  const a = pulse(t * 2.6);
  star(g, 0, p.index < 3 ? 40 : 38, 10 + 10 * a, p.c, 0.55 + 0.44 * a);
}
function dust(g, p, t, front, layer) {
  const count = front ? 9 : 26;
  const seeds = (layer.dust ??= particles(count, p.index * 10 + (front ? 1001 : 10), rand, 1));
  for (let i = 0, j = 0; i < count; i++, j += 6) {
    const seed = seeds[j];
    const u = fract(t * (0.14 + 0.26 * seeds[j + 1]) + seeds[j + 2]);
    const a = sin(PI * u);
    const side = i % 2 ? -1 : 1;
    const x = side * (78 + seeds[j + 3] * 156 + 18 * sin(6 * u + seed));
    const y = 20 - seeds[j + 4] * 72 - u * (front ? 114 : 353);
    const color = p.dustPalette ? p.dustPalette[side < 0 ? 0 : 1][y < -155 ? 0 : 1] : i % 3 ? p.c : p.metal;
    const s = 2.3 + seeds[j + 5] * 3.2;
    if (i % 5 === 1) star(g, x, y, s * 2.1, color, a * pulse(seed + u * 10));
    else {
      glow(g, x, y, s * 3, s * 3, color, a * 0.86);
      g.globalAlpha = a * 0.98;
      g.fillStyle = i % 3 === 0 ? '#fffde2' : p.light;
      g.fillRect(x - s / 2, y - s / 2, s, s * (p.dustStretch ?? 1));
      g.globalAlpha = 1;
    }
  }
}

export {
  PI,
  cos,
  sin,
  TAU,
  glow,
  line,
  comet,
  fract,
  star,
  rand,
  pulse,
  ground,
  dust,
  surface,
  CELL,
  WIDTH,
  lights,
};
