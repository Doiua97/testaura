const { sin, cos, PI, round: R, abs: A, floor: F } = Math, T = PI * 2;
const gold = "#ffc164", milk = "#ffefb0", ink = "#130f21", white = "#ffffff", shade = "#5d2c19", silver = "#c5e1ff";
const sat = (n) => Math.min(1, Math.max(0, n)), fr = (n) => n - F(n), rng = (n) => fr(sin(n * 138.973 + 22.17) * 47892.22), wave = (n) => 0.5 + 0.5 * cos(n);
export function createKit(g) {
  function box(x, y, c, w = 1, h = 1) {
    g.fillStyle = c;
    g.fillRect(R(x), R(y), w, h);
  }
  // Joining adjacent squares is exact only on the pixel grid with opaque
  // source-over ink. At fractional rotations preserve every coverage sample.
  let rotated = false, merge, left, top, width, height;
  function rotate(angle) {
    if (angle) rotated = true;
    g.rotate(angle);
  }
  function start(c, n) {
    g.fillStyle = c;
    width = 0;
    merge = !rotated && Number.isInteger(n) && n > 0 &&
      c.length === 7 && c[0] === "#" && g.globalAlpha === 1;
  }
  function flush() {
    if (width) g.fillRect(left, top, width, height);
  }
  function square(u, v, n) {
    if (width) {
      if (top === v && height === n && u <= left + width && u + n >= left) {
        const end = Math.max(left + width, u + n);
        left = Math.min(left, u);
        width = end - left;
        return;
      }
      if (left === u && width === n && v <= top + height && v + n >= top) {
        const end = Math.max(top + height, v + n);
        top = Math.min(top, v);
        height = end - top;
        return;
      }
      flush();
    }
    left = u;
    top = v;
    width = height = n;
  }
  function segment(x, y, X, Y, n) {
    const l = Math.ceil(Math.max(A(X - x), A(Y - y))) || 1;
    for (let i = 0; i <= l; i++) {
      const u = R(x + (X - x) * i / l), v = R(y + (Y - y) * i / l);
      if (merge) square(u, v, n);
      else g.fillRect(u, v, n, n);
    }
  }
  function line(x, y, X, Y, c, n = 1) {
    start(c, n);
    segment(x, y, X, Y, n);
    flush();
  }
  function path(c, a, n = 1) {
    start(c, n);
    for (let i = 2; i < a.length; i += 2) segment(a[i - 2], a[i - 1], a[i], a[i + 1], n);
    flush();
  }
  function star(x, y, c, r = 2) {
    box(x - r, y, c, 2 * r + 1);
    box(x, y - r, c, 1, r * 2 + 1);
    box(x, y, "#ffffff");
  }
  // Direct-mapped entries belong to this canvas and expire with its pose.
  // Non-integral animation samples bypass the cache without creating keys.
  const lights = [];
  function light(x, y, r, c) {
    let slot;
    if (Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(r)) {
      slot = (x * 3 + y * 5 + r) & 7;
      const hit = lights[slot];
      if (hit && hit.x === x && hit.y === y && hit.r === r && hit.c === c) return hit.q;
    }
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, c);
    q.addColorStop(1, c + "00");
    if (slot !== undefined) lights[slot] = { x, y, r, c, q };
    return q;
  }
  function halo(x, y, r, c, a = 0.55) {
    g.save();
    g.globalAlpha *= a;
    const q = light(x, y, r, c);
    box(x - r, y - r, q, r * 2, r * 2);
    g.restore();
  }
  function arc(x, y, w, h, ang, len, c, n = 1, tilt = 0) {
    const steps = Math.ceil(len * w * 1.35);
    if (steps <= 0) return;
    start(c, n);
    let px, py;
    for (let i = 0; i <= steps; i++) {
      const b = ang + len * i / steps, u = cos(b);
      const X = x + w * u, Y = y + h * sin(b) + w * tilt * u;
      if (i) segment(px, py, X, Y, n);
      px = X;
      py = Y;
    }
    flush();
  }
  function disc(x, y, w, h, c) {
    x = R(x);
    y = R(y);
    h = Math.max(0, R(h));
    g.fillStyle = c;
    let first = -h, span;
    for (let j = -h; j <= h; j++) {
      const i = R(w * Math.sqrt(1 - (j / (h + 0.35)) ** 2));
      if (rotated) g.fillRect(x - i, y + j, i * 2 + 1, 1);
      else if (i !== span) {
        if (j > first) g.fillRect(x - span, y + first, span * 2 + 1, j - first);
        span = i;
        first = j;
      }
    }
    if (!rotated) g.fillRect(x - span, y + first, span * 2 + 1, h - first + 1);
  }
  function poly(c, v) {
    let a = 100, b = -100;
    for (let j = 1; j < v.length; j += 2) {
      a = Math.min(a, v[j]);
      b = Math.max(b, v[j]);
    }
    g.fillStyle = c;
    // Most scanlines have exactly two intersections. Keep parity for concave shapes.
    for (let y = Math.ceil(a); y <= b; y++) {
      let left, right, crossings;
      for (let k = 0, j = v.length - 2; k < v.length; j = k, k += 2) {
        const y1 = v[j + 1], y2 = v[k + 1];
        if ((y1 > y) === (y2 > y)) continue;
        const x = R(v[j] + (v[k] - v[j]) * (y - y1) / (y2 - y1));
        if (left === undefined) left = x;
        else if (right === undefined) right = x;
        else (crossings ??= [left, right]).push(x);
      }
      if (right === undefined) continue;
      if (!crossings) g.fillRect(Math.min(left, right), y, A(right - left) + 1, 1);
      else {
        crossings.sort((l, r) => l - r);
        for (let j = 0; j < crossings.length; j += 2)
          g.fillRect(crossings[j], y, crossings[j + 1] - crossings[j] + 1, 1);
      }
    }
  }
  function at(x, y, fn, s = 1) {
    g.save();
    g.translate(R(x), R(y));
    if (s < 0) g.scale(-1, 1);
    const previous = rotated;
    try { fn(); } finally {
      rotated = previous;
      g.restore();
    }
  }
  function mirror(fn) {
    for (let s of [-1, 1]) at(0, 0, () => fn(s), s);
  }
  function alpha(a, fn) {
    g.save();
    g.globalAlpha *= sat(a);
    fn();
    g.restore();
  }
  // Decorations composed inside a body pass can still belong to the floor.
  function floor(z, fn) {
    if (z.floorOpacity < 1) alpha(z.floorOpacity, fn);
    else fn();
  }
  function stroke(p, c, d, n = 2) {
    path(d, p, n);
    path(c, p);
  }
  function glint(x, y, col, r = 3) {
    halo(x, y, r * 3, col, 0.54);
    star(x, y, col, r);
    box(x, y - r - 1, white);
    box(x, y + r + 1, white);
  }
  function beam(x, y, r, a, n, c, b) {
    line(x + r * cos(a), y + r * sin(a), x + n * cos(a), y + n * sin(a), c, b);
  }
  function dash(x, y, rx, ry, c, count, phase, part = 0.59) {
    for (let j = 0; j < count; j++) arc(x, y, rx, ry, phase + j * T / count, part * T / count, c);
  }
  function gem(x, y, w, h, a, b, c, d) {
    at(x, y, () => {
      poly(a, [0, -h, w, 0, 0, h, -w, 0]);
      poly(b, [-w, 0, 0, -h, 0, h]);
      poly(c, [0, -h, w, 0, 0, 1]);
      path(d, [-w, 0, 0, -h, w / 2, -h / 2]);
      box(-1, 0, d);
      box(0, h, c);
    });
  }
  function gleam(v, u, col) {
    let k = sat(u) * (v.length / 2 - 1), j = 2 * F(k);
    if (j + 3 < v.length) glint(v[j] + fr(k) * (v[j + 2] - v[j]), v[j + 1] + fr(k) * (v[j + 3] - v[j + 1]), col, 2);
  }
  function curl(x, y, r, a, c, n = 1, scale = 1) {
    const p = [];
    for (let j = 0; j <= 32; j++) {
      let rad = r * (1 - j / 35), arg = a + j * 0.236;
      p.push(x + rad * cos(arg), y + rad * sin(arg) * scale);
    }
    path(c, p, n);
  }
  function bolt(x, y, X, Y, f, b, c, h) {
    let v = [];
    for (let i = 0; i < 9; i++) {
      let p = i / 8, k = i === 0 || i === 8 ? 0 : 6;
      v.push(x + (X - x) * p + k * (rng(i + f) - 0.5), y + (Y - y) * p + k * (rng(i + 12 + f) - 0.5));
    }
    path(b, v, 3);
    path(c, v, 2);
    path(h, v);
    return v;
  }
  function blade(x, y, X, Y, w, a, b, c, d) {
    const p = X - x, q = Y - y, r = w / (Math.hypot(p, q) || 1), m = x + p * 0.41, n = y + q * 0.41;
    let u = m - q * r, v = n + p * r, l = m + q * r, k = n - p * r;
    poly(a, [x, y, u, v, X, Y, l, k]);
    poly(b, [x, y, u, v, X, Y]);
    poly(c, [l, k, X, Y, m, n]);
    line(m, n, X, Y, d);
    line(X, Y, l, k, c);
    line(x, y, l, k, b);
    line(x, y, u, v, c);
    line(X, Y, u, v, d);
  }
  function drift(z, num, col, h, y0 = 23, reach = 54) {
    let { t, dx, dy, m } = z;
    for (let j = 0; j < num; j++) {
      let p = fr(rng(j + 1) + t * (0.22 + 0.25 * rng(1 - j))), x = (j % 2 ? 1 : -1) * (11 + 21 * rng(j * 7) + 4 * sin(t * 3 + j)) - dx * p * 10, y = y0 - reach * p - dy * p * 6;
      alpha(Math.min(1, 6 * p) * Math.min(1, 5 * (1 - p)), () => {
        if (j % 6 === 1) halo(x, y, 4, col);
        if (wave(j + t * 4) > 0.92) star(x, y, h, 1);
        else box(x, y, j % 2 ? h : col);
      });
    }
  }
  function cloud(z, r = 31) {
    let { d, b, c, phase } = z;
    halo(0, -7, r, b, 0.48);
    halo(0, 16, r, c, 0.25);
    if (z.ground) disc(0, 22, 22, 6, d + "a0");
  }
  function plume(x, y, t, k, r, a, b, c, h, dx = 0) {
    halo(x, y, r * 0.9, c, 0.58);
    for (let j = r; j >= 0; j--) {
      let p = j / r, l = x + (sin(7 * p - 5 * t + k) * 3 - dx * 5) * p, w = (1 - p) * (2 + 2.2 * wave(6 * p - 3 * t + k));
      box(l - w, y - j, a, R(w * 2) + 1, 2);
      box(l - w * 0.83, y - j, b, R(w * 1.6) + 1);
      if (p < 0.74) box(l - w * 0.52, y - j, c, R(w * 1.1) + 1);
      if (p < 0.41) box(l - 0.7, y - j, h, 2);
    }
  }
  function ripple({v,p,t,c}){
    if (v <= .08) return;
    const r = 18 + 26 * sat(p/1.76);
    alpha(.64*v, () => dash(0,22,r,r*.32,c,8,t*.3,.47));
  }
  return { rotate, floor, ripple, g, box, line, path, star, halo, arc, disc, poly, at, mirror, alpha, stroke, glint, beam, dash, gem, gleam, curl, bolt, blade, drift, cloud, plume, sin, cos, PI, R, A, F, T, gold, milk, ink, white, shade, silver, sat, fr, rng, wave };
}
