import { watchTools } from '../engine/surface.js';
import { createGeometry } from './geometry.js';
import { PI, sin, cos, sqrt, round, max, min, abs, TAU, white, fract, rand, sat, peak, mix } from './math.js';
// Gradients are local to the layer. Coordinate tables are shared by its renderer.
export function createBrush(g, p, front, geometry = createGeometry(), floorOpacity = 1) {
  let t,
    placed = 0;
  const gradients = new Map();
  let lastCol,
    lastR,
    lastGr,
    angle = 0,
    ct = 1,
    st = 0;
  const { rings, scratch } = geometry;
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
    if (placed || (s !== 1 && !solid)) {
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
    // Opaque polylines can share the endpoint of adjacent segments.
    // Fractional transforms and translucent paths need their original coverage.
    if (
      !placed &&
      l.length >= 6 &&
      a >= 1 &&
      Number.isInteger(s) &&
      s >= 1 &&
      col?.length === 7 &&
      col[0] === '#'
    ) {
      opaquePath(g, l, s);
      return;
    }
    if (!placed && s === 1 && l.length >= 6) return thinPath(g, l);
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
    const widths = geometry.widths(r, ry);
    const cx = round(x);
    for (let j = -ry; j <= ry;) {
      const b = widths ? widths[abs(j)] : round(r * sqrt(max(0, 1 - (j * j) / (ry * ry))));
      const top = round(y + j);
      let h = 1;
      if (widths && !placed)
        while (j + h <= ry && widths[abs(j + h)] === b && round(y + j + h) === top + h) h++;
      g.fillRect(cx - b, top, 2 * b + 1, h);
      j += h;
    }
  }
  // Merge only connected spans of opaque circles in untransformed pixel space.
  // Emit the old span on a gap so no empty pixel is filled between shapes.
  function orbs(points, col, padding = 0) {
    if (placed || !/^#[0-9a-f]{6}$/i.test(col)) {
      for (let j = 0; j < points.length; j += 3) orb(points[j], points[j + 1], points[j + 2] + padding, col);
      return;
    }
    const left = scratch('left', 256),
      right = scratch('right', 256);
    left.fill(Infinity);
    let lo = 256,
      hi = -1;
    ink(col, 1);
    for (let i = 0; i < points.length; i += 3) {
      const x = round(points[i]),
        y = points[i + 1],
        r = points[i + 2] + padding;
      if (r <= 0) continue;
      const ry = max(1, round(r)),
        w = geometry.widths(r, ry);
      for (let j = -ry; j <= ry; j++) {
        const d = w ? w[abs(j)] : round(r * sqrt(max(0, 1 - (j * j) / (ry * ry))));
        const row = round(y + j) + 128,
          a = x - d,
          b = x + d;
        if (row < 0 || row >= 256) {
          g.fillRect(a, row - 128, b - a + 1, 1);
          continue;
        }
        lo = min(lo, row);
        hi = max(hi, row);
        if (left[row] === Infinity) {
          left[row] = a;
          right[row] = b;
        } else if (a <= right[row] + 1 && b >= left[row] - 1) {
          left[row] = min(left[row], a);
          right[row] = max(right[row], b);
        } else {
          g.fillRect(left[row], row - 128, right[row] - left[row] + 1, 1);
          left[row] = a;
          right[row] = b;
        }
      }
    }
    for (let i = lo; i <= hi; i++) {
      if (left[i] === Infinity) continue;
      let end = i;
      while (end < hi && left[end + 1] === left[i] && right[end + 1] === right[i]) end++;
      g.fillRect(left[i], i - 128, right[i] - left[i] + 1, end - i + 1);
      i = end;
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
    const dots = key && geometry.canStoreRing() ? [] : null;
    const N = Math.ceil(max(r, ry) * abs(len) * 1.25);
    const unit = geometry.arc(N, start, len);
    if (angle !== tilt) {
      angle = tilt;
      ct = cos(tilt);
      st = sin(tilt);
    }
    ink(col, a);
    rasterArc(g, placed, unit, dots, x, y, r, ry, N, start, len, tilt, ct, st);
    if (dots) geometry.keepRing(key, dots);
  }
  function glow(x, y, r, col = C, a = 0.5, ry = r) {
    if (a <= 0 || r <= 0 || ry <= 0) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.translate(x, y);
    if (ry !== r) g.scale(1, ry / r);
    // Tolerance only controls admission. The key and the painted radius stay exact.
    const key = abs(r * 10 - round(r * 10)) < 1e-10 ? col + '/' + r : null;
    let gr = key ? gradients.get(key) : lastCol === col && lastR === r ? lastGr : null;
    if (!gr) {
      gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
      gr.addColorStop(0, col);
      gr.addColorStop(0.38, col + '75');
      gr.addColorStop(1, col + '00');
      if (!key) {
        lastCol = col;
        lastR = r;
        lastGr = gr;
      } else if (gradients.size < 24) gradients.set(key, gr);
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
    ring(x, y, f * rad, f * rad * 0.28, col, (1 - f) * floorOpacity);
    for (let i = 0; i < 12; i++) {
      const u = (rand(i) - 0.5) * rad * 2;
      pt(x + u * f, y - (9 + rand(i + 10) * 60) * f * (1 - f), col, (1 - f) * floorOpacity);
    }
  }
  function each(side) {
    for (const s of [-1, 1]) side(s);
  }
  function place(x, y, angle, fn, sx = 1, sy = 1) {
    g.save();
    g.translate(round(x), round(y));
    if (angle) g.rotate(angle);
    if (sx !== 1 || sy !== 1) g.scale(sx, sy);
    const distorted = angle || abs(sx) !== 1 || abs(sy) !== 1;
    if (distorted) placed++;
    try {
      fn();
    } finally {
      if (distorted) placed--;
      colour = alpha = undefined;
      g.restore();
    }
  }
  function bolt(x, y, X, Y, seed) {
    const arr = scratch('bolt', 18);
    arr[0] = x;
    arr[1] = y;
    for (let j = 1; j < 8; j++) {
      arr[j * 2] = mix(x, X, j / 8) + rand(j + seed) * 7 - 3;
      arr[j * 2 + 1] = mix(y, Y, j / 8) + rand(j * 2 + seed) * 9 - 4;
    }
    arr[16] = X;
    arr[17] = Y;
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
    orbs,
    scratch,
    motion: (size, build) => geometry.motion(t, size, build),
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
  watchTools(tools);
  return (time) => {
    colour = alpha = undefined;
    tools.t = t = time;
    tools.k = (TAU * t) / 4;
    tools.b = peak(tools.k - 1.6);
    return tools;
  };
}

// Keep the hot loops independent from each layer's state.
function opaquePath(g, l, s) {
  let u = round(l[0]),
    v = round(l[1]),
    left = u,
    top = v,
    w = s,
    h = s;
  for (let j = 2; j < l.length; j += 2) {
    const x = l[j - 2],
      y = l[j - 1],
      X = l[j],
      Y = l[j + 1],
      n = max(1, Math.ceil(max(abs(X - x), abs(Y - y))));
    // mix(x,X,1) and X may round to opposite sides of a half pixel.
    const first = round(x) === u && round(y) === v ? 1 : 0;
    for (let i = first; i <= n; i++) {
      u = round(mix(x, X, i / n));
      v = round(mix(y, Y, i / n));
      if (h === s && v === top && u >= left - s && u <= left + w) {
        w = max(left + w, u + s) - min(left, u);
        left = min(left, u);
      } else if (w === s && u === left && v >= top - s && v <= top + h) {
        h = max(top + h, v + s) - min(top, v);
        top = min(top, v);
      } else {
        g.fillRect(left, top, w, h);
        left = u;
        top = v;
        w = h = s;
      }
    }
  }
  g.fillRect(left, top, w, h);
}
function rasterArc(g, placed, unit, dots, x, y, r, ry, N, start, len, tilt, ct, st) {
  let xx,
    yy,
    left,
    top,
    w = 0,
    h = 0;
  // Rotate a unit vector for moving arcs. Re-anchor every 32 points and
  // use the direct formula at rounding boundaries or outside the design grid.
  const rotate =
    !unit &&
    N >= 12 &&
    N <= 1024 &&
    abs(start) < 4096 &&
    abs(len) <= TAU &&
    max(r, ry) < 512 &&
    max(abs(x), abs(y)) < 4096;
  const dc = rotate ? cos(len / N) : 0,
    ds = rotate ? sin(len / N) : 0;
  let vx = 0,
    vy = 0;
  for (let j = 0; j <= N; j++) {
    let u, k;
    if (unit) {
      u = unit[j * 2] * r;
      k = unit[j * 2 + 1] * ry;
    } else if (rotate && j & 31) {
      const old = vx;
      vx = old * dc - vy * ds;
      vy = vy * dc + old * ds;
      u = vx * r;
      k = vy * ry;
    } else {
      const v = start + (len * j) / N;
      vx = cos(v);
      vy = sin(v);
      u = vx * r;
      k = vy * ry;
    }
    const ax = tilt ? x + ct * u - st * k : x + u,
      ay = tilt ? y + st * u + ct * k : y + k;
    let X = round(ax),
      Y = round(ay);
    if (rotate && (abs(ax - X) > 0.4999999 || abs(ay - Y) > 0.4999999)) {
      const v = start + (len * j) / N;
      u = cos(v) * r;
      k = sin(v) * ry;
      X = round(x + ct * u - st * k);
      Y = round(y + st * u + ct * k);
    }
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
}
// Keep two runs for adjacent translucent edges. A repeated pixel is a separate
// pass even when it also occurs in the other run. Both use the same ink.
function thinPath(g, l) {
  let x1 = 0,
    y1 = 0,
    w1 = 0,
    h1 = 0,
    x2 = 0,
    y2 = 0,
    w2 = 0,
    h2 = 0;
  for (let j = 2; j < l.length; j += 2) {
    const x = l[j - 2],
      y = l[j - 1],
      X = l[j],
      Y = l[j + 1];
    const n = max(1, Math.ceil(max(abs(X - x), abs(Y - y))));
    for (let i = 0; i <= n; i++) {
      const u = round(mix(x, X, i / n)),
        v = round(mix(y, Y, i / n));
      if (h1 === 1 && v === y1 && (u === x1 - 1 || u === x1 + w1)) {
        x1 = min(x1, u);
        w1++;
      } else if (w1 === 1 && u === x1 && (v === y1 - 1 || v === y1 + h1)) {
        y1 = min(y1, v);
        h1++;
      } else if (h2 === 1 && v === y2 && (u === x2 - 1 || u === x2 + w2)) {
        x2 = min(x2, u);
        w2++;
      } else if (w2 === 1 && u === x2 && (v === y2 - 1 || v === y2 + h2)) {
        y2 = min(y2, v);
        h2++;
      } else {
        if (w2) g.fillRect(x2, y2, w2, h2);
        x2 = x1;
        y2 = y1;
        w2 = w1;
        h2 = h1;
        x1 = u;
        y1 = v;
        w1 = h1 = 1;
      }
    }
  }
  if (w2) g.fillRect(x2, y2, w2, h2);
  if (w1) g.fillRect(x1, y1, w1, h1);
}
