import { ramp, windowed } from "./living-phase.js";
export function art(id, z, pass, K) {
  const act = z.act;
  const { t, d, a, b, c, h, m, v } = z, { at, poly, disc, line, box, halo, star, path, alpha, fr, gleam, sin, cos, PI, T, rng, wave, arc } = K;
  const side = z.side, face = z.face, back = z.back, front = pass === "front", u = t * 3.1 + 0.31 * sin(t * 2.7) * act.run, bob = m ? Math.round(sin(t * 12)) : 0, tail = [3, 5, 8].includes(id), ink = "#120f25";
  if (pass === "ground") {
    halo(0, 0, 36, b, 0.29);
    disc(0, 22, 22, 5, d + "99");
    halo(0, 21, 21, c, 0.28);
    for (let j = 0; j < 9; j++) {
      let w = j * T / 9 + t * 0.43;
      alpha(0.42 + 0.35 * wave(t * 3 + j), () => arc(0, 22, 25 + id % 3, 6, w, 0.38, j % 2 ? c : b));
    }
    return;
  }
  if (front && id === 6) for (let j = 0; j < 5; j++) {
    let p = fr(j * 0.61 + t * 0.38), x = (j % 2 ? 1 : -1) * (25 + 9 * cos(p * 6 + j)), y = -15 + 40 * p;
    alpha(sin(p * PI), () => plume(x, y, x + sin(t * 5 + j) * 5, y + 6, 1.9, j));
  }
  if (front) {
    for (let j = 0; j < 11; j++) {
      let p = fr(rng(j + 1) + t * (0.26 + 0.26 * rng(j + 21))), x = (j % 2 ? 1 : -1) * (12 + rng(j + 4) * 25 + 3 * sin(j + t * 2)) - z.dx * p * 11, y = 24 - p * 53;
      alpha(sin(p * PI), () => {
        if (j % 3 === 0) {
          halo(x, y, 5, c);
          star(x, y, h, 1);
        } else box(x, y, j % 2 ? c : h, 1, id === 0 ? 3 : 1);
      });
    }
  }
  function plume(x, y, X, Y, r, k, ice = false) {
    const dx = X - x, dy = Y - y, l = Math.hypot(dx, dy) || 1, n = -dy / l * r, q = dx / l * r, mid = (f, s) => [x + dx * f + n * s, y + dy * f + q * s];
    poly(d, [x, y, ...mid(0.34, -0.99), ...mid(0.71, -0.86), X, Y, ...mid(0.55, 1), ...mid(0.2, 0.68)]);
    poly(k % 2 ? a : b, [x, y, ...mid(0.39, -0.74), ...mid(0.73, -0.69), X, Y, ...mid(0.5, 0.8)]);
    poly(c, [...mid(0.2, 0), ...mid(0.65, -0.62), X, Y, ...mid(0.71, 0.31)]);
    poly(h, [...mid(0.45, 0), ...mid(0.77, -0.32), X, Y, ...mid(0.8, 0.2)]);
    line(x, y, ...mid(0.66, 0), b);
    if (ice) {
      path(h, [x, y, ...mid(0.44, -0.91), X, Y]);
      path(b, [x, y, ...mid(0.53, 0.93), X, Y]);
      poly(a, [...mid(0.12, 0.2), ...mid(0.46, 0.13), ...mid(0.53, 0.77)]);
    }
  }
  function eye(x, y, r, peacock = false) {
    disc(x, y, r + 1, r + 1, d);
    disc(x, y, r, r, h);
    disc(x, y, r - 1, r - 1, peacock ? b : c);
    disc(x, y, Math.max(1, r - 2), Math.max(1, r - 1), peacock ? "#292075" : a);
    box(x - 1, y - 1, "#ffffff");
  }
  function cord(points, widths, spines, armour) {
    for (let s = 0; s < 3; s++) for (let j = 0; j < points.length; j++) {
      const [x, y] = points[j], r = widths[j] - s;
      if (r >= 0) disc(x, y - s * 0.45, r, r, [ink, d, a][s]);
    }
    for (let j = 2; j < points.length; j++) {
      let [x, y] = points[j], r = widths[j], p = points[j - 1], len = Math.hypot(x - p[0], y - p[1]) || 1, n = (p[1] - y) / len, q = (x - p[0]) / len;
      if (armour && j % 3 === 0) {
        disc(x, y, r, r, d);
        disc(x, y, r - 1, r - 1, b);
        disc(x, y + 1, r - 1, r - 2, a);
        box(x - 1, y - r + 1, c, 3);
        box(x - 1, y - r + 1, h);
      } else if (!armour) {
        line(p[0], p[1] - r + 1, x, y - r + 1, id === 9 ? b : c);
        if (j % 4 === 0) box(x, y - r + 1, h);
      }
      if (spines && j % 4 === 0) {
        const s = spines;
        poly(b, [x - n * r * s, y - q * r * s, x - n * (r + 4) * s - q * 3, y - q * (r + 4) * s + n * 3, x - n * r * s + q * 3, y - q * r * s - n * 3]);
        box(x - n * (r + 4) * s - q * 3, y - q * (r + 4) * s + n * 3, id === 9 ? "#acea69" : h);
      }
    }
  }
  const root = tail ? 12 : -7, Q = act.q, move = act.run, open = windowed(Q, 0.06, 0.35, 0.72, 0.99), bend = act.bend;
  for (const sign of [-1, 1]) {
    const near = side && sign === face;
    if ((id === 3 || id === 5) && sign === -1) continue;
    if (id === 8 && sign === -1) continue;
    if (front !== (side ? !!near : back) && !(side && (id === 3 || id === 5 || id === 8) && front === false)) continue;
    if (side && (id === 3 || id === 5 || id === 8) && front) continue;
    const dir = side ? -face : sign;
    at(side ? -face * (tail ? 4 : 5) : sign * (tail ? 1 : 4), root + bob, () => {
      let flap = sin(u + (near ? 0.58 : 0)), X = side ? near ? 0.91 : 1.04 : 1, Y = (near ? 4 : side ? -4 : 0) + flap * 3;
      if (id === 0 || id === 6) {
        const white = id === 6;
        const spread = white ? 0.61 + 0.24 * move + 0.05 * flap : 0.63 + 0.32 * move + 0.065 * flap;
        const fan = spread + (1.03 - spread) * open;
        X *= fan;
        halo(18, -7, 22, b, 0.54);
        for (let tier = 0; tier < (white ? 3 : 1); tier++) {
          const n = white ? 6 : 11;
          for (let j = n - 1; j >= 0; j--) {
            const f = j / (n - 1), a0 = (white ? -1.14 + tier * 0.59 + f * 0.45 : -0.92 + 1.24 * f) + 0.09 * flap + (white ? 0.11 * sin(u + tier * 1.82) * (1 - open) : 0.055 * sin(u * 2 + j * 0.4)) + (1 - fan) * 1.12;
            const r = (white ? 44 - tier * 4 - f * 10 : 46 - f * 15 + sin(j * 3 + t * 4) * 2) * X;
            let xx = Math.min(48, r * cos(a0) + 3), yy = r * sin(a0) + Y * (1 - 0.5 * f) + 5;
            if (white) {
              yy += open * (tier - 1) * 3;
              xx += open * 2;
            } else {
              xx -= face * dir * move * 3;
              yy -= z.dy * 3;
              yy += sin(j + t * 5) * 1.2;
            }
            let sx = 5 + (1 - f) * 10, sy = -4 + f * 10 + tier * 3;
            plume(sx, sy, xx, yy, white ? 4 : 5, j);
            if (!white) {
              let q = fr(j * 0.61 + t * 0.8);
              alpha(1 - q, () => {
                box(xx + q * 4, yy - 9 * q, h, 1, 3);
                halo(xx, yy, 7, b, 0.55);
              });
            }
          }
        }
        for (let j = 6; j >= 0; j--) plume(0, 1, (19 + 7 * cos(j * 0.35)) * (fan * 0.8 + 0.2), -16 + 4 * j + Y * 0.5 + 10 * (1 - fan), 4, j);
        path(h, [0, 0, 6, -6, 16 * fan, -10 + Y * 0.3, 22 * fan, -16 + Y * 0.5]);
        star(8, -6, h, 2);
      }
      if (id === 1) {
        X *= 0.98 - 0.24 * move - 0.14 * open + 0.035 * flap;
        Y += move * 6;
        const elbow = [16, -20 + Y], tip = [45 * X, -25 + Y], pts = [[42 * X, 4 + Y], [32 * X, 14 + Y], [21 * X, 17 + Y], [11, 13], [0, 2]];
        const A = [...elbow, ...tip];
        halo(18, -8, 24, b, 0.44);
        const rays = [tip, ...pts];
        for (let j = 0; j < 5; j++) {
          const P = rays[j], Q2 = rays[j + 1], mx = (P[0] + Q2[0]) * 0.5 - 5, my = (P[1] + Q2[1]) * 0.5 - 7;
          poly(d, [...elbow, ...P, mx, my, ...Q2]);
          poly(a, [...elbow, P[0] - 1, P[1] - 4, mx, my - 2, Q2[0], Q2[1] - 4]);
          poly(b, [...elbow, mx - 3, my - 4, Q2[0], Q2[1] - 6]);
          path(d, [...elbow, ...Q2], 3);
          line(...elbow, ...Q2, c);
          gleam([...elbow, ...Q2], fr(t * 0.58 + j * 0.18), c);
        }
        let bone = [0, 0, 7, -4, ...elbow, 28 * X, -24 + Y, ...tip];
        path(ink, bone, 5);
        path(b, bone, 3);
        path(h, bone);
        plume(15, -18 + Y, 19, -31 + Y, 3, 1);
        plume(38 * X, -24 + Y, 47 * X, -30 + Y, 3, 0);
      }
      if (id === 2) {
        for (let j = 0; j < 8; j++) {
          const f = j / 7, ang = (-1.24 + f * 1.78) * (1 - 0.32 * move) + 0.095 * sin(u + j * 0.74) + 0.13 * move, r = (j % 2 ? 31 : 42) + 4 * sin(u + j);
          const x = cos(ang) * r * X, y = sin(ang) * r + Y * 0.5 + 4;
          let lag = 0.29 + 0.06 * sin(j + u), px = x * lag, py = y * lag;
          halo(x * 0.75, y * 0.75, 12, b, 0.5);
          plume(px, py, x, y, 5, j, true);
          gleam([px, py, x, y], fr(t * 0.76 + j * 0.13), h);
          if (wave(t * 3 - j * 0.9) > 0.86) star(x, y, h, 2);
        }
        for (let j = 0; j < 5; j++) plume(0, 1, 7 + j * 2, -10 + j * 5, 3, 0, true);
      }
      if (id === 3) {
        const pts = [], widths = [];
        for (let j = 0; j < 33; j++) {
          let p = j / 32, w = -1.7 + p * 4.2;
          const wind = windowed(Q, 0.035, 0.275, 0.31, 0.405), stab = windowed(Q, 0.312, 0.411, 0.515, 0.84), k = p * p;
          w += k * (0.19 * sin(u * 0.8) + 0.065 * sin(t * 5) + 0.22 * bend - 0.59 * wind);
          const x2 = 5 + 32 * cos(w) + p * 3 * sin(u + p), y2 = -24 - 25 * sin(w) + p * 3 * cos(u + p);
          pts.push([x2 + (41 * p + 16 * sin(p * 3.14159) - x2) * stab, y2 + (-1 * p - 34 * sin(p * 3.14159) - y2) * stab]);
          widths.push(6 - 2 * p);
        }
        cord(pts, widths, 1, true);
        let [x, y] = pts.at(-1);
        halo(x, y, 11, c, 0.6);
        poly(d, [x - 4, y - 2, x - 13, y + 1, x - 16, y + 11, x - 7, y + 6, x + 4, y]);
        poly(c, [x - 3, y, x - 11, y + 2, x - 15, y + 10, x - 6, y + 4]);
        line(x - 9, y + 2, x - 14, y + 8, h);
        star(x - 15, y + 11, c, 1);
      }
      if (id === 5) {
        let pts = [], widths = [];
        for (let j = 0; j < 45; j++) {
          let p = j / 44, ang = -1.65 + p * 3.46 + 0.18 * p * sin(t * 2 + p * 5) + p * 0.18 * bend;
          pts.push([3 + 35 * cos(ang) + p * 5 * sin(u + p * 6), -24 - 24 * sin(ang) + p * 4 * sin(6 * p + t * 3)]);
          widths.push(6 - p * 3.5);
        }
        cord(pts, widths, 1, false);
        for (let j = 3; j < 43; j += 2) {
          const [x2, y2] = pts[j];
          disc(x2, y2, 2, 2, b);
          path(h, [x2 - 1, y2 - 1, x2, y2, x2 + 1, y2 - 1]);
        }
        const [x, y] = pts.at(-1);
        halo(x, y, 13, b, 0.55);
        for (let j = -3; j <= 3; j++) plume(x, y, x - 22 + Math.abs(j) * 3, y - 7 + j * 4 + 3 * sin(u + j * 0.4), 4, j);
        for (let j = 4; j <= 40; j += 4) {
          const [x2, y2] = pts[j], ang = -1.65 + j / 44 * 3.46;
          plume(x2, y2, x2 + cos(ang) * 12 - 5 * sin(ang), y2 - sin(ang) * 12 - 5 * cos(ang), 3, j);
        }
      }
      if (id === 8) {
        for (let j = -6; j <= 6; j++) {
          const width = 0.88 - 0.29 * move + 0.17 * open;
          let ang = j * 0.22 * width + 0.055 * sin(u + j * 0.44), r = 44 + 3 * cos(j * 2.7 + u) + 4 * open;
          const seek = 16 * ramp(Q, 0.19, 0.82) - 8;
          const shimmer = Math.max(0, 1 - Math.abs(j - seek) * 0.49) * open;
          if (side) {
            ang = 0.83 + j * 0.11 * width + 0.05 * sin(u + j * 0.44);
            r = 43 + 4 * cos(j * 2.7 + u) + open * 3;
          }
          let x = Math.sin(ang) * r, y = -Math.cos(ang) * r;
          plume(0, 1, x, y, 5, j);
          line(1, 0, x, y, b);
          eye(x * 0.875, y * 0.875, 4, true);
          const tone = ["#2552bd", "#2374bc", "#0e8faa", "#00bf8c", "#0fe1ae"][Math.round(4 * wave(t * 2 + j * 0.61))];
          disc(x * 0.875, y * 0.875, 3, 3, tone);
          disc(x * 0.875, y * 0.875, 1.8, 2, "#141845");
          box(x * 0.875 - 1, y * 0.875 - 1, "#fafdfa");
          if (shimmer > 0) {
            halo(x * 0.87, y * 0.87, 15, h, shimmer);
            alpha(shimmer, () => {
              line(0, 0, x * 0.88, y * 0.88, h);
              star(x * 0.87, y * 0.87, "#fffada", 4);
            });
          } else if (wave(t * 3 - j) > 0.9) star(x * 0.87, y * 0.87, h, 2);
        }
      }
    }, dir);
  }
}
