import { particleSeed } from './particles.js';
import { createMantle } from './mantle.js';
import { createRaster } from './raster.js';
import { surface } from '../../engine/surface.js';
// Shared pixel primitives for the contour motifs and the floor. All coordinates
// are local to the two small transparent layers. No capture of the game canvas.
export function createArt(recipes) {
  let g, colour, alpha, body, floorPixels, scratch, raster;
  let mantle, stampLayer, preview;
  let usedFloor = false;
  function releaseFloor() {
    if (scratch) scratch.canvas.width = 0;
    scratch = floorPixels = null;
    usedFloor = false;
  }
  function startFloor() {
    usedFloor = true;
    floorPixels ??= createRaster(312, 214, 156, 148);
    scratch ??= surface(312, 214).getContext('2d');
    raster = floorPixels;
    raster.begin();
  }
  function endFloor() {
    raster.commit(scratch);
    raster = null;
    g.globalAlpha = alpha = 1;
    g.drawImage(scratch.canvas, -156, -148);
  }
  const { sin, cos, hypot, round, floor, abs, max, min, pow, PI } = Math,
    tau = 2 * PI;
  const frac = (x) => x - floor(x),
    rnd = particleSeed,
    wave = (x) => sin(tau * x),
    glow = (x) => 0.5 + 0.5 * wave(x);
  function px(x, y, c, a = 1, w = 1, h = 1) {
    if (a <= 0) return;
    if (raster) return raster.rect(x, y, c, a, w, h);
    if (colour !== c) {
      colour = c;
      g.fillStyle = c;
    }
    if (alpha !== a) {
      alpha = a;
      g.globalAlpha = min(1, a);
    }
    g.fillRect(round(x), round(y), w, h);
  }
  function ray(x, y, X, Y, c, a = 1, r = 0) {
    if (!r && a === 1 && (round(x) === round(X) || round(y) === round(Y))) {
      return px(min(x, X), min(y, Y), c, a, abs(round(X) - round(x)) + 1, abs(round(Y) - round(y)) + 1);
    }
    let n = max(1, Math.ceil(max(abs(X - x), abs(Y - y))));
    if (a >= 1 && !r && raster) return raster.line(x, y, X, Y, n, c);
    if (a >= 1 && !r) {
      let left = round(x),
        row = round(y),
        right = left;
      for (let i = 1; i <= n; i++) {
        let u = round(x + ((X - x) * i) / n),
          v = round(y + ((Y - y) * i) / n);
        if (v !== row) {
          px(min(left, right), row, c, 1, 1 + abs(right - left));
          left = u;
          row = v;
        }
        right = u;
      }
      px(min(left, right), row, c, 1, 1 + abs(right - left));
      return;
    }
    if (
      !r &&
      !raster &&
      (x === X || y === Y) &&
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      Number.isInteger(X) &&
      Number.isInteger(Y) &&
      (x !== X || y !== Y)
    ) {
      return px(min(x, X), min(y, Y), c, a, abs(X - x) + 1, abs(Y - y) + 1);
    }
    for (let i = 0; i <= n; i++)
      px(x + ((X - x) * i) / n - r, y + ((Y - y) * i) / n - r, c, a, 2 * r + 1, 2 * r + 1);
  }
  function star(x, y, c, n = 2, a = 1) {
    for (let i = 1; i <= n; i++)
      for (let k of [-i, i]) {
        px(x + k, y, c, a * (1.15 - i * 0.18));
        px(x, y + k, c, a * (1.15 - i * 0.18));
      }
    px(x, y, '#fffdf5', a);
  }
  function stamp(x, y, rows, pal, a = 1) {
    x -= floor(rows[0].length / 2);
    y -= floor(rows.length / 2);
    rows.forEach((s, j) => {
      for (let i = 0; i < s.length; i++) if (s[i] != '.') px(x + i, y + j, pal[+s[i]], a);
    });
  }
  const limit = (n) => min(1, max(0, n)),
    ease = (n) => limit(n) ** 2 * (3 - 2 * limit(n));
  const discs = Array.from({ length: 12 }, (_, r) =>
    Array.from({ length: r + 1 }, (_, j) => floor(Math.sqrt((r + 0.32) ** 2 - j * j))),
  );
  function dot(x, y, r, c, a = 1) {
    const spans = discs[r];
    for (let j = -r; j <= r; j++) {
      let k = spans ? spans[abs(j)] : floor(Math.sqrt((r + 0.32) ** 2 - j * j));
      px(x - k, y + j, c, a, k * 2 + 1);
    }
  }
  function linePath(path, c, a = 1, r = 0) {
    for (let j = 1; j < path.length; j++) ray(...path[j - 1], ...path[j], c, a, r);
  }
  function bend(p, offset = 0) {
    let q = p * tau,
      s = sin(q),
      c = cos(q);
    return [63 + s * (18.8 - 2.6 * c * c + offset + 1.6 * wave(p * 4)), 74 - c * (26.8 + offset)];
  }
  function dragon(t) {
    let f = t - 0.055 * wave(t) + 0.009;
    const jade = ['#052e34', '#016458', '#08be86', '#abffe2', '#fffbd6', '#ffb332'];
    mantle.band(jade, (u, x, y, n) => 2.5 + 0.6 * wave(11 * u + 3 * t) + n * 0.7);
    let track = (z) => bend(z, 2.15 * wave(5 * z - 2 * t) + 2.1);
    let [ex, ey] = track(f + 0.076 + 0.025 * wave(t + 0.12));
    dot(ex, ey, 5, '#ffb225', 0.28);
    dot(ex, ey, 3, '#7c3023');
    dot(ex, ey, 2, '#ffae00');
    dot(ex, ey - 1, 1, '#fff6b8');
    if (glow(t + 0.62) > 0.78) star(ex, ey, '#fff099', 5);
    let pts = [];
    for (let i = 0; i < 111; i++) {
      let z = f - i * 0.0056,
        [x, y] = track(z),
        r = 3.05 * (1 - (i / 111) ** 1.85),
        l = hypot(x - 63, y - 74),
        dx = (x - 63) / l,
        dy = (y - 74) / l;
      pts.push({ x, y, r, dx, dy });
      if (i % 5 === 0) {
        let a = x + dx * (r + 3) + dy * 2,
          b = y + dy * (r + 3) - dx * 2;
        ray(x, y, a, b, '#094746', 1, 1);
        ray(x, y, a, b, '#ffb736');
        px(a, b, '#fff89d');
      }
    }
    for (let layer = 0; layer <= 2; layer++)
      for (let { x, y, r, dx, dy } of pts) {
        let k = round(r) + 1 - layer;
        if (k >= 0) dot(x + dx * layer * 0.6, y + dy * layer * 0.6, k, [jade[0], '#ffda78', jade[1]][layer]);
      }
    pts.forEach(({ x, y, r, dx, dy }, i) => {
      let shine = abs(i - 135 * frac(t - 0.62)) < 6;
      if (i % 4 === 0 && r > 1)
        linePath(
          [
            [x - dx, y - dy],
            [x - dy * 1.5, y + dx * 1.5],
            [x + dx * r, y + dy * r],
          ],
          shine ? '#fffbd3' : '#00e098',
        );
      if (i % 4 === 0) px(x + dx * r, y + dy * r, shine ? '#ffffff' : '#94ffca');
    });
    let { x, y } = pts[0],
      [a, b] = track(f + 0.018),
      q = Math.atan2(b - y, a - x),
      cs = cos(q),
      sn = sin(q);
    const xy = (u, v) => [x + cs * u - sn * v, y + sn * u + cs * v];
    for (let s of [-1, 1]) {
      let horn = [xy(0, s * 3), xy(-5, s * 6), xy(-11, s * 5)];
      linePath(horn, '#854623', 1, 1);
      linePath(horn, '#ffec92');
      ray(...xy(-5, s * 6), ...xy(-6, s * 8), '#ffdf55');
      let w = [];
      for (let i = 0; i < 12; i++) w.push(xy(6 - i, s * (2 + 6 * wave(i * 0.045) + wave(t * 3 + i * 0.09))));
      linePath(w, '#774426');
      linePath(
        w.map(([x, y]) => [x, y - 1]),
        '#ffef88',
      );
    }
    for (let [u, r, col] of [
      [0, 5, 0],
      [0, 4, 2],
      [5, 3, 0],
      [5, 2, 3],
    ])
      dot(...xy(u, 0), r, jade[col]);
    for (let s of [-1, 1]) {
      ray(...xy(-1, s * 4), ...xy(2, s * 2), jade[0], 1, 1);
      ray(...xy(-2, s * 4), ...xy(2, s * 2), '#ffcc39');
      dot(...xy(1, s * 3), 1, '#ff401e');
      px(...xy(1, s * 3), '#ffffc0');
      px(...xy(6, s), jade[0]);
    }
    px(...xy(-2, 0), '#fff5b4', 1, 2, 2);
  }
  function gaze(t) {
    const plum = ['#160b28', '#36104e', '#8d2ba0', '#f97dff'];
    mantle.band(plum, (u, x, y, n) => 4.7 + 1.1 * wave(9 * u + 3 * t) + n, 0.62);
    let shut = pow(glow(t * 2 - 0.25), 15);
    for (let s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        let path = [],
          p = wave(2 * t + j * 0.28 + s * 0.09);
        for (let i = 0; i <= 36; i++) {
          let u = i / 36,
            ang = (1.15 + 0.24 * p) * PI * 2 * u,
            r = 9 * (1 - u) + 1;
          let x = 63 + s * ((j === 0 ? 18 : 22) + r * sin(ang) + p * 3 * u - 7 * (1 - u) ** 3);
          let y = [54, 73, 91][j] + r * cos(ang) + 2 * p + 4 * u * (j - 1);
          path.push([x, y]);
        }
        for (let pass = 0; pass < 3; pass++)
          path.forEach(([x, y], i) => {
            let w = round(3.2 - i * 0.084) - pass;
            if (w >= 0) dot(x, y, w, pass === 0 ? plum[0] : pass === 1 ? '#681372' : '#cd2f89');
          });
        path.forEach(([x, y], i) => {
          if (i % 5 === 2 && i < 28) px(x - s, y + 1, '#ff91c0', 1, 2, 1);
        });
      }
      let m = round(2.5 * max(shut, glow(2 * t + s * 0.2) ** 4));
      let x = 63 + s * 19,
        y = 70 + 2 * s;
      dot(x, y, 4, '#200927');
      if (m > 0) {
        px(x - 3, y - m, '#f95885', 1, 7, 2 * m + 1);
        px(x - 2, y - m, '#ffde68', 1, 5, 2 * m + 1);
        px(x, y - m, '#220b30', 1, 1, m * 2 + 1);
        px(x + 1, y - 1, '#ffffff');
      }
    }
    let cy = 44 + round(wave(2 * t)),
      iris = round(wave(t + 0.12) * 4);
    for (let i = -10; i <= 10; i += 5) {
      let y = cy - 6 + abs(i) * 0.27;
      ray(63 + i, y + 1, 63 + i * 1.35, y - 4, '#250d33', 1, 1);
      px(63 + i * 1.35, y - 4, '#e42b82');
    }
    for (let i = -13; i <= 13; i++) {
      let h = round((1 - (abs(i) / 13) ** 1.55) * (5.7 - 5.7 * shut));
      for (let j = -h - 2; j <= h + 2; j++) {
        let d = hypot(i - iris, j);
        let c =
          abs(j) > h + 1
            ? '#160a25'
            : abs(j) > h
              ? '#992076'
              : h < 1
                ? '#fe47ab'
                : d > 5
                  ? '#ff8baf'
                  : d > 4
                    ? '#a50b59'
                    : abs(i - iris) < 1.17 && abs(j) <= 3
                      ? '#1a0923'
                      : d > 2.65
                        ? '#fe4a18'
                        : '#ffce36';
        px(63 + i, cy + j, c);
      }
    }
    if (shut < 0.54) px(61 + iris, cy - 2, '#fffee0', 1, 2, 2);
  }
  function shard(x, y, X, Y, w) {
    let d = hypot(x - X, y - Y);
    if (d < 2) return;
    let dx = (Y - y) / d,
      dy = (x - X) / d,
      ax = x * 0.57 + X * 0.43,
      ay = y * 0.57 + Y * 0.43;
    for (let j = -w; j <= w; j++) {
      let a = ax + j * dx,
        b = ay + j * dy;
      let col = j === -w || j === w ? '#1c478e' : j < 0 ? '#62e3ff' : j === 0 ? '#f8ffff' : '#4076e9';
      ray(x, y, a, b, col);
      ray(a, b, X, Y, col);
    }
    ray(ax, ay, X, Y, '#ffffff');
    px(X, Y, '#bfffff');
  }
  function frost(t) {
    mantle.band(
      ['#16378e', '#4484dd', '#50ebff', '#ffffff'],
      (u, x, y, n) => 2.3 + n + 1.45 * glow(7 * u - 2 * t),
    );
    let f = frac(t + 0.47),
      thaw = ease((f - 0.65) * 6);
    for (let s of [-1, 1]) {
      let spikes = [
        [8, 95, 9, -7, 2],
        [13, 86, 10, -7, 3],
        [16, 79, 11, -8, 3],
        [16, 73, 13, -13, 4],
        [14, 68, 7, -16, 3],
        [10, 61, 6, -11, 2],
        [7, 53, 6, -13, 3],
        [4, 51, 2, -11, 2],
        [0, 49, 0, -15, 3],
      ];
      spikes.forEach(([off, y, dx, dy, w], i) => {
        if (i === 8 && s === 1) return;
        let q = 0.16 + 0.84 * ease((f - 0.037 * i) * 5.5) * (1 - thaw),
          x = 63 + s * off;
        shard(x, y, x + s * dx * q, y + dy * q, round(w * q));
        if (q > 0.9 && glow(4 * t + i * 0.34) > 0.73) star(x + s * dx * q, y + dy * q, '#ffffff', 2);
        if (f > 0.65) {
          let p = (f - 0.65) / 0.35;
          let X = x + s * (dx + 9 * p * wave(i * 0.27)),
            Y = y + dy - 8 * p + 23 * p * p;
          px(X, Y, '#245fb9', 1 - p, 3, 3);
          px(X, Y, '#d7ffff', 1 - p, 2, 2);
        }
      });
      for (let i = 0; i < 11; i++) {
        let p = frac(t * 3 + rnd(i + s)),
          x = 63 + s * (16 + 10 * rnd(i) + wave(2 * t + i) * 2),
          y = 43 + 63 * p;
        let a = sin(PI * p);
        px(x - 1, y, '#237ed6', a, 3, 1);
        px(x, y - 1, '#ffffff', a, 1, 3);
      }
    }
  }
  function butterfly(x, y, p, sz, kind) {
    let w = 0.36 + 0.64 * glow(p) ** 0.58;
    let pal = [
      ['#261551', '#7720df', '#c489ff', '#f2beff', '#fff8eb'],
      ['#211143', '#c138a5', '#ff73ce', '#ffce8f', '#fffde0'],
      ['#22264e', '#4453d4', '#69e0ff', '#abfded', '#fff4ba'],
    ][kind];
    let wing = [
      '.....00',
      '...0040',
      '.003220',
      '0322110',
      '021100.',
      '0100...',
      '01220..',
      '023310.',
      '04210..',
      '.000...',
    ];
    for (let s of [-1, 1]) {
      let a = x + s * 2,
        b = y - 4;
      ray(x, y - 1, a, b, pal[0]);
      px(a, b, '#fff691');
      wing.forEach((row, j) => {
        for (let i = row.length - 1; i >= 0; i--)
          if (row[i] !== '.') {
            px(x + s * (1 + i * w * sz), y + (j - 5) * sz, pal[row[i]]);
          }
      });
    }
    px(x, y - 2, pal[0], 1, 1, 6);
    px(x, y - 1, '#ffd077', 1, 1, 3);
  }
  function silk(t) {
    mantle.band(
      ['#412276', '#9348d6', '#f3adfa', '#fffbd4'],
      (u, x, y, n) => 2.6 + n + wave(12 * u + 2 * t) * 0.6,
    );
    for (let s of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        let path = [];
        for (let i = 0; i < 42; i++) {
          let u = i / 41;
          path.push([63 + s * (9 + 11 * sin(u * PI) + 3.6 * wave(u * 2 + 2 * t + k * 0.5)), 98 - u * 47]);
        }
        linePath(path, k ? '#8222a8' : '#743631', 0.65, 1);
        linePath(path, k ? '#ffcef3' : '#ffdf76');
        path.forEach(([x, y], j) => {
          if ((j + floor(40 * t)) % 10 === 0) star(x, y, '#fff7b4', 2);
        });
      }
      for (let i = 0; i < 13; i++) {
        let p = frac(2 * t + rnd(i)),
          x = 63 + s * (13 + 14 * rnd(i) + 2 * wave(t * 3 + i)),
          y = 101 - 57 * p;
        px(x - 1, y - 1, '#9b37db', sin(p * PI) * 0.5, 3, 3);
        px(x, y, '#fffadc', sin(p * PI));
      }
      for (let j = 0; j < 3; j++) {
        let p = frac(t + 0.3333 * j + 0.04 * s),
          x = 63 + s * (13 + 12 * sin(PI * p) + 4 * wave(p * 2 + j * 0.25) + wave(p * 4) * 1.5),
          y = 98 - 57 * p + 2 * wave(3 * p);
        if (p < 0.08 || p > 0.95) {
          star(x, y, '#ffb0ef', 3, sin(PI * p) * 4);
          continue;
        }
        butterfly(x, y, 5 * t + j * 0.29 + s * 0.08 + 0.07, 0.86 + 0.14 * sin(p * PI), j);
      }
    }
  }
  function sword(x, y, s, a) {
    const pal = ['#61240b', '#d17b21', '#ffcd46', '#ffffff', '#72ceff', '#3265cc'];
    px(x - 2, y - 3, '#663316', 1, 5, 9);
    px(x - 1, y + 5, '#693220', 1, 3, 3);
    stamp(
      x,
      y,
      [
        '..0..',
        '..2..',
        '..0..',
        '0.2.0',
        '12321',
        '.050.',
        '.035.',
        '.035.',
        '.035.',
        '.035.',
        '.035.',
        '.035.',
        '.035.',
        '..3..',
        '..4..',
      ],
      pal,
      a,
    );
  }
  let liveOverlay, feathers;
  function wing(t, side, profile) {
    const folded = profile === 1;
    const s = folded ? 1 : side;
    const far = folded && side < 0;
    for (let j = 6; j >= 0; j--) {
      let u = j / 6,
        x = 63 + s * (profile ? (far ? 2 : 5) + 10 * u : 10 + 5 * u),
        y = 61 + 20 * u - (far ? 5 : 0),
        p = glow(t * 2 - u * 0.18);
      let X = x + s * (5 + 6 * p + 2 * wave(u * 0.5) + (far ? 0 : profile ? 4 : 0)),
        Y = y - 13 + u * 7 + p * 3;
      let pts = [
        [x, y],
        [X - s * 4, Y + 7],
        [X, Y],
        [X - s, Y + 6],
        [X - s * 3, Y + 9],
        [x, y + 3],
      ];
      linePath(pts, '#995020', 1, 1);
      linePath(pts, '#ffd751');
      ray(x, y + 1, X - s, Y + 4, '#fffbdd', 1, 1);
      ray(x, y, X, Y, '#ffffff');
      px(x, y, '#fcaf32', 1, 2, 2);
    }
  }
  function wings(t, profile) {
    wing(t, -1, profile);
    wing(t, 1, profile);
  }
  function seraph(t) {
    if (liveOverlay) {
      liveOverlay.attachment = wings;
      liveOverlay.time = t;
    }
    mantle.band(
      ['#944008', '#faa51a', '#ffe580', '#ffffec'],
      (u, x, y, n) => 2.8 + 0.8 * wave(13 * u + 2 * t) + n * 0.7,
    );
    let h = 42 + round(1.6 * wave(2 * t));
    for (let d = -1; d <= 1; d++) {
      let points = [];
      for (let i = 0; i <= 62; i++) points.push([63 + 12 * cos((i / 62) * tau), h + 3 * wave(i / 62) + d]);
      linePath(points, ['#ac5d17', '#fffbdc', '#e9990c'][d + 1]);
    }
    for (let s of [-1, 1]) {
      if (!liveOverlay) wing(t, s, 0);
      let p = frac(2 * t + (s > 0 ? 0.16 : 0)),
        drop = ease((p - 0.48) * 7),
        reset = ease((p - 0.74) * 4);
      let x = 63 + s * (20 + round(1.3 * wave(p))),
        y = 86 - 12 * ease(p * 2) + 18 * drop - 6 * reset;
      if (p > 0.48 && p < 0.76) ray(x, 68, x, y, '#ffe989', 0.35, 2);
      sword(x, y, s, 1);
      star(x, y - 3, '#fff694', 2);
      if (drop > 0 && p < 0.92) {
        let q = (p - 0.48) / 0.44;
        for (let j = 0; j < 9; j++) {
          let X = x + wave(j / 9) * q * 10,
            Y = 98 - 9 * sin(PI * q) * rnd(j);
          px(X, Y, '#e69627', 1 - q, 2, 2);
          px(X, Y, '#ffffff', 1 - q);
        }
      }
      for (let j = 0; j < 5; j++) {
        let p = frac(2 * t + rnd(j)),
          x = 63 + s * (11 + 16 * rnd(j) + 2 * wave(t * 3 + j)),
          y = 99 - p * 49;
        px(x, y, '#ffc01b', sin(PI * p), 1, 3);
        px(x, y, '#ffffff', sin(PI * p));
      }
    }
    stamp(
      63,
      h,
      [
        '....0....',
        '...010...',
        '...020...',
        '..02320..',
        '002343200',
        '123444321',
        '002343200',
        '..02320..',
        '...020...',
        '...010...',
        '....0....',
      ],
      ['#aa5c0b', '#e8830b', '#ffd235', '#fffdae', '#ffffff'],
    );
  }
  function bat(x, y, p) {
    const frames = [
      [
        '0...........0',
        '00.........00',
        '010..0.0..010',
        '0110000000110',
        '.0200303020..',
        '.0.00000.00..',
        '...0.00..0...',
        '.....0.......',
      ],
      [
        '.............',
        '.....0.0.....',
        '000.00000.000',
        '.10003030001.',
        '.02000000020.',
        '..0..000..0..',
        '......0......',
      ],
      [
        '.....0.0.....',
        '....00000....',
        '...0030300...',
        '..010000010..',
        '..020000020..',
        '.00..000..00.',
        '.0....0....0.',
      ],
    ];
    stamp(x, y, frames[round(glow(p) * 2)], ['#110e21', '#8f0d2f', '#ee1439', '#ffad71']);
  }
  function nocturne(t) {
    let rise = glow(t + 0.07);
    mantle.band(
      ['#0f0b1c', '#360f29', '#a70c29', '#ff4241'],
      (u, x, y, n) => 2.6 + 2.6 * rise + n + wave(u * 12 - 3 * t),
    );
    for (let s of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        let x = 63 + s * (14 + 1.6 * j),
          y = 63 + j * 3,
          drop = round((11 + 15 * rise) * (1 - j * 0.1) + 3 * wave(j * 0.4 + 2 * t));
        for (let i = 0; i < drop; i++) {
          let u = i / drop;
          let X = x + s * (u * 5 + u * wave(t * 3 + j * 0.15 + u) * 3);
          px(X - s, y + i, '#180b20', 1, 3, 1);
          px(X, y + i, j % 2 ? '#39091c' : '#d3072d');
        }
      }
      for (let i = 0; i < 17; i++) {
        let p = frac(t * 2 + rnd(i)),
          x = 63 + s * (14 + 13 * rnd(i) + 2 * wave(t * 3 + i)),
          y = 103 - 60 * p;
        px(x, y, '#590028', sin(PI * p), 2, 2);
        px(x, y, '#ff1139', sin(PI * p));
      }
    }
    for (let j = 0; j < 8; j++) {
      let s = j % 2 ? 1 : -1,
        p = frac(t + 0.24 * floor(j / 2) + 0.04 * s + 0.075),
        f = ease(p * 1.35);
      let x = 63 + s * (15 + 16 * sin(PI * p) + 3 * wave(p * 3 + j * 0.17) - 6 * f),
        y = 92 - 49 * f + 4 * wave(2 * p + j * 0.12);
      if (p > 0.8) {
        x += s * 4 * ease((p - 0.8) * 5);
        y += 20 * ease((p - 0.8) * 5);
      }
      if (p < 0.04 || p > 0.96) continue;
      bat(x, y, 7 * t + j * 0.23);
    }
  }
  function oval(x, y, rx, ry, c, a = 1) {
    if (rx <= 0 || ry <= 0) return;
    g.fillStyle = colour = c;
    g.globalAlpha = alpha = limit(a);
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, tau);
    g.fill();
  }
  const lights = new Map();
  function cloud(x, y, r, h, c, a) {
    if (r < 1 || h < 1) return;
    g.save();
    g.translate(x, y);
    g.scale(r, h);
    let v = lights.get(c);
    if (!v) {
      v = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      v.addColorStop(0, c);
      v.addColorStop(0.5, c + 'a0');
      v.addColorStop(1, c + '00');
      lights.set(c, v);
    }
    g.globalAlpha = limit(a);
    g.fillStyle = v;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
    colour = alpha = null;
  }
  const pos = (a, r, k = 0.416) => [r * cos(a * tau), r * k * sin(a * tau)];
  function ring(r, c, opacity = 1, wide = 1, from = 0, to = 1, k = 0.416, x = 0, y = 0) {
    if (r < 0.1) return;
    g.beginPath();
    g.globalAlpha = alpha = limit(opacity);
    colour = null;
    g.ellipse(x, y, r, r * k, 0, tau * from, tau * to);
    g.lineWidth = wide;
    g.strokeStyle = c;
    g.stroke();
  }
  function poly(pts, c, a = 1, stroke = '', w = 1) {
    g.beginPath();
    for (let [x, y] of pts) g.lineTo(round(x), round(y));
    g.closePath();
    g.globalAlpha = alpha = limit(a);
    g.fillStyle = colour = c;
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = w;
      g.stroke();
    }
  }
  function spark(x, y, c, size, a) {
    cloud(x, y, size * 2.7, size * 2.7, c, a * 0.63);
    star(x, y, c, size, a);
  }
  function pearl(x, y, s) {
    cloud(x, y, 10, 9, '#ffb431', 0.6);
    dot(x, y, 3, '#894321');
    dot(x, y, 2, '#ffca4e');
    px(x - 1, y - 1, '#fffee0', 1, 2, 2);
  }
  function mist(x, y, s, a) {
    g.save();
    g.translate(round(x), round(y));
    g.scale(s, 1);
    for (let [x1, y1, w] of [
      [-12, 4, 12],
      [0, 0, 11],
      [11, 4, 8],
      [21, 6, 9],
    ]) {
      oval(x1, y1, w, w * 0.57, '#0a514f', a);
      oval(x1, y1 + 1, w - 1, w * 0.5, '#21b394', a);
      oval(x1, y1, w - 1, w * 0.44, '#70edc0', a * 0.7);
    }
    for (let i = 0; i < 36; i++) {
      let p = i / 36,
        ang = p * 8,
        r = 8 * (1 - p);
      px(cos(ang) * r, sin(ang) * r * 0.66, '#fff093', a, 2, 1);
    }
    ray(-27, 6, 19, 6, '#ffeaaa', a);
    ray(-18, 8, 35, 8, '#147964', a);
    ray(9, 4, 23, 4, '#fff6b8', a);
    g.restore();
    colour = alpha = null;
  }
  function lantern(x, y, p, a) {
    cloud(x, y, 14, 16, '#ffbb40', a * 0.58);
    stamp(
      x,
      y,
      [
        '..11111..',
        '.0222220.',
        '022333220',
        '021333120',
        '021343120',
        '021343120',
        '021333120',
        '022333220',
        '.0222220.',
        '..11111..',
        '....2....',
        '...232...',
        '...2.2...',
      ],
      ['#773a17', '#81240f', '#fa5222', '#ffbb29', '#fff9bd'],
      a,
    );
    px(x + wave(p) * 2, y + 7, '#ffcf41', a, 1, 2);
  }
  function palace(t) {
    cloud(0, 0, 120, 56, '#00644f', 0.75);
    oval(0, 0, 80, 33, '#03463d', 0.54);
    let q = frac(t * 2);
    ring(78 + q * 39, '#0d957a', 1 - q, 2);
    ring(77 + q * 39, '#fff9a4', 1 - q);
    for (let r of [40, 46, 68, 77, 80]) ring(r, r === 77 ? '#00ffae' : '#ffdf76', 0.9, r === 80 ? 2 : 1);
    for (let j = 0; j < 20; j++) {
      let a = j / 20 + t * 0.25;
      let pts = [
        [0, 69],
        [0, 76],
        [0.038, 76],
        [0.038, 70],
        [0.017, 70],
        [0.017, 73],
        [0.028, 73],
      ].map(([u, r]) => pos(u + a, r));
      linePath(pts, '#ffde81', 0.95);
      if (j % 2) continue;
      poly([pos(a, 46), pos(a + 0.038, 56), pos(a, 67), pos(a - 0.038, 56)], '#008761', 0.94, '#76fcbb');
      linePath([pos(a - 0.024, 55), pos(a, 62), pos(a + 0.024, 55)], '#fff0a1');
    }
    for (let i = 0; i < 4; i++) {
      let a = t * 0.5 + i * 0.25;
      ring(88, '#5affb7', 0.96, 2, a - 0.12, a);
      pearl(...pos(a, 88));
    }
    for (let i = 0; i < 6; i++) {
      let s = i % 2 ? -1 : 1,
        p = frac(t + i / 6);
      mist(s * (57 + 74 * p), -7 + 16 * wave(p + i * 0.17) - p * 25, s, sin(PI * p) * 0.95);
    }
    for (let i = 0; i < 7; i++) {
      let s = i % 2 ? -1 : 1,
        p = frac(t + i / 7);
      lantern(s * (56 + 69 * rnd(i) + 10 * wave(p + i * 0.21)), 14 - 119 * p, p * 3, sin(PI * p) ** 0.6);
    }
  }
  // The paths stay fixed while width, light and the surrounding particles change.
  const gradients = [];
  let cracks, centres, spokes;
  function radial(count, build) {
    return Array.from({ length: count }, (_, i) => build(i));
  }
  function spoke(a) {
    const x = cos(a * tau),
      y = sin(a * tau);
    return (r) => [r * x, r * 0.416 * y];
  }
  function buildCracks() {
    return Array.from({ length: 16 }, (_, j) => {
      const a = j / 16 + 0.01 * wave(j * 1.6),
        r = 72 + 36 * rnd(j);
      const points = Array.from({ length: 12 }, (_, i) =>
        pos(a + (rnd(j * 67 + i) - 0.5) * 0.045, (r * i) / 11),
      );
      return { points, branch: 12 * wave(a) + 8 };
    });
  }
  function rift(t) {
    centres ??= radial(7, (j) => pos(j / 7 + 0.032, 73 + 14 * wave(j * 0.33), 0.46));
    cloud(0, 1, 136, 54, '#2b0845', 0.8);
    for (let j = 0; j < 7; j++) {
      const [x, y] = centres[j];
      cloud(x, y, 28, 14, '#dc2080', 0.47);
    }
    startFloor();
    cracks ??= buildCracks();
    for (let j = 0; j < cracks.length; j++) {
      const { points: pts, branch } = cracks[j];
      const f = glow(t * 2 + j * 0.21);
      for (let i = 0; i < 11; i++) {
        let k = round((11 - i) * (0.35 + f * 0.23));
        ray(...pts[i], ...pts[i + 1], '#31183d', 0.62, k);
        ray(...pts[i], ...pts[i + 1], '#190a28', 0.92, max(0, k - 1));
        ray(...pts[i], ...pts[i + 1], i % 3 ? '#a120a1' : '#ff72b1', 0.3 + f * 0.67);
        if (i === 7 || i === 9) {
          let [x, y] = pts[i];
          ray(x, y, x + branch, y + 7, '#500952', 0.8);
        }
      }
    }
    for (let j = 0; j < 7; j++) {
      const [x, y] = centres[j];
      let p = glow(t * 2 + j * 0.31),
        k = round(5 * ease(p * 1.7 - 0.12)),
        dx = round(-x / 27);
      for (let i = -13; i <= 13; i++) {
        let h = round((1 - abs(i / 13) ** 1.5) * k);
        px(x + i, y - h - 2, '#1c0925', 1, 1, 2 * h + 5);
        px(x + i, y - h - 1, '#b61778', 1, 1, 2 * h + 3);
        for (let v = -h; v <= h; v++)
          px(
            x + i,
            y + v,
            k < 1 ? '#fe56b3' : abs(i - dx) < 1.8 ? '#280a39' : hypot(i - dx, v) < 4 ? '#ffbd4b' : '#ff6788',
          );
      }
      if (k >= 3) px(x + dx - 1, y - 2, '#fffbd0', 1, 2, 2);
    }
    for (let j = 0; j < 38; j++) {
      let p = frac(2 * t + rnd(j)),
        [x, y] = pos(j * 0.618 + 0.07 * p, 38 + 86 * rnd(j + 1));
      y -= p * (24 + 72 * rnd(j + 3));
      px(x, y, '#2a0a30', sin(PI * p), 2, 3);
      px(x + 1, y, '#ff579f', sin(PI * p));
    }
    endFloor();
  }
  function flake(x, y, r, a) {
    for (let j = 0; j < 6; j++) {
      let [u, v] = pos(j / 6, r, 1);
      ray(x, y, x + u, y + v, '#5b99d5', a * 0.68, 1);
    }
    for (let j = 0; j < 6; j++) {
      let [u, v] = pos(j / 6, r, 1);
      ray(x, y, x + u, y + v, '#fbffff', a);
    }
    px(x, y, '#fffffb', a, 2, 2);
  }
  function winter(t) {
    let f = frac(t + 0.22),
      k = 0.67 + 0.33 * sin(f * PI);
    cloud(0, 0, 137, 61, '#094c9a', 0.67);
    oval(0, 0, 76, 31, '#449ef7', 0.32);
    for (let m = 0; m < 2; m++) {
      let p = frac(2 * t + m / 2);
      ring(50 + 62 * p, '#2083d4', 0.55 * (1 - p), 2);
      ring(51 + 62 * p, '#d7ffff', 1 - p);
    }
    startFloor();
    spokes ??= radial(6, (i) => {
      const a = i / 6 + 0.04;
      return [spoke(a), spoke(a - 0.142), spoke(a + 0.142)];
    });
    for (let j = 0; j < 6; j++) {
      const a = j / 6 + 0.04,
        axis = spokes[j][0];
      let lines = [[axis(9), axis(110 * k)]];
      for (let i = 1; i <= 3; i++)
        for (let s of [-1, 1]) {
          let [x, y] = axis((11 + i * 23) * k),
            [u, v] = spokes[j][s === -1 ? 1 : 2]((31 - i * 4) * k);
          lines.push([
            [x, y],
            [x + u, y + v],
          ]);
        }
      for (let [c, r] of [
        ['#1761b0', 2],
        ['#75e4ff', 1],
        ['#f5ffff', 0],
      ])
        for (let line of lines) linePath(line, c, 0.89, r);
      let [x, y] = axis(89 * k),
        h = 10 + 23 * ease(sin(f * PI) ** 2);
      for (let s of [-1, 1]) shard(x + s * 4, y, x + s * 12, y - h * 0.56, 4);
      shard(x, y + 2, x + 4 * wave(a), y - h, 6);
      star(x, y - h, '#baf9ff', 3, glow(3 * t + a));
    }
    for (let i = 0; i < 28; i++) {
      let p = frac(t + rnd(i)),
        x = (rnd(71 + i) - 0.5) * 280 + 16 * wave(p + i),
        y = -109 + 164 * p;
      if (i % 4 === 0) flake(x, y, 3, sin(PI * p));
      else px(x, y, '#fdffff', sin(PI * p), 2, 2);
    }
    endFloor();
  }
  function bloom(x, y, z, c) {
    let r = round(z * 4);
    if (r < 1) return;
    for (let j = 0; j < 5; j++) {
      let [u, v] = pos(j / 5 - 0.05, r * 0.87, 0.87);
      dot(x + u, y + v, r, '#6d3569', 0.83);
    }
    for (let j = 0; j < 5; j++) {
      let [u, v] = pos(j / 5 - 0.05, r * 0.87, 0.87);
      dot(x + u, y + v, r - 1, c);
      px(x + u * 1.52, y + v * 1.52, '#fff5ee');
    }
    dot(x, y, round(r * 0.56), '#ffb433');
    px(x - 1, y - 1, '#fffaaf', 1, 2, 2);
  }
  function garden(t) {
    cloud(0, 0, 119, 51, '#8e4693', 0.57);
    startFloor();
    for (let j = 0; j < 5; j++) {
      let stem = [],
        a = j / 5 + 0.02;
      for (let i = 0; i < 42; i++) {
        let u = i / 41,
          r = 24 + 80 * u;
        let [x, y] = pos(a + 0.288 * u + 0.014 * wave(u * 2 + t), r, 0.45);
        stem.push([x, y]);
        if (i % 4 === 0) {
          let m = i % 8 ? 1 : -1;
          poly(
            [
              [x, y],
              [x + 5 * m, y - 6],
              [x + 12 * m, y - 7],
              [x + 6 * m, y - 1],
            ],
            '#217771',
            1,
            '#3a5158',
          );
          ray(x, y, x + 10 * m, y - 6, '#acffa4');
        }
      }
      linePath(stem, '#5c3279', 0.92, 1);
      linePath(stem, '#ffdd8a');
      for (let i = 1; i <= 5; i++) {
        let [x, y] = stem[i * 8],
          q = glow(t * 2 - i * 0.133 - j / 5);
        bloom(x, y, 0.23 + 0.88 * q, ['#ffaac8', '#d497ff', '#ff8abb', '#ffa885', '#afa2ff'][i - 1]);
      }
    }
    for (let j = 0; j < 10; j++) {
      let p = frac(t + j * 0.1),
        s = j % 2 ? -1 : 1;
      let x = (51 + 67 * rnd(j + 1)) * s + 12 * wave(p * 2 + j * 0.2),
        y = 18 - 108 * p + 15 * wave(p + j * 0.54);
      if (p < 0.08 || p > 0.95) spark(x, y, '#ffe390', 3, sin(PI * p));
      else butterfly(x, y, 5 * t + j * 0.53, 0.66 + 0.35 * sin(PI * p), j % 3);
    }
    for (let i = 0; i < 30; i++) {
      let p = frac(2 * t + rnd(i)),
        x = 260 * p - 130,
        y = -85 + 116 * rnd(i + 26) + 11 * wave(2 * p + i * 0.3);
      px(x, y, '#b52e82', sin(PI * p), 3, 2);
      px(x + wave(4 * p + i), y - 1, '#ffbbda', sin(PI * p), 3, 2);
    }
    endFloor();
  }
  function feather(x, y, p, a) {
    let z = wave(p);
    for (let i = -5; i <= 5; i++) {
      let X = x + round(z * i),
        Y = y + i,
        w = round(2.5 * (1 - abs(i / 6)));
      px(X - w - 1, Y, '#b77521', a, w * 2 + 2);
      px(X - w, Y, '#fff9d8', a, w * 2 + 1);
      px(X, Y, '#edc167', a);
    }
  }
  function holy(t) {
    cloud(0, 0, 133, 61, '#ffaf1a', 0.6);
    oval(0, 0, 89, 37, '#57351f', 0.6);
    for (let i = 0; i < 12; i++) {
      let a = i / 12,
        q = glow(t * 2 - a),
        b = a + 1 / 24;
      poly(
        [pos(a, 23), pos(a, 60), pos(b, 84), pos(a + 1 / 12, 60)],
        i % 2 ? '#2757ac' : '#007eab',
        0.5 + 0.45 * q,
        '#ffcc6d',
        1.4,
      );
      poly(
        [pos(b, 33), pos(a + 0.024, 55), pos(b, 75), pos(a + 0.06, 55)],
        i % 2 ? '#ff8b25' : '#ffce4d',
        0.5 + 0.48 * q,
        '#fff4bf',
      );
      linePath([pos(a, 60), pos(a, 94)], '#fff3bd');
      let [x, y] = pos(a, 89);
      dot(x, y, 3, '#995222');
      dot(x, y, 2, '#ffdf76');
      if (i % 3 === 0) {
        let [u, v] = pos(a, 108);
        spark(u, v, '#ffe47a', 5, 0.78 + 0.2 * q);
      }
    }
    for (let r of [33, 37, 80, 86, 89]) ring(r, r === 86 ? '#964b13' : '#fff79f', 0.92, r === 86 ? 3 : 1.6);
    for (let j = 0; j < 5; j++) {
      let x = (j - 2) * 32 + wave(t + j * 0.2) * 9,
        y = 13 * wave(j * 0.4),
        q = glow(t + j * 0.2);
      let grad = gradients[j];
      if (!grad) {
        grad = gradients[j] = g.createLinearGradient(0, -172, 0, y);
        grad.addColorStop(0, '#fff7b100');
        grad.addColorStop(0.8, '#ffda57ab');
        grad.addColorStop(1, '#fff9cb');
      }
      poly(
        [
          [x - 12, y],
          [x + 11, y],
          [x + 78, -172],
          [x + 46, -172],
        ],
        grad,
        0.18 + 0.59 * q,
      );
      poly(
        [
          [x - 2, y],
          [x + 1, y],
          [x + 56, -172],
          [x + 50, -172],
        ],
        grad,
        0.6 * q,
      );
      cloud(x, y, 20, 7, '#ffeb97', q);
    }
    for (let j = 0; j < 12; j++) {
      let p = frac(t + j / 12),
        x = (j % 2 ? -1 : 1) * (41 + 69 * rnd(j + 3)) + 10 * wave(2 * p + j * 0.21);
      feather(x, -111 + 149 * p, p * 2 + j * 0.14, sin(p * PI));
    }
  }
  function blood(t) {
    cloud(0, 1, 136, 54, '#5b051a', 0.84);
    for (let i = -37; i <= 38; i++) {
      let r = Math.sqrt(max(0, 1 - (i / 39) ** 2)) * 95 + 5 * wave(i * 0.09 + t) + 4 * wave(i * 0.27 - t);
      let a = wave(i * 0.19 + 2 * t);
      px(-r, i, '#7b102b', 0.59, 2 * r);
      px(-r + 5, i, '#160d20', 0.88, 2 * r - 10);
      if (a > 0.21) px(wave(i * 0.43) * 12 - r * 0.77, i, '#980c31', 0.86, r * 0.34 + 5 * a);
      if (a < 0.05) px(wave(i * 0.33) * 11 + r * 0.43, i, '#af1232', 0.84, r * 0.37);
    }
    for (let i = 0; i < 5; i++) {
      let f = frac(t * 2 + i / 5),
        r = 22 + 92 * f;
      ring(r, '#b70934', 1 - f, 3);
      ring(r + 1, '#ff3e42', 1 - f, 1);
    }
    for (let j = 0; j < 48; j++) {
      let p = frac(2 * t + rnd(j)),
        [x, y] = pos(j * 0.618, 55 + 56 * rnd(j + 9));
      y -= p * (27 + 43 * rnd(j + 32));
      px(x, y, '#3e0419', sin(p * PI), 2, 3);
      px(x + 1, y, '#ff1238', sin(p * PI), 1, 2);
    }
    for (let j = 0; j < 14; j++) {
      let s = j % 2 ? -1 : 1,
        p = frac(t + j / 14),
        x = s * (44 + 109 * p + 11 * wave(p + j * 0.12)),
        y = ((j % 3) - 1) * 23 + 17 - 101 * p + 14 * wave(p * 2 + j * 0.37);
      g.save();
      g.translate(round(x), round(y));
      if (j % 4 === 0) g.scale(1.5, 1.5);
      if (p > 0.04 && p < 0.95) bat(0, 0, t * 7 + j * 0.31);
      g.restore();
      colour = alpha = null;
    }
  }
  function halo(p, t) {
    const base = p.dark,
      accent = p.accent;
    cloud(0, -24, 67, 48, accent, 0.54);
    cloud(0, -24, 52, 35, base, 1);
    body.begin();
    for (let j = 0; j < 49; j++) {
      let y = j - 48,
        x = Math.sqrt(max(0, 1 - ((j - 24) / 25) ** 2)) * 34,
        alpha = limit(min(j, 48 - j) / 8);
      let r = round(x + 1.6 * wave(j * 0.13 + t * 3));
      body.rect(63 - r, 98 + y, base, alpha * 0.85, r * 2 + 1, 1);
      for (let k = 0; k < 8; k++) {
        const a = alpha * 0.8 * (1 - k / 8);
        body.rect(63 + r + k + 1, 98 + y, base, a, 1, 1);
        body.rect(63 - r - k - 1, 98 + y, base, a, 1, 1);
      }
    }
    body.commit(stampLayer);
    g.globalAlpha = 1;
    g.drawImage(stampLayer.canvas, -48, -76);
    cloud(0, -26, 45, 38, accent, 0.65);
    oval(0, 1, 25, 6, base, 0.86);
    ring(25, p.light, 0.91, 1, 0, 1, 0.24, 0, 1);
  }
  // Bounds belong to the ground, regardless of the paired ornament.
  const grounds = {
    palace: [palace, [172, 124, 184]],
    rift: [rift, [140, 148, 208]],
    winter: [winter, [156, 116, 182]],
    garden: [garden, [140, 116, 174]],
    holy: [holy, [156, 176, 242]],
    blood: [blood, [170, 122, 184]],
  };
  const ornaments = { dragon, gaze, frost, silk, seraph, nocturne };
  const patterns = {};
  for (const [id, { ground, decoration }] of Object.entries(recipes)) {
    if (!Object.hasOwn(grounds, ground)) throw Error(id + ': scenery.ground ' + ground);
    if (!Object.hasOwn(ornaments, decoration)) throw Error(id + ': scenery.decoration ' + decoration);
    const [paint, extent] = grounds[ground];
    patterns[id] = [paint, ornaments[decoration], extent];
  }
  return {
    extent: (p) => patterns[p.id][2],
    layer(ctx, p, t, decoration, overlay) {
      g = ctx;
      liveOverlay = overlay;
      colour = alpha = null;
      try {
        if (decoration) {
          stampLayer ??= surface(96, 100).getContext('2d');
          body ??= createRaster(96, 100, -15, -22);
          mantle = overlay?.style ?? (preview ??= createMantle(body));
          halo(p, frac(t / 8));
          raster = body;
          raster.begin();
        }
        patterns[p.id][Number(decoration)](frac(t / (decoration ? 4 : 8)));
        if (decoration) {
          if (overlay) body.commit(overlay.g);
          else {
            body.commit(stampLayer);
            g.globalAlpha = 1;
            g.drawImage(stampLayer.canvas, -48, -76);
          }
        }
      } finally {
        liveOverlay = raster = null;
        g = null;
      }
    },
    attachment(ctx, overlay, dir) {
      const profile = dir === 2 ? 1 : dir;
      const variants = (overlay.variants ??= []);
      let stamp = variants[profile];
      if (!stamp) stamp = variants[profile] = { g: surface(68, 48).getContext('2d') };
      if (stamp.time !== overlay.time) {
        raster = feathers ??= createRaster(68, 48, -29, -38);
        try {
          raster.begin();
          overlay.attachment(overlay.time, profile);
          raster.commit(stamp.g);
          stamp.time = overlay.time;
        } finally {
          raster = null;
        }
      }
      if (dir === 2) {
        ctx.save();
        ctx.scale(-1, 1);
      }
      ctx.drawImage(stamp.g.canvas, -34, -60);
      if (dir === 2) ctx.restore();
    },
    ice(target, t) {
      raster = target;
      try {
        for (let j = 0; j < 20; j++) {
          const side = j % 2 ? 1 : -1,
            x = (j % 5) * 56 + 28,
            y = floor(j / 5) * 32 + 26;
          for (let k = 0; k < 3; k++)
            shard(x + side * 25, y, x - side * (4 + 22 * glow(t + j * 0.45 + k * 0.33)), y - 23 + 13 * k, 5);
        }
      } finally {
        raster = null;
      }
    },
    tile(ctx, fn) {
      g = ctx;
      colour = alpha = null;
      try {
        fn({ mist, lantern, flake, shard, butterfly, bat, feather, cloud, px, oval, ray });
      } finally {
        g = null;
      }
    },
    surfaceBytes: () => (floorPixels?.bytes ?? 0) + (body?.bytes ?? 0),
    bytes: () =>
      (feathers?.bytes ?? 0) +
      (body?.bytes ?? 0) +
      (floorPixels?.bytes ?? 0) +
      (preview?.bytes ?? 0) +
      (floorPixels?.extra() ?? 0) +
      (body?.extra() ?? 0) +
      (feathers?.extra() ?? 0),
    prune() {
      if (!usedFloor) releaseFloor();
      usedFloor = false;
    },
    clear() {
      lights.clear();
      cracks = centres = spokes = null;
      gradients.length = 0;
      releaseFloor();
      if (stampLayer) stampLayer.canvas.width = 0;
      stampLayer = feathers = liveOverlay = mantle = preview = body = null;
    },
  };
}
