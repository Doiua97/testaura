import { PI, sin, cos, sqrt, round, max, min, abs, TAU, white, fract, rand, sat, peak, mix } from './math.js';
// Templates live only as long as their layer. Animated coordinates never grow the caches.
export function createBrush(g, p, front) {
  let t,
    placed = 0;
  const gradients = new Map(),
    rings = new Map(),
    ellipses = new Map();
  const rows = [];
  let colour, alpha;
  function ink(col, a) {
    if (alpha !== a) {
      g.globalAlpha = sat(a);
      alpha = a;
    }
    if (colour !== col) {
      g.fillStyle = col;
      colour = col;
    }
  }

  const { c: C, light: H, dark: D } = p;
  const pt = (x, y, col = H, a = 1, s = 1) => {
    if (a <= 0 || s <= 0) return;
    ink(col, a);
    g.fillRect(round(x), round(y), round(s), round(s));
  };
  function rect(x, y, r, h, col = C, a = 1) {
    ink(col, a);
    g.fillRect(round(x), round(y), round(r), round(h));
  }
  function line(x, y, X, Y, col = H, a = 1, s = 1) {
    if (a <= 0) return;
    let n = max(1, Math.ceil(max(abs(X - x), abs(Y - y))));
    ink(col, a);
    stroke(x, y, X, Y, s, n);
  }
  function stroke(x, y, X, Y, s, n) {
    // Thick opaque axis runs can overlap. Translucent pixels retain all their original passes.
    const solid = s > 1 && Number.isInteger(s) && alpha >= 1 && colour?.length === 7 && colour[0] === '#';
    if (placed || (s !== 1 && !solid) || n < 2) {
      for (let i = 0; i <= n; i++) g.fillRect(round(mix(x, X, i / n)), round(mix(y, Y, i / n)), s, s);
      return;
    }
    // Merge adjacent pixels only. Repeated translucent points must still be painted twice.
    let left = round(x),
      top = round(y),
      w = s,
      h = s;
    for (let i = 1; i <= n; i++) {
      const u = round(mix(x, X, i / n)),
        v = round(mix(y, Y, i / n));
      if (h === s && v === top && (u === left - 1 || u === left + w - s + 1)) {
        left = min(left, u);
        w++;
      } else if (w === s && u === left && (v === top - 1 || v === top + h - s + 1)) {
        top = min(top, v);
        h++;
      } else {
        g.fillRect(left, top, w, h);
        left = u;
        top = v;
        w = h = s;
      }
    }
    g.fillRect(left, top, w, h);
  }
  function path(l, col = H, a = 1, s = 1) {
    if (a <= 0) return;
    ink(col, a);
    for (let i = 2; i < l.length; i += 2) {
      const x = l[i - 2],
        y = l[i - 1],
        X = l[i],
        Y = l[i + 1];
      stroke(x, y, X, Y, s, max(1, Math.ceil(max(abs(X - x), abs(Y - y)))));
    }
  }
  function poly(points, col, a = 1) {
    if (a <= 0) return;
    ink(col, a);
    let first = Infinity;
    for (let i = 1; i < points.length; i += 2) first = min(first, points[i]);
    first = Math.ceil(first);
    // Visit only the scanlines crossed by each edge. Exclude its high endpoint.
    // Slot zero counts sorted intersections. Reuse the short rows without reallocating.
    let count = 0;
    for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
      const x1 = points[j],
        x2 = points[i],
        y1 = points[j + 1],
        y2 = points[i + 1];
      const end = Math.ceil(max(y1, y2));
      count = max(count, end - first);
      for (let y = Math.ceil(min(y1, y2)); y < end; y++) {
        const row = (rows[y - first] ??= [0]);
        const x = mix(x1, x2, (y - y1) / (y2 - y1));
        let n = ++row[0];
        while (n > 1 && row[n - 1] > x) {
          row[n] = row[n - 1];
          n--;
        }
        row[n] = x;
      }
    }
    let left,
      width,
      height = 0;
    for (let j = 0; j < count; j++) {
      const row = rows[j],
        y = j + first;
      if (row?.[0] === 2 && !placed) {
        const x = round(row[1]),
          w = round(row[2]) - x + 1;
        if (left === x && width === w) height++;
        else {
          if (height) g.fillRect(left, y - height, width, height);
          left = x;
          width = w;
          height = 1;
        }
      } else {
        if (height) {
          g.fillRect(left, y - height, width, height);
          height = 0;
        }
        if (!row) continue;
        for (let i = 1; i < row[0]; i += 2) {
          const x = round(row[i]);
          g.fillRect(x, y, round(row[i + 1]) - x + 1, 1);
        }
      }
      row[0] = 0;
    }
    if (height) g.fillRect(left, first + count - height, width, height);
  }
  function orb(x, y, r, col = H, a = 1, ry = r) {
    if (a <= 0 || r <= 0 || ry <= 0) return;
    ink(col, a);
    ry = max(1, round(ry));
    // Many animated orbs translate without changing their fractional radii.
    const key =
      r < 128 && ry < 128 ? (Number.isInteger(r) ? r * 128 + ry : ry === max(1, round(r)) ? -r : 0) : 0;
    let widths = key && ellipses.get(key);
    if (key && !widths && ellipses.size < 160) {
      widths = new Uint8Array(ry + 1);
      for (let j = 0; j <= ry; j++) widths[j] = round(r * sqrt(max(0, 1 - (j * j) / (ry * ry))));
      ellipses.set(key, widths);
    }
    const cx = round(x);
    for (let j = -ry; j <= ry; ) {
      const b = widths ? widths[abs(j)] : round(r * sqrt(max(0, 1 - (j * j) / (ry * ry))));
      const top = round(y + j);
      let h = 1;
      if (widths && !placed)
        while (j + h <= ry && widths[abs(j + h)] === b && round(y + j + h) === top + h) h++;
      g.fillRect(cx - b, top, 2 * b + 1, h);
      j += h;
    }
  }
  function ring(x, y, r, ry, col = C, a = 1, start = 0, len = TAU, tilt = 0) {
    if (a <= 0 || r <= 0) return;
    const key =
      !placed &&
      !start &&
      len === TAU &&
      !tilt &&
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      Number.isInteger(r)
        ? [x, y, r, ry].join('/')
        : null;
    const template = key && rings.get(key);
    if (template) {
      ink(col, a);
      for (let i = 0; i < template.length; i += 4)
        g.fillRect(template[i], template[i + 1], template[i + 2], template[i + 3]);
      return;
    }
    const dots = key && rings.size < 12 ? [] : null;
    const N = Math.ceil(max(r, ry) * abs(len) * 1.25);
    const ct = cos(tilt),
      st = sin(tilt);
    ink(col, a);
    let xx,
      yy,
      left,
      top,
      w = 0,
      h = 0;
    for (let j = 0; j <= N; j++) {
      let v = start + (len * j) / N,
        u = cos(v) * r,
        k = sin(v) * ry,
        X = round(x + ct * u - st * k),
        Y = round(y + st * u + ct * k);
      if (X !== xx || Y !== yy) {
        if (!placed && h === 1 && Y === top && (X === left - 1 || X === left + w)) {
          left = min(X, left);
          w++;
        } else if (!placed && w === 1 && X === left && (Y === top - 1 || Y === top + h)) {
          top = min(Y, top);
          h++;
        } else {
          if (w) {
            g.fillRect(left, top, w, h);
            dots?.push(left, top, w, h);
          }
          left = X;
          top = Y;
          w = h = 1;
        }
      }
      xx = X;
      yy = Y;
    }
    if (w) {
      g.fillRect(left, top, w, h);
      dots?.push(left, top, w, h);
    }
    if (dots) rings.set(key, new Int16Array(dots));
  }
  function glow(x, y, r, col = C, a = 0.5, ry = r) {
    if (a <= 0 || r <= 0 || ry <= 0) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.translate(x, y);
    g.scale(1, ry / r);
    const key = Number.isInteger(r * 10) ? col + '/' + r : null;
    let gr = key && gradients.get(key);
    if (!gr) {
      gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
      gr.addColorStop(0, col);
      gr.addColorStop(0.38, col + '75');
      gr.addColorStop(1, col + '00');
      if (key && gradients.size < 24) gradients.set(key, gr);
    }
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
    placed++;
    try {
      fn();
    } finally {
      placed--;
      colour = alpha = undefined;
      g.restore();
    }
  }
  function bolt(x, y, X, Y, seed) {
    let arr = [x, y];
    for (let j = 1; j < 8; j++)
      arr.push(mix(x, X, j / 8) + rand(j + seed) * 7 - 3, mix(y, Y, j / 8) + rand(j * 2 + seed) * 9 - 4);
    arr.push(X, Y);
    path(arr, C, 0.5, 2);
    path(arr, white, 0.94);
  }
  const tools = {
    g,
    t: 0,
    front,
    C,
    H,
    D,
    k: 0,
    b: 0,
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
  return (time) => {
    colour = alpha = undefined;
    tools.t = t = time;
    tools.k = (TAU * t) / 4;
    tools.b = peak(tools.k - 1.6);
    return tools;
  };
}
