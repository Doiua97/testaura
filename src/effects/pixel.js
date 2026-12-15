import { PI, sin, cos, sqrt, round, max, min, abs, TAU, white, fract, rand, sat, peak, mix } from './math.js';
export function brush(g, p, t, front) {
  const { c: C, light: H, dark: D } = p;
  const pt = (x, y, col = H, a = 1, s = 1) => {
    if (a <= 0 || s <= 0) return;
    g.globalAlpha = sat(a);
    g.fillStyle = col;
    g.fillRect(round(x), round(y), round(s), round(s));
  };
  function rect(x, y, r, h, col = C, a = 1) {
    g.globalAlpha = sat(a);
    g.fillStyle = col;
    g.fillRect(round(x), round(y), round(r), round(h));
  }
  function line(x, y, X, Y, col = H, a = 1, s = 1) {
    if (a <= 0) return;
    let n = max(1, Math.ceil(max(abs(X - x), abs(Y - y))));
    g.globalAlpha = sat(a);
    g.fillStyle = col;
    for (let i = 0; i <= n; i++) g.fillRect(round(mix(x, X, i / n)), round(mix(y, Y, i / n)), s, s);
  }
  function path(l, col = H, a = 1, s = 1) {
    for (let i = 2; i < l.length; i += 2) line(l[i - 2], l[i - 1], l[i], l[i + 1], col, a, s);
  }
  function poly(points, col, a = 1) {
    if (a <= 0) return;
    let ya = 999,
      yb = -999;
    for (let i = 1; i < points.length; i += 2) {
      ya = min(ya, points[i]);
      yb = max(yb, points[i]);
    }
    const xx = [];
    g.globalAlpha = sat(a);
    g.fillStyle = col;
    for (let y = Math.ceil(ya); y <= yb; y++) {
      xx.length = 0;
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const x1 = points[j],
          x2 = points[i],
          y1 = points[j + 1],
          y2 = points[i + 1];
        if (y1 > y != y2 > y) xx.push(mix(x1, x2, (y - y1) / (y2 - y1)));
      }
      if (xx.length > 2) xx.sort((a, b) => a - b);
      else if (xx[0] > xx[1]) {
        const first = xx[0];
        xx[0] = xx[1];
        xx[1] = first;
      }
      for (let n = 0; n < xx.length; n += 2)
        g.fillRect(round(xx[n]), y, round(xx[n + 1]) - round(xx[n]) + 1, 1);
    }
  }
  function orb(x, y, r, col = H, a = 1, ry = r) {
    if (a <= 0 || r <= 0 || ry <= 0) return;
    g.globalAlpha = sat(a);
    g.fillStyle = col;
    ry = max(1, round(ry));
    for (let j = -ry; j <= ry; j++) {
      const b = round(r * sqrt(max(0, 1 - (j * j) / (ry * ry))));
      g.fillRect(round(x) - b, round(y + j), 2 * b + 1, 1);
    }
  }
  function ring(x, y, r, ry, col = C, a = 1, start = 0, len = TAU, tilt = 0) {
    if (a <= 0 || r <= 0) return;
    const N = Math.ceil(max(r, ry) * abs(len) * 1.25);
    const ct = cos(tilt),
      st = sin(tilt);
    g.globalAlpha = sat(a);
    g.fillStyle = col;
    let xx, yy;
    for (let j = 0; j <= N; j++) {
      let v = start + (len * j) / N,
        u = cos(v) * r,
        k = sin(v) * ry,
        X = round(x + ct * u - st * k),
        Y = round(y + st * u + ct * k);
      if (X !== xx || Y !== yy) g.fillRect(X, Y, 1, 1);
      xx = X;
      yy = Y;
    }
  }
  function glow(x, y, r, col = C, a = 0.5, ry = r) {
    if (a <= 0 || r <= 0 || ry <= 0) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.translate(x, y);
    g.scale(1, ry / r);
    let gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, col);
    gr.addColorStop(0.38, col + '75');
    gr.addColorStop(1, col + '00');
    g.fillStyle = gr;
    g.globalAlpha = sat(a);
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }
  function star(x, y, r = 3, col = H, a = 1) {
    if (a <= 0) return;
    glow(x, y, r * 2.7, col, a * 0.55);
    line(x - r + 1, y, x + r - 1, y, col, a * 0.72);
    line(x, y - r, x, y + r, col, a * 0.78);
    pt(x, y, white, a);
  }
  function dust(n, col = H, r = 34, height = 62, dir = -1) {
    for (let i = 0; i < n; i++) {
      let f = fract(rand(i + 6) + t * (0.19 + rand(i + 8) * 0.21)),
        x = (rand(i) - 0.5) * 2 * r + 4 * sin(5 * f + i),
        y = dir < 0 ? -height * f : -height * (1 - f),
        a = sin(f * PI) * (0.6 + 0.4 * sin(i + t * 6));
      if (i % 8 === 1) star(x, y, 2, col, a);
      else pt(x, y, col, a, i % 5 ? 1 : 2);
    }
  }
  function under(r = 23, col = C) {
    glow(0, 0, r * 1.5, col, 0.35, r * 0.45);
    ring(0, 0, r, r * 0.3, col, 0.72);
    for (let i = 0; i < 3; i++) ring(0, 0, r + 3, r * 0.3 + 1, H, 0.85, t * 1.5 + (i * TAU) / 3, 1);
  }
  function splash(x, y, f, col = H, rad = 23) {
    ring(x, y, f * rad, f * rad * 0.28, col, 1 - f);
    for (let i = 0; i < 12; i++) {
      const u = (rand(i) - 0.5) * rad * 2;
      pt(x + u * f, y - (9 + rand(i + 10) * 60) * f * (1 - f), col, 1 - f);
    }
  }
  function each(side) {
    for (const s of [-1, 1]) side(s);
  }
  function place(x, y, angle, fn, sx = 1, sy = 1) {
    g.save();
    g.translate(round(x), round(y));
    g.rotate(angle);
    g.scale(sx, sy);
    fn();
    g.restore();
  }
  function bolt(x, y, X, Y, seed) {
    let arr = [x, y];
    for (let j = 1; j < 8; j++)
      arr.push(mix(x, X, j / 8) + rand(j + seed) * 7 - 3, mix(y, Y, j / 8) + rand(j * 2 + seed) * 9 - 4);
    arr.push(X, Y);
    path(arr, C, 0.5, 2);
    path(arr, white, 0.94);
  }
  const k = (TAU * t) / 4,
    b = peak(k - 1.6);
  return {
    g,
    t,
    front,
    C,
    H,
    D,
    k,
    b,
    pt,
    rect,
    line,
    path,
    poly,
    orb,
    ring,
    glow,
    star,
    dust,
    under,
    splash,
    each,
    place,
    bolt,
  };
}
