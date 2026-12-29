export const preset = {
  id: "p29",
  kind: "pixel",
  name: "Serce rafy",
  order: 8,
  art: true,
  dark: "#3c122c",
  alt: "#902649",
  metal: "#f35a88",
  c: "#ffadc8",
  light: "#ffffce"
};
export const scenery = { ground: "authored", motif: "jelly", motion: "deep", tint: "#391431", accent: "#6affee" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, path, star, halo, arc, disc, at, mirror, alpha, stroke, glint, gem, blade, cloud, sin, cos, PI, R, F, T, fr, rng, wave } = kit;
  const { t, d, a, b, c, h, m, v } = z;
  const aqua = "#6affee", pearl = "#fff7e2", blue = "#6642c2", violet = "#ae61ff", turq = "#248ca8";
  const beat = sin(t * 3.1), bob = sin(t * 3.1 - 0.8);
  function medusa(x, y, size, phase, big) {
    at(x, y, () => {
      let w = R(size * (1 + 0.11 * sin(phase))), height = R(size * (0.6 - 0.09 * sin(phase))), r = big ? 4 : 2;
      halo(0, 0, w * 1.78, b, 0.55);
      for (let j = -r; j <= r; j++) {
        const len = big ? 31 + 15 * wave(j * 4.2) : 11 + 3 * wave(j * 2.7), q = j / r;
        let strand = [];
        for (let k = 0; k <= len; k++) {
          const f = k / len, x2 = q * w * 0.88 + q * (big ? 11 : 3) * sin(2.4 * f) + sin(phase - j * 2.6 - k * 0.28) * (1 + f * (big ? 6 : 1.5)) - z.dx * f * (big ? 11 : 6), y2 = k * (1 - z.dy * 0.18) + 2 * cos(j + phase) * f;
          strand.push(x2, y2);
        }
        alpha(big ? 0.88 : 0.76, () => {
          path(j % 2 ? blue : a, strand, big ? 2 : 1);
          path(j % 2 ? aqua : c, strand);
          if (big) {
            for (let k = 6; k < strand.length; k += 10) box(strand[k], strand[k + 1], pearl, 2, 1);
            const n = 2 * F(fr(t * 0.67 + j * 0.35) * (strand.length / 2 - 1));
            halo(strand[n], strand[n + 1], 5, j % 2 ? aqua : c, 0.72);
            box(strand[n], strand[n + 1], pearl, 2, 2);
          }
        });
      }
      disc(0, 0, w, R(height * 0.36), a);
      disc(0, 0, w - 2, R(height * 0.27), blue);
      for (let j = -w; j <= w; j++) {
        const f = j / w, top = -R(Math.sqrt(1 - f * f) * height), low = R(1.75 * cos(f * PI * 3 + 0.4 * sin(phase)));
        box(j, top - 1, d, 1, Math.max(1, low - top + 3));
        for (let k = top; k <= low; k++) {
          let u = (k - top) / (1 + low - top), s = Math.abs(f);
          box(j, k, u < 0.12 ? pearl : u < 0.27 ? c : u < 0.58 ? b : u < 0.8 ? "#bc359c" : blue);
          if (u > 0.3 && u < 0.91 && wave(f * 13 - u * 1.9) > 0.926) box(j, k, c);
          if (big && rng(k * 23 + j) > 0.94) box(j, k, pearl);
        }
        box(j, low, j % 3 === 0 ? pearl : aqua);
      }
      if (big) {
        for (let j = -2; j <= 2; j++) {
          let x2 = j * (w * 0.39), y2 = 1.5 + cos(phase + j * 1.5);
          gem(x2, y2, 2, 3, blue, turq, aqua, pearl);
        }
        gem(0, -height * 0.55, 4, 5, a, b, c, pearl);
        glint(0, -height * 0.55, pearl, 2);
        arc(-1, 0, w * 0.74, height * 0.83, 3.8, 0.72, pearl);
      }
    });
  }
  if (pass === "ground") {
    cloud(z);
    halo(0, 15, 37, blue, 0.58);
    disc(0, 22, 32, 8, "#202051");
    disc(0, 22, 29, 6, "#185780");
    for (let i = 0; i < 30; i++) {
      let f = fr(t * 0.64 + i * 0.61), x = (rng(i) * 2 - 1) * 29, y = 16 + 14 * rng(i * 5);
      alpha(sin(f * PI), () => box(x + f * 3, y, i % 3 ? turq : aqua, 2 + i % 4));
    }
    return;
  }
  if (!front) {
    if (!z.ground) halo(0, 15, 37, blue, 0.58);
    medusa(-z.dx * 7 + 3 * sin(t * 1.55), -30 + 2 * bob - 2 * v + z.dy * 2, 22, 3.1 * t, true);
    if (z.ground) kit.floor(z, () => {
      mirror((s) => {
        for (let k = 0; k < 4; k++) {
          let x = 14 + k * 5, y = 22 - 4 * wave(k * 5), col = k % 2 ? aqua : c;
          const limb = [x, y, x + 2, y - 5, x + 1, y - 9, x + 5, y - 14 - k % 2 * 4];
          stroke(limb, k % 2 ? turq : b, d, 3);
          path(col, limb);
          for (let j of [-1, 1]) {
            let Y = y - 6 - j * 2, X = x + 2 + j * 4;
            stroke([x + 2, Y, X, Y - 2, X, Y - 6], col, k % 2 ? blue : a, 2);
            disc(X, Y - 6, 1, 1, h);
          }
        }
      });
    });
    for (let i = 0; i < 21; i++) {
      const k = fr(i * 0.733 + t * (0.21 + 0.023 * (i % 5))), x = (i % 2 ? 1 : -1) * (16 + rng(i) * 25) + 3 * sin(6 * k + i) - z.dx * 8 * k, y = 18 - 56 * k;
      alpha(sin(PI * k), () => {
        let s = 1 + i % 3;
        arc(x, y, s, s, 0, T, i % 2 ? c : aqua);
        box(x - 1, y - s, h);
      });
    }
    for (let s of [-1, 1]) medusa(s * (30 + 3 * sin(t * 2 + s)) - z.dx * 4, -11 + 4 * cos(t * 2 + s * 1.22) - 4 * v, 7, t * 3 + s * 2, false);
  } else if (z.ground) kit.floor(z, () => {
    mirror((s) => {
      at(17 + sin(t * 2 + s), 22, () => {
        for (let i = -3; i <= 3; i++) {
          let angle = PI * 0.5 + i * 0.37;
          blade(0, 3, 10 * cos(angle), 3 - (8 + v * 3) * sin(angle), 2, a, b, c, h);
        }
        arc(0, 1, 8, 4, 0, PI, blue, 2);
        arc(0, 1, 8, 4, 0, PI, aqua);
        halo(0, -1, 7, aqua);
        disc(0, -1, 3, 3, blue);
        disc(0, -2, 2, 2, aqua);
        box(-1, -3, h, 2, 2);
      });
    });
    for (let j = 0; j < 7; j++) {
      let u = t * 1.4 + j * T / 7;
      if (sin(u) < 0) continue;
      let x = cos(u) * 27, y = 21 + 8 * sin(u);
      halo(x, y, 5, aqua, 0.5);
      star(x, y, j % 2 ? c : aqua, 1);
    }
  });
}
