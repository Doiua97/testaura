import { themes } from './themes.js';
import { symbol } from './symbols.js';
import { surface } from '../../engine/surface.js';
const { cos, sin, PI, round } = Math,
  tau = 2 * PI;
const W = 144,
  H = 72,
  X = 72,
  Y = 40;
const point = (r, t) => [r * cos(t * tau), 0.39 * r * sin(t * tau)];
// Stationary engraving in isometric projection. Built once per active preset.
function engrave(g, p) {
  const [ink, b, type, , , n] = themes[p.id],
    a = p.c,
    l = p.light;
  function stroke(c, thick, pts, closed = false) {
    g.beginPath();
    for (const [x, y] of pts) g.lineTo(round(x) + 0.5, round(y) + 0.5);
    if (closed) g.closePath();
    g.strokeStyle = c;
    g.lineWidth = thick;
    g.stroke();
  }
  function polygon(c, ...pts) {
    g.beginPath();
    for (const [x, y] of pts) g.lineTo(round(x), round(y));
    g.closePath();
    g.fillStyle = c;
    g.fill();
  }
  function ring(r, c, s = 0, e = 1, t = 1) {
    g.beginPath();
    g.ellipse(0, 0, r, r * 0.39, 0, s * tau, e * tau);
    g.strokeStyle = c;
    g.lineWidth = t;
    g.stroke();
  }
  function each(m, draw) {
    for (let i = 0; i < m; i++) draw(i / m - 0.25, i);
  }
  function star(m, r, u, c, offset = 0) {
    const pts = [];
    each(m, (q) => pts.push(point(r, q + offset), point(u, q + offset + 0.5 / m)));
    stroke(c, 1, pts, true);
  }
  function spoke(q, r, R, c, u = 0.02) {
    polygon(c, point(r, q), point((R + r) * 0.5, q - u), point(R, q), point((R + r) * 0.5, q + u));
    stroke(l, 1, [point(r, q), point(R, q)]);
  }
  g.save();
  g.translate(X, Y);
  g.lineJoin = 'round';
  g.save();
  g.scale(1, 0.4);
  const light = g.createRadialGradient(0, 0, 9, 0, 0, 68);
  light.addColorStop(0, ink + '68');
  light.addColorStop(0.52, ink + 'bd');
  light.addColorStop(0.72, a + '62');
  light.addColorStop(1, a + '00');
  g.fillStyle = light;
  g.fillRect(-70, -70, 140, 140);
  g.restore();
  ring(26, ink + 'd0', 0, 1, 4);
  ring(25, a);
  ring(28, l + 'ad');
  switch (type) {
    case 'sun':
      each(9, (q) => {
        polygon(p.dark, point(29, q), point(49, q - 0.055), point(61, q), point(49, q + 0.055));
        spoke(q, 30, 57, b, 0.038);
        ring(47, l, q - 0.037, q + 0.037);
      });
      break;
    case 'pool':
    case 'tide':
    case 'wake':
      each(type === 'pool' ? 2 : 3, (q, i) => {
        for (let k = 0; k < 4; k++) {
          let pts = [];
          for (let j = 0; j <= 32; j++) {
            const z = j / 32,
              r = 31 + k * 4 + 10 * z + 3 * sin(z * 12 + k);
            pts.push(point(r, q + z * (type === 'pool' ? 0.42 : 0.29)));
          }
          stroke(k === 2 ? l : k === 1 ? b : a, k === 0 ? 2 : 1, pts);
        }
      });
      if (type === 'wake') each(4, (q) => spoke(q, 15, 64, l, 0.015));
      if (type === 'tide') each(12, (q) => ring(59, a, q, q + 0.035, 2));
      break;
    case 'storm':
    case 'crater':
    case 'mirror':
    case 'forge':
      each(type === 'storm' ? 6 : type === 'mirror' ? 8 : 12, (q, i) => {
        const bent = type === 'mirror' ? 0 : 0.05;
        const pts = [
          point(22, q),
          point(41, q + bent),
          point(37, q - bent / 2),
          point(57 + (i % 2) * 6, q + bent),
        ];
        if (type === 'mirror') polygon(i % 2 ? a + 'ac' : b + '92', pts[0], point(43, q - 0.064), pts[3]);
        if (type === 'forge') ring(50, p.dark, q, q + 0.072, 7);
        stroke(a, 3, pts);
        stroke(l, 1, pts);
        ring(52, b, q + 0.016, q + 0.065, 2);
      });
      if (type === 'crater') ring(40, l);
      break;
    case 'fold':
    case 'seal':
    case 'deck':
      each(type === 'seal' ? 2 : 3, (q, i) => star(4, 57 - i * 5, 40 - i * 3, i % 2 ? b : l, i / 8));
      each(n, (q) => {
        spoke(q, 26, 47, a, 0.045);
        ring(58, a, q - 0.03, q + 0.03, 2);
      });
      if (type === 'seal')
        each(8, (q) => {
          for (let i = 0; i < 3; i++) ring(39 + i * 5, ink, q - 0.027, q + 0.027, 2);
        });
      break;
    case 'void':
    case 'moon':
      for (let i = 0; i < 4; i++) {
        g.save();
        g.rotate((i - 1.5) * 0.12);
        ring(56 - i * 5, i % 2 ? b : a, 0.06 + i * 0.25, 0.44 + i * 0.25, i % 2 ? 2 : 1);
        g.restore();
      }
      if (type === 'moon')
        each(2, (q) => {
          ring(49, l, q, q + 0.27, 3);
          ring(54, b, q, q + 0.25);
        });
      break;
    case 'compass':
    case 'scarab':
      ring(47, b);
      ring(51, a);
      each(48, (q, i) => stroke(l, 1, [point(51, q), point(i % 4 ? 54 : 58, q)]));
      each(8, (q, i) => spoke(q, 13, i % 2 ? 39 : 62, i % 2 ? a : b, 0.045));
      if (type === 'scarab')
        each(2, (q) => {
          for (let k = 0; k < 5; k++) ring(34 + k * 4, b, q + 0.17, q + 0.33, 2);
        });
      break;
    case 'grove':
    case 'rose':
    case 'festival':
      each(type === 'grove' ? 7 : 12, (q, i) => {
        const r = type === 'rose' ? 58 : 49 + (i % 2) * 6;
        g.beginPath();
        g.moveTo(...point(22, q));
        g.quadraticCurveTo(...point(48, q - 0.11), ...point(r, q));
        g.quadraticCurveTo(...point(48, q + 0.11), ...point(22, q));
        g.fillStyle = i % 2 ? a + '83' : b + '70';
        g.fill();
        g.strokeStyle = i % 2 ? l : a;
        g.lineWidth = 1;
        g.stroke();
      });
      if (type === 'festival') ring(58, b, 0, 1, 2);
      break;
    case 'chord':
    case 'gate':
      star(n === 5 ? 5 : 8, 60, 31, l);
      star(10, 44, 38, b);
      each(5, (q) => ring(53, a, q, q + 0.14, 2));
      if (type === 'gate') each(2, (q) => spoke(q + 0.25, 19, 64, b, 0.035));
      break;
  }
  g.restore();
}
export function floorLayer(p) {
  const plate = surface(W, H + 28),
    g = plate.getContext('2d');
  engrave(g, p);
  const [, accent, , icon] = themes[p.id];
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(14 + 28 * i, H + 14);
    symbol(g, icon, p, accent, i);
    g.restore();
  }
  g.translate(102, H + 14);
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, 13);
  glow.addColorStop(0, p.light);
  glow.addColorStop(0.32, p.c + 'ba');
  glow.addColorStop(1, p.c + '00');
  g.fillStyle = glow;
  g.fillRect(-13, -13, 26, 26);
  return { g: surface(W, H).getContext('2d'), plate, tick: -1 };
}
export function animateFloor({ p }, layer, t) {
  const { g, plate } = layer,
    [, , , icon, mode, n] = themes[p.id];
  g.clearRect(0, 0, W, H);
  g.imageSmoothingEnabled = false;
  g.globalAlpha = 0.88 + 0.08 * sin(t * PI);
  g.drawImage(plate, 0, 0, W, H, 0, 0, W, H);
  const fixed = mode === 'solar' || mode === 'dream' || mode === 'strike' || mode === 'spark';
  for (let i = 0; i < n; i++) {
    const q = i / n,
      phase = t * PI + q * tau,
      cy = sin(phase),
      r = 48 + 3 * cy;
    const angle = tau * (q + (fixed ? 0.02 * cy : t / (mode === 'shoal' ? 6 : 12)));
    const x = X + round(r * cos(angle)),
      y = Y + round(r * 0.39 * sin(angle));
    const size = n >= 7 ? 12 : n >= 4 ? 14 : 18;
    g.globalAlpha = 0.55 + 0.19 * cy;
    g.drawImage(plate, 88, H, 28, 28, x - 11, y - 13, 22, 22);
    g.globalAlpha = 0.94;
    const frame = round(1 + sin(phase * 2)),
      u = round(y - size / 2 - 3 - 2 * cy);
    if (mode === 'shoal' && sin(angle) < 0) {
      g.save();
      g.translate(x, 0);
      g.scale(-1, 1);
      g.drawImage(plate, frame * 28, H, 28, 28, -size / 2, u, size, size);
      g.restore();
    } else g.drawImage(plate, frame * 28, H, 28, 28, x - size / 2, u, size, size);
  }
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4 - t * 0.66,
      s = (t * 0.52 + i * 0.381) % 1;
    g.globalAlpha = 0.9 * sin(s * PI);
    g.fillStyle = i % 2 ? p.light : p.c;
    g.fillRect(X + round((35 + (i % 4) * 8) * cos(a)), Y + round(20 * sin(a) - 9 * s), i % 3 ? 1 : 2, 2);
  }
  g.globalAlpha = 1;
}
