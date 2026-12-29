import { ramp, windowed } from "./living-phase.js";
import { surface } from "../engine/surface.js";
import { clipEdge } from "../engine/outfit.js";
import { readCell, trackPath, previous } from "../engine/living.js";
export function directLayer(p) {
  return p.live === 5 || p.live === 8 || p.live === 10;
}
export function createLiving() {
  let act, serial = 0, used = false;
  const { round: R, floor: F, sin: S, cos: C, PI, abs: A, max, min } = Math, T = 2 * PI;
  const fract = (x) => x - F(x), noise = (j) => fract(S(91.738 * j + 17.456) * 7193.873), wave = (x) => 0.5 + 0.5 * S(x), ease = (x) => min(1, max(0, x));
  const dx = [0, -1, 1, 0], dy = [1, 0, 0, -1];
  let g, t, p, s, row, walk, X, Y, trail;
  function box(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(R(x), R(y), R(w), R(h));
  }
  function local(x, y, fn, f = 1, yf = 1) {
    g.save();
    g.translate(R(x), R(y));
    g.scale(f, yf);
    fn();
    g.restore();
  }
  function alpha(v, fn) {
    if (v <= 0) return;
    g.save();
    g.globalAlpha *= min(1, v);
    fn();
    g.restore();
  }
  function line(x, y, a, b, c, w = 1) {
    const n = max(1, R(max(A(x - a), A(y - b)))), d = w >> 1;
    g.fillStyle = c;
    for (let i = 0; i <= n; i++) g.fillRect(R(x + (a - x) * i / n) - d, R(y + (b - y) * i / n) - d, w, w);
  }
  function path(c, a, w = 1) {
    for (let j = 2; j < a.length; j += 2) line(a[j - 2], a[j - 1], a[j], a[j + 1], c, w);
  }
  function poly(c, a) {
    let lo = 999, hi = -999;
    for (let j = 1; j < a.length; j += 2) {
      lo = min(lo, a[j]);
      hi = max(hi, a[j]);
    }
    g.fillStyle = c;
    let xs = [];
    for (let y = F(lo); y <= hi; y++) {
      xs.length = 0;
      for (let i = 0, k = a.length - 2; i < a.length; k = i, i += 2) {
        let u = a[i + 1], v = a[k + 1];
        if (u > y != v > y) xs.push(R(a[i] + (a[k] - a[i]) * (y - u) / (v - u)));
      }
      xs.sort((a2, b) => a2 - b);
      for (let l = 0; l < xs.length; l += 2) g.fillRect(xs[l], y, xs[l + 1] - xs[l] + 1, 1);
    }
  }
  function oval(x, y, r, h, c) {
    h = max(1, R(h));
    for (let j = -h; j <= h; j++) {
      let l = R(r * Math.sqrt(1 - j * j / (h * h)));
      box(x - l, y + j, l * 2 + 1, 1, c);
    }
  }
  const glows = new Map();
  function halo(x, y, r, c, a = 0.6) {
    used = true;
    let tile = glows.get(c);
    if (!tile) {
      tile = surface(48, 48);
      let q = tile.getContext("2d"), v = q.createRadialGradient(24, 24, 0, 24, 24, 24);
      v.addColorStop(0, c);
      v.addColorStop(0.4, c + "85");
      v.addColorStop(1, c + "00");
      q.fillStyle = v;
      q.fillRect(0, 0, 48, 48);
      glows.set(c, tile);
    }
    alpha(a, () => g.drawImage(tile, R(x - r), R(y - r), r * 2, r * 2));
  }
  function star(x, y, c, r = 2) {
    box(x - r, y, r * 2 + 1, 1, c);
    box(x, y - r, 1, 2 * r + 1, c);
    box(x, y, 1, 1, "#ffffff");
  }
  function bolt(x, y, u, v, key, c, h, n = 7, a = 4) {
    let pts = [x, y];
    for (let j = 1; j < n; j++) {
      let f = j / n;
      pts.push(x + f * (u - x) + a * (noise(j + key) - 0.5) * 2, y + f * (v - y) + a * (noise(j + key + 19) - 0.5) * 2);
    }
    pts.push(u, v);
    alpha(0.37, () => path(c, pts, 3));
    path(h, pts);
    return pts;
  }
  const ink = "#100f21", ivory = "#fffae1";
  function ring(x, y, r, ratio, col, w = 1, start = 0, end = T) {
    let dots = [], n = Math.ceil((end - start) * r * 1.1) + 2;
    for (let j = 0; j <= n; j++) {
      let v = start + (end - start) * j / n;
      dots.push(x + r * C(v), y + r * ratio * S(v));
    }
    path(col, dots, w);
  }
  function feather(x, y, angle, len, wide, a, b, c, h) {
    const xa = S(angle) * len, ya = -C(angle) * len;
    const pt = (f, z) => [x + xa * f + C(angle) * z * wide, y + ya * f + S(angle) * z * wide];
    poly(a, [x, y, ...pt(0.3, -0.93), ...pt(0.7, -0.7), ...pt(1, 0), ...pt(0.5, 1), ...pt(0.3, 0.55)]);
    poly(b, [x, y, ...pt(0.43, -0.75), ...pt(1, 0), ...pt(0.48, 0.8)]);
    poly(c, [...pt(0.14, 0.08), ...pt(0.56, -0.52), ...pt(1, 0), ...pt(0.5, 0.2)]);
    path(h, [...pt(0.09, 0), ...pt(0.6, 0.05), ...pt(0.95, 0)]);
  }
  function flight(ice, q, front) {
    const { dark: d, metal: b, c, light: h } = p;
    for (let j = 0; j < (ice ? 46 : 32); j++) {
      const k = noise(j + 331), l = noise(j + 16), u = windowed(q, 0.06 + 0.12 * k, 0.3 + 0.11 * l, 0.56 + 0.12 * k, 0.93 - 0.04 * l);
      const sign = j % 2 ? -1 : 1;
      let a = T * (l + q * (ice ? 0.24 : 0.825)), vx = X ? -X : sign, root = vx * (10 + 20 * k), base = -24 - 16 * l;
      const r = (ice ? 34 : 29) + k * 32;
      let x = root + u * (C(a) * r - root), y = base + u * (-31 + S(a) * (ice ? 0.63 : 0.45) * r - base - 9 * C(t * 2 + j));
      if (S(a) > 0 !== front) continue;
      if (front && A(x) < 11 && y < -10 && y > -46) continue;
      alpha(min(1, u * 2.7), () => {
        let rot = a + (ice ? 2.3 * q : 1.55) + S(t * 4 + j) * 0.53;
        if (ice) {
          let l2 = 4 + 9 * k, dx2 = C(rot), dy2 = S(rot);
          halo(x, y, 9, b, 0.48);
          poly(d, [x - l2 * dx2 * 0.4, y - l2 * dy2 * 0.4, x - dy2 * 3, y + dx2 * 3, x + l2 * dx2, y + l2 * dy2, x + dy2 * 3, y - dx2 * 3]);
          poly(b, [x - l2 * dx2 * 0.3, y - l2 * dy2 * 0.3, x - dy2 * 2, y + dx2 * 2, x + l2 * dx2, y + l2 * dy2, x + dy2 * 3, y - dx2 * 3]);
          poly(c, [x, y, x + l2 * dx2, y + l2 * dy2, x + dy2 * 3, y - dx2 * 3]);
          line(x, y, x + l2 * dx2, y + l2 * dy2, h);
          if (wave(t * 6 + j) > 0.83) star(x, y, h, 2);
        } else {
          halo(x, y, 10, b, 0.74);
          feather(x, y, rot, 9 + 8 * k, 2 + 1.6 * l, d, b, c, h);
          let f = fract(t * 1.7 + j * 0.24);
          alpha(1 - f, () => {
            box(x - f * 8, y - f * 11, 1, 3, h);
            box(x + 3, y + f * 10, 2, 2, c);
          });
        }
      });
    }
  }
  function bats(q, front) {
    for (let j = 0; j < 3; j++) {
      let f = windowed(q, 0.035 + j * 0.045, 0.23 + j * 0.05, 0.7 + j * 0.027, 0.89 + j * 0.037);
      let a = T * (j / 3 + q * 1.43), dx2 = C(a), dy2 = S(a), x = (X ? -X : j === 1 ? -1 : 1) * 24 * (1 - f) + f * dx2 * 59, y = -37 + f * (dy2 * 29 - 6 + 5 * S(a * 2.3));
      if (dy2 > 0 !== front) continue;
      alpha(min(1, f * 3), () => local(x, y, () => {
        halo(0, 0, 19, "#fc103d", 0.76);
        for (let r of [-1, 1]) local(0, 0, () => {
          let y2 = S(t * 17 + j) * 6 - 3;
          let points = [0, 0, 5, y2 - 2, 12, y2 - 4, 9, y2 + 1, 9, 3, 6, 2, 4, 5, 0, 2];
          path(ink, points, 2);
          poly("#2b0d27", points);
          path("#ff6681", [1, 0, 5, y2 - 2, 12, y2 - 4]);
          line(5, y2 - 2, 5, 2, "#80133e");
          poly(ink, [0, 1, 2, -4, 2, 1]);
        }, r);
        oval(0, 1, 2, 3, ink);
        box(-1, 0, 1, 1, "#ffb197");
        box(1, 0, 1, 1, "#ffb197");
      }, dy2 > 0 ? 1.13 : 0.94, dy2 > 0 ? 1.13 : 0.94));
    }
  }
  function impact(i, q) {
    const venom = i === 4, origin = venom ? (X ? -X : 1) * 27 : 0;
    const u = (q - (venom ? 0.41 : 0.4)) / 0.49;
    if (u < 0 || u > 1) return;
    const { light: h, c, metal: b } = p;
    local(origin, 0, () => {
      let f = 1 - (1 - u) ** 2;
      alpha(1 - u, () => {
        local(0, 0, () => halo(0, 0, 46 + 18 * f, b, 0.85), 1, 0.38);
        for (let k = 0; k < 3; k++) {
          let r = 9 + f * 57 - k * 10;
          if (r <= 2) continue;
          ring(0, 0, r, 0.28, b, 3);
          ring(0, -1, r, 0.28, k === 0 ? h : c);
        }
        for (let k = 0; k < 45; k++) {
          let l = noise(k + 2), a = T * noise(13 + k), v = min(1, u * (1.12 + l)), z = (1 - v) * v * 4, r = f * (22 + 43 * l);
          let x = r * C(a), y = r * 0.24 * S(a) - (14 + 36 * noise(k + 77)) * z;
          if (venom) {
            halo(x, y, 6, b, 0.58);
            oval(x, y, 1 + l * 2, 2, c);
            box(x, y - 1, 1, 1, h);
            if (k % 3 === 0) line(x, y, x - C(a) * 3, y + 2, b);
          } else {
            let n = 2 + 3 * l;
            poly("#321c29", [x - n, y, x, y - n, x + n, y, x + 1, y + n]);
            poly("#874123", [x - n, y, x, y - n, x + n, y]);
            line(x - n, y, x, y - n, c);
            if (k % 4 === 0) star(x, y, h);
          }
        }
      });
      alpha(1 - ramp(u, 0.02, 0.29), () => {
        halo(0, 0, 38, h);
        for (let j = 0; j < 16; j++) line(0, 0, 45 * C(j * 2.4), -30 * noise(j + 24), c);
      });
    });
  }
  function dragon(q, front) {
    const m = windowed(q, 0.04, 0.28, 0.7, 0.98);
    if (!m) return;
    const side = X ? -X : 1;
    const pos = (u) => {
      const a = 1.5 + q * 7.8 - u * 4.05;
      return [C(a) * (45 + 7 * S(3 * a)), -34 + 26 * S(a) - 12 * u + 4 * C(a * 3), a];
    };
    alpha(m, () => local(0, 0, () => {
      for (let j = 56; j >= 0; j--) {
        let u = j / 56, [x2, y2, a2] = pos(u), w = 6 - u * 5;
        if (S(a2) > 0.32 !== front) continue;
        halo(x2, y2, 9, p.metal, 0.28);
        oval(x2, y2, w + 1, w + 1, p.dark);
        oval(x2, y2, w, w, p.alt);
        oval(x2, y2 - 1, w * 0.8, w * 0.67, p.metal);
        if (j % 3 === 0) {
          poly(p.c, [x2 - w, y2, x2 - 5, y2 - w - 5, x2 + 2, y2 - 2]);
          path(p.light, [x2 - 2, y2, x2, y2 + 2, x2 + 2, y2]);
          box(x2 - 1, y2 - w, 2, 1, p.c);
        } else box(x2 - 1, y2 - w, 2, 1, p.c);
        let f = fract(u * 4 + t);
        alpha(1 - f, () => box(x2 + f * 7, y2 + 16 * f, 2, 2, p.light));
      }
      let [x, y, a] = pos(0);
      if (S(a) > 0.32 !== front) return;
      local(x, y, () => {
        const d = "#082339", b = "#078894", c = "#20ebdd", h = "#cefff8", gold = "#ffd76e";
        halo(0, 0, 21, c, 0.56);
        for (let j = -1; j < 3; j++) feather(-3, -1, j * 0.42 - 1.2, 17, 4, d, b, c, h);
        for (let j = 0; j < 2; j++) {
          path(d, [-2 + j * 4, -3, -9 + j * 4, -12, -13 + j * 3, -12], 4);
          path(gold, [-2 + j * 4, -3, -9 + j * 4, -12, -13 + j * 3, -12], 2);
        }
        let head = [-9, -2, -4, -8, 3, -7, 7, -2, 14, -3, 15, 1, 6, 4, 2, 8, -4, 7, -10, 2];
        path(d, head, 3);
        poly(b, head);
        poly(c, [-8, -5, 1, -7, 8, -2, 3, -2, -2, -4]);
        poly(d, [1, 3, 13, 1, 10, 5, 2, 7]);
        path(h, [3, 7, 9, 7, 14, 4]);
        path(c, [3, 2, 13, 0, 14, -2]);
        poly(h, [8, 2, 11, 2, 9, 5]);
        line(0, -1, 5, 0, d, 3);
        line(1, -2, 4, -1, gold);
        box(2, -2, 1, 1, h);
        path(gold, [9, 0, 17, -6, 21, -4, 22, 1 + 3 * S(t * 4)]);
        path(h, [7, 6, 12, 10, 19, 10 + 3 * S(t * 4)]);
      }, -S(a) > 0 ? 1 : -1);
    }, side));
  }
  function angel(q, front) {
    if (front) return;
    let v = windowed(q, 0.06, 0.36, 0.71, 1), y = -44 / s - 7 + S(t * 2) * 2;
    halo(0, y, 22, "#ffcb41", 0.35);
    ring(0, y, 13, 0.24, "#cb762b", 3);
    ring(0, y - 1, 13, 0.24, "#ffed9b");
    ring(0, y, 11, 0.22, "#fffada");
    star(13 * C(t * 2), y + 3 * S(t * 2), "#ffffff", 2);
    alpha(v, () => {
      for (let j = -4; j <= 4; j++) {
        let x = j * 11 + 6 * S(t * 2 + j), z = x * 0.48;
        alpha(0.13 + 0.12 * wave(j + t * 5), () => poly("#fff1aa", [z - 2, -140, z + 3, -140, x + 5, 3, x - 5, 3]));
        line(z, -125, x, 0, "#fffdde77");
      }
      halo(0, -33, 58, "#ffdc71", 0.72);
      for (let i = 0; i < 33; i++) {
        let f = fract(t * 0.47 + noise(i)), x = 55 * S(i * 135) + 6 * S(t * 4 + i), y2 = -102 + 119 * f;
        alpha(S(f * PI), () => feather(x, y2, 2.4 + S(i + t * 3), 6 + noise(i) * 8, 2, "#a4671e", "#f59c24", "#ffe989", "#ffffff"));
      }
    });
  }
  function waves(q) {
    for (let j = 0; j < 3; j++) {
      let z = (q - 0.19 - 0.13 * j) / 0.48;
      if (z <= 0 || z >= 1) continue;
      alpha(1 - z, () => {
        let r = 9 + 62 * z;
        ring(-X * 20, -62, r, 0.78, p.metal, 2);
        ring(-X * 20, -62, r - 2, 0.78, p.c);
        for (let k = 0; k < 16; k++) star(-X * 20 + C(k * 2.4 + t) * r, -62 + S(k * 2.4 + t) * r * 0.78, p.light, 1);
      });
    }
  }
  function effects(i, front, floor) {
    let q = act.q;
    if (i === 5 && front && floor && q > 0.4 && q < 0.83) {
      let u = (q - 0.4) / 0.43;
      for (let j = 0; j < 20; j++) {
        let r = noise(j + 1), a = j % 2 ? 1 : -1, x = a * (29 + (r - 0.3) * u * 55), y = 4 - 4 * u * (1 - u) * (16 + 32 * noise(53 + j));
        if (A(x) < 12) continue;
        alpha(1 - u * u, () => {
          poly("#422635", [x - 3, y, x, y - 4, x + 3, y, x + 1, y + 3]);
          line(x - 3, y, x, y - 4, p.c);
          line(x, y - 4, x + 2, y, p.metal);
          box(x - 1, y - 2, 2, 1, p.light);
        });
      }
    }
    if (i === 2 && !front) for (let k = 0; k < 14; k++) {
      let f = fract(t * 0.54 + noise(k + 99)), x = (k % 2 ? 1 : -1) * (17 + noise(k + 34) * 25 + 4 * C(t * 3 + k)), y = 3 - f * 52;
      alpha(S(PI * f), () => {
        halo(x, y, 6, p.metal);
        oval(x, y, 1, 2, p.c);
        box(x, y - 1, 1, 1, p.light);
      });
    }
    if (i === 7) angel(q, front);
    if (i === 6 && !front) for (let j = 0; j < 11; j++) {
      let f = fract(t * 0.9 + noise(j)), x = (X ? -X : 1) * (17 + 22 * noise(j * 4)), y = -26 + 32 * f;
      alpha(S(f * PI), () => {
        line(x, y - 3, x, y, p.c);
        box(x, y, 1, 1, p.light);
      });
    }
    if (q < 0 || q > 1) return;
    if (i === 1 || i === 3) flight(i === 3, q, front);
    if (i === 2) bats(q, front);
    if (i === 6) dragon(q, front);
    if (!front && i === 10) waves(q);
    if (!front && floor && (i === 4 || i === 5)) impact(i, q);
    if (i === 9 && !front) alpha(windowed(q, 0.14, 0.27, 0.77, 0.94), () => {
      for (let j = 0; j < 26; j++) {
        let a = j / 25 * 2.6 - 1.3, u = wave(t * 5 - j), r = 53 + 6 * u;
        alpha(u, () => star(S(a) * r, -9 - C(a) * r, p.light, 2));
      }
    });
  }
  function fist(sign, near) {
    let front = row === 0, side = !!X, beat = walk ? S(t * 8 * PI / 3 + sign * 1.57) : S(t * 2.7 + sign), fold = walk ? 1 : wave(t * 3 + sign * 0.5), reach = walk ? 5 : 0;
    const q = act.q, up = windowed(q, 0.035, 0.28, 0.31, 0.4), down = windowed(q, 0.305, 0.4, 0.54, 0.88), brace = windowed(q, 0.01, 0.23, 0.7, 0.95);
    fold = fold + (1 - fold) * brace;
    const x0 = side ? -X * (near ? 21 : 34) + X * beat * 4 : sign * (30 + beat * 2);
    const x = x0 + (sign * 29 - x0) * brace, y = (-22 + beat * 3 + (side ? near ? 3 : -7 : Y * reach) - 5 * act.run) * (1 - down) - up * 24 - 10 * down;
    const D = "#231729", L = "#523141", M = "#9a5029", B = "#e89129", G = "#ffd65c", H = "#fffbd2", steel = "#363046", lite = "#786470";
    local(x, y, () => {
      halo(0, 1, 26, "#ff9122", 0.72);
      for (let i = 0; i < 6; i++) {
        let f = fract(t * 1.1 + i * 0.36);
        alpha(1 - f, () => {
          let a = 6 + noise(i) * 8 + f * 7, b = 2 + i * 2 - f * 25;
          box(a, b, 2, 2, G);
          box(a, b - 2, 1, 2, B);
        });
      }
      poly(steel, [-9, -9, -11, -24, -4, -31, 5, -29, 8, -11]);
      path(M, [-7, -11, -8, -24, -3, -30, 4, -28, 6, -11], 3);
      path(G, [-6, -14, -4, -24, -2, -26, 1, -22, 2, -14]);
      line(-2, -24, -1, -16, B, 2);
      poly(D, [-11, -6, -22, -17, -10, -15, -2, -11, 6, -13, 12, -21, 10, -4, 7, 0, -8, 0]);
      for (let j = 0; j < 3; j++) {
        let x02 = -8 + j * 6;
        poly(L, [x02, -4, x02 - 6, -16 - j % 2 * 4, x02 + 4, -13, x02 + 7, -7]);
        path(G, [x02, -5, x02 - 5, -16 - j % 2 * 4, x02 + 2, -10]);
        line(x02, -7, x02 + 2, -13, B);
      }
      let cuff = [-12, -9, -11, -13, -2, -9, 10, -13, 11, -7, 8, -3, -1, 0, -11, -4, -12, -9];
      poly(steel, cuff);
      path(D, cuff, 3);
      path(B, cuff);
      path(H, [-11, -12, -2, -8, 9, -12]);
      path(L, [-9, -8, -2, -5, 9, -9], 2);
      poly(G, [-5, -8, -1, -12, 3, -8, -1, -3]);
      poly("#e55815", [-3, -8, -1, -10, 1, -8, -1, -5]);
      box(-1, -9, 1, 3, H);
      let palm = [-10, -4, -2, -2, 8, -5, 11, 5, 7, 10, -8, 10, -12, 6, -10, -4];
      poly(D, palm);
      path(ink, palm, 2);
      poly(M, [-9, -3, -2, 0, 8, -4, 8, 7, -8, 9]);
      for (let j = 0; j < 4; j++) {
        let x02 = -10 + j * 5, off = j === 3 ? -2 : j === 0 ? -1 : 0, l = R((1 - fold) * (j === 3 ? 4 : j === 1 ? 9 : 7)), z = 10 + off + l;
        x02 += R((j - 1.5) * (1 - fold));
        let f = [x02, 2 + off, x02 + 3, 1 + off, x02 + 4, 3 + off, x02 + 4, z - 1, x02 + 2, z, x02, z - 1, x02, 2 + off];
        path(ink, f, 3);
        poly(steel, f);
        box(x02, 2 + off, 4, 4, B);
        box(x02, 2 + off, 3, 2, G);
        box(x02, 2 + off, 2, 1, H);
        box(x02 + 1, 6 + off, 2, max(1, z - 6 - off), lite);
        box(x02, z - 2, 4, 2, M);
        line(x02, z - 2, x02 + 3, z - 2, G);
        box(x02 + 3, 5 + off, 1, 1, H);
        if (l > 2) line(x02, 8 + off, x02 + 3, 8 + off, B);
      }
      let thumb = [-9, -3, -14, 0, -15, 5, -11, 8, -7, 5, -7, 2, -4, 0, -9, -3];
      path(ink, thumb, 3);
      poly(B, thumb);
      poly(M, [-14, 4, -10, 6, -7, 3, -11, 8]);
      path(H, [-14, 3, -13, 0, -9, -2, -6, 0]);
      path(D, [-13, 2, -10, 3, -8, 5]);
      if (beat > 0.25) star(-2, -8, H, 2);
    }, side ? -X : sign);
  }
  function wolf() {
    const a = "#062133", d = "#071524", b = "#095057", m = "#038e84", e = "#26d7aa", f = "#aaffdd", h = "#edffff", green = "#24ffc1";
    const howl = windowed(act.q, 0.025, 0.27, 0.68, 0.94), open = R(4 * Math.pow(wave(t * 3.1), 3) + howl * 6 + act.run * 1.5), blink = fract(t * 0.52) < 0.06, side = !!X;
    function eye(x, y) {
      halo(x, y, 9, green, 0.78);
      path(d, [x - 4, y + 1, x + 4, y - 2, x + 2, y + 2, x - 3, y + 3, x - 4, y + 1], 2);
      if (!blink) {
        poly(green, [x - 4, y, x + 4, y - 2, x + 1, y + 2, x - 3, y + 2]);
        line(x - 2, y + 1, x + 3, y - 1, h);
        box(x, y, 1, 2, d);
      } else line(x - 3, y + 1, x + 3, y - 1, e);
    }
    function tuft(x, y, u, v, w, k) {
      let ox = (v - y) / Math.hypot(u - x, v - y) * w, oy = (x - u) / Math.hypot(u - x, v - y) * w;
      let mid = (r, s2) => [x + (u - x) * r + ox * s2, y + (v - y) * r + oy * s2];
      poly(d, [x - ox, y - oy, x + ox, y + oy, ...mid(0.57, 0.74), u, v, ...mid(0.56, -0.88)]);
      poly(k % 2 ? a : b, [x - ox * 0.7, y - oy * 0.7, x + ox * 0.8, y + oy * 0.8, ...mid(0.6, 0.58), u, v, ...mid(0.52, -0.65)]);
      path(k % 2 ? m : e, [...mid(0.23, 0.66), ...mid(0.59, 0.62), u, v]);
      line(...mid(0.5, 0), u, v, k % 3 ? b : m);
    }
    function ear(x, y, k) {
      let q = k * 3 + S(t * 3 + k) * 1.5 - 2 * act.run;
      let pts = [x - 7, y + 6, x + q + 5, y - 13, x + 7, y - 1, x + 6, y + 7, x - 7, y + 6];
      path(d, pts, 2);
      poly(b, pts);
      path(e, [x - 7, y + 6, x + q + 5, y - 13, x + 7, y - 1]);
      poly(d, [x - 3, y + 4, x + q + 4, y - 9, x + 5, y + 4]);
      line(x + q + 3, y - 6, x + 1, y + 2, m);
    }
    const yy = -43 / s - (side ? 11 : 20) + S(t * 3) * 1.4 + (walk ? S(8 * t) : 0) - (side ? 14 : 7) * howl;
    local(side ? -X * 29 : 0, yy, () => {
      if (side) g.rotate(-0.97 * howl + 0.1 * act.run);
      halo(0, 3, 45, m, 0.55);
      if (row !== 3) for (let k = 0; k < 11; k++) {
        let f2 = fract(t * 0.69 + k * 0.09);
        alpha((1 - f2) * 0.5, () => halo(side ? 20 + 24 * f2 : (k % 2 ? 1 : -1) * (6 + 21 * f2), 8 + 4 * S(t * 4 + k * 0.45) - f2 * 9, 4 + 10 * f2, "#91ffdc"));
      }
      for (let j = 0; j < 13; j++) {
        let v = fract(t * 0.48 + noise(j));
        alpha(0.42 * (1 - v), () => halo((j % 2 ? 1 : -1) * (14 + v * 15 + 4 * S(j + t)), 10 - v * 29, 10 + v * 4, m));
      }
      if (side) {
        for (let j = 0; j < 9; j++) tuft(-5, j * 2 - 8, -28 + 7 * C(j * 0.7) + 3 * S(t * 4 + j), -16 + j * 5 + S(t * 3 + j) * 3, 6, j);
        ear(1, -8, -2);
        ear(-9, -7, -3);
        let head = [-17, 0, -10, -10, 3, -13, 12, -8, 15, -1, 25, 2, 21, 9, 9, 9, 3, 16, -14, 13, -17, 0];
        path(d, head, 3);
        poly(a, head);
        poly(b, [-14, -3, -9, -10, 2, -12, 12, -8, 15, -1, 2, -5]);
        poly(d, [2, 6, 21, 6, 18, 11 + open, 8, 12 + open, -6, 5]);
        path(m, [2, 9, 8, 13 + open, 18, 11 + open, 20, 9 + open], 2);
        poly(e, [4, 3, 14, 0, 24, 3, 21, 6, 8, 6]);
        poly(b, [5, 3, 14, 2, 22, 4, 9, 5]);
        poly(d, [19, 1, 25, 1, 24, 5, 21, 6]);
        line(21, 2, 24, 2, h);
        for (let j = 0; j < 3; j++) poly(f, [11 + 4 * j, 6, 14 + 4 * j, 6, 12 + 4 * j, 9 + (j === 0 ? 2 : 0)]);
        eye(6, -2);
        path(e, [-6, -7, 4, -5, 10, -3]);
        tuft(1, 2, -16, 10, 5, 2);
        tuft(-2, 3, -12, 18, 4, 3);
      } else {
        for (let sign of [-1, 1]) local(0, 0, () => {
          for (let j = 0; j < 8; j++) tuft(8, 1 + j, 24 + 6 * S(j * 0.6) + 2 * C(t * 4 + j), -13 + 6 * j + S(t * 4 + j) * 2, 6, j);
          ear(11, -8, 1);
        }, sign);
        oval(0, 1, 16, 14, d);
        oval(0, 0, 15, 12, a);
        if (row === 3) {
          for (let j = -3; j <= 3; j++) tuft(j * 3, -8, j * 6, 14 + 5 * C(j * 1.6) + S(t * 4 + j) * 2, 5, j + 4);
          for (let j = -2; j <= 2; j++) tuft(j * 3, -8, j * 5, 6 - 2 * A(j), 4, j + 3);
          path(e, [-7, -6, 0, -1, 7, -6]);
          path(m, [-6, -2, 0, 4, 6, -2]);
          poly(f, [0, -6, 2, -4, 0, 1, -2, -4]);
        } else {
          oval(0, 8, 8, 5 + open, d);
          path(m, [-6, 11 + open, 0, 14 + open, 6, 11 + open], 2);
          for (let sign of [-1, 1]) local(0, 0, () => {
            poly(b, [0, -11, 7, -12, 16, -5, 12, 3, 5, 5, 2, 1]);
            tuft(10, 1, 21, 5, 4, 2);
            tuft(8, 4, 16, 15, 5, 1);
            poly(m, [0, -11, 8, -10, 14, -6, 6, -8, 2, -2]);
            path(e, [3, -2, 10, -6, 14, -6]);
            eye(8, 0);
            poly(f, [4, 8, 7, 7, 5, 12 + open * 0.4]);
            poly(e, [0, 3, 4, 2, 9, 8, 2, 9, 0, 6]);
            poly(b, [0, 4, 8, 7, 2, 8]);
          }, sign);
          local(0, -6 * howl, () => {
            if (howl > 0.1) alpha(howl, () => {
              poly(b, [-7, 9, -4, 2, 4, 2, 7, 9, 0, 11]);
              line(-6, 8, -3, 3, e);
              line(6, 8, 3, 3, e);
              oval(0, 13, 5, 4, d);
              path(f, [-6, 9, -5, 12, -4, 10]);
              path(f, [6, 9, 5, 12, 4, 10]);
            });
            poly(d, [-4, 4, 4, 4, 0, 8]);
            line(-2, 4, 2, 4, f);
          });
          poly(e, [0, -12, 2, -8, 0, -3, -2, -8]);
          box(0, -10, 1, 4, h);
        }
      }
    }, side ? X : 1);
  }
  function paw(x, y, color, k) {
    local(x, y, () => {
      oval(0, 1, 3, 1, color);
      box(-1, 0, 3, 1, color);
      for (let j of [-3, -1, 1, 3]) box(j, -4 + F(A(j) / 2), 1, 2, color);
    }, k, k);
  }
  function ground(i) {
    oval(0, 0, 15, 3, "#0b11199c");
    local(0, 0, () => halo(0, 0, 39, p.c, 0.47), 1, 0.33);
    const tick = F(t * 10);
    for (let j = 0; j < 7; j++) {
      let a = T * j / 7 + 0.23 * S(j * 5), q = wave(t * 5 + j);
      if (i === 5 || i === 8) {
        let u = C(a) * 35, v = S(a) * 10;
        alpha(i === 5 ? 0.63 + q * 0.37 : 0.25 + q * 0.75, () => {
          let key = 27 * j + (i === 5 ? 34 : tick);
          const pts = bolt(u * 0.3, v * 0.3, u, v, key, i === 5 ? ink : p.metal, i === 5 ? p.c : p.light, 6, 2.4);
          path(p.metal, [pts[6], pts[7], u * 0.8 - 2, v * 0.8 + 2, u * 0.9 - 5, v * 1.1 + 3]);
          if (i === 5) {
            let y = v - q * 4 - 1;
            poly("#39232b", [u - 3, y, u, y - 3, u + 3, y, u + 1, y + 2]);
            line(u - 2, y - 1, u, y - 3, p.c);
          } else if (q > 0.65) star(u, v, "#dcfcff", 1);
        });
      } else if (!walk && j < 4) alpha(0.4 + 0.5 * q, () => paw((j % 2 ? 1 : -1) * (20 + 4 * S(j)), j < 2 ? 5 : -5, p.c, 0.92));
    }
    if (i === 10 || i === 8) {
      for (let j = 0; j < 5; j++) {
        let f = (j + fract(t * 4)) / 5, pos = trail(f * 0.9);
        if (!pos.distance) continue;
        let off = ((j + F(t * 4)) % 2 ? 1 : -1) * 8;
        alpha((1 - f * f) * 0.98, () => local(pos.x / s + dy[pos.row] * off, pos.y / s + dx[pos.row] * off, () => {
          g.rotate([PI, -PI / 2, PI / 2, 0][pos.row]);
          if (i === 10) {
            halo(0, 0, 9, p.metal);
            paw(0, 0, p.light, 1.14);
          } else {
            line(-2, 1, -1, 5, p.c);
            line(1, -2, 2, 4, p.light);
          }
        }));
      }
    }
  }
  function electric() {
    for (let k = 0; k < 6; k++) {
      let n = F(11 * t) + k * 17, ang = k * T / 6 + t * 1.73, u = 11 * C(ang), v = 17 * S(ang) - 23;
      alpha(0.48 + 0.52 * wave(t * 13 + k), () => {
        let z = bolt(u, v, 17 * C(ang + 1), 22 * S(ang + 1) - 22, n, p.metal, p.light, 6, 3.8);
        if (k % 2 === 0) {
          bolt(z[4], z[5], u * 2, v - 5, n + 57, p.metal, p.c, 4, 2);
          halo(z[4], z[5], 8, p.c, 0.58);
          star(z[4], z[5], p.light, 1);
        }
      });
    }
  }
  function ghost(sprite, c) {
    let a = surface(36, 52);
    const v = a.getContext("2d");
    v.fillStyle = c;
    for (let [x, y] of [[1, 2], [3, 2], [2, 1], [2, 3]]) v.drawImage(sprite.image, sprite.sx, sprite.sy, 32, 48, x, y, 32, 48);
    v.globalCompositeOperation = "source-in";
    v.fillRect(0, 0, 36, 52);
    v.globalCompositeOperation = "destination-out";
    v.globalAlpha = 0.77;
    v.drawImage(sprite.image, sprite.sx, sprite.sy, 32, 48, 2, 2, 32, 48);
    v.globalCompositeOperation = "source-over";
    v.globalAlpha = 0.24;
    v.drawImage(sprite.image, sprite.sx, sprite.sy, 32, 48, 2, 2, 32, 48);
    v.globalAlpha = 0.76;
    v.globalCompositeOperation = "source-atop";
    for (let j = 6; j < 52; j += 4) v.fillRect(0, j, 36, 1);
    return a;
  }
  const masks = [];
  // Only the current outfit contributes an outline. Historical afterimages share
  // the mask cache but must not be counted as additional wearers.
  function echo(sprite, c, stats) {
    const timer = stats?.timer;
    const begin = timer?.now();
    const { image, sx, sy } = sprite;
    const key = image.currentSrc || image.src;
    const n = masks.findIndex((m) => m.image === image && m.sx === sx && m.sy === sy && m.key === key && m.c === c);
    const item = n < 0 ? { image, key, sx, sy, c, tile: ghost(sprite, c) } : masks.splice(n, 1)[0];
    item.used = serial;
    masks.push(item);
    if (stats) {
      if (n < 0) stats.misses++;
      else stats.hits++;
      if (timer) timer.ms += timer.now() - begin;
    }
    if (masks.length > 64) masks.shift();
    return item.tile;
  }
  function trace(i) {
    if (i === 8) {
      for (let n of [2, 1]) {
        let pos = trail(0.185 * n);
        let v = min(1, pos.distance / 10);
        if (!v || !pos.cell) continue;
        const c = n === 1 ? "#8dfdff" : "#8c93ff";
        alpha((n === 1 ? 0.83 : 0.61) * v, () => {
          halo(pos.x, pos.y - 22, 23, n === 1 ? p.c : p.metal, 0.7);
          g.drawImage(echo(pos.cell, c), R(pos.x) - 18, R(pos.y) - 48);
          for (let j = 0; j < 7; j++) {
            let x = pos.x + noise(17 * j + F(t * 9)) * 18 - 9, y = pos.y - 39 + noise(72 * j + F(t * 9)) * 32;
            line(x, y, x - dx[pos.row] * (5 + noise(j) * 9), y - dy[pos.row] * 5, c);
          }
        });
      }
    }
  }
  // Inverse scaling can land between adjacent sprite pixels on Chromium.
  // Snap only the unit transform, retaining the native map and camera offsets.
  function unscale() {
    g.scale(1 / s, 1 / s);
    if (g.getTransform) {
      const m = g.getTransform();
      if (Math.abs(m.a - 1) + Math.abs(m.d - 1) < 1e-6 && m.b === 0 && m.c === 0) g.setTransform(1, 0, 0, 1, m.e, m.f);
    }
  }
  function direct(frame, pass) {
    const i = p.live, floor = frame.ground !== false;
    if (pass === "ground") {
      if (i === 10 || i === 8) trackPath(act, frame, i === 8 ? readCell(frame) : null);
      ground(i);
      return;
    }
    if (pass === "back") {
      const sprite = i === 8 && act.samples?.at(-1)?.time === act.time && act.samples?.length ? act.samples.at(-1).cell : readCell(frame);
      if (i === 8) {
        trackPath(act, frame, sprite);
        local(0, 0, () => trace(i), 1 / s, 1 / s);
      } else effects(i, false, floor);
      if (i === 10) alpha(0.94, wolf);
      if (i === 5) {
        fist(-1, false);
        if (!X) fist(1, false);
      }
      if (i === 8) {
        halo(0, -21, 38, p.metal, 0.75);
        electric();
      }
      if (sprite) {
        unscale();
        clipEdge(g, frame);
        alpha(0.75 + 0.23 * S(t * 5), () => g.drawImage(echo(sprite, p.c, frame.outlines), -18, -48));
      }
      return;
    }
    if (X && i === 5) fist(1, true);
    if (i === 5) effects(i, true, floor);
    unscale();
    if (i === 8) {
      for (let j of [-1, 1]) {
        let key = F(12 * t) + j * 22;
        bolt(j * 10, -28, j * 9, -16, key, p.metal, p.light, 5, 2);
        bolt(j * 4, -12, j * 6, 0, key + 14, p.metal, p.c, 5, 2);
      }
    }
    for (let j = 0; j < 14; j++) {
      let f = fract(t * 0.73 + noise(j)), x = (j % 2 ? 1 : -1) * (13 + noise(j * 6) * 20) - X * f * 7, y = -f * 47;
      alpha(S(PI * f), () => {
        halo(x, y, 4, p.c);
        box(x, y, 1, 2, p.light);
      });
    }
  }
  function weather(ctx, i, preset, clock, w, h) {
    g = ctx;
    t = clock;
    p = preset;
    const density = min(4, Math.max(1, Math.sqrt(w * h / (224 * 136))));
    g.save();
    try {
      box(0, 0, w, h, p.dark + "3b");
      if (i === 10) {
        box(0, 0, w, h, "#03152c55");
        for (let j = 0; j < 26 * density; j++) {
          const x = fract(noise(j) + t * (0.019 + noise(j * 5) * 0.021)) * (w + 90) - 45, y = (33 + noise(97 * j) * 95) * h / 136;
          local(x, y, () => halo(0, 0, 48, j % 2 ? "#049881" : "#061727", j % 2 ? 0.28 : 0.65), 1, 0.28);
        }
        for (let j = 0; j < 5; j++) {
          let x = [16, 198, 49, 178, 38][j] * w / 224, y = [32, 57, 65, 41, 97][j] * h / 136, v = wave(t * 2.7 + j * 3.6);
          alpha(ease(v * 1.6 - 0.61), () => {
            halo(x, y, 13, "#0ef9b0", 0.38);
            for (let a of [-1, 1]) line(x + 2 * a, y, x + 5 * a, y - 1, p.light);
          });
        }
      } else if (i === 5) {
        for (let j = 0; j < 43 * density; j++) {
          let f = fract(noise(j) + t * (0.13 + 0.14 * noise(j * 9))), x = noise(j + 123) * w + 5 * S(t + j), y = h * (1 - f);
          alpha(S(PI * f) * 0.9, () => {
            if (j % 4 === 0) {
              poly("#462439", [x - 3, y, x, y - 4, x + 3, y, x + 1, y + 3]);
              line(x - 2, y, x, y - 3, p.c);
              box(x, y + 1, 2, 1, p.metal);
            } else {
              halo(x, y, 6, p.metal, 0.48);
              box(x, y, 1, 2, p.light);
            }
          });
        }
      } else if (i === 8) {
        for (let j = 0; j < 54 * density; j++) {
          let x = noise(j) * w, y = fract(noise(j * 4) + t * 0.65) * h;
          line(x, y, x - 2, y + 5, "#85dbff66");
        }
        for (let j = 0; j < 3; j++) {
          let cycle = t * 0.83 + j * 0.363, q = fract(cycle), k = F(cycle) + j * 19;
          let x = (j % 2 ? 178 + 28 * noise(k) : 21 + 43 * noise(k)) * w / 224;
          alpha(ease(1 - q * 5) * 0.95, () => {
            halo(x, 12, 60, p.metal, 0.48);
            let pts = bolt(x, -2, x - 12, 63, k * 87, p.metal, p.light, 10, 9);
            bolt(pts[8], pts[9], x + 23, 51, k * 73, p.metal, p.c, 5, 4);
          });
        }
      }
    } finally {
      g.restore();
      g = p = null;
    }
  }
  const kit = { direct };
  function layer(ctx, preset, clock, frame, pass, draw) {
    const probe = frame.probe, start = probe?.now();
    g = ctx;
    t = clock;
    p = preset;
    row = frame.facing ?? 0;
    s = frame.scale || 1;
    walk = !!frame.walking;
    act = frame.action ?? { run: +walk, bend: 0, q: -1, time: clock };
    X = dx[row];
    Y = dy[row];
    trail = (dt) => previous(act, dt);
    g.save();
    try {
      g.imageSmoothingEnabled = false;
      if (draw) draw(frame, pass, kit);
      else effects(p.live, pass === "front", frame.ground !== false);
    } finally {
      g.restore();
      if (probe) probe.ms += probe.now() - start;
      g = act = p = trail = null;
    }
    return true;
  }
  return {
    layer,
    weather,
    bytes: () => 4 * (glows.size * 48 * 48 + masks.length * 36 * 52),
    prune() {
      serial++;
      while (masks.length && serial - masks[0].used > 4) masks.shift();
      if (!used) glows.clear();
      used = false;
    },
    clear() {
      glows.clear();
      masks.length = 0;
    }
  };
}
